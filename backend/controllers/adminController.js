const User = require('../models/User');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Refund = require('../models/Refund');
const Notification = require('../models/Notification');

/**
 * @desc    Get dashboard metrics & stats
 * @route   GET /api/admin/stats
 * @access  Private/Admin
 */
const getStats = async (req, res, next) => {
  try {
    // 1. Core counters
    const totalUsers = await User.countDocuments({ role: 'user' });
    const totalBookings = await Booking.countDocuments();
    
    const flightBookings = await Booking.countDocuments({ bookingType: 'FLIGHT' });
    const hotelBookings = await Booking.countDocuments({ bookingType: 'HOTEL' });
    const busBookings = await Booking.countDocuments({ bookingType: 'BUS' });

    // 2. Revenue sums (Paid and confirmed)
    const paidBookings = await Booking.find({ paymentStatus: 'PAID', bookingStatus: 'CONFIRMED' });
    const totalRevenue = paidBookings.reduce((sum, b) => sum + b.totalAmount, 0);

    // 3. Refunds processing
    const pendingRefunds = await Refund.countDocuments({ status: 'PENDING' });
    const approvedRefundsList = await Refund.find({ status: 'APPROVED' });
    const totalRefundsGiven = approvedRefundsList.reduce((sum, r) => sum + r.amount, 0);

    // 4. Pending payments
    const pendingPayments = await Booking.countDocuments({ paymentStatus: 'PENDING', bookingStatus: 'PENDING' });

    // 5. Monthly Revenue Chart (Group by month of the current year)
    const monthlyRevenue = Array(12).fill(0).map((_, i) => ({
      month: new Date(2026, i, 1).toLocaleString('default', { month: 'short' }),
      revenue: 0,
      bookings: 0
    }));

    const allBookings = await Booking.find({ paymentStatus: 'PAID', bookingStatus: 'CONFIRMED' });
    allBookings.forEach(booking => {
      const month = new Date(booking.createdAt).getMonth();
      monthlyRevenue[month].revenue += booking.totalAmount;
      monthlyRevenue[month].bookings += 1;
    });

    // 6. Popular Destinations chart helper
    const destMap = {};
    allBookings.forEach(b => {
      const dest = b.travelDetails && b.travelDetails.to;
      if (dest) {
        // Strip code e.g. "Mumbai (BOM)" -> "Mumbai"
        const cleanName = dest.split(' ')[0];
        destMap[cleanName] = (destMap[cleanName] || 0) + 1;
      }
    });
    const popularDestinations = Object.keys(destMap).map(name => ({
      name,
      value: destMap[name]
    })).sort((a, b) => b.value - a.value).slice(0, 5);

    res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalBookings,
        flightBookings,
        hotelBookings,
        busBookings,
        totalRevenue,
        pendingRefunds,
        totalRefundsGiven,
        pendingPayments
      },
      charts: {
        monthlyRevenue,
        popularDestinations
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all bookings
 * @route   GET /api/admin/bookings
 * @access  Private/Admin
 */
const getAllBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find().populate('userId', 'name email').sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all refunds requests
 * @route   GET /api/admin/refunds
 * @access  Private/Admin
 */
const getAllRefunds = async (req, res, next) => {
  try {
    const refunds = await Refund.find()
      .populate('bookingId', 'bookingId bookingType totalAmount')
      .populate('userId', 'name email')
      .sort({ requestedAt: -1 });

    res.status(200).json({
      success: true,
      count: refunds.length,
      data: refunds
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Approve a refund
 * @route   POST /api/admin/refunds/:id/approve
 * @access  Private/Admin
 */
const approveRefund = async (req, res, next) => {
  try {
    const refund = await Refund.findById(req.params.id);

    if (!refund) {
      res.status(404);
      return next(new Error('Refund request not found'));
    }

    if (refund.status !== 'PENDING') {
      res.status(400);
      return next(new Error('Refund request already processed'));
    }

    // Update refund
    refund.status = 'APPROVED';
    refund.processedAt = new Date();
    await refund.save();

    // Update booking status
    const booking = await Booking.findById(refund.bookingId);
    if (booking) {
      booking.cancellationStatus = 'REFUNDED';
      await booking.save();
    }

    // Create Notification
    await Notification.create({
      userId: refund.userId,
      title: 'Refund Approved',
      message: `Your refund of INR ${refund.amount} for booking ${booking ? booking.bookingId : ''} has been approved and processed back to your original payment method.`,
      type: 'REFUND'
    });

    res.status(200).json({
      success: true,
      message: 'Refund approved and notification sent to user.',
      data: refund
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStats,
  getAllBookings,
  getAllRefunds,
  approveRefund
};
