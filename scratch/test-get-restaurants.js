import { connectDB } from '../src/config/db.js';
import { getRestaurants } from '../src/controllers/superAdminController.js';
import { User } from '../src/models/User.js';
import mongoose from 'mongoose';

async function test() {
  await connectDB();
  
  const mockReq = {
    query: {}
  };
  const mockRes = {
    json: (data) => console.log('Response Success:', JSON.stringify(data, null, 2))
  };
  const mockNext = (err) => {
    console.error('Next middleware called with error:', err);
  };

  try {
    // Call the inner function directly by bypassing catchAsync
    // Or call it passing mockNext
    await getRestaurants(mockReq, mockRes, mockNext);
  } catch (error) {
    console.error('Test Failed with Error:', error);
  } finally {
    // wait 1 second before closing
    await new Promise(r => setTimeout(r, 1000));
    await mongoose.connection.close();
  }
}

test();
