import PaymentService from "../services/PaymentService.js";
import OrderService from "../services/OrderService.js";
import { catchAsync } from "../utils/catchAsync.js";
import { BadRequestError, NotFoundError } from "../utils/AppError.js";

export const processPayment = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const payment = await PaymentService.processPayment({ ...req.body, restaurantId }, req.user);
  res.status(201).json(payment);
});

export const getPayments = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const payments = await PaymentService.getPayments(restaurantId);
  res.json(payments);
});

export const mockPayment = catchAsync(async (req, res) => {
  const { orderId } = req.body;
  const restaurantId = req.user.restaurantId;
  if (!orderId) {
    throw new BadRequestError("Vui lòng cung cấp orderId (mã phiên bàn)");
  }

  const order = await OrderService.getOrderById(orderId, restaurantId);
  if (!order) {
    throw new NotFoundError("Session / Bàn này không tồn tại");
  }
  if (order.status === "paid" || order.paymentStatus === "paid") {
    throw new BadRequestError("Hóa đơn này đã được thanh toán rồi!");
  }

  const amount = order.total || 0;
  const methodName = "QR PayOS (Giả lập)";

  const payment = await PaymentService.processPayment(
    {
      orderId,
      amount,
      method: methodName,
      bankAccountId: null,
      restaurantId
    },
    req.user,
  );

  res.status(200).json({
    success: true,
    message: "Giao dịch giả lập thành công! DB đã đóng bàn và ghi nhận tiền.",
    transactionInfo: payment,
    paymentTime: payment.createdAt
  });
});

export const generateQR = catchAsync(async (req, res) => {
  const restaurantId = req.user?.restaurantId || req.query.restaurantId;
  const qrData = await PaymentService.generatePaymentQR(req.params.orderId, restaurantId);
  res.json(qrData);
});

export const receivePayosWebhook = catchAsync(async (req, res) => {
  // Webhook của PayOS là Global. 
  // PaymentService.handleWebhook sẽ tự tìm Order dựa trên orderCode, 
  // từ Order sẽ lấy được restaurantId để load đúng PayOS Instance để Verify.
  try {
    await PaymentService.handleWebhook(req.body, req.io);
    res.status(200).json({ success: true });
  } catch (error) {
    console.error("Lỗi xử lý Webhook PayOS:", error);
    res.status(400).json({ success: false, message: "Webhook Signature Invalid" });
  }
});

export const verifyPayment = catchAsync(async (req, res) => {
  const { orderCode } = req.params;
  const restaurantId = req.user?.restaurantId || req.query.restaurantId;
  const result = await PaymentService.verifyPaymentStatus(orderCode, restaurantId, req.io);
  res.json(result);
});

export const verifyPaymentByOrderId = catchAsync(async (req, res) => {
  const { orderId } = req.params;
  const restaurantId = req.user?.restaurantId || req.query.restaurantId;
  const result = await PaymentService.verifyPaymentByOrderId(orderId, restaurantId, req.io);
  res.json(result);
});
