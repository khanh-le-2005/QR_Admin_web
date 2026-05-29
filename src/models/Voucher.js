import mongoose from 'mongoose';

const voucherSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  code: { type: String, required: true, uppercase: true },
  discountType: { type: String, enum: ['percentage', 'fixed'], required: true }, // Giảm theo % hoặc tiền cố định
  discountValue: { type: Number, required: true }, // Mức giảm (ví dụ: 10% hoặc 50000)
  minOrderValue: { type: Number, default: 0 }, // Đơn tối thiểu để áp dụng
  maxDiscount: { type: Number }, // Giảm tối đa (áp dụng cho loại 'percentage')
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  usageLimit: { type: Number }, // Giới hạn tổng số lượt dùng
  usedCount: { type: Number, default: 0 }, // Số lượt đã dùng
  status: { type: String, enum: ['active', 'inactive'], default: 'active' }
}, { timestamps: true });

// Check mã trùng trong cùng một nhà hàng
voucherSchema.index({ restaurantId: 1, code: 1 }, { unique: true });

export const Voucher = mongoose.model('Voucher', voucherSchema);
