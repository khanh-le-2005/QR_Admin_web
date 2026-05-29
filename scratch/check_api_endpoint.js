import axios from 'axios';

async function testEndpoints() {
  const baseUrl = 'http://localhost:3000/api';
  
  console.log('Testing GET /api/categories...');
  try {
    const catRes = await axios.get(`${baseUrl}/categories`);
    console.log(`✅ GET /api/categories success! Status: ${catRes.status}. Items count: ${catRes.data.length}`);
    if (catRes.data.length > 0) {
      console.log('First category:', catRes.data[0]);
    }
  } catch (err) {
    console.error('❌ GET /api/categories failed:', err.response?.data || err.message);
  }

  console.log('\nTesting GET /api/menu...');
  try {
    const menuRes = await axios.get(`${baseUrl}/menu`);
    console.log(`✅ GET /api/menu success! Status: ${menuRes.status}. Items count: ${menuRes.data.length}`);
    if (menuRes.data.length > 0) {
      console.log('First menu item:', menuRes.data[0]);
    }
  } catch (err) {
    console.error('❌ GET /api/menu failed:', err.response?.data || err.message);
  }
}

testEndpoints();
