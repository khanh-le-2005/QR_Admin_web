import mongoose from 'mongoose';
import { Category } from '../src/models/Category.js';

async function test() {
  try {
    const uri = 'mongodb://localhost:27017/ordering-app';
    console.log('Connecting to', uri);
    await mongoose.connect(uri);
    console.log('Connected!');

    // Replicate server.js dropIndex migration
    try {
      await mongoose.connection.db.collection('categories').dropIndex('slug_1');
      console.log('Dropped global unique index slug_1 successfully');
    } catch (e) {
      console.log('Global unique index slug_1 already dropped or not found');
    }

    // Clean up test data if any{
      "name": "Món đặc sản Tây Bắc"
    }
    await Category.deleteMany({ slug: 'mon-nhau-test' });

    const defaultRestaurantId = "6640822a1234567890abcdef";
    const anotherRestaurantId = "6640822a1234567890abcde1";

    console.log('Creating category for restaurant 1...');
    const cat1 = new Category({
      name: 'Món nhậu test',
      slug: 'mon-nhau-test',
      restaurantId: defaultRestaurantId
    });
    await cat1.save();
    console.log('Created category 1 successfully!');

    console.log('Creating category with same name for restaurant 2...');
    const cat2 = new Category({
      name: 'Món nhậu test',
      slug: 'mon-nhau-test',
      restaurantId: anotherRestaurantId
    });
    await cat2.save();
    console.log('Created category 2 successfully! Dual slugs allowed!');

    // Test: Creating category with same name for restaurant 1 again should fail (scoped uniqueness check)
    console.log('Verifying scoped uniqueness (same restaurant should fail)...');
    try {
      const cat3 = new Category({
        name: 'Món nhậu test',
        slug: 'mon-nhau-test',
        restaurantId: defaultRestaurantId
      });
      await cat3.save();
      console.log('❌ Unexpected: Scoped uniqueness check failed (allowed duplicate in same restaurant)!');
    } catch (err) {
      console.log('✅ Correct: Duplicate category in same restaurant was blocked:', err.message);
    }

    // Clean up test data
    await Category.deleteMany({ slug: 'mon-nhau-test' });
    console.log('Cleaned up test data');

  } catch (err) {
    console.error('Error during test:', err);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected!');
  }
}

test();
