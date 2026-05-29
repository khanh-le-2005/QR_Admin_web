import mongoose from 'mongoose';
import { globalSchemaOptions } from '../utils/schemaOptions.js';

const restaurantSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  logo: { type: String }, // URL or GridFS ID
  address: { type: String, required: true },
  phone: { type: String },
  email: { type: String },
  taxId: { type: String }, // Mã số thuế

  // Cấu hình thanh toán riêng cho từng chủ nhà hàng
  paymentConfig: {
    payos: {
      clientId: { type: String, default: "" },
      apiKey: { type: String, default: "" },
      checksumKey: { type: String, default: "" }
    },
    bankAccount: {
      bankName: { type: String, default: "" },
      accountNo: { type: String, default: "" },
      accountName: { type: String, default: "" }
    }
  },

  status: { 
    type: String, 
    enum: ['active', 'inactive', 'pending'], 
    default: 'pending' 
  },

  subscriptionPlan: { 
    type: String, 
    enum: ['trial', 'basic', 'premium'], 
    default: 'trial' 
  },
  subscriptionStatus: { 
    type: String, 
    enum: ['active', 'expired'], 
    default: 'active' 
  },
  expiredAt: { 
    type: Date 
  },
  
  settings: {
    themeColor: { type: String, default: "#FF4500" },
    isAutoApproveOrder: { type: Boolean, default: false }
  },

  // Giờ hoạt động của quán
  businessHours: {
    enabled: { type: Boolean, default: false },
    timezone: { type: String, default: "Asia/Ho_Chi_Minh" },
    schedule: {
      mon: { open: { type: String, default: "08:00" }, close: { type: String, default: "22:00" }, isClosed: { type: Boolean, default: false } },
      tue: { open: { type: String, default: "08:00" }, close: { type: String, default: "22:00" }, isClosed: { type: Boolean, default: false } },
      wed: { open: { type: String, default: "08:00" }, close: { type: String, default: "22:00" }, isClosed: { type: Boolean, default: false } },
      thu: { open: { type: String, default: "08:00" }, close: { type: String, default: "22:00" }, isClosed: { type: Boolean, default: false } },
      fri: { open: { type: String, default: "08:00" }, close: { type: String, default: "22:00" }, isClosed: { type: Boolean, default: false } },
      sat: { open: { type: String, default: "08:00" }, close: { type: String, default: "22:00" }, isClosed: { type: Boolean, default: false } },
      sun: { open: { type: String, default: "08:00" }, close: { type: String, default: "22:00" }, isClosed: { type: Boolean, default: true  } },
    }
  },

  // Xác thực GPS — Chống đặt đơn ảo từ xa
  gpsValidation: {
    enabled: { type: Boolean, default: false },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    radiusMeters: { type: Number, default: 200 }
  },

  // Thuế VAT & Phí dịch vụ
  taxConfig: {
    vatEnabled:         { type: Boolean, default: false },
    vatRate:            { type: Number,  default: 10 },     // % VAT (VD: 10 = 10%)
    serviceFeeEnabled:  { type: Boolean, default: false },
    serviceFeeRate:     { type: Number,  default: 5 },      // % phí dịch vụ (VD: 5 = 5%)
    applyOnFinalTotal:  { type: Boolean, default: true },   // true = áp dụng sau giảm giá; false = áp dụng trên giá gốc
  }

}, globalSchemaOptions);

// Tự động tạo slug từ tên nếu chưa có
restaurantSchema.pre('validate', function() {
  if (this.name && (!this.slug || this.isModified('name'))) {
    this.slug = this.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .replace(/-+/g, '-');
  }
});

export const Restaurant = mongoose.model('Restaurant', restaurantSchema);
