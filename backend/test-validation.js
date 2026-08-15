const mongoose = require('mongoose');
const Booking = require('./models/Booking');

const testValidation = async () => {
  try {
    console.log('Compiling Booking model...');
    console.log('Schema enum for bookingStatus:', Booking.schema.path('bookingStatus').enumValues);
    
    // Create a mock booking object to validate
    const mockBooking = new Booking({
      bookingId: 'FLIGHT_TEST',
      userId: new mongoose.Types.ObjectId(),
      bookingType: 'FLIGHT',
      itemId: new mongoose.Types.ObjectId(),
      totalAmount: 100,
      bookingStatus: 'PENDING'
    });

    console.log('Validating booking with bookingStatus: PENDING...');
    await mockBooking.validate();
    console.log('Success! Validation passed. PENDING is a valid bookingStatus.');
    process.exit(0);
  } catch (error) {
    console.error('Validation failed:', error.message);
    process.exit(1);
  }
};

testValidation();
