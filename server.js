import express from "express";
import "express-async-errors";
import morgan from "morgan";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import { jwtAuthenticationFilter } from "./src/security/SecurityMiddleware.js";

// MongoDB
import { connectDB } from "./src/config/db.js";
import { MenuItem } from "./src/models/MenuItem.js";
import { Table } from "./src/models/Table.js";
import { Order } from "./src/models/Order.js";
import { Payment } from "./src/models/Payment.js";
import { seedInitialData } from "./src/config/setup.js";

// Routes
import menuRoutes from "./src/routes/menuRoutes.js";
import tableRoutes from "./src/routes/tableRoutes.js";
import orderRoutes from "./src/routes/orderRoutes.js";
import paymentRoutes from "./src/routes/paymentRoutes.js";
import statsRoutes from "./src/routes/statsRoutes.js";
import authRoutes from "./src/routes/authRoutes.js";
import comboRoutes from "./src/routes/ComboRoutes.js";
import imageRoutes from "./src/routes/imageRoutes.js";

import categoryRoutes from "./src/routes/categoryRoutes.js";
import weeklyMenuRoutes from "./src/routes/weeklyMenuRoutes.js";
import userRoutes from "./src/routes/userRoutes.js";
import cartRoutes from "./src/routes/cartRoutes.js";
import inventoryRoutes from "./src/routes/inventoryRoutes.js";
import staffRoutes from "./src/routes/staffRoutes.js";
import reviewRoutes from "./src/routes/reviewRoutes.js";
import superAdminRoutes from "./src/routes/superAdminRoutes.js";
import ingredientCategoryRoutes from "./src/routes/ingredientCategoryRoutes.js";
import voucherRoutes from "./src/routes/voucherRoutes.js";
import customerRoutes from "./src/routes/customerRoutes.js";
import printerRoutes from "./src/routes/printerRoutes.js";
import supportTicketRoutes from "./src/routes/supportTicketRoutes.js";
import auditLogRoutes from "./src/routes/auditLogRoutes.js";
import notificationRoutes from "./src/routes/notificationRoutes.js";
import { startAutoCleanup } from "./src/jobs/autoCleanup.js";
import { startSubscriptionCleanup } from "./src/jobs/subscriptionCleanup.js";
async function startServer() {
  // Connect to MongoDB
  await connectDB();

  // Seed initial data (Tables + Users) — handled by setup.js
  await seedInitialData();

  // Migrate old virtual tables
  try {
    const migrationResult = await Table.updateMany(
      {
        $and: [
          { isVirtual: { $ne: true } },
          { name: { $regex: /^(mang về|giao hàng|mang đi|tại quầy)/i } }
        ]
      },
      { $set: { isVirtual: true } }
    );
    if (migrationResult.modifiedCount > 0) {
      console.log(`[Migration] Đã cập nhật ${migrationResult.modifiedCount} bàn ảo cũ (isVirtual: true)`);
    }
  } catch (err) {
    console.error(`[Migration Error] Lỗi dọn rác DB:`, err);
  }

  // Drop old global unique index on categories slug
  try {
    await mongoose.connection.db.collection('categories').dropIndex('slug_1');
    console.log('[Migration] Dropped old global unique index slug_1 on categories');
  } catch (err) {
    // Index might not exist, ignore
  }

  const app = express();
  app.set("trust proxy", 1);
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://150.95.115.212:3001",
      ],
      credentials: true,
    },
  });

  const PORT = process.env.PORT || 3001;

  // Professional CORS Configuration
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const allowedOrigins = [
          "http://localhost:3000",
          "http://localhost:3001",
          "http://150.95.115.212:3001",
          "http://127.0.0.1:5500",
        ];
        if (
          origin.startsWith("http://localhost:") ||
          origin.startsWith("http://127.0.0.1:") ||
          allowedOrigins.includes(origin) ||
          origin.endsWith(".ngrok-free.dev") ||
          origin.endsWith(".ngrok-free.app")
        ) {
          callback(null, true);
        } else {
          callback(new Error("Not allowed by CORS"));
        }
      },
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
      allowedHeaders: ["Content-Type", "Authorization", "ngrok-skip-browser-warning", "X-Requested-With"],
      credentials: true,
    }),
  );

  // Make io accessible to our router
  app.use((req, res, next) => {
    req.io = io;
    next();
  });

  // Security Middlewares
  app.use(
    helmet({
      contentSecurityPolicy: false,
    }),
  );

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 1000,
    message: {
      error: "Too many requests from this IP, please try again later.",
    },
    validate: { xForwardedForHeader: false },
  });
  app.use("/api/", limiter);
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.use(morgan("dev"));

  // --- PUBLIC ROUTES (Không cần Token) ---
  app.use("/api/auth", authRoutes);
  app.use("/api/images", imageRoutes);
  
  // --- AUTHENTICATION FILTER (Xử lý xác thực cho toàn bộ các route còn lại) ---
  app.use("/api", jwtAuthenticationFilter);

  
  // Cho phép xem menu và tính giá không cần đăng nhập (Dành cho khách quét QR)
  app.use("/api/categories", categoryRoutes);
  app.use("/api/menu", menuRoutes);
  app.use("/api/combos", comboRoutes);
  app.use("/api/weekly-menu", weeklyMenuRoutes);

  app.use("/api/tables", tableRoutes);
  app.use("/api/orders", orderRoutes);
  app.use("/api/payments", paymentRoutes);
  app.use("/api/stats", statsRoutes);
  app.use("/api/users", userRoutes);
  app.use('/api/cart', cartRoutes);
  app.use("/api/inventory", inventoryRoutes);
  app.use("/api/staff", staffRoutes);
  app.use("/api/reviews", reviewRoutes);
  app.use("/api/super-admin", superAdminRoutes);
  app.use("/api/ingredient-categories", ingredientCategoryRoutes);
  app.use("/api/vouchers", voucherRoutes);
  app.use("/api/customers", customerRoutes);
  app.use("/api/printer", printerRoutes);
  app.use("/api/support-tickets", supportTicketRoutes);
  app.use("/api/audit-logs", auditLogRoutes);
  app.use("/api/notifications", notificationRoutes);
  // Global Error Handler
  app.use((err, req, res, next) => {
    console.error(err.stack);

    // Handle Zod validation errors specifically
    if (err.name === "ZodError") {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Dữ liệu không hợp lệ",
          details: err.errors.map((e) => ({
            path: e.path,
            message: e.message,
          })),
        },
      });
    }

    const statusCode = err.statusCode || err.status || 500;
    const errorCode = err.errorCode || "INTERNAL_SERVER_ERROR";
    const message = err.message || "Internal Server Error";

    res.status(statusCode).json({
      success: false,
      error: {
        code: errorCode,
        message,
      },
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      root: path.join(process.cwd(), "client"),
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  io.on("connection", (socket) => {
    console.log("A user connected");
    socket.on("disconnect", () => {
      console.log("User disconnected");
    });
  });

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);

    // 🚀 Khởi động Auto-Cleanup: Tự hủy đơn Kiosk chuyển khoản quá 15 phút
    startAutoCleanup(io);

    // 🚀 Khởi động quét thuê bao hết hạn
    startSubscriptionCleanup();
  });
}

startServer();