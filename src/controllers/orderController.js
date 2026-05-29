import OrderService from "../services/OrderService.js";
import PaymentService from "../services/PaymentService.js";
import { NotFoundError } from "../utils/AppError.js";

// Lưu ý: Mọi hàm trong controller này được bọc bởi catchAsync (ở layer router hoặc thủ công)
// Tuy nhiên ở đây chúng ta giả định middleware đã xử lý error handling.

export const getOrders = async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const orders = await OrderService.getOrders(restaurantId);
  res.json(orders);
};

export const calculatePrice = async (req, res) => {
  const { items, restaurantId, ...options } = req.body;
  const result = await OrderService.calculatePrice(items, restaurantId, options);
  res.json(result);
};

export const getOrderById = async (req, res) => {
  const restaurantId = req.user?.restaurantId || req.query.restaurantId;
  const order = await OrderService.getOrderById(req.params.id, restaurantId);
  res.json(order);
};

export const getOrderStatus = async (req, res) => {
  const restaurantId = req.user?.restaurantId || req.query.restaurantId;
  const order = await OrderService.getOrderById(req.params.id, restaurantId);
  res.json({
    _id: order._id,
    tableId: order.tableId,
    tableName: order.tableName,
    total: order.total,
    status: order.status,
    paymentStatus: order.paymentStatus,
    completedAt: order.completedAt,
    items: order.items.map(i => ({
      _id: i._id,
      name: i.name,
      quantity: i.quantity,
      status: i.status
    }))
  });
};

export const getOrdersByTableId = async (req, res) => {
  const restaurantId = req.user?.restaurantId || req.query.restaurantId;
  const orders = await OrderService.getOrdersByTableId(req.params.tableId, restaurantId);
  res.json(orders);
};

export const getActiveSession = async (req, res) => {
  const restaurantId = req.user?.restaurantId || req.query.restaurantId;
  const session = await OrderService.getActiveSession(req.params.tableId, restaurantId);
  if (!session) {
    throw new NotFoundError("No active session found for this table");
  }
  res.json(session);
};

export const createOrder = async (req, res) => {
  const restaurantId = req.body.restaurantId || req.user?.restaurantId;
  const session = await OrderService.createOrder({ ...req.body, restaurantId }, req.io);
  
  if (req.body.paymentMethod === "transfer") {
    try {
      const qrData = await PaymentService.generatePaymentQR(session._id, restaurantId);
      return res.status(201).json({ ...session.toObject(), qrData });
    } catch (qrErr) {
      console.error("QR Generation failed:", qrErr);
    }
  }
  res.status(201).json(session);
};

export const createCounterOrder = async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const session = await OrderService.createCounterOrder({ ...req.body, restaurantId }, req.io);

  if (req.body.paymentMethod === "transfer") {
    try {
      const qrData = await PaymentService.generatePaymentQR(session._id, restaurantId);
      return res.status(201).json({ ...session.toObject(), qrData });
    } catch (qrErr) {
      console.error("QR Generation failed:", qrErr);
    }
  }
  res.status(201).json(session);
};

export const createKioskOrder = async (req, res) => {
  const clientIp = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown";
  const restaurantId = req.body.restaurantId; 

  const session = await OrderService.createKioskOrder({ ...req.body, restaurantId }, clientIp, req.io);

  if (req.body.paymentMethod === "transfer") {
    try {
      const qrData = await PaymentService.generatePaymentQR(session._id, restaurantId);
      return res.status(201).json({ ...session.toObject(), qrData });
    } catch (qrErr) {
      await OrderService.deleteOrder(session._id, restaurantId, req.io);
      throw qrErr;
    }
  }
  res.status(201).json(session);
};

export const checkoutCart = async (req, res) => {
  const restaurantId = req.user?.restaurantId || req.query.restaurantId;
  const session = await OrderService.checkoutCart(req.params.sessionId, restaurantId, req.io);
  res.json({ message: "Cart sent to kitchen successfully", session });
};

export const deleteOrderItem = async (req, res) => {
  const restaurantId = req.user?.restaurantId || req.query.restaurantId;
  const session = await OrderService.deleteOrderItem(
    req.params.sessionId,
    req.params.itemId,
    restaurantId,
    req.io
  );
  res.json(session);
};

export const updateOrderItemQuantity = async (req, res) => {
  const { sessionId, itemId } = req.params;
  const { delta } = req.body;
  const restaurantId = req.user?.restaurantId || req.query.restaurantId;
  const session = await OrderService.updateOrderItemQuantity(sessionId, itemId, delta, restaurantId, req.io);
  res.json(session);
};

export const adminUpdateItemQuantity = async (req, res) => {
  const { sessionId, itemId } = req.params;
  const { delta } = req.body;
  const restaurantId = req.user.restaurantId;
  const session = await OrderService.updateOrderItemQuantity(sessionId, itemId, delta, restaurantId, req.io);
  res.json(session);
};

export const updateItemStatus = async (req, res) => {
  const { sessionId, itemId } = req.params;
  const { status } = req.body;
  const restaurantId = req.user.restaurantId;
  const session = await OrderService.updateItemStatus(
    sessionId,
    itemId,
    status,
    restaurantId,
    req.io,
    req.user,
  );
  res.json(session);
};

export const approveAllItems = async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const session = await OrderService.approveAllItems(req.params.sessionId, restaurantId, req.io, req.user);
  res.json(session);
};

export const updateOrder = async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const session = await OrderService.updateOrder(req.params.id, restaurantId, req.body, req.io);
  res.json(session);
};

export const deleteOrder = async (req, res) => {
  const restaurantId = req.user.restaurantId;
  await OrderService.deleteOrder(req.params.id, restaurantId, req.io);
  res.json({ message: "Session deleted" });
};

export const completeOrder = async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const order = await OrderService.completeOrder(req.params.id, restaurantId, req.io);
  res.json(order);
};

export const getKitchenOrders = async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const orders = await OrderService.getKitchenOrders(restaurantId);
  res.json(orders);
};

export const getHistory = async (req, res) => {
  const { page, limit, start, end } = req.query;
  const restaurantId = req.user.restaurantId;
  const history = await OrderService.getOrderHistory(page, limit, start, end, restaurantId);
  res.json(history);
};

// =============================================
// NGHIỆP VỤ BÀN NÂNG CAO
// =============================================

export const transferTable = async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { newTableId } = req.body;
  const session = await OrderService.transferTable(req.params.sessionId, newTableId, restaurantId, req.io);
  res.json({ message: "Chuyển bàn thành công", session });
};

export const mergeOrders = async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { sourceSessionId, targetSessionId } = req.body;
  const session = await OrderService.mergeOrders(sourceSessionId, targetSessionId, restaurantId, req.io);
  res.json({ message: "Ghép bàn thành công", session });
};

export const splitOrder = async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { splitItems } = req.body; 
  const newSession = await OrderService.splitOrder(req.params.sessionId, splitItems, restaurantId, req.io);
  res.json({ message: "Tách hóa đơn thành công", newSession });
};

// =============================================
// ĐÁNH GIÁ ĐƠN HÀNG
// =============================================
export const reviewOrder = async (req, res) => {
  const restaurantId = req.body.restaurantId || req.query.restaurantId; // Public route, can be passed in body
  const { rating, reviewText } = req.body;
  
  if (!rating || rating < 1 || rating > 5) {
    throw new BadRequestError("Đánh giá sao phải từ 1 đến 5");
  }

  const { Order } = await import("../models/Order.js");
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, restaurantId, status: "completed" },
    { $set: { rating, reviewText } },
    { new: true }
  );

  if (!order) {
    throw new NotFoundError("Không tìm thấy đơn hàng hoặc đơn chưa hoàn tất");
  }

  res.json({ message: "Cảm ơn bạn đã đánh giá", order });
};