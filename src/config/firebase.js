import admin from 'firebase-admin';
import fs from 'fs';
import path from 'path';

let firebaseApp = null;
let isFirebaseEnabled = false;

try {
  let serviceAccount = null;

  // 1. Kiểm tra biến môi trường chứa nội dung JSON trực tiếp hoặc đường dẫn tệp tin
  const serviceAccountEnv = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (serviceAccountEnv) {
    if (serviceAccountEnv.trim().startsWith('{')) {
      serviceAccount = JSON.parse(serviceAccountEnv);
    } else if (fs.existsSync(serviceAccountEnv)) {
      serviceAccount = JSON.parse(fs.readFileSync(serviceAccountEnv, 'utf8'));
    }
  }

  // 2. Nếu chưa tìm thấy, kiểm tra tệp tin mặc định ở gốc Backend
  if (!serviceAccount) {
    const defaultPath = path.join(process.cwd(), 'firebase-service-account.json');
    if (fs.existsSync(defaultPath)) {
      serviceAccount = JSON.parse(fs.readFileSync(defaultPath, 'utf8'));
    }
  }

  if (serviceAccount) {
    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    isFirebaseEnabled = true;
    console.log('✅ Firebase Admin SDK initialized successfully');
  } else {
    console.warn('⚠️ Firebase credentials (firebase-service-account.json) not found. FCM push notifications are disabled.');
  }
} catch (error) {
  console.error('❌ Failed to initialize Firebase Admin SDK:', error.message);
}

export { admin, firebaseApp, isFirebaseEnabled };
