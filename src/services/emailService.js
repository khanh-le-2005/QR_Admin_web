import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  async sendVerificationEmail(toEmail, verificationCode) {
    const mailOptions = {
      from: `"QR Dine System" <${process.env.SMTP_USER}>`,
      to: toEmail,
      subject: 'Mã xác minh tài khoản QR Dine',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color: #910C12; text-align: center;">Xác Minh Tài Khoản QR Dine</h2>
          <p>Chào bạn,</p>
          <p>Cảm ơn bạn đã đăng ký tài khoản trên hệ thống QR Dine. Để hoàn tất việc đăng ký và kích hoạt tài khoản, vui lòng sử dụng mã xác minh 6 số dưới đây:</p>
          <div style="background-color: #f8f9fd; padding: 15px; text-align: center; border-radius: 8px; margin: 20px 0;">
            <span style="font-size: 32px; font-weight: bold; color: #910C12; letter-spacing: 5px;">${verificationCode}</span>
          </div>
          <p style="color: #666; font-size: 14px;">Mã xác minh này có hiệu lực trong vòng <strong>10 phút</strong>. Nếu quá hạn, tài khoản của bạn sẽ tự động bị xóa khỏi hệ thống.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #999; text-align: center;">Nếu bạn không thực hiện đăng ký này, vui lòng bỏ qua email này.</p>
        </div>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`Verification email sent to ${toEmail}`);
    } catch (error) {
      console.error(`Error sending email to ${toEmail}:`, error);
      // Không throw error để tránh làm crash tiến trình đăng ký nếu cấu hình SMTP chưa chuẩn
    }
  }

  async sendResetPasswordEmail(toEmail, resetCode) {
    const mailOptions = {
      from: `"QR Dine System" <${process.env.SMTP_USER}>`,
      to: toEmail,
      subject: 'Mã xác minh đặt lại mật khẩu QR Dine',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color: #910C12; text-align: center;">Đặt Lại Mật Khẩu QR Dine</h2>
          <p>Chào bạn,</p>
          <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản QR Dine của bạn. Vui lòng sử dụng mã xác minh 6 số dưới đây để đặt lại mật khẩu:</p>
          <div style="background-color: #f8f9fd; padding: 15px; text-align: center; border-radius: 8px; margin: 20px 0;">
            <span style="font-size: 32px; font-weight: bold; color: #910C12; letter-spacing: 5px;">${resetCode}</span>
          </div>
          <p style="color: #666; font-size: 14px;">Mã xác minh này có hiệu lực trong vòng <strong>10 phút</strong>.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #999; text-align: center;">Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này và bảo mật tài khoản của bạn.</p>
        </div>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`Reset password email sent to ${toEmail}`);
    } catch (error) {
      console.error(`Error sending reset password email to ${toEmail}:`, error);
    }
  }

  async sendApprovalEmail(toEmail, restaurantName) {
    const mailOptions = {
      from: `"QR Dine System" <${process.env.SMTP_USER}>`,
      to: toEmail,
      subject: `Chúc mừng! Nhà hàng ${restaurantName} đã được phê duyệt`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color: #2e7d32; text-align: center;">Nhà Hàng Đã Được Phê Duyệt!</h2>
          <p>Chào bạn,</p>
          <p>Chúng tôi rất vui mừng thông báo rằng nhà hàng <strong>${restaurantName}</strong> của bạn đã được phê duyệt và kích hoạt trên hệ thống QR Dine.</p>
          <p>Bạn đã có thể đăng nhập vào Web Dashboard để thiết lập thực đơn và quản lý hoạt động kinh doanh ngay từ bây giờ.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #999; text-align: center;">Trân trọng,<br/>Đội ngũ QR Dine System</p>
        </div>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`Approval email sent to ${toEmail}`);
    } catch (error) {
      console.error(`Error sending approval email to ${toEmail}:`, error);
    }
  }

  async sendSuspensionEmail(toEmail, restaurantName, reason) {
    const mailOptions = {
      from: `"QR Dine System" <${process.env.SMTP_USER}>`,
      to: toEmail,
      subject: `Thông báo: Khóa tạm thời nhà hàng ${restaurantName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color: #c62828; text-align: center;">Nhà Hàng Bị Khóa Tạm Thời</h2>
          <p>Chào bạn,</p>
          <p>Chúng tôi rất tiếc phải thông báo rằng nhà hàng <strong>${restaurantName}</strong> của bạn đã tạm thời bị khóa trên hệ thống QR Dine.</p>
          <p><strong>Lý do:</strong> ${reason || 'Vi phạm điều khoản dịch vụ hoặc hết hạn gói cước'}.</p>
          <p>Vui lòng liên hệ với ban quản trị hoặc bộ phận hỗ trợ của chúng tôi để được giải quyết.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #999; text-align: center;">Trân trọng,<br/>Đội ngũ QR Dine System</p>
        </div>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`Suspension email sent to ${toEmail}`);
    } catch (error) {
      console.error(`Error sending suspension email to ${toEmail}:`, error);
    }
  }
}

export default new EmailService();
