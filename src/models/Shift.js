import mongoose from "mongoose";

const globalSchemaOptions = {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
};

const shiftSchema = new mongoose.Schema(
  {
    restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // Người mở ca (Cashier)
    startTime: { type: Date, required: true, default: Date.now },
    endTime: { type: Date },
    status: {
      type: String,
      enum: ["open", "closed"],
      default: "open",
    },
    // Thông tin đối soát tiền mặt
    startingCash: { type: Number, required: true, default: 0 }, // Tiền mặt đầu ca
    expectedCash: { type: Number, default: 0 }, // Tiền mặt dự kiến = startingCash + tổng thu tiền mặt trong ca
    actualCash: { type: Number, default: 0 }, // Tiền mặt đếm thực tế cuối ca
    difference: { type: Number, default: 0 }, // Độ lệch = actualCash - expectedCash

    // Ghi chú giải trình nếu có chênh lệch
    notes: { type: String },
  },
  globalSchemaOptions
);

shiftSchema.index({ restaurantId: 1, status: 1 });
shiftSchema.index({ restaurantId: 1, startTime: -1 });

export const Shift = mongoose.model("Shift", shiftSchema);
