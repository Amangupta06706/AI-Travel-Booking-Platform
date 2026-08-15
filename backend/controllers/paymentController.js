const paymentService = require('../services/paymentService');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const Notification = require('../models/Notification');

/**
 * @desc    Create a new payment order
 * @route   POST /api/payments/create-order
 * @access  Private
 */
const createOrder = async (req, res, next) => {
  const { amount, bookingId } = req.body;

  try {
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      res.status(404);
      return next(new Error('Booking not found'));
    }

    // Generate receipt ID
    const receipt = `rcpt_${booking.bookingId}`;

    // Create order using payment service
    const order = await paymentService.createOrder(amount, receipt);

    // Save payment details in CREATED status
    await Payment.create({
      razorpayOrderId: order.id,
      bookingId: booking._id,
      userId: req.user.id,
      amount: amount,
      status: 'CREATED'
    });

    res.status(200).json({
      success: true,
      data: order
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Verify payment signature and confirm booking
 * @route   POST /api/payments/verify
 * @access  Private
 */
const verifyPayment = async (req, res, next) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingId } = req.body;

  try {
    // 1. Verify payment signature
    const isValid = paymentService.verifySignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (!isValid) {
      // Mark payment as FAILED
      await Payment.findOneAndUpdate(
        { razorpayOrderId: razorpay_order_id },
        { status: 'FAILED' }
      );

      res.status(400);
      return next(new Error('Payment signature verification failed. Untrusted request.'));
    }

    // 2. Fetch and update payment record
    const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
    if (payment) {
      payment.razorpayPaymentId = razorpay_payment_id;
      payment.razorpaySignature = razorpay_signature;
      payment.status = 'SUCCESS';
      payment.verifiedAt = new Date();
      await payment.save();
    }

    // 3. Confirm booking & mark as paid
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      res.status(404);
      return next(new Error('Booking not found for payment verification'));
    }

    booking.paymentStatus = 'PAID';
    booking.bookingStatus = 'CONFIRMED';
    booking.paymentId = razorpay_payment_id;
    await booking.save();

    // 4. Update the Payment document with Booking reference if missing
    if (payment && !payment.bookingId) {
      payment.bookingId = booking._id;
      await payment.save();
    }

    // 5. Generate confirmation notifications (In-app + simulated Email)
    await Notification.create({
      userId: req.user.id,
      title: 'Booking Confirmed!',
      message: `Congratulations! Your ${booking.bookingType} booking (ID: ${booking.bookingId}) has been successfully confirmed. You can now download your e-ticket/voucher.`,
      type: 'BOOKING'
    });

    console.log(`[SIMULATED EMAIL] Sending booking confirmation email to ${req.user.email} for booking ${booking.bookingId}...`);

    res.status(200).json({
      success: true,
      message: 'Payment verified and booking confirmed successfully.',
      data: booking
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  verifyPayment
};
