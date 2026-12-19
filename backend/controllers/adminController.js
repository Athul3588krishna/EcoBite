const User = require('../models/User');
const RestaurantProfile = require('../models/RestaurantProfile');
const FoodItem = require('../models/FoodItem');
const Order = require('../models/Order');
const { isValidObjectId } = require('../utils/validation');

// @desc    Get all unverified restaurant profiles
// @route   GET /api/admin/pending-restaurants
// @access  Private (Admin only)
const getPendingRestaurants = async (req, res) => {
  try {
    const pending = await RestaurantProfile.find({ isVerified: false })
      .populate('user', 'name email phoneNumber createdAt');
    res.json(pending);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Approve/Verify a restaurant profile
// @route   PUT /api/admin/verify-restaurant/:id
// @access  Private (Admin only)
const verifyRestaurant = async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid restaurant profile ID' });
  }

  const { action } = req.body;
  if (!['approve', 'reject'].includes(action)) {
    return res.status(400).json({ message: 'Invalid action. Action must be approve or reject.' });
  }

  try {
    const profile = await RestaurantProfile.findById(req.params.id);
    if (!profile) {
      return res.status(404).json({ message: 'Restaurant profile not found' });
    }

    if (action === 'approve') {
      profile.isVerified = true;
      await profile.save();
      return res.json({ message: 'Restaurant profile approved successfully', profile });
    }

    await RestaurantProfile.findByIdAndDelete(req.params.id);
    await User.findByIdAndDelete(profile.user);
    res.json({ message: 'Restaurant profile rejected and account removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all users in the system
// @route   GET /api/admin/users
// @access  Private (Admin only)
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all food listings (for monitoring)
// @route   GET /api/admin/listings
// @access  Private (Admin only)
const getAllListings = async (req, res) => {
  try {
    const listings = await FoodItem.find({})
      .populate('restaurant', 'restaurantName address cuisineType rating')
      .sort({ createdAt: -1 });
    res.json(listings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Remove all expired food listings from the database
// @route   DELETE /api/admin/listings/expired
// @access  Private (Admin only)
const removeExpiredListings = async (req, res) => {
  try {
    const result = await FoodItem.deleteMany({ expiryDate: { $lt: new Date() } });
    res.json({
      message: 'Cleaned up expired listings successfully.',
      deletedCount: result.deletedCount
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get system-wide analytics for admin dashboard
// @route   GET /api/admin/analytics
// @access  Private (Admin only)
const getDashboardAnalytics = async (req, res) => {
  try {
    const [
      totalCustomers,
      totalRestaurants,
      verifiedRestaurants,
      pendingRestaurants,
      totalListings,
      activeListings,
      orders
    ] = await Promise.all([
      User.countDocuments({ role: 'customer' }),
      User.countDocuments({ role: 'restaurant' }),
      RestaurantProfile.countDocuments({ isVerified: true }),
      RestaurantProfile.countDocuments({ isVerified: false }),
      FoodItem.countDocuments({}),
      FoodItem.countDocuments({ expiryDate: { $gt: new Date() }, quantity: { $gt: 0 }, status: 'available' }),
      Order.find({})
    ]);

    let totalSales = 0;
    let totalMealsSaved = 0;
    let totalCollectedOrders = 0;
    let totalActiveReservations = 0;
    let totalCancelledOrders = 0;

    for (const o of orders) {
      if (o.status === 'collected') {
        totalSales += o.totalPrice;
        totalMealsSaved += o.quantity;
        totalCollectedOrders += 1;
      } else if (o.status === 'reserved') {
        totalActiveReservations += 1;
      } else if (o.status === 'cancelled') {
        totalCancelledOrders += 1;
      }
    }

    res.json({
      totalCustomers,
      totalRestaurants,
      verifiedRestaurants,
      pendingRestaurants,
      totalListings,
      activeListings,
      totalSales,
      totalMealsSaved,
      totalOrders: orders.length,
      totalCollectedOrders,
      totalActiveReservations,
      totalCancelledOrders
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getPendingRestaurants,
  verifyRestaurant,
  getAllUsers,
  getAllListings,
  removeExpiredListings,
  getDashboardAnalytics
};
