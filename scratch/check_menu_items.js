import mongoose from 'mongoose';

const MONGODB_URI = 'mongodb://localhost:27017/ordering-app';

async function check() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');
    
    const db = mongoose.connection.db;
    const items = await db.collection('menuitems').find({}).limit(5).toArray();
    console.log('Existing Menu Items inside DB:', JSON.stringify(items, null, 2));
    
    const categories = await db.collection('categories').find({}).limit(5).toArray();
    console.log('Existing Categories inside DB:', JSON.stringify(categories, null, 2));
    
    await mongoose.disconnect();
  } catch (err) {
    console.error('Error connecting or querying DB:', err);
  }
}

check();
