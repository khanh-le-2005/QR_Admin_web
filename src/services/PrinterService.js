import { Order } from '../models/Order.js';
import { Restaurant } from '../models/Restaurant.js';
import { NotFoundError } from '../utils/AppError.js';

class PrinterService {
  // Loại bỏ tiếng Việt có dấu sang không dấu để tương thích tốt nhất với máy in nhiệt không hỗ trợ Unicode
  removeVietnameseTones(str) {
    str = str.replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, 'a');
    str = str.replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, 'e');
    str = str.replace(/ì|í|ị|ỉ|ĩ/g, 'i');
    str = str.replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, 'o');
    str = str.replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, 'u');
    str = str.replace(/ỳ|ý|ỵ|ỷ|ỹ/g, 'y');
    str = str.replace(/đ/g, 'd');
    str = str.replace(/À|Á|Ạ|Ả|Ã|Â|Ầ|Ấ|Ậ|Ẩ|Ẫ|Ă|Ằ|Ắ|Ặ|Ẳ|Ẵ/g, 'A');
    str = str.replace(/È|É|Ẹ|Ẻ|Ẽ|Ê|Ề|Ế|Ệ|Ể|Ễ/g, 'E');
    str = str.replace(/Ì|Í|Ị|Ỉ|Ĩ/g, 'I');
    str = str.replace(/Ò|Ó|Ọ|Ỏ|Õ|Ô|Ồ|Ố|Ộ|Ổ|Ỗ|Ơ|Ờ|Ớ|Ợ|Ở|Ỡ/g, 'O');
    str = str.replace(/Ù|Ú|Ụ|Ủ|Ũ|Ư|Ừ|Ứ|Ự|Ử|Ữ/g, 'U');
    str = str.replace(/Ỳ|Ý|Ỵ|Ỷ|Ỹ/g, 'Y');
    str = str.replace(/Đ/g, 'D');
    // Một số ký tự đặc biệt khác
    str = str.replace(/\u0300|\u0301|\u0309|\u0303|\u0323/g, ''); // Huyền sắc hỏi ngã nặng
    str = str.replace(/\u02C6|\u0306|\u031B/g, ''); // Â, Ă, Ơ
    return str;
  }

  // Tạo hóa đơn dạng Text
  async generateTextReceipt(orderId, restaurantId) {
    const order = await Order.findOne({ _id: orderId, restaurantId });
    if (!order) throw new NotFoundError('Không tìm thấy đơn hàng');

    const rest = await Restaurant.findById(restaurantId);
    const restName = this.removeVietnameseTones(rest?.name || 'NHA HANG');
    const restAddress = this.removeVietnameseTones(rest?.address || '');
    const restPhone = rest?.phone || '';
    const tableName = this.removeVietnameseTones(order.tableName || `Ban ${order.tableId}`);
    
    const lines = [];
    lines.push('================================');
    lines.push(this.centerText(restName, 32));
    if (restAddress) lines.push(this.centerText(restAddress, 32));
    if (restPhone) lines.push(this.centerText(`SDT: ${restPhone}`, 32));
    lines.push('================================');
    lines.push(`Ban: ${tableName}`);
    lines.push(`Ma hoa don: #${order.orderCode || order._id.toString().slice(-8)}`);
    lines.push(`Thoi gian: ${new Date(order.completedAt || order.createdAt).toLocaleString('vi-VN')}`);
    lines.push('--------------------------------');
    lines.push('Ten mon          SL   Gia   T.T');
    lines.push('--------------------------------');

    order.items.forEach(item => {
      if (item.status === 'cancelled') return;
      const name = this.removeVietnameseTones(item.name).slice(0, 15);
      const qty = String(item.quantity).padStart(2, ' ');
      const price = String(Math.round(item.basePrice / 1000) + 'k').padStart(5, ' ');
      const total = String(Math.round(item.totalPrice / 1000) + 'k').padStart(5, ' ');
      
      // Định dạng dòng
      const namePart = name.padEnd(16, ' ');
      lines.push(`${namePart} ${qty} ${price} ${total}`);
    });

    lines.push('--------------------------------');
    
    const formatMoney = (val) => val.toLocaleString('vi-VN') + 'd';
    const total = order.total || 0;
    const discount = order.discountAmount || 0;
    const pointsDiscount = order.discountFromPoints || 0;
    const finalTotal = order.finalTotal || (total - discount - pointsDiscount);

    lines.push(`Tong tien: ${formatMoney(total).padStart(21, ' ')}`);
    if (discount > 0) {
      lines.push(`Khuyen mai: -${formatMoney(discount).padStart(19, ' ')}`);
    }
    if (pointsDiscount > 0) {
      lines.push(`Dung diem:  -${formatMoney(pointsDiscount).padStart(19, ' ')}`);
    }
    lines.push('--------------------------------');
    lines.push(`THANH TOAN: ${formatMoney(finalTotal).padStart(20, ' ')}`);
    lines.push('--------------------------------');
    lines.push(this.centerText('CAM ON QUY KHACH', 32));
    lines.push(this.centerText('HEN GAP LAI!', 32));
    lines.push('================================\n\n\n');

    return lines.join('\n');
  }

  // Tạo chuỗi lệnh in nhị phân ESC/POS để gửi trực tiếp tới máy in nhiệt
  async generateEscPosBuffer(orderId, restaurantId) {
    const order = await Order.findOne({ _id: orderId, restaurantId });
    if (!order) throw new NotFoundError('Không tìm thấy đơn hàng');

    const rest = await Restaurant.findById(restaurantId);
    
    // Khởi tạo các mảng byte điều khiển ESC/POS
    const ESC = 0x1B;
    const GS = 0x1D;

    const INIT = [ESC, 0x40]; // Initialize
    const CENTER = [ESC, 0x61, 0x01]; // Centered alignment
    const LEFT = [ESC, 0x61, 0x00]; // Left alignment
    const RIGHT = [ESC, 0x61, 0x02]; // Right alignment
    const DBL_SIZE = [GS, 0x21, 0x11]; // Double height and double width
    const NML_SIZE = [GS, 0x21, 0x00]; // Normal size
    const CUT = [GS, 0x56, 0x41, 0x03]; // Cut paper command

    let buffer = Buffer.concat([
      Buffer.from(INIT),
      Buffer.from(CENTER),
      Buffer.from(DBL_SIZE),
      Buffer.from(this.removeVietnameseTones(rest?.name || 'NHA HANG') + '\n\n'),
      Buffer.from(NML_SIZE),
      Buffer.from(this.removeVietnameseTones(rest?.address || '') + '\n'),
      Buffer.from(`SDT: ${rest?.phone || ''}\n`),
      Buffer.from('================================\n'),
      Buffer.from(LEFT),
      Buffer.from(`Ban: ${this.removeVietnameseTones(order.tableName || 'Ban')}\n`),
      Buffer.from(`Ma HD: #${order.orderCode || order._id.toString().slice(-8)}\n`),
      Buffer.from(`Ngay: ${new Date(order.completedAt || order.createdAt).toLocaleString('vi-VN')}\n`),
      Buffer.from('--------------------------------\n'),
      Buffer.from('Ten mon          SL   Gia   T.T\n'),
      Buffer.from('--------------------------------\n')
    ]);

    order.items.forEach(item => {
      if (item.status === 'cancelled') return;
      const name = this.removeVietnameseTones(item.name).slice(0, 15);
      const qty = String(item.quantity).padStart(2, ' ');
      const price = String(Math.round(item.basePrice / 1000) + 'k').padStart(5, ' ');
      const total = String(Math.round(item.totalPrice / 1000) + 'k').padStart(5, ' ');
      
      const row = `${name.padEnd(16, ' ')} ${qty} ${price} ${total}\n`;
      buffer = Buffer.concat([buffer, Buffer.from(row)]);
    });

    const formatMoney = (val) => val.toLocaleString('vi-VN') + 'd';
    const total = order.total || 0;
    const discount = order.discountAmount || 0;
    const pointsDiscount = order.discountFromPoints || 0;
    const finalTotal = order.finalTotal || (total - discount - pointsDiscount);

    buffer = Buffer.concat([
      buffer,
      Buffer.from('--------------------------------\n'),
      Buffer.from(`Tong cong: ${formatMoney(total).padStart(21, ' ')}\n`)
    ]);

    if (discount > 0) {
      buffer = Buffer.concat([
        buffer,
        Buffer.from(`Khuyen mai: -${formatMoney(discount).padStart(19, ' ')}\n`)
      ]);
    }
    if (pointsDiscount > 0) {
      buffer = Buffer.concat([
        buffer,
        Buffer.from(`Dung diem:  -${formatMoney(pointsDiscount).padStart(19, ' ')}\n`)
      ]);
    }

    buffer = Buffer.concat([
      buffer,
      Buffer.from('--------------------------------\n'),
      Buffer.from(DBL_SIZE),
      Buffer.from(`THANH TOAN: ${formatMoney(finalTotal)}\n`),
      Buffer.from(NML_SIZE),
      Buffer.from('--------------------------------\n'),
      Buffer.from(CENTER),
      Buffer.from('CAM ON QUY KHACH\nHEN GAP LAI!\n\n\n\n'),
      Buffer.from(CUT)
    ]);

    return buffer;
  }

  // Căn giữa Text
  centerText(text, width) {
    if (text.length >= width) return text.slice(0, width);
    const leftPad = Math.floor((width - text.length) / 2);
    const rightPad = width - text.length - leftPad;
    return ' '.repeat(leftPad) + text + ' '.repeat(rightPad);
  }
}

export default new PrinterService();
