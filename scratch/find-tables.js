import { connectDB } from '../src/config/db.js';
import { Table } from '../src/models/Table.js';
import mongoose from 'mongoose';

async function test() {
  await connectDB();
  const tables = await Table.find({ restaurantId: '6a194218bee4a4e407b93d93' }).limit(2);
  console.log('Tables:', JSON.stringify(tables, null, 2));
  await mongoose.connection.close();
}

test();
