const Booking = require('../models/Booking');
const Refund = require('../models/Refund');
const Flight = require('../models/Flight');
const Hotel = require('../models/Hotel');
const Bus = require('../models/Bus');
const Notification = require('../models/Notification');
const flightService = require('../services/flightService');
const hotelService = require('../services/hotelService');
const busService = require('../services/busService');
const { generateTicketPDF } = require('../utils/pdfGenerator');
const crypto = require('crypto');

/**
 * @desc    Create a new booking (starts in PENDING state)
 * @route   POST /api/bookings
 * @access  Private
 */
const createBooking = async (req, res, next) => {
  const { bookingType, itemId, passengerDetails, guestDetails, seatDetails, hotelDetails, travelDetails, totalAmount } = req.body;

  try {
    // 1. Generate a unique PNR/Booking ID
    const pnrPrefix = bookingType.substring(0, 3);
    const randomHex = crypto.randomBytes(3).toString('hex').toUpperCase();
    const bookingId = `${pnrPrefix}${randomHex}`;

    // 2. Double-check item availability & temporarily block seats/rooms
    if (bookingType === 'FLIGHT') {
      await flightService.bookSeats(itemId, seatDetails);
    } else if (bookingType === 'BUS') {
      await busService.bookSeats(itemId, seatDetails);
    } else if (bookingType === 'HOTEL') {
      await hotelService.bookRoom(itemId, hotelDetails.roomType, hotelDetails.rooms || 1);
    }

    // 3. Create the booking document in PENDING state
    const booking = await Booking.create({
      bookingId,
      userId: req.user.id,
      bookingType,
      itemId,
      passengerDetails,
      guestDetails,
      seatDetails,
      hotelDetails,
      travelDetails,
      totalAmount,
      bookingStatus: 'PENDING'
    });

    res.status(201).json({
      success: true,
      data: booking
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get booking details
 * @route   GET /api/bookings/:id
 * @access  Private
 */
const getBookingById = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      res.status(404);
      return next(new Error('Booking not found'));
    }

    // Check ownership or if user is admin
    if (booking.userId.toString() !== req.user.id && req.user.role !== 'admin') {
      res.status(403);
      return next(new Error('Not authorized to view this booking'));
    }

    res.status(200).json({
      success: true,
      data: booking
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all bookings for logged-in user
 * @route   GET /api/bookings
 * @access  Private
 */
const getUserBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ userId: req.user.id }).sort({ createdAt: -1 });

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
 * @desc    Cancel a booking and request a refund
 * @route   POST /api/bookings/:id/cancel
 * @access  Private
 */
const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      res.status(404);
      return next(new Error('Booking not found'));
    }

    // Ownership check
    if (booking.userId.toString() !== req.user.id && req.user.role !== 'admin') {
      res.status(403);
      return next(new Error('Not authorized to cancel this booking'));
    }

    if (booking.bookingStatus === 'CANCELLED') {
      res.status(400);
      return next(new Error('Booking is already cancelled'));
    }

    // 1. Release the inventory (seats/rooms)
    if (booking.bookingType === 'FLIGHT') {
      await flightService.releaseSeats(booking.itemId, booking.seatDetails);
    } else if (booking.bookingType === 'BUS') {
      await busService.releaseSeats(booking.itemId, booking.seatDetails);
    } else if (booking.bookingType === 'HOTEL') {
      await hotelService.releaseRoom(booking.itemId, booking.hotelDetails.roomType, booking.hotelDetails.rooms || 1);
    }

    // 2. Update booking status
    booking.bookingStatus = 'CANCELLED';
    booking.cancellationStatus = 'REQUESTED';
    await booking.save();

    // 3. Calculate refund amount (simulate 10% cancellation charges)
    const cancellationCharges = Math.round(booking.totalAmount * 0.1);
    const refundAmount = Math.max(0, booking.totalAmount - cancellationCharges);

    // Create Refund request
    await Refund.create({
      bookingId: booking._id,
      userId: booking.userId,
      amount: refundAmount,
      cancellationCharges,
      status: 'PENDING'
    });

    // Create a notification
    await Notification.create({
      userId: booking.userId,
      title: 'Booking Cancelled',
      message: `Your booking ${booking.bookingId} has been cancelled successfully. Refund of INR ${refundAmount} (after INR ${cancellationCharges} cancellation fee) is processing.`,
      type: 'REFUND'
    });

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully. Refund request initiated.',
      data: booking
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Download Ticket PDF
 * @route   GET /api/bookings/:id/ticket
 * @access  Private
 */
const downloadTicketPDF = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      res.status(404);
      return next(new Error('Booking not found'));
    }

    // Ownership or admin check
    if (booking.userId.toString() !== req.user.id && req.user.role !== 'admin') {
      res.status(403);
      return next(new Error('Not authorized to access this ticket'));
    }

    // Send PDF header
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=Ticket-${booking.bookingId}.pdf`);

    // Stream PDF
    await generateTicketPDF(booking, res);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createBooking,
  getBookingById,
  getUserBookings,
  cancelBooking,
  downloadTicketPDF
};
