import mongoose from 'mongoose';
import { Restaurant } from '../src/models/Restaurant.js';
import { User } from '../src/models/User.js';

async function approveAndSeedSuper() {
  try {
    const uri = 'mongodb://localhost:27017/ordering-app';
    console.log('Connecting to MongoDB...');
    await mongoose.connect(uri);
    console.log('Connected!');

    // 1. Phê duyệt nhà hàng mới đăng ký của bạn
    const targetRestaurantId = '6a194218bee4a4e407b93d93';
    const rest = await Restaurant.findById(targetRestaurantId);
    if (rest) {
      rest.status = 'active';
      await rest.save();
      console.log(`✅ Thành công! Nhà hàng "${rest.name}" đã được PHÊ DUYỆT (status: active).`);
    } else {
      console.log(`Không tìm thấy nhà hàng có ID: ${targetRestaurantId}. Tiến hành phê duyệt tất cả nhà hàng đang chờ duyệt...`);
      const updateRes = await Restaurant.updateMany({ status: 'pending' }, { $set: { status: 'active' } });
      console.log(`✅ Đã phê duyệt ${updateRes.modifiedCount} nhà hàng đang chờ duyệt.`);
    }

    // 2. Khởi tạo tài khoản Super Admin (nếu chưa tồn tại)
    const superEmail = 'superadmin@gmail.com';
    const superPassword = 'password123';
    
    const existingSuper = await User.findOne({ email: superEmail });
    if (existingSuper) {
      console.log(`Tài khoản Super Admin "${superEmail}" đã tồn tại.`);
    } else {
      console.log('Đang khởi tạo tài khoản Super Admin mới...');
      const newSuper = new User({
        name: 'Tổng Quản Trị Hệ Thống',
        email: superEmail,
        password: superPassword,
        role: 'super_admin',
        isVerified: true
      });
      await newSuper.save();
      console.log(`✅ Khởi tạo Super Admin thành công:`);
      console.log(`- Email: ${superEmail}`);
      console.log(`- Mật khẩu: ${superPassword}`);
    }

  } catch (err) {
    console.error('Lỗi khi chạy script:', err);
  } finally {
    await mongoose.disconnect();
    console.log('Đã ngắt kết nối database!');
  }
}

approveAndSeedSuper();
