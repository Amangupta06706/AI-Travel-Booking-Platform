const axios = require('axios');

const testLiveServer = async () => {
  const API_URL = 'http://localhost:5000/api';
  console.log(`Sending test requests to live server at ${API_URL}...`);
  
  try {
    // 1. Register a test user
    const email = `test_${Date.now()}@example.com`;
    console.log(`Registering user: ${email}...`);
    const regRes = await axios.post(`${API_URL}/auth/register`, {
      name: 'Test Runner',
      email: email,
      password: 'password123'
    });

    const token = regRes.data.token;
    console.log('Registration success! Token acquired.');

    // 2. Fetch flights to get an itemId
    console.log('Fetching flights to get a valid flight ID...');
    const flightsRes = await axios.get(`${API_URL}/flights/search?from=Delhi&to=Mumbai`);
    const flight = flightsRes.data.data[0];
    if (!flight) {
      throw new Error('No flights found to test booking with.');
    }
    console.log(`Found flight: ${flight.flightNumber} (${flight._id})`);

    // 3. Attempt to create a PENDING booking
    console.log('Attempting to create a booking with status PENDING...');
    const bookingRes = await axios.post(
      `${API_URL}/bookings`,
      {
        bookingType: 'FLIGHT',
        itemId: flight._id,
        passengerDetails: [{ name: 'John Test', age: 30, gender: 'Male' }],
        seatDetails: [flight.seatMap.find(s => !s.isBooked).seatId],
        totalAmount: flight.price,
        travelDetails: {
          from: flight.from,
          to: flight.to,
          departureTime: flight.departureTime,
          arrivalTime: flight.arrivalTime,
          carrier: flight.airline,
          number: flight.flightNumber
        }
      },
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );

    console.log('Success! Live server created booking successfully. Response code:', bookingRes.status);
    console.log('Booking PNR:', bookingRes.data.data.bookingId);
    process.exit(0);
  } catch (error) {
    if (error.response) {
      console.error('FAIL: Live server returned error status:', error.response.status);
      console.error('Error Details:', JSON.stringify(error.response.data));
    } else {
      console.error('FAIL: Request failed:', error.message);
    }
    process.exit(1);
  }
};

testLiveServer();
