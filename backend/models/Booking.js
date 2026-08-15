const mongoose = require('mongoose');

const PassengerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  age: { type: Number, required: true },
  gender: { type: String, enum: ['Male', 'Female', 'Other'], required: true },
  seatNo: { type: String }
});

const BookingSchema = new mongoose.Schema({
  bookingId: {
    type: String,
    required: true,
    unique: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  bookingType: {
    type: String,
    enum: ['FLIGHT', 'HOTEL', 'BUS'],
    required: true
  },
  itemId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  passengerDetails: [PassengerSchema], // for flights & buses
  guestDetails: [
    {
      name: { type: String, required: true },
      age: { type: Number },
      gender: { type: String }
    }
  ], // for hotels
  seatDetails: [String], // selected seats (flight/bus)
  hotelDetails: {
    roomType: { type: String },
    checkIn: { type: Date },
    checkOut: { type: Date },
    rooms: { type: Number },
    guests: { type: Number }
  },
  travelDetails: {
    from: { type: String },
    to: { type: String },
    departureTime: { type: Date },
    arrivalTime: { type: Date },
    carrier: { type: String }, // airline or bus operator
    number: { type: String }  // flight number or bus plate/type
  },
  totalAmount: {
    type: Number,
    required: true
  },
  paymentId: {
    type: String // razorpay_payment_id
  },
  paymentStatus: {
    type: String,
    enum: ['PENDING', 'PAID', 'FAILED'],
    default: 'PENDING'
  },
  bookingStatus: {
    type: String,
    enum: ['PENDING', 'CONFIRMED', 'CANCELLED'],
    default: 'PENDING'
  },
  cancellationStatus: {
    type: String,
    enum: ['NONE', 'REQUESTED', 'REFUNDED'],
    default: 'NONE'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Booking', BookingSchema);
