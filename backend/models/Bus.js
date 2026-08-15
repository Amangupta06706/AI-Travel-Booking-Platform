const mongoose = require('mongoose');

const SeatSchema = new mongoose.Schema({
  seatId: { type: String, required: true },
  isBooked: { type: Boolean, default: false },
  type: { type: String, enum: ['Sleeper', 'Seater'], default: 'Seater' }
});

const BusSchema = new mongoose.Schema({
  operator: {
    type: String,
    required: true
  },
  busType: {
    type: String, // AC Sleeper, AC Seater, Non-AC Seater etc.
    required: true
  },
  from: {
    type: String,
    required: true
  },
  to: {
    type: String,
    required: true
  },
  departureTime: {
    type: Date,
    required: true
  },
  arrivalTime: {
    type: Date,
    required: true
  },
  duration: {
    type: String,
    required: true
  },
  availableSeats: {
    type: Number,
    required: true,
    default: 30
  },
  rating: {
    type: Number,
    default: 4.0,
    min: 0,
    max: 5
  },
  price: {
    type: Number,
    required: true
  },
  seatLayout: [SeatSchema],
  boardingPoints: {
    type: [String],
    default: []
  },
  droppingPoints: {
    type: [String],
    default: []
  },
  cancellationPolicy: {
    type: String,
    default: 'Cancel up to 24 hours before departure for a 90% refund. Cancellations within 24 hours are non-refundable.'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Bus', BusSchema);
