import { Table } from "../models/Table.js";
import { User } from "../models/User.js";

const slugify = (value) => {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-+/g, '-');
};

export async function seedInitialData() {
  try {
    // ID nhà hàng mặc định cho dữ liệu mẫu
    const defaultRestaurantId = "6640822a1234567890abcdef";

    // TẠM THỜI: Dọn dẹp dữ liệu lỗi nếu có (Chỉ dùng khi mới đổi Database)
    // await Table.deleteMany({}); 

    const userCount = await User.countDocuments();
    const tableCount = await Table.countDocuments();
    if (userCount === 0 && tableCount === 0) {
      const initialTables = Array.from({ length: 4 }, (_, i) => ({
        name: `Bàn ${i + 1}`,
        slug: slugify(`Bàn ${i + 1}`),
        status: "empty",
        restaurantId: defaultRestaurantId
      }));
      await Table.insertMany(initialTables);
      console.log("✅ Seeded initial tables");
    }

    const tablesMissingSlug = await Table.find({ $or: [{ slug: { $exists: false } }, { slug: '' }] });
    if (tablesMissingSlug.length > 0) {
      await Promise.all(tablesMissingSlug.map(t => (
        Table.findByIdAndUpdate(t._id, { slug: slugify(t.name) })
      )));
      console.log("✅ Backfilled table slugs");
    }

    if (userCount === 0) {
      for (const userData of [
        { email: "admin@gmail.com", password: "123456", role: "admin", name: "Quản trị viên", restaurantId: defaultRestaurantId },
        { email: "staff@gmail.com", password: "123456", role: "staff", name: "Nhân viên", restaurantId: defaultRestaurantId }
      ]) {
        await User.create(userData);
      }
      console.log("✅ Seeded initial users");
    }
  } catch (err) {
    console.error("⚠️ Failed to seed initial data:", err.message);
  }
}
