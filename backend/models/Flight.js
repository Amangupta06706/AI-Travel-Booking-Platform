const mongoose = require('mongoose');

const FlightSchema = new mongoose.Schema({
  airline: {
    type: String,
    required: true
  },
  logo: {
    type: String, // URL or local path
    default: '/assets/airlines/default.png'
  },
  flightNumber: {
    type: String,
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
  stops: {
    type: Number,
    default: 0
  },
  class: {
    type: String,
    enum: ['Economy', 'Business'],
    default: 'Economy'
  },
  price: {
    type: Number,
    required: true
  },
  baggage: {
    type: String,
    default: 'Cabin: 7kg, Check-in: 15kg'
  },
  availableSeats: {
    type: Number,
    required: true,
    default: 60
  },
  seatMap: [
    {
      seatId: { type: String, required: true },
      isBooked: { type: Boolean, default: false },
      class: { type: String, enum: ['Economy', 'Business'], default: 'Economy' }
    }
  ],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Flight', FlightSchema);
