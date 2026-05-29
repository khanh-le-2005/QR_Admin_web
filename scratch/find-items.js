import { connectDB } from '../src/config/db.js';
import { MenuItem } from '../src/models/MenuItem.js';
import mongoose from 'mongoose';

async function test() {
  await connectDB();
  const items = await MenuItem.find({}).limit(2);
  console.log('Seeded items:', JSON.stringify(items, null, 2));
  await mongoose.connection.close();
}

test();
