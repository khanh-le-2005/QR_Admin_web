import { PayOS } from "@payos/node";
import { Order } from "../models/Order.js";
import { Table } from "../models/Table.js";
import { Payment } from "../models/Payment.js";
import { BankAccount } from "../models/BankAccount.js";
import { Restaurant } from "../models/Restaurant.js";
import { NotFoundError, BadRequestError } from "../utils/AppError.js";
import NotificationService from "./NotificationService.js";

class PaymentService {
  // Tạo instance PayOS động dựa trên cấu hình của từng nhà hàng
  async _getPayOSInstance(restaurantId) {
    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) throw new NotFoundError("Không tìm thấy thông tin nhà hàng");

    const config = restaurant.paymentConfig?.payos;
    if (config && config.clientId && config.apiKey && config.checksumKey) {
      return new PayOS(config.clientId, config.apiKey, config.checksumKey);
    }

    // Fallback về .env nếu nhà hàng chưa cấu hình riêng
    return new PayOS(
      process.env.PAYOS_CLIENT_ID,
      process.env.PAYOS_API_KEY,
      process.env.PAYOS_CHECKSUM_KEY
    );
  }

  // =============================================
  // 1. THANH TOÁN TẠI QUẦY (Tiền mặt / Chuyển khoản thủ công)
  // =============================================
  async processPayment(data, user = null) {
    const { orderId, amount, method, bankAccountId, restaurantId } = data;

    const existingOrder = await Order.findOne({ _id: orderId, restaurantId });
    if (!existingOrder) throw new NotFoundError("Đơn hàng không tồn tại");
    if (existingOrder.paymentStatus === "paid") {
      throw new BadRequestError("Đơn hàng này đã được thanh toán rồi.");
    }

    let bankNameSnapshotStr = method || "Tiền mặt";
    if (bankAccountId) {
      const bank = await BankAccount.findOne({ _id: bankAccountId, restaurantId });
      if (bank) bankNameSnapshotStr = `${bank.bankName} - ${bank.accountNo} (${bank.accountName})`;
    }

    const payment = await new Payment({
      orderId,
      amount,
      method,
      bankAccountId: bankAccountId || null,
      tableName: existingOrder.tableName,
      bankNameSnapshot: bankNameSnapshotStr,
      cashierName: user ? user.name : "Hệ thống",
      restaurantId
    }).save();

    await Order.findOneAndUpdate(
      { _id: orderId, restaurantId },
      { 
        paymentStatus: "paid", 
        status: "completed", 
        completedAt: new Date(),
        completedBy: user?.id,
        completedByName: user?.name
      }
    );

    await Table.findOneAndUpdate({ _id: existingOrder.tableId, restaurantId }, { status: "empty" });

    return payment;
  }

  // =============================================
  // 2. TẠO MÃ QR THANH TOÁN (PayOS)
  // =============================================
  async generatePaymentQR(orderId, restaurantId) {
    const order = await Order.findOne({ _id: orderId, restaurantId });
    if (!order) throw new NotFoundError("Order không tồn tại");

    const unpaidItems = order.items.filter(item => !item.isPaid && item.status !== 'cancelled');
    const remainingAmountValue = unpaidItems.reduce((sum, item) => sum + (item.totalPrice || 0), 0);

    if (remainingAmountValue <= 0) {
      throw new BadRequestError("Đơn hàng đã thanh toán xong.");
    }

    // Tạo orderCode duy nhất (Sử dụng 6 số cuối timestamp + 3 số ngẫu nhiên)
    const newOrderCode = Number(`${String(Date.now()).slice(-7)}${Math.floor(100 + Math.random() * 899)}`);
    order.orderCode = newOrderCode;
    await order.save();

    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3001";
    const redirectPath = (order.orderType === "delivery" || order.orderType === "takeaway")
      ? `/success?orderId=${order._id}`
      : `/table/${order.tableId}/tracking`;

    const body = {
      orderCode: newOrderCode,
      amount: remainingAmountValue,
      description: `BAN ${order.tableName}`,
      items: unpaidItems.map(item => ({
        name: item.name,
        quantity: item.quantity,
        price: item.basePrice
      })),
      returnUrl: `${frontendUrl}${redirectPath}`,
      cancelUrl: `${frontendUrl}${redirectPath}`,
    };

    const payosInstance = await this._getPayOSInstance(restaurantId);
    const paymentLink = await payosInstance.createPaymentLink(body);

    return {
      orderId: order._id,
      checkoutUrl: paymentLink.checkoutUrl,
      qrCode: paymentLink.qrCode,
      paymentContent: body.description,
      orderCode: newOrderCode
    };
  }

  // =============================================
  // 3. XỬ LÝ WEBHOOK TỪ PAYOS (Global Endpoint)
  // =============================================
  async handleWebhook(payload, io) {
    // Bước 1: Tìm đơn hàng dựa trên orderCode TRƯỚC để biết nó thuộc nhà hàng nào
    const orderCode = payload.data?.orderCode;
    if (!orderCode) return false;

    const order = await Order.findOne({ orderCode });
    if (!order) {
      console.error(`[Webhook] Không tìm thấy đơn hàng với mã ${orderCode}`);
      return false;
    }

    const restaurantId = order.restaurantId;

    // Bước 2: Dùng instance PayOS của đúng nhà hàng đó để verify chữ ký
    const payosInstance = await this._getPayOSInstance(restaurantId);
    let verifiedData;
    try {
      verifiedData = payosInstance.verifyPaymentLinkResponse(payload);
    } catch (e) {
      console.error(`[Webhook] Xác thực chữ ký thất bại cho nhà hàng ${restaurantId}:`, e.message);
      return false;
    }

    // Bước 3: Đánh dấu đã thanh toán
    return await this._markOrderAsPaid(order.orderCode, verifiedData.amount, restaurantId, io);
  }

  // =============================================
  // 4. KIỂM TRA TRẠNG THÁI (Manual Verify)
  // =============================================
  async verifyPaymentStatus(orderCode, restaurantId, io) {
    const payosInstance = await this._getPayOSInstance(restaurantId);
    const paymentInfo = await payosInstance.getPaymentLinkInformation(orderCode);

    if (paymentInfo.status === "PAID") {
      const order = await this._markOrderAsPaid(orderCode, paymentInfo.amountPaid, restaurantId, io);
      return { success: true, status: "PAID", order };
    }
    return { success: false, status: paymentInfo.status };
  }

  async verifyPaymentByOrderId(orderId, restaurantId, io) {
    const order = await Order.findOne({ _id: orderId, restaurantId });
    if (!order) throw new NotFoundError("Đơn hàng không tồn tại");

    if (order.paymentStatus === 'paid') {
      return { success: true, status: 'PAID', order, source: 'db' };
    }

    if (!order.orderCode) throw new BadRequestError("Đơn hàng chưa có mã thanh toán");

    return await this.verifyPaymentStatus(order.orderCode, restaurantId, io);
  }

  // =============================================
  // 5. HELPER: ĐÁNH DẤU ĐÃ THANH TOÁN & BẮN SOCKET
  // =============================================
  async _markOrderAsPaid(orderCode, amountPaid, restaurantId, io) {
    const order = await Order.findOne({ orderCode, restaurantId });
    if (!order) return null;

    // Chống trùng lặp: Nếu đã xử lý rồi thì bỏ qua
    if (order.paymentStatus === "paid" && order.status === "completed") {
      return order;
    }

    // Cập nhật trạng thái từng món
    order.items.forEach(item => {
      if (!item.isPaid) {
        item.isPaid = true;
        if (item.status === "awaiting_payment") item.status = "cooking";
      }
    });
    order.paymentStatus = "paid";
    order.markModified("items");

    // Nếu là đơn Kiosk (mang đi/giao hàng) -> Đơn hàng trở thành Active để Bếp thấy
    if (order.orderType !== "dine_in") {
      order.status = "active";
    } else {
      // Đơn tại bàn quét QR thì thanh toán xong là đóng bàn luôn (tùy nghiệp vụ)
      // Ở đây mình giữ logic: Thanh toán xong = Hoàn tất đơn.
      order.status = "completed";
      order.completedAt = new Date();
      order.completedByName = "Hệ thống (PayOS Webhook)";
      await Table.findByIdAndUpdate(order.tableId, { status: "empty" });
    }

    await order.save();

    // Ghi nhận lịch sử giao dịch
    const existingPayment = await Payment.findOne({ orderId: order._id, restaurantId });
    if (!existingPayment) {
      await new Payment({
        orderId: order._id,
        amount: amountPaid,
        method: "Chuyển khoản (PayOS)",
        tableName: order.tableName,
        bankNameSnapshot: "Tự động (PayOS)",
        cashierName: "Hệ thống",
        status: "success",
        restaurantId
      }).save();
    }

    if (io) {
      // Bắn Socket có định danh RestaurantId
      io.emit(`order-paid:${restaurantId}`, { orderId: order._id, paymentStatus: "paid" });
      io.emit(`order-updated:${restaurantId}`, order);
      io.emit(`tables-updated:${restaurantId}`, await Table.find({ restaurantId }));

      // Thông báo cho nhân viên
      await NotificationService.sendNotification(io, {
        restaurantId,
        type: "success",
        title: "💰 Thanh toán thành công",
        message: `Đơn [${order.tableName}] đã nhận ${amountPaid.toLocaleString()}đ qua PayOS.`,
        orderId: order._id,
        target: "staff"
      });
    }

    return order;
  }
}

export default new PaymentService();