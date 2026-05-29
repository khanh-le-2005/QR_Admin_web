import { Order } from "../models/Order.js";
import { Table } from "../models/Table.js";
import { Payment } from "../models/Payment.js";
import { Restaurant } from "../models/Restaurant.js";
import mongoose from "mongoose";
import { MenuItem } from "../models/MenuItem.js";
import { Combo } from "../models/Combo.js";
import crypto from "crypto";
import { NotFoundError, BadRequestError } from "../utils/AppError.js";
import WeeklyMenuService from "./WeeklyMenuService.js";
import NotificationService from "./NotificationService.js";

class OrderService {
  // =============================================
  // HELPER: Tính thuế VAT & phí dịch vụ vào đơn hàng
  // Gọi SAU _applyPromoAndCRM (vì cần biết finalTotal sau giảm giá)
  // =============================================
  async _applyTaxAndFee(order, restaurantId) {
    const restaurant = await Restaurant.findById(restaurantId).select('taxConfig').lean();
    const tax = restaurant?.taxConfig;

    if (!tax || (!tax.vatEnabled && !tax.serviceFeeEnabled)) {
      // Không có thuế/phí → grandTotal = finalTotal
      order.taxRate = 0;
      order.serviceFeeRate = 0;
      order.taxAmount = 0;
      order.serviceFeeAmount = 0;
      order.grandTotal = order.finalTotal || order.total;
      return;
    }

    // Cơ sở tính thuế: sau giảm giá hoặc trước giảm giá tuỳ cấu hình
    const base = tax.applyOnFinalTotal
      ? (order.finalTotal || order.total)    // SAU giảm giá (mặc định)
      : order.total;                          // TRƯỚC giảm giá

    const vatRate = tax.vatEnabled ? (tax.vatRate || 0) : 0;
    const feeRate = tax.serviceFeeEnabled ? (tax.serviceFeeRate || 0) : 0;

    const taxAmount        = Math.round(base * vatRate / 100);
    const serviceFeeAmount = Math.round(base * feeRate / 100);

    // Snapshot tỉ lệ và giá trị thực tế vào đơn (bất biến theo thời gian)
    order.taxRate          = vatRate;
    order.serviceFeeRate   = feeRate;
    order.taxAmount        = taxAmount;
    order.serviceFeeAmount = serviceFeeAmount;
    order.grandTotal       = (order.finalTotal || order.total) + taxAmount + serviceFeeAmount;
  }

  // Helper để tìm bàn theo nhiều tiêu chí (ID, Slug, số bàn) trong phạm vi nhà hàng
  async _findTable(tableId, restaurantId) {
    if (!tableId) return null;
    const filter = { restaurantId };
    
    if (mongoose.Types.ObjectId.isValid(tableId)) {
      const byId = await Table.findOne({ _id: tableId, ...filter });
      if (byId) return byId;
    }
    const bySlug = await Table.findOne({ slug: tableId, ...filter });
    if (bySlug) return bySlug;

    if (/^\d+$/.test(String(tableId))) {
      const byGenSlug = await Table.findOne({ slug: `ban-${tableId}`, ...filter });
      if (byGenSlug) return byGenSlug;
      const byName = await Table.findOne({
        name: new RegExp(`${tableId}$`, "i"),
        ...filter
      });
      if (byName) return byName;
    }
    return null;
  }

  async getOrders(restaurantId) {
    if (!restaurantId) throw new BadRequestError("restaurantId is required");
    return Order.find({ status: "active", restaurantId }).sort({ updatedAt: -1 });
  }

  async getOrderById(id, restaurantId) {
    const filter = { _id: id };
    if (restaurantId) filter.restaurantId = restaurantId;
    const order = await Order.findOne(filter);
    if (!order) throw new NotFoundError("Order not found");
    return order;
  }

  async getOrdersByTableId(tableId, restaurantId) {
    const table = await this._findTable(tableId, restaurantId);
    if (!table) throw new NotFoundError("Table not found");
    return Order.find({ tableId: String(table._id), restaurantId }).sort({ createdAt: -1 });
  }

  async getActiveSession(tableId, restaurantId) {
    const table = await this._findTable(tableId, restaurantId);
    if (!table) throw new NotFoundError("Table not found");
    return Order.findOne({ tableId: String(table._id), status: "active", restaurantId });
  }

  // Helper để áp dụng Khuyến mãi & CRM khi đặt đơn
  async _applyPromoAndCRM(order, data, totalAmount) {
    const restaurantId = order.restaurantId;
    let discountAmount = 0;
    let voucherCodeUsed = null;

    const codeInput = data.voucherCode || data.promoCode;

    // 1. Áp dụng mã giảm giá (Voucher) nếu có
    if (codeInput) {
      const { Voucher } = await import('../models/Voucher.js');
      const voucher = await Voucher.findOneAndUpdate(
        {
          restaurantId,
          code: codeInput.toUpperCase().trim(),
          status: 'active',
          startDate: { $lte: new Date() },
          endDate: { $gte: new Date() },
          $expr: { $lt: ['$usedCount', '$usageLimit'] }
        },
        { $inc: { usedCount: 1 } },
        { new: true }
      );
      if (voucher) {
        voucherCodeUsed = voucher.code;
        if (voucher.discountType === 'fixed') {
          discountAmount = voucher.discountValue;
        } else if (voucher.discountType === 'percentage') {
          discountAmount = Math.round(totalAmount * (voucher.discountValue / 100));
          if (voucher.maxDiscount && discountAmount > voucher.maxDiscount) {
            discountAmount = voucher.maxDiscount;
          }
        }
        if (discountAmount > totalAmount) discountAmount = totalAmount;
      }
    }

    // 2. Dùng điểm tích lũy thành viên (CRM Loyalty) nếu có
    let discountFromPoints = 0;
    let loyaltyPointsRedeemed = 0;
    let customerPhone = null;

    const phoneInput = data.customerPhone || data.memberPhone;
    const redeemPointsInput = data.redeemPoints || data.pointsToRedeem;

    if (phoneInput && redeemPointsInput) {
      const { CustomerProfile } = await import('../models/CustomerProfile.js');
      const customer = await CustomerProfile.findOne({ restaurantId, phone: phoneInput.trim() });
      if (customer) {
        customerPhone = customer.phone;
        // Quy đổi: 1 điểm = 1,000 VNĐ
        const maxRedeemablePoints = Math.min(customer.points, Math.floor((totalAmount - discountAmount) / 1000));
        loyaltyPointsRedeemed = Math.min(Number(redeemPointsInput), maxRedeemablePoints);

        if (loyaltyPointsRedeemed > 0) {
          discountFromPoints = loyaltyPointsRedeemed * 1000;
          customer.points -= loyaltyPointsRedeemed;
          await customer.save();
        }
      }
    }

    // Gán thông tin tài chính & CRM vào Order
    order.voucherCode = voucherCodeUsed || undefined;
    order.customerPhone = customerPhone || undefined;
    order.discountAmount = discountAmount;
    order.loyaltyPointsRedeemed = loyaltyPointsRedeemed;
    order.discountFromPoints = discountFromPoints;
    order.finalTotal = Math.max(0, totalAmount - discountAmount - discountFromPoints);
  }

  // Helper để tự động tính toán lại Khuyến mãi & CRM khi thêm món vào session có sẵn
  async _recalculateOrderPromoAndCRM(session) {
    const restaurantId = session.restaurantId;
    if (session.voucherCode || session.customerPhone) {
      // 1. Trả lại điểm thành viên tạm thời để tính toán dựa trên ví điểm mới nhất
      if (session.customerPhone && session.loyaltyPointsRedeemed > 0) {
        const { CustomerProfile } = await import('../models/CustomerProfile.js');
        await CustomerProfile.updateOne(
          { restaurantId, phone: session.customerPhone },
          { $inc: { points: session.loyaltyPointsRedeemed } }
        );
      }

      const voucherCode = session.voucherCode;
      const customerPhone = session.customerPhone;
      const redeemPoints = session.loyaltyPointsRedeemed;

      let discountAmount = 0;
      if (voucherCode) {
        const { Voucher } = await import('../models/Voucher.js');
        const voucher = await Voucher.findOne({ restaurantId, code: voucherCode });
        if (voucher) {
          if (voucher.discountType === 'fixed') {
            discountAmount = voucher.discountValue;
          } else if (voucher.discountType === 'percentage') {
            discountAmount = Math.round(session.total * (voucher.discountValue / 100));
            if (voucher.maxDiscount && discountAmount > voucher.maxDiscount) {
              discountAmount = voucher.maxDiscount;
            }
          }
          if (discountAmount > session.total) discountAmount = session.total;
        }
      }

      let discountFromPoints = 0;
      let finalRedeemed = 0;
      if (customerPhone && redeemPoints > 0) {
        const { CustomerProfile } = await import('../models/CustomerProfile.js');
        const customer = await CustomerProfile.findOne({ restaurantId, phone: customerPhone });
        if (customer) {
          const maxPoints = Math.min(customer.points, Math.floor((session.total - discountAmount) / 1000));
          finalRedeemed = Math.min(redeemPoints, maxPoints);
          if (finalRedeemed > 0) {
            discountFromPoints = finalRedeemed * 1000;
            customer.points -= finalRedeemed;
            await customer.save();
          }
        }
      }

      session.discountAmount = discountAmount;
      session.loyaltyPointsRedeemed = finalRedeemed;
      session.discountFromPoints = discountFromPoints;
    }

    session.finalTotal = Math.max(0, session.total - (session.discountAmount || 0) - (session.discountFromPoints || 0));
  }

  // API TÍNH GIÁ NHANH (Dùng cho Frontend hiển thị tổng tiền trước khi đặt)
  async calculatePrice(items, restaurantId, options = {}) {
    if (!restaurantId) throw new BadRequestError("restaurantId is required");
    if (!items || items.length === 0) return { total: 0, items: [], discountAmount: 0, discountFromPoints: 0, finalTotal: 0 };

    const codeInput = options.voucherCode || options.promoCode;
    const phoneInput = options.customerPhone || options.memberPhone;
    const redeemPointsInput = options.redeemPoints || options.pointsToRedeem;

    let total = 0;
    const itemResults = await Promise.all(items.map(async (item) => {
      const menuItemId = String(item.id || item.menuItemId || item._id);
      let dbItem = await MenuItem.findOne({ _id: menuItemId, restaurantId }) 
                || await Combo.findOne({ _id: menuItemId, restaurantId });

      if (!dbItem) throw new NotFoundError(`Món ID ${menuItemId} không tồn tại`);

      let price = Number(dbItem.price);
      if (item.selectedOption?.priceExtra) price += Number(item.selectedOption.priceExtra);
      if (item.selectedAddons?.length > 0) {
        item.selectedAddons.forEach(a => { if (a.priceExtra) price += Number(a.priceExtra); });
      }

      const quantity = Number(item.quantity || 1);
      const subTotal = price * quantity;
      total += subTotal;

      return {
        ...item,
        name: dbItem.name,
        price,
        subTotal
      };
    }));

    let discountAmount = 0;
    if (codeInput) {
      const { Voucher } = await import('../models/Voucher.js');
      const voucher = await Voucher.findOne({
        restaurantId,
        code: codeInput.toUpperCase().trim(),
        status: 'active',
        startDate: { $lte: new Date() },
        endDate: { $gte: new Date() }
      });
      if (voucher && voucher.usedCount < voucher.usageLimit && total >= voucher.minOrderValue) {
        if (voucher.discountType === 'fixed') {
          discountAmount = voucher.discountValue;
        } else if (voucher.discountType === 'percentage') {
          discountAmount = Math.round(total * (voucher.discountValue / 100));
          if (voucher.maxDiscount && discountAmount > voucher.maxDiscount) {
            discountAmount = voucher.maxDiscount;
          }
        }
        if (discountAmount > total) discountAmount = total;
      }
    }

    let discountFromPoints = 0;
    if (phoneInput && redeemPointsInput) {
      const { CustomerProfile } = await import('../models/CustomerProfile.js');
      const customer = await CustomerProfile.findOne({ restaurantId, phone: phoneInput.trim() });
      if (customer) {
        const maxRedeemablePoints = Math.min(customer.points, Math.floor((total - discountAmount) / 1000));
        const actualRedeemPoints = Math.min(Number(redeemPointsInput), maxRedeemablePoints);
        if (actualRedeemPoints > 0) {
          discountFromPoints = actualRedeemPoints * 1000;
        }
      }
    }

    // Tính thuế & phí dịch vụ cho calculatePrice (preview)
    const restaurant = await Restaurant.findById(restaurantId).select('taxConfig').lean();
    const tax = restaurant?.taxConfig;
    let taxAmount = 0;
    let serviceFeeAmount = 0;
    let taxRate = 0;
    let serviceFeeRate = 0;
    let grandTotal = Math.max(0, total - discountAmount - discountFromPoints);

    if (tax?.vatEnabled || tax?.serviceFeeEnabled) {
      const base = tax.applyOnFinalTotal ? grandTotal : total;
      taxRate        = tax.vatEnabled ? (tax.vatRate || 0) : 0;
      serviceFeeRate = tax.serviceFeeEnabled ? (tax.serviceFeeRate || 0) : 0;
      taxAmount        = Math.round(base * taxRate / 100);
      serviceFeeAmount = Math.round(base * serviceFeeRate / 100);
      grandTotal       = grandTotal + taxAmount + serviceFeeAmount;
    }

    return { 
      total, 
      items: itemResults,
      discountAmount,
      discountFromPoints,
      finalTotal: Math.max(0, total - discountAmount - discountFromPoints),
      taxRate,
      serviceFeeRate,
      taxAmount,
      serviceFeeAmount,
      grandTotal
    };
  }

  // =============================================
  // LUỒNG CHÍNH: KHÁCH QUÉT QR TẠI BÀN (Customer App)
  // =============================================
  async createOrder(data, io) {
    const restaurantId = data.restaurantId;
    if (!restaurantId) throw new BadRequestError("restaurantId is required");

    if (!data.tableId) throw new BadRequestError("Table ID is required");
    if (!data.items || data.items.length === 0) throw new BadRequestError("Cart is empty");

    const table = await this._findTable(data.tableId, restaurantId);
    if (!table) throw new NotFoundError("Table not found");

    const activeMenu = await WeeklyMenuService.getActiveWeeklyMenu(restaurantId);
    const allowedIds = activeMenu ? activeMenu.menuItems.map(m => String(m._id || m)) : null;

    let newItemsTotal = 0;
    const newItems = await Promise.all(data.items.map(async (item) => {
      const menuItemId = String(item.id || item.menuItemId || item._id);
      let dbItem = await MenuItem.findOne({ _id: menuItemId, restaurantId });
      let isCombo = false;
      
      if (!dbItem) {
        dbItem = await Combo.findOne({ _id: menuItemId, restaurantId });
        if (dbItem) isCombo = true;
      }
      if (!dbItem) throw new NotFoundError(`Món ID ${menuItemId} không tồn tại`);
      if (allowedIds && !allowedIds.includes(menuItemId)) {
        throw new BadRequestError(`Món '${dbItem.name}' chưa được xuất bán tuần này!`);
      }

      let itemPrice = Number(dbItem.price);
      if (item.selectedOption?.priceExtra) itemPrice += Number(item.selectedOption.priceExtra);
      if (item.selectedAddons?.length > 0) {
        item.selectedAddons.forEach(a => { if (a.priceExtra) itemPrice += Number(a.priceExtra); });
      }
      
      const quantity = Number(item.quantity || 1);
      const totalPrice = itemPrice * quantity;
      newItemsTotal += totalPrice;

      return {
        ...item,
        name: dbItem.name,
        menuItemId,
        isCombo,
        basePrice: Number(dbItem.price),
        totalPrice,
        status: "in_cart",
        isPaid: false,
        deviceId: item.deviceId,
        deviceName: item.deviceName,
      };
    }));

    let session = await Order.findOne({ tableId: String(table._id), status: "active", restaurantId });
    let isNewSession = false;

    if (session) {
      session = await Order.findByIdAndUpdate(
        session._id,
        { 
          $push: { items: { $each: newItems } },
          $set: { paymentStatus: "unpaid" } 
        },
        { returnDocument: 'after' },
      );
      session.total += newItemsTotal;
      await this._recalculateOrderPromoAndCRM(session);
      await this._applyTaxAndFee(session, restaurantId);
      await session.save();
    } else {
      isNewSession = true;
      const sessionToken = crypto.randomBytes(16).toString("hex");
      session = new Order({
        tableId: String(table._id),
        tableName: table.name,
        sessionToken,
        items: newItems,
        total: newItemsTotal,
        status: "active",
        restaurantId
      });
      await this._applyPromoAndCRM(session, data, newItemsTotal);
      await this._applyTaxAndFee(session, restaurantId);
      await session.save();
      await Table.findByIdAndUpdate(table._id, { status: "occupied" });
    }

    if (io) {
      const eventName = isNewSession ? `new-order:${restaurantId}` : `order-updated:${restaurantId}`;
      io.emit(eventName, session);
      io.emit(`tables-updated:${restaurantId}`, await Table.find({ restaurantId }));
    }
    return session;
  }

  // =============================================
  // LUỒNG CHÍNH: NHÂN VIÊN ĐẶT TẠI QUẦY (POS/Staff App)
  // =============================================
  async createCounterOrder(data, io) {
    const restaurantId = data.restaurantId;
    if (!restaurantId) throw new BadRequestError("restaurantId is required");
    if (!data.items || data.items.length === 0) throw new BadRequestError("Order is empty");

    let tableIdStr;
    if (data.tableId) {
      const table = await this._findTable(data.tableId, restaurantId);
      if (!table) throw new NotFoundError("Table not found");
      tableIdStr = String(table._id);
      await Table.findByIdAndUpdate(table._id, { status: "occupied" });
    } else {
      // Bàn ảo cho mang về
      const tableName = data.tableName || `Mang đi - ${new Date().getHours()}h${new Date().getMinutes()}`;
      const slug = crypto.randomBytes(4).toString("hex");
      const table = await new Table({ name: tableName, status: "occupied", slug, isVirtual: true, restaurantId }).save();
      tableIdStr = String(table._id);
    }

    const activeMenu = await WeeklyMenuService.getActiveWeeklyMenu(restaurantId);
    const allowedIds = activeMenu ? activeMenu.menuItems.map(m => String(m._id || m)) : null;

    let newItemsTotal = 0;
    const newItems = await Promise.all(data.items.map(async (item) => {
      const menuItemId = String(item.id || item.menuItemId || item._id);
      let dbItem = await MenuItem.findOne({ _id: menuItemId, restaurantId });
      let isCombo = false;
      if (!dbItem) {
        dbItem = await Combo.findOne({ _id: menuItemId, restaurantId });
        if (dbItem) isCombo = true;
      }
      if (!dbItem) throw new NotFoundError(`Món ID ${menuItemId} không tồn tại`);

      let itemPrice = Number(dbItem.price);
      if (item.selectedOption?.priceExtra) itemPrice += Number(item.selectedOption.priceExtra);
      if (item.selectedAddons?.length > 0) {
        item.selectedAddons.forEach(a => { if (a.priceExtra) itemPrice += Number(a.priceExtra); });
      }
      
      const quantity = Number(item.quantity || 1);
      const totalPrice = itemPrice * quantity;
      newItemsTotal += totalPrice;

      return {
        ...item,
        name: dbItem.name,
        menuItemId,
        isCombo,
        basePrice: Number(dbItem.price),
        totalPrice,
        status: "pending_approval", // Nhân viên đặt thì bỏ qua giỏ hàng, chờ bếp duyệt
        isPaid: false,
      };
    }));

    let session = await Order.findOne({ tableId: tableIdStr, status: "active", restaurantId });
    let isNewSession = false;

    if (session) {
      session = await Order.findByIdAndUpdate(
        session._id,
        { $push: { items: { $each: newItems } } },
        { returnDocument: 'after' },
      );
      session.total += newItemsTotal;
      if (session.paymentStatus === "paid") session.paymentStatus = "unpaid";
      await this._recalculateOrderPromoAndCRM(session);
      await session.save();
    } else {
      isNewSession = true;
      const sessionToken = crypto.randomBytes(16).toString("hex");
      session = new Order({
        tableId: tableIdStr,
        tableName: data.tableName || "Tại bàn",
        sessionToken,
        items: newItems,
        total: newItemsTotal,
        status: "active",
        restaurantId
      });
      await this._applyPromoAndCRM(session, data, newItemsTotal);
      await this._applyTaxAndFee(session, restaurantId);
      await session.save();
    }

    if (io) {
      const eventName = isNewSession ? `new-order:${restaurantId}` : `order-updated:${restaurantId}`;
      io.emit(eventName, session);
      io.emit(`tables-updated:${restaurantId}`, await Table.find({ restaurantId }));
    }
    return session;
  }

  // =============================================
  // LUỒNG CHÍNH: KHÁCH TỰ ĐẶT TẠI KIOSK (Public Kiosk)
  // =============================================
  async createKioskOrder(data, clientIp, io) {
    const restaurantId = data.restaurantId;
    if (!restaurantId) throw new BadRequestError("restaurantId is required");

    const { orderType = "dine_in", paymentMethod = "cash", customerInfo = {}, items } = data;

    if (!items || items.length === 0) throw new BadRequestError("Đơn hàng rỗng");
    if (!customerInfo.name?.trim()) throw new BadRequestError("Vui lòng nhập Tên khách hàng");

    const slug = crypto.randomBytes(4).toString("hex");
    const table = await new Table({ 
      name: orderType === "delivery" ? `Giao hàng - ${customerInfo.phone}` : `Mang về - ${customerInfo.phone}`, 
      status: "occupied", 
      slug, 
      isVirtual: true,
      restaurantId 
    }).save();

    const itemStatus = paymentMethod === "transfer" ? "awaiting_payment" : "pending_approval";
    let total = 0;
    const newItems = await Promise.all(items.map(async (item) => {
      const menuItemId = String(item.id || item.menuItemId || item._id);
      const dbItem = await MenuItem.findOne({ _id: menuItemId, restaurantId }) || await Combo.findOne({ _id: menuItemId, restaurantId });
      if (!dbItem) throw new NotFoundError(`Món ID ${menuItemId} không tồn tại`);

      let itemPrice = Number(dbItem.price);
      if (item.selectedOption?.priceExtra) itemPrice += Number(item.selectedOption.priceExtra);
      if (item.selectedAddons?.length > 0) {
        item.selectedAddons.forEach(a => { if (a.priceExtra) itemPrice += Number(a.priceExtra); });
      }
      const totalPrice = itemPrice * Number(item.quantity || 1);
      total += totalPrice;

      return {
        ...item,
        name: dbItem.name,
        menuItemId,
        totalPrice,
        status: itemStatus,
        isPaid: false,
      };
    }));

    const session = new Order({
      tableId: String(table._id),
      tableName: table.name,
      sessionToken: crypto.randomBytes(16).toString("hex"),
      items: newItems,
      total,
      status: "active",
      paymentMethod,
      orderType,
      customerInfo,
      clientIp: clientIp || null,
      restaurantId
    });
    await this._applyPromoAndCRM(session, data, total);
    await this._applyTaxAndFee(session, restaurantId);
    await session.save();

    if (io) {
      if (paymentMethod === "cash") io.emit(`new-order:${restaurantId}`, session);
      io.emit(`order-updated:${restaurantId}`, session);
      io.emit(`tables-updated:${restaurantId}`, await Table.find({ restaurantId }));
    }
    return session;
  }

  // Chốt giỏ hàng (Khách gửi yêu cầu làm món)
  async checkoutCart(sessionId, restaurantId, io) {
    const session = await Order.findOneAndUpdate(
      { _id: sessionId, restaurantId, "items.status": "in_cart" },
      { $set: { "items.$[elem].status": "pending_approval" } },
      { arrayFilters: [{ "elem.status": "in_cart" }], returnDocument: 'after' },
    );
    if (!session) throw new NotFoundError("Session not found or Cart is empty");

    if (io) {
      io.emit(`order-updated:${restaurantId}`, session);
      await NotificationService.sendNotification(io, {
        restaurantId,
        type: "info",
        title: "Yêu cầu đặt món",
        message: `Bàn [${session.tableName}] vừa gửi yêu cầu duyệt món.`,
        orderId: session._id,
        target: "staff"
      });
    }
    return session;
  }

  async deleteOrderItem(sessionId, itemId, restaurantId, io) {
    const session = await Order.findOne({ _id: sessionId, restaurantId });
    if (!session) throw new NotFoundError("Session not found");

    const itemIndex = session.items.findIndex(i => i._id.toString() === itemId);
    if (itemIndex === -1) throw new NotFoundError("Item not found");

    if (session.items[itemIndex].status !== "in_cart") {
      throw new BadRequestError("Chỉ có thể xóa món đang trong giỏ hàng");
    }

    session.total -= session.items[itemIndex].totalPrice;
    session.items.splice(itemIndex, 1);
    await session.save();
    
    if (io) io.emit(`order-updated:${restaurantId}`, session);
    return session;
  }

  async updateOrderItemQuantity(sessionId, itemId, delta, restaurantId, io) {
    const session = await Order.findOne({ _id: sessionId, restaurantId });
    if (!session) throw new NotFoundError("Session not found");

    const item = session.items.id(itemId);
    if (!item) throw new NotFoundError("Item not found");

    if (item.status !== "in_cart" && item.status !== "pending_approval") {
      throw new BadRequestError("Món đang thực hiện không thể đổi số lượng");
    }

    const pricePerUnit = item.totalPrice / (item.quantity || 1);
    const newQuantity = (item.quantity || 1) + Number(delta);

    if (newQuantity <= 0) {
      session.total -= item.totalPrice;
      session.items.pull(itemId);
    } else {
      const newTotalPrice = pricePerUnit * newQuantity;
      session.total = session.total - item.totalPrice + newTotalPrice;
      item.quantity = newQuantity;
      item.totalPrice = newTotalPrice;
    }

    await session.save();
    if (io) io.emit(`order-updated:${restaurantId}`, session);
    return session;
  }

  async updateItemStatus(sessionId, itemId, status, restaurantId, io, user = null) {
    const session = await Order.findOne({ _id: sessionId, restaurantId, "items._id": itemId });
    if (!session) throw new NotFoundError("Session or Item not found");

    const item = session.items.id(itemId);
    const oldStatus = item.status;

    if (status === 'cancelled' && oldStatus !== 'cancelled') session.total -= item.totalPrice;
    else if (status !== 'cancelled' && oldStatus === 'cancelled') session.total += item.totalPrice;

    item.status = status;
    if (user) {
      item.actionBy = user.id;
      item.actionByName = user.name;
      item.actionAt = new Date();
    }
    await session.save();

    if (io) {
      io.emit(`order-updated:${restaurantId}`, session);
      if (status === "cooking") {
        await NotificationService.sendNotification(io, {
          restaurantId,
          type: "warning",
          title: "Món đã duyệt",
          message: `Món [${item.name}] - [${session.tableName}] vừa được duyệt.`,
          orderId: session._id,
          target: "kitchen"
        });
      }
    }
    return session;
  }

  async approveAllItems(sessionId, restaurantId, io, user = null) {
    const session = await Order.findOne({ _id: sessionId, restaurantId });
    if (!session) throw new NotFoundError("Session not found");

    let approvedCount = 0;
    session.items.forEach((item) => {
      if (item.status === "pending_approval") {
        item.status = "cooking";
        if (user) {
          item.actionBy = user.id;
          item.actionByName = user.name;
          item.actionAt = new Date();
        }
        approvedCount++;
      }
    });

    if (approvedCount > 0) {
      await session.save();
      if (io) {
        io.emit(`order-updated:${restaurantId}`, session);
        await NotificationService.sendNotification(io, {
          restaurantId,
          type: "warning",
          title: "Bill mới cần làm",
          message: `Bàn [${session.tableName}] vừa được duyệt ${approvedCount} món.`,
          orderId: session._id,
          target: "kitchen"
        });
      }
    }
    return session;
  }

  async updateOrder(id, restaurantId, data, io) {
    if (data.status === "completed" && !data.completedAt) data.completedAt = new Date();

    const session = await Order.findOneAndUpdate({ _id: id, restaurantId }, data, { returnDocument: 'after' });
    if (!session) throw new NotFoundError("Session not found");

    if (session.status === "completed" || session.status === "cancelled") {
      await Table.findByIdAndUpdate(session.tableId, { status: "empty" });
      if (io) io.emit(`tables-updated:${restaurantId}`, await Table.find({ restaurantId }));
    }

    // Hoàn trả điểm & lượt dùng khuyến mãi khi đơn hàng bị hủy
    if (data.status === "cancelled") {
      if (session.customerPhone && session.loyaltyPointsRedeemed > 0) {
        const { CustomerProfile } = await import('../models/CustomerProfile.js');
        await CustomerProfile.updateOne(
          { restaurantId, phone: session.customerPhone },
          { $inc: { points: session.loyaltyPointsRedeemed } }
        );
        
        const { LoyaltyTransaction } = await import('../models/LoyaltyTransaction.js');
        const customer = await CustomerProfile.findOne({ restaurantId, phone: session.customerPhone });
        if (customer) {
          const refundTx = new LoyaltyTransaction({
            restaurantId,
            customerId: customer._id,
            orderId: session._id,
            type: 'earn',
            points: session.loyaltyPointsRedeemed,
            notes: `Hoan diem do don hang #${session.orderCode || session._id.toString().slice(-8)} bi huy`
          });
          await refundTx.save();
        }
      }

      if (session.voucherCode) {
        const { Voucher } = await import('../models/Voucher.js');
        await Voucher.updateOne(
          { restaurantId, code: session.voucherCode },
          { $inc: { usedCount: -1 } }
        );
      }
    }

    if (io) io.emit(`order-updated:${restaurantId}`, session);
    return session;
  }

  async completeOrder(orderId, restaurantId, io) {
    const order = await Order.findOne({ _id: orderId, restaurantId });
    if (!order) throw new NotFoundError("Order not found");

    order.status = "completed";
    order.paymentStatus = "paid";
    order.items.forEach(item => { item.isPaid = true; });
    order.completedAt = new Date();

    // CRM: Tích lũy điểm khi hoàn tất thanh toán thành công
    if (order.customerPhone) {
      const { CustomerProfile } = await import('../models/CustomerProfile.js');
      const { LoyaltyTransaction } = await import('../models/LoyaltyTransaction.js');

      const customer = await CustomerProfile.findOne({ restaurantId, phone: order.customerPhone });
      if (customer) {
        const finalVal = order.finalTotal || (order.total - order.discountAmount - order.discountFromPoints);
        // Tích điểm: 1 điểm cho mỗi 10,000đ thanh toán
        const pointsEarned = Math.floor(finalVal / 10000);

        if (pointsEarned > 0) {
          customer.points += pointsEarned;
          order.loyaltyPointsEarned = pointsEarned;

          const earnTx = new LoyaltyTransaction({
            restaurantId,
            customerId: customer._id,
            orderId: order._id,
            type: 'earn',
            points: pointsEarned,
            notes: `Tich luy tu don hang #${order.orderCode || order._id.toString().slice(-8)}`
          });
          await earnTx.save();
        }

        // Tăng tổng chi tiêu tích lũy & cập nhật tier
        customer.totalSpent += finalVal;
        if (customer.totalSpent >= 50000000) customer.tier = 'diamond';
        else if (customer.totalSpent >= 15000000) customer.tier = 'gold';
        else if (customer.totalSpent >= 5000000) customer.tier = 'silver';

        await customer.save();

        // Ghi nhận nhật ký tiêu điểm
        if (order.loyaltyPointsRedeemed > 0) {
          const redeemTx = new LoyaltyTransaction({
            restaurantId,
            customerId: customer._id,
            orderId: order._id,
            type: 'redeem',
            points: order.loyaltyPointsRedeemed,
            notes: `Thanh toan bang diem cho don hang #${order.orderCode || order._id.toString().slice(-8)}`
          });
          await redeemTx.save();
        }
      }
    }

    await order.save();
    await Table.findByIdAndUpdate(order.tableId, { status: "empty" });

    if (io) {
      io.emit(`tables-updated:${restaurantId}`, await Table.find({ restaurantId }));
      io.emit(`order-updated:${restaurantId}`, order);
    }
    return order;
  }

  async deleteOrder(id, restaurantId, io) {
    const session = await Order.findOneAndDelete({ _id: id, restaurantId });
    if (!session) throw new NotFoundError("Session not found");

    await Table.findByIdAndUpdate(session.tableId, { status: "empty" });
    if (io) io.emit(`tables-updated:${restaurantId}`, await Table.find({ restaurantId }));

    return true;
  }

  async getKitchenOrders(restaurantId) {
    if (!restaurantId) throw new BadRequestError("restaurantId is required");
    return Order.find({
      status: "active",
      restaurantId,
      "items.status": { $in: ["pending_approval", "cooking", "served"] },
    });
  }

  async getOrderHistory(page = 1, limit = 20, startDate, endDate, restaurantId) {
    if (!restaurantId) throw new BadRequestError("restaurantId is required");
    const query = { status: { $in: ["completed", "cancelled"] }, restaurantId };

    if (startDate && endDate) {
      query.completedAt = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }

    const total = await Order.countDocuments(query);
    const orders = await Order.find(query)
      .sort({ completedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return { orders, total, page, totalPages: Math.ceil(total / limit) };
  }

  // =============================================
  // NGHIỆP VỤ BÀN NÂNG CAO
  // =============================================
  
  async transferTable(sessionId, newTableId, restaurantId, io) {
    const session = await Order.findOne({ _id: sessionId, restaurantId });
    if (!session) throw new NotFoundError("Session not found");
    if (session.status !== "active") throw new BadRequestError("Chỉ có thể chuyển bàn cho đơn hàng đang hoạt động");

    const newTable = await this._findTable(newTableId, restaurantId);
    if (!newTable) throw new NotFoundError("Không tìm thấy bàn đích");
    if (newTable.status === "occupied" && String(newTable._id) !== session.tableId) {
      throw new BadRequestError(`Bàn ${newTable.name} đang có khách, không thể chuyển sang`);
    }

    const oldTableId = session.tableId;

    // Cập nhật thông tin bàn cho session
    session.tableId = String(newTable._id);
    session.tableName = newTable.name;
    await session.save();

    // Cập nhật trạng thái 2 bàn
    if (oldTableId !== session.tableId) {
      await Table.findByIdAndUpdate(oldTableId, { status: "empty" });
      await Table.findByIdAndUpdate(newTable._id, { status: "occupied" });
    }

    if (io) {
      io.emit(`tables-updated:${restaurantId}`, await Table.find({ restaurantId }));
      io.emit(`order-updated:${restaurantId}`, session);
    }
    return session;
  }

  async mergeOrders(sourceSessionId, targetSessionId, restaurantId, io) {
    if (sourceSessionId === targetSessionId) throw new BadRequestError("Không thể ghép cùng một bàn");

    const sourceSession = await Order.findOne({ _id: sourceSessionId, restaurantId, status: "active" });
    const targetSession = await Order.findOne({ _id: targetSessionId, restaurantId, status: "active" });

    if (!sourceSession) throw new NotFoundError("Không tìm thấy đơn gốc");
    if (!targetSession) throw new NotFoundError("Không tìm thấy đơn đích");

    // Gộp items
    targetSession.items.push(...sourceSession.items);
    targetSession.total += sourceSession.total;
    
    // Tính lại khuyến mãi và thuế
    await this._recalculateOrderPromoAndCRM(targetSession);
    await this._applyTaxAndFee(targetSession, restaurantId);
    
    await targetSession.save();

    const oldTableId = sourceSession.tableId;
    
    // Hủy session cũ
    sourceSession.status = "cancelled";
    await sourceSession.save();

    // Giải phóng bàn cũ
    await Table.findByIdAndUpdate(oldTableId, { status: "empty" });

    if (io) {
      io.emit(`tables-updated:${restaurantId}`, await Table.find({ restaurantId }));
      io.emit(`order-updated:${restaurantId}`, targetSession);
    }
    return targetSession;
  }

  async splitOrder(sessionId, splitItems, restaurantId, io) {
    // splitItems: [{ itemId: "...", quantity: 2 }]
    const session = await Order.findOne({ _id: sessionId, restaurantId, status: "active" });
    if (!session) throw new NotFoundError("Session not found");

    if (!splitItems || !Array.isArray(splitItems) || splitItems.length === 0) {
      throw new BadRequestError("Danh sách món cần tách không hợp lệ");
    }

    const itemsToMove = [];
    let splitTotal = 0;

    for (const splitReq of splitItems) {
      const itemIndex = session.items.findIndex(i => String(i._id) === String(splitReq.itemId));
      if (itemIndex === -1) throw new NotFoundError(`Không tìm thấy món ${splitReq.itemId} trong đơn`);
      
      const item = session.items[itemIndex];
      const moveQty = Number(splitReq.quantity);
      if (moveQty <= 0 || moveQty > item.quantity) {
        throw new BadRequestError(`Số lượng tách món ${item.name} không hợp lệ`);
      }

      const pricePerUnit = item.totalPrice / item.quantity;
      const movePrice = pricePerUnit * moveQty;

      // Copy thông tin item để sang đơn mới
      const newItem = item.toObject();
      delete newItem._id; // mongoose auto gen new id
      newItem.quantity = moveQty;
      newItem.totalPrice = movePrice;
      itemsToMove.push(newItem);

      splitTotal += movePrice;

      // Giảm quantity ở đơn cũ
      if (moveQty === item.quantity) {
        session.items.splice(itemIndex, 1);
      } else {
        item.quantity -= moveQty;
        item.totalPrice -= movePrice;
      }
      session.total -= movePrice;
    }

    if (session.items.length === 0) {
      throw new BadRequestError("Không thể tách toàn bộ món. Vui lòng sử dụng tính năng Chuyển bàn.");
    }

    // Tạo bàn ảo cho phần tách
    const slug = crypto.randomBytes(4).toString("hex");
    const splitTable = await new Table({ 
      name: `Tách từ - ${session.tableName}`, 
      status: "occupied", 
      slug, 
      isVirtual: true,
      restaurantId 
    }).save();

    // Tạo Order mới cho phần tách
    const splitSession = new Order({
      tableId: String(splitTable._id),
      tableName: splitTable.name,
      sessionToken: crypto.randomBytes(16).toString("hex"),
      items: itemsToMove,
      total: splitTotal,
      status: "active",
      restaurantId,
      // Có thể copy customerPhone nếu cần thiết, ở đây tạm để trống cho đơn mới
    });

    // Tính lại cho 2 đơn
    await this._recalculateOrderPromoAndCRM(session);
    await this._applyTaxAndFee(session, restaurantId);
    await session.save();

    await this._applyPromoAndCRM(splitSession, {}, splitTotal);
    await this._applyTaxAndFee(splitSession, restaurantId);
    await splitSession.save();

    if (io) {
      io.emit(`tables-updated:${restaurantId}`, await Table.find({ restaurantId }));
      io.emit(`order-updated:${restaurantId}`, session);
      io.emit(`new-order:${restaurantId}`, splitSession);
    }
    return splitSession;
  }
}

export default new OrderService();
