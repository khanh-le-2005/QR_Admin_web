import mongoose from 'mongoose';
import { Category } from '../src/models/Category.js';
import { MenuItem } from '../src/models/MenuItem.js';

async function test() {
  try {
    const uri = 'mongodb://localhost:27017/ordering-app';
    console.log('Connecting to', uri);
    await mongoose.connect(uri);
    console.log('Connected!');

    const categories = await Category.find({});
    console.log('Current Categories in DB:', categories.map(c => ({ id: c.id, _id: c._id, name: c.name })));

    if (categories.length === 0) {
      console.log('No categories found. Cannot test menu item insertion.');
      return;
    }

    const testCat = categories[0];
    console.log('Testing with category:', testCat.name, 'id:', testCat.id);

    // Create a new menu item
    const newItem = new MenuItem({
      name: 'Món ăn thử nghiệm',
      price: 25000,
      categoryId: testCat.id || testCat._id,
      images: [],
      description: 'Mô tả thử nghiệm',
      restaurantId: testCat.restaurantId
    });

    console.log('Saving test menu item...');
    await newItem.save();
    console.log('Saved successfully:', newItem);

    // Clean up test menu item
    await MenuItem.deleteOne({ _id: newItem._id });
    console.log('Cleaned up test menu item.');

  } catch (err) {
    console.error('Error during test:', err);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected!');
  }
}

test();
