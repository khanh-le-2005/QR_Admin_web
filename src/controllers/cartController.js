import { Cart } from '../models/Cart.js';
import { catchAsync } from '../utils/catchAsync.js';

export const getCart = catchAsync(async (req, res) => {
  let cart = await Cart.findOne({ userId: req.user.id }).populate('items.menuItemId');
  
  if (!cart) {
    cart = await Cart.create({ userId: req.user.id, items: [] });
  }
  
  res.json({ success: true, data: cart });
});

export const addToCart = catchAsync(async (req, res) => {
  const { menuItemId, quantity, selectedOption, selectedAddons, notes, restaurantId } = req.body;
  
  let cart = await Cart.findOne({ userId: req.user.id });
  
  if (!cart) {
    cart = new Cart({ userId: req.user.id, restaurantId, items: [] });
  }

  // Nếu đổi nhà hàng khác, xóa giỏ cũ để bắt đầu giỏ mới của nhà hàng này
  if (cart.restaurantId && cart.restaurantId.toString() !== restaurantId) {
    cart.items = [];
    cart.restaurantId = restaurantId;
  }

  // Kiểm tra món trùng (cùng id, option, addons, notes)
  const existingItemIndex = cart.items.findIndex(item => {
    const sameItem = item.menuItemId.toString() === menuItemId;
    const sameOption = item.selectedOption?.name === selectedOption?.name;
    const sameNotes = item.notes === notes;
    const sameAddons = item.selectedAddons.length === (selectedAddons?.length || 0) &&
                       item.selectedAddons.every(a => selectedAddons.some(b => b.name === a.name));
    return sameItem && sameOption && sameNotes && sameAddons;
  });

  if (existingItemIndex >= 0) {
    cart.items[existingItemIndex].quantity += quantity;
  } else {
    cart.items.push({ menuItemId, quantity, selectedOption, selectedAddons, notes });
  }

  cart.updatedAt = Date.now();
  await cart.save();
  
  res.json({ success: true, data: cart });
});

export const updateCartItem = catchAsync(async (req, res) => {
  const { itemId, quantity } = req.body;
  const cart = await Cart.findOne({ userId: req.user.id });
  
  if (!cart) return res.status(404).json({ error: 'Cart not found' });

  const itemIndex = cart.items.findIndex(item => item._id.toString() === itemId);
  if (itemIndex >= 0) {
    if (quantity <= 0) {
      cart.items.splice(itemIndex, 1);
    } else {
      cart.items[itemIndex].quantity = quantity;
    }
    await cart.save();
  }

  res.json({ success: true, data: cart });
});

export const clearCart = catchAsync(async (req, res) => {
  await Cart.findOneAndUpdate({ userId: req.user.id }, { items: [] });
  res.json({ success: true, message: 'Cart cleared' });
});
