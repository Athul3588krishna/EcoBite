const RestaurantProfile = require('../models/RestaurantProfile');
const FoodItem = require('../models/FoodItem');
const Order = require('../models/Order');
const {
  isValidObjectId,
  isValidTime,
  isValidPositiveNumber,
  isValidPositiveInteger,
  isValidOtp
} = require('../utils/validation');

// Shared helpers
const getProfileOfUser = (userId) => RestaurantProfile.findOne({ user: userId });

const calculateExpiryDate = (pickupEndTime) => {
  const [hours, minutes] = pickupEndTime.split(':');
  const expiryDate = new Date();
  expiryDate.setHours(parseInt(hours, 10), parseInt(minutes, 10), 0, 0);
  if (expiryDate < new Date()) {
    expiryDate.setDate(expiryDate.getDate() + 1);
  }
  return expiryDate;
};

const parseAllergens = (allergens) => {
  if (!allergens) return [];
  if (Array.isArray(allergens)) return allergens;
  if (typeof allergens !== 'string') return [];

  try {
    const parsed = JSON.parse(allergens);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return allergens.split(',').map((s) => s.trim()).filter(Boolean);
  }
};

const validateFoodFields = (body, { isUpdate = false } = {}) => {
  const { name, originalPrice, discountedPrice, quantity, pickupStartTime, pickupEndTime, status, dietaryType, estimatedValue } = body;

  if ((!isUpdate || name !== undefined) && (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100)) {
    return 'Food item title is required (between 2 and 100 characters)';
  }
  if ((!isUpdate || originalPrice !== undefined) && (!originalPrice || !isValidPositiveNumber(originalPrice, 0.01))) {
    return 'Original price must be a valid positive number greater than 0';
  }
  if ((!isUpdate || discountedPrice !== undefined) && (discountedPrice === undefined || discountedPrice === null || !isValidPositiveNumber(discountedPrice, 0))) {
    return 'Discounted price must be a valid non-negative number';
  }
  if (!isUpdate && Number(discountedPrice) > Number(originalPrice)) {
    return 'Discounted price cannot be higher than original price';
  }
  if ((!isUpdate || quantity !== undefined) && (!isValidPositiveInteger(quantity, isUpdate ? 0 : 1))) {
    return isUpdate ? 'Quantity must be a non-negative integer' : 'Quantity must be a positive integer (at least 1)';
  }
  if ((!isUpdate || pickupStartTime !== undefined) && (!pickupStartTime || !isValidTime(pickupStartTime))) {
    return 'Valid pickup start time (HH:mm) is required';
  }
  if ((!isUpdate || pickupEndTime !== undefined) && (!pickupEndTime || !isValidTime(pickupEndTime))) {
    return 'Valid pickup end time (HH:mm) is required';
  }
  if (dietaryType !== undefined && !['veg', 'non-veg', 'vegan'].includes(dietaryType)) {
    return 'Dietary type must be veg, non-veg, or vegan';
  }
  if (isUpdate && status !== undefined && !['available', 'sold-out'].includes(status)) {
    return 'Status must be available or sold-out';
  }
  if (estimatedValue && !isValidPositiveNumber(estimatedValue, 0.01)) {
    return 'Estimated value must be a valid positive number';
  }

  return null;
};

// @desc    Add a new surplus food item listing
// @route   POST /api/restaurant/listings
// @access  Private (Restaurant only)
const addFoodItem = async (req, res) => {
  const validationError = validateFoodFields(req.body);
  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  const {
    name,
    description,
    originalPrice,
    discountedPrice,
    quantity,
    pickupStartTime,
    pickupEndTime,
    dietaryType,
    allergens,
    isSurpriseBag,
    estimatedValue
  } = req.body;

  try {
    const profile = await getProfileOfUser(req.user._id);
    if (!profile) return res.status(404).json({ message: 'Restaurant profile not found' });
    if (!profile.isVerified) {
      return res.status(403).json({ message: 'Your restaurant profile is pending admin verification. You cannot create listings yet.' });
    }

    const foodItem = await FoodItem.create({
      restaurant: profile._id,
      name: name.trim(),
      description: description?.trim() || '',
      originalPrice: Number(originalPrice),
      discountedPrice: Number(discountedPrice),
      quantity: Number(quantity),
      pickupStartTime,
      pickupEndTime,
      imagePath: req.file ? `/uploads/${req.file.filename}` : '',
      expiryDate: calculateExpiryDate(pickupEndTime),
      dietaryType: dietaryType || 'veg',
      allergens: parseAllergens(allergens),
      isSurpriseBag: isSurpriseBag === true || isSurpriseBag === 'true',
      estimatedValue: estimatedValue ? Number(estimatedValue) : Number(originalPrice),
      status: Number(quantity) > 0 ? 'available' : 'sold-out'
    });

    res.status(201).json(foodItem);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all listings of the restaurant
// @route   GET /api/restaurant/listings
// @access  Private (Restaurant only)
const getRestaurantFoodItems = async (req, res) => {
  try {
    const profile = await getProfileOfUser(req.user._id);
    if (!profile) return res.status(404).json({ message: 'Restaurant profile not found' });

    const items = await FoodItem.find({ restaurant: profile._id }).sort({ createdAt: -1 });
    res.json(items);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update a food item listing
// @route   PUT /api/restaurant/listings/:id
// @access  Private (Restaurant only)
const updateFoodItem = async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid food listing ID' });
  }

  const validationError = validateFoodFields(req.body, { isUpdate: true });
  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  const { name, description, originalPrice, discountedPrice, quantity, pickupStartTime, pickupEndTime, status, dietaryType, allergens, isSurpriseBag, estimatedValue } = req.body;

  try {
    const profile = await getProfileOfUser(req.user._id);
    if (!profile) return res.status(404).json({ message: 'Restaurant profile not found' });

    const foodItem = await FoodItem.findById(req.params.id);
    if (!foodItem) return res.status(404).json({ message: 'Food listing not found' });
    if (foodItem.restaurant.toString() !== profile._id.toString()) {
      return res.status(401).json({ message: 'Not authorized to modify this listing' });
    }

    const finalOriginalPrice = originalPrice !== undefined ? Number(originalPrice) : foodItem.originalPrice;
    const finalDiscountedPrice = discountedPrice !== undefined ? Number(discountedPrice) : foodItem.discountedPrice;
    if (finalDiscountedPrice > finalOriginalPrice) {
      return res.status(400).json({ message: 'Discounted price cannot be higher than original price' });
    }

    if (name !== undefined) foodItem.name = name.trim();
    if (description !== undefined) foodItem.description = description.trim();
    foodItem.originalPrice = finalOriginalPrice;
    foodItem.discountedPrice = finalDiscountedPrice;
    if (quantity !== undefined) foodItem.quantity = Math.max(0, Number(quantity));
    if (pickupStartTime) foodItem.pickupStartTime = pickupStartTime;
    if (pickupEndTime) {
      foodItem.pickupEndTime = pickupEndTime;
      foodItem.expiryDate = calculateExpiryDate(pickupEndTime);
    }
    if (dietaryType) foodItem.dietaryType = dietaryType;
    if (allergens !== undefined) foodItem.allergens = parseAllergens(allergens);
    if (isSurpriseBag !== undefined) foodItem.isSurpriseBag = isSurpriseBag === true || isSurpriseBag === 'true';
    if (estimatedValue !== undefined) foodItem.estimatedValue = Number(estimatedValue);
    if (req.file) foodItem.imagePath = `/uploads/${req.file.filename}`;

    if (foodItem.quantity <= 0) {
      foodItem.status = 'sold-out';
    } else if (status) {
      foodItem.status = status;
    } else if (quantity !== undefined && foodItem.status === 'sold-out') {
      foodItem.status = 'available';
    }

    const updatedItem = await foodItem.save();
    res.json(updatedItem);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a food item listing
// @route   DELETE /api/restaurant/listings/:id
// @access  Private (Restaurant only)
const deleteFoodItem = async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid food listing ID' });
  }

  try {
    const profile = await getProfileOfUser(req.user._id);
    if (!profile) return res.status(404).json({ message: 'Restaurant profile not found' });

    const foodItem = await FoodItem.findById(req.params.id);
    if (!foodItem) return res.status(404).json({ message: 'Food listing not found' });
    if (foodItem.restaurant.toString() !== profile._id.toString()) {
      return res.status(401).json({ message: 'Not authorized to modify this listing' });
    }

    await FoodItem.findByIdAndDelete(req.params.id);
    res.json({ message: 'Food item deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all reservations for a restaurant
// @route   GET /api/restaurant/reservations
// @access  Private (Restaurant only)
const getRestaurantReservations = async (req, res) => {
  try {
    const profile = await getProfileOfUser(req.user._id);
    if (!profile) return res.status(404).json({ message: 'Restaurant profile not found' });

    const reservations = await Order.find({ restaurant: profile._id })
      .populate('customer', 'name email phoneNumber')
      .populate('foodItem', 'name originalPrice discountedPrice imagePath pickupStartTime pickupEndTime')
      .sort({ createdAt: -1 });

    res.json(reservations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update status of a reservation (collected / cancelled)
// @route   PUT /api/restaurant/reservations/:id
// @access  Private (Restaurant only)
const updateReservationStatus = async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid reservation ID' });
  }

  const { status } = req.body;
  if (!['reserved', 'collected', 'cancelled'].includes(status)) {
    return res.status(400).json({ message: 'Valid status (reserved, collected, cancelled) is required' });
  }

  try {
    const profile = await getProfileOfUser(req.user._id);
    if (!profile) return res.status(404).json({ message: 'Restaurant profile not found' });

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Reservation not found' });
    if (order.restaurant.toString() !== profile._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }
    if (order.status === status) {
      return res.status(400).json({ message: `Reservation is already in ${status} status` });
    }

    const previousStatus = order.status;
    if (status === 'cancelled' || (previousStatus === 'cancelled' && status === 'reserved')) {
      const foodItem = await FoodItem.findById(order.foodItem);
      if (foodItem) {
        if (status === 'reserved' && foodItem.quantity < order.quantity) {
          return res.status(400).json({ message: 'Not enough inventory to restore reservation' });
        }
        foodItem.quantity += status === 'cancelled' ? order.quantity : -order.quantity;
        foodItem.status = foodItem.quantity > 0 ? 'available' : 'sold-out';
        await foodItem.save();
      }
    }

    order.status = status;
    const updatedOrder = await order.save();
    res.json(updatedOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get dashboard metrics for restaurant
// @route   GET /api/restaurant/analytics
// @access  Private (Restaurant only)
const getRestaurantAnalytics = async (req, res) => {
  try {
    const profile = await getProfileOfUser(req.user._id);
    if (!profile) return res.status(404).json({ message: 'Restaurant profile not found' });

    const [orders, listings] = await Promise.all([
      Order.find({ restaurant: profile._id }),
      FoodItem.find({ restaurant: profile._id })
    ]);

    let totalRevenue = 0;
    let mealsSaved = 0;
    let activeReservationsCount = 0;

    for (const o of orders) {
      if (o.status === 'collected') {
        totalRevenue += o.totalPrice;
        mealsSaved += o.quantity;
      } else if (o.status === 'reserved') {
        activeReservationsCount += 1;
      }
    }

    const totalStockAvailable = listings.reduce(
      (sum, item) => (item.status === 'available' && item.quantity > 0 ? sum + item.quantity : sum),
      0
    );

    res.json({
      profileId: profile._id,
      restaurantName: profile.restaurantName,
      cuisineType: profile.cuisineType,
      isVerified: profile.isVerified,
      rating: profile.rating,
      ratingCount: profile.ratingCount,
      totalRevenue: Math.max(0, totalRevenue),
      mealsSaved: Math.max(0, mealsSaved),
      activeReservationsCount,
      totalOrdersCount: orders.length,
      totalStockAvailable
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Verify customer collection token (OTP) and mark order as collected
// @route   POST /api/restaurant/reservations/:id/verify
// @access  Private (Restaurant only)
const verifyReservationToken = async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid reservation ID' });
  }

  const cleanToken = String(req.body.token || '').trim();
  if (!isValidOtp(cleanToken)) {
    return res.status(400).json({ message: 'Please provide a valid 6-digit collection OTP code' });
  }

  try {
    const profile = await getProfileOfUser(req.user._id);
    if (!profile) return res.status(404).json({ message: 'Restaurant profile not found' });

    const order = await Order.findById(req.params.id)
      .populate('customer', 'name email phoneNumber')
      .populate('foodItem', 'name originalPrice discountedPrice imagePath pickupStartTime pickupEndTime');

    if (!order) return res.status(404).json({ message: 'Reservation not found' });
    if (order.restaurant.toString() !== profile._id.toString()) {
      return res.status(401).json({ message: 'Not authorized to manage this reservation' });
    }
    if (order.status !== 'reserved') {
      return res.status(400).json({ message: `Reservation is already in ${order.status} status` });
    }
    if (order.token !== cleanToken) {
      return res.status(400).json({ message: 'Invalid verification token. Please double-check the customer code.' });
    }

    order.status = 'collected';
    const updatedOrder = await order.save();
    res.json(updatedOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const parseQrPayload = (qrData, orderId, token) => {
  if (!qrData) return { orderId, token };
  if (typeof qrData === 'object') {
    return { orderId: qrData.orderId || orderId, token: qrData.token || token };
  }

  const raw = String(qrData).trim();
  try {
    const parsed = JSON.parse(raw);
    return { orderId: parsed.orderId || orderId, token: parsed.token || token };
  } catch {
    if (raw.startsWith('ORDER:')) {
      const [, parsedId, parsedToken] = raw.split(':');
      return { orderId: parsedId || orderId, token: parsedToken || token };
    }
    return { orderId, token: raw };
  }
};

// @desc    Scan and verify customer QR code payload to mark order as collected
// @route   POST /api/restaurant/reservations/scan-qr
// @access  Private (Restaurant only)
const scanAndVerifyQRCode = async (req, res) => {
  const { qrData, orderId, token } = req.body;
  if (!qrData && !orderId && !token) {
    return res.status(400).json({ message: 'Please provide QR code payload, Order ID, or OTP token' });
  }

  try {
    const profile = await getProfileOfUser(req.user._id);
    if (!profile) return res.status(404).json({ message: 'Restaurant profile not found' });

    const parsed = parseQrPayload(qrData, orderId, token);
    if (parsed.orderId && !isValidObjectId(parsed.orderId)) {
      return res.status(400).json({ message: 'Invalid Order ID format in QR payload' });
    }

    const query = parsed.orderId
      ? Order.findById(parsed.orderId)
      : Order.findOne({ token: parsed.token, restaurant: profile._id, status: 'reserved' });

    const order = await query
      .populate('customer', 'name email phoneNumber')
      .populate('foodItem', 'name originalPrice discountedPrice imagePath pickupStartTime pickupEndTime');

    if (!order) {
      return res.status(404).json({ message: 'Reservation not found for scanned QR code or OTP token.' });
    }
    if (order.restaurant.toString() !== profile._id.toString()) {
      return res.status(401).json({ message: 'Not authorized: This reservation belongs to another restaurant.' });
    }
    if (order.status !== 'reserved') {
      return res.status(400).json({ message: `Reservation is already in ${order.status} status.` });
    }
    if (parsed.token && order.token !== parsed.token) {
      return res.status(400).json({ message: 'Invalid verification token in QR code.' });
    }

    order.status = 'collected';
    const updatedOrder = await order.save();
    res.json({ message: 'Order verified and collected successfully!', order: updatedOrder });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  addFoodItem,
  getRestaurantFoodItems,
  updateFoodItem,
  deleteFoodItem,
  getRestaurantReservations,
  updateReservationStatus,
  getRestaurantAnalytics,
  verifyReservationToken,
  scanAndVerifyQRCode
};
