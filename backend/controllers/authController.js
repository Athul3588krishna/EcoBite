const jwt = require('jsonwebtoken');
const User = require('../models/User');
const RestaurantProfile = require('../models/RestaurantProfile');
const { sendOTP } = require('../config/mailer');
const { isValidEmail, isValidPhone, isValidPassword, isValidName, isValidOtp } = require('../utils/validation');

const JWT_SECRET = process.env.JWT_SECRET || 'surplus_food_secret_key_12345';

const generateToken = (id) => jwt.sign({ id }, JWT_SECRET, { expiresIn: '30d' });

const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();

const getRestaurantProfile = async (user) => {
  if (user.role !== 'restaurant') return null;
  return RestaurantProfile.findOne({ user: user._id });
};

const formatUserResponse = (user, restaurantProfile = null, includeToken = true) => {
  const payload = {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phoneNumber: user.phoneNumber,
    restaurantProfile
  };

  if (includeToken) {
    payload.token = generateToken(user._id);
  }
  return payload;
};

// @desc    Register a new user & print OTP in terminal
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  const name = req.body.name?.trim();
  const email = req.body.email?.trim().toLowerCase();
  const phoneNumber = req.body.phoneNumber?.trim();
  const password = req.body.password;
  const userRole = req.body.role === 'restaurant' ? 'restaurant' : 'customer';

  const restaurantName = req.body.restaurantName?.trim();
  const address = req.body.address?.trim();
  const cuisineType = req.body.cuisineType?.trim();
  const description = req.body.description?.trim() || '';

  if (!name || !isValidName(name)) {
    return res.status(400).json({ message: 'Full name is required and must be between 2 and 100 characters' });
  }
  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ message: 'Please provide a valid email address' });
  }
  if (!password || !isValidPassword(password)) {
    return res.status(400).json({ message: 'Password must be at least 6 characters long' });
  }
  if (!phoneNumber || !isValidPhone(phoneNumber)) {
    return res.status(400).json({ message: 'Please provide a valid phone number with at least 10 digits' });
  }

  if (userRole === 'restaurant') {
    if (!restaurantName || restaurantName.length < 2) {
      return res.status(400).json({ message: 'Restaurant name is required and must be at least 2 characters' });
    }
    if (!address || address.length < 5) {
      return res.status(400).json({ message: 'Street address is required and must be at least 5 characters' });
    }
    if (!cuisineType || cuisineType.length < 2) {
      return res.status(400).json({ message: 'Cuisine category is required and must be at least 2 characters' });
    }
  }

  try {
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    const otpCode = generateOtp();
    const otpExpiry = new Date(Date.now() + 15 * 60 * 1000);

    const user = await User.create({
      name,
      email,
      password,
      role: userRole,
      phoneNumber,
      isVerified: false,
      otpCode,
      otpExpiry
    });

    if (user.role === 'restaurant') {
      await RestaurantProfile.create({
        user: user._id,
        restaurantName,
        address,
        cuisineType,
        description,
        isVerified: false
      });
    }

    sendOTP(user.email, otpCode);

    res.status(201).json({
      message: 'Registration successful. Check the terminal for your OTP.',
      email: user.email,
      role: user.role
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Verify OTP to activate account
// @route   POST /api/auth/verify-otp
// @access  Public
const verifyOTP = async (req, res) => {
  const email = req.body.email?.trim().toLowerCase();
  const otp = String(req.body.otp || '').trim();

  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ message: 'Please provide a valid email address' });
  }
  if (!otp || !isValidOtp(otp)) {
    return res.status(400).json({ message: 'Please enter a valid 6-digit verification code' });
  }

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'User account not found' });
    }
    if (user.isVerified) {
      return res.status(400).json({ message: 'This account is already verified' });
    }
    if (user.otpCode !== otp) {
      return res.status(400).json({ message: 'Invalid OTP code. Check the terminal and try again.' });
    }
    if (new Date(user.otpExpiry) < new Date()) {
      return res.status(400).json({ message: 'Verification OTP code has expired. Please register again.' });
    }

    user.isVerified = true;
    user.otpCode = '';
    user.otpExpiry = undefined;
    await user.save();

    const restaurantProfile = await getRestaurantProfile(user);
    res.status(200).json(formatUserResponse(user, restaurantProfile, true));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  const email = req.body.email?.trim().toLowerCase();
  const { password } = req.body;

  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ message: 'Please provide a valid email address' });
  }
  if (!password) {
    return res.status(400).json({ message: 'Password is required' });
  }

  try {
    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!user.isVerified) {
      if (!user.otpCode || !user.otpExpiry || new Date(user.otpExpiry) < new Date()) {
        user.otpCode = generateOtp();
        user.otpExpiry = new Date(Date.now() + 15 * 60 * 1000);
        await user.save();
      }
      sendOTP(user.email, user.otpCode);

      return res.status(401).json({
        message: 'Account is unverified. Check the terminal for your OTP.',
        email: user.email,
        needsVerification: true
      });
    }

    const restaurantProfile = await getRestaurantProfile(user);
    res.json(formatUserResponse(user, restaurantProfile, true));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const restaurantProfile = await getRestaurantProfile(user);
    res.json(formatUserResponse(user, restaurantProfile, false));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (req.body.name !== undefined) {
      const trimmedName = req.body.name.trim();
      if (!isValidName(trimmedName)) {
        return res.status(400).json({ message: 'Name must be between 2 and 100 characters' });
      }
      user.name = trimmedName;
    }

    if (req.body.phoneNumber !== undefined) {
      const trimmedPhone = req.body.phoneNumber.trim();
      if (!isValidPhone(trimmedPhone)) {
        return res.status(400).json({ message: 'Phone number must have at least 10 digits' });
      }
      user.phoneNumber = trimmedPhone;
    }

    if (req.body.password) {
      if (!isValidPassword(req.body.password)) {
        return res.status(400).json({ message: 'New password must be at least 6 characters long' });
      }
      user.password = req.body.password;
    }

    const updatedUser = await user.save();

    let updatedProfile = null;
    if (user.role === 'restaurant') {
      const profile = await RestaurantProfile.findOne({ user: user._id });
      if (profile) {
        if (req.body.restaurantName !== undefined) {
          const rName = req.body.restaurantName.trim();
          if (rName.length < 2) {
            return res.status(400).json({ message: 'Restaurant name must be at least 2 characters' });
          }
          profile.restaurantName = rName;
        }
        if (req.body.address !== undefined) {
          const addr = req.body.address.trim();
          if (addr.length < 5) {
            return res.status(400).json({ message: 'Street address must be at least 5 characters' });
          }
          profile.address = addr;
        }
        if (req.body.cuisineType !== undefined) {
          const cType = req.body.cuisineType.trim();
          if (cType.length < 2) {
            return res.status(400).json({ message: 'Cuisine category must be at least 2 characters' });
          }
          profile.cuisineType = cType;
        }
        if (req.body.description !== undefined) profile.description = req.body.description.trim();
        if (req.body.latitude !== undefined) profile.latitude = req.body.latitude;
        if (req.body.longitude !== undefined) profile.longitude = req.body.longitude;
        if (req.file) profile.imagePath = `/uploads/${req.file.filename}`;

        updatedProfile = await profile.save();
      }
    }

    res.json(formatUserResponse(updatedUser, updatedProfile, true));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  registerUser,
  verifyOTP,
  loginUser,
  getUserProfile,
  updateUserProfile
};
