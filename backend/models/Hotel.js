const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema({
  username: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true },
  date: { type: Date, default: Date.now }
});

const RoomTypeSchema = new mongoose.Schema({
  name: { type: String, required: true }, // e.g. Deluxe Room, Suite
  pricePerNight: { type: Number, required: true },
  totalRooms: { type: Number, required: true, default: 10 },
  availableRooms: { type: Number, required: true, default: 10 },
  amenities: [String],
  cancelPolicy: { type: String, default: 'Free cancellation within 24 hours' }
});

const HotelSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  images: {
    type: [String],
    default: []
  },
  location: {
    type: String,
    required: true
  },
  rating: {
    type: Number,
    default: 4.0,
    min: 0,
    max: 5
  },
  reviews: [ReviewSchema],
  description: {
    type: String,
    required: true
  },
  amenities: {
    type: [String],
    default: []
  },
  roomTypes: [RoomTypeSchema],
  breakfastIncluded: {
    type: Boolean,
    default: false
  },
  nearbyAttractions: {
    type: [String],
    default: []
  },
  lat: {
    type: Number
  },
  lng: {
    type: Number
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Hotel', HotelSchema);
