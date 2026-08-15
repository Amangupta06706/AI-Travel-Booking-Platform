const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Flight = require('../models/Flight');
const Hotel = require('../models/Hotel');
const Bus = require('../models/Bus');
const User = require('../models/User');

dotenv.config();

// Helper to generate dates relative to today
const getRelativeDate = (daysOffset, hours, minutes) => {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

// Seat generators
const generateFlightSeats = () => {
  const seats = [];
  const rows = ['A', 'B', 'C', 'D', 'E', 'F'];
  for (let r = 1; r <= 10; r++) {
    for (const col of rows) {
      seats.push({
        seatId: `${r}${col}`,
        isBooked: Math.random() < 0.25, // 25% seats booked
        class: r <= 2 ? 'Business' : 'Economy'
      });
    }
  }
  return seats;
};

const generateBusSeats = () => {
  const seats = [];
  const rows = ['A', 'B'];
  for (let r = 1; r <= 15; r++) {
    for (const col of rows) {
      seats.push({
        seatId: `${col}${r}`,
        isBooked: Math.random() < 0.3, // 30% seats booked
        type: r > 10 ? 'Sleeper' : 'Seater'
      });
    }
  }
  return seats;
};

const seedData = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/travelease';
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB for seeding...');

    // Clear existing collections
    await Flight.deleteMany({});
    await Hotel.deleteMany({});
    await Bus.deleteMany({});
    console.log('Cleared existing flights, hotels, and buses.');

    // 1. SEED FLIGHTS
    const flights = [];
    const airlines = [
      { name: 'Indigo', prefix: '6E', logo: 'indigo.png' },
      { name: 'Air India', prefix: 'AI', logo: 'airindia.png' },
      { name: 'Vistara', prefix: 'UK', logo: 'vistara.png' },
      { name: 'SpiceJet', prefix: 'SG', logo: 'spicejet.png' }
    ];

    const flightRoutes = [
      { from: 'Delhi (DEL)', to: 'Mumbai (BOM)', duration: '2h 15m', basePrice: 4500, stops: 0 },
      { from: 'Mumbai (BOM)', to: 'Delhi (DEL)', duration: '2h 20m', basePrice: 4600, stops: 0 },
      { from: 'Delhi (DEL)', to: 'Bangalore (BLR)', duration: '2h 45m', basePrice: 5800, stops: 0 },
      { from: 'Bangalore (BLR)', to: 'Delhi (DEL)', duration: '2h 50m', basePrice: 5900, stops: 0 },
      { from: 'Delhi (DEL)', to: 'Goa (GOI)', duration: '2h 35m', basePrice: 6500, stops: 0 },
      { from: 'Goa (GOI)', to: 'Delhi (DEL)', duration: '2h 40m', basePrice: 6400, stops: 0 },
      { from: 'Mumbai (BOM)', to: 'Goa (GOI)', duration: '1h 15m', basePrice: 3200, stops: 0 },
      { from: 'Goa (GOI)', to: 'Mumbai (BOM)', duration: '1h 20m', basePrice: 3100, stops: 0 }
    ];

    // Seed flights for the next 7 days
    for (let day = 0; day < 7; day++) {
      for (const route of flightRoutes) {
        // Create 2 flights per route per day (morning and evening)
        const times = [
          { depH: 7, depM: 30, arrH: 9, arrM: 45 },
          { depH: 18, depM: 15, arrH: 20, arrM: 30 }
        ];

        times.forEach((time, index) => {
          const airline = airlines[Math.floor(Math.random() * airlines.length)];
          const depTime = getRelativeDate(day, time.depH, time.depM);
          const arrTime = getRelativeDate(day, time.arrH, time.arrM);
          const flightNum = `${airline.prefix}-${100 + Math.floor(Math.random() * 900)}`;

          flights.push({
            airline: airline.name,
            logo: `/assets/airlines/${airline.logo}`,
            flightNumber: flightNum,
            from: route.from,
            to: route.to,
            departureTime: depTime,
            arrivalTime: arrTime,
            duration: route.duration,
            stops: route.stops,
            class: Math.random() > 0.5 ? 'Economy' : 'Business',
            price: route.basePrice + (index * 800) + (Math.random() > 0.5 ? 400 : -200),
            baggage: 'Cabin: 7kg, Check-in: 15kg',
            availableSeats: 45,
            seatMap: generateFlightSeats()
          });
        });
      }
    }
    await Flight.insertMany(flights);
    console.log(`Seeded ${flights.length} flights!`);

    // 2. SEED HOTELS
    const hotelsData = [
      {
        name: 'The Taj Mahal Palace',
        location: 'Mumbai',
        images: [
          'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=800&q=80'
        ],
        rating: 4.9,
        description: 'Overlooking the majestic Gateway of India, The Taj Mahal Palace is a legendary hotel in Mumbai, offering luxury rooms, a world-class spa, and dynamic dining options since 1903.',
        amenities: ['Free WiFi', 'Pool', 'Fitness Center', 'Spa', 'Bar', 'Valet Parking', 'Air Conditioning'],
        breakfastIncluded: true,
        nearbyAttractions: ['Gateway of India', 'Marine Drive', 'Colaba Causeway'],
        lat: 18.9218,
        lng: 72.8333,
        roomTypes: [
          { name: 'Luxury Grande Room (City View)', pricePerNight: 12000, totalRooms: 20, availableRooms: 12, amenities: ['King Bed', 'Minibar', 'City View'], cancelPolicy: 'Free cancellation 24h prior' },
          { name: 'Taj Club Room (Sea View)', pricePerNight: 20000, totalRooms: 10, availableRooms: 5, amenities: ['Club Lounge Access', 'Sea View', 'Airport Transfer'], cancelPolicy: 'Free cancellation 48h prior' }
        ],
        reviews: [
          { username: 'Rajesh K.', rating: 5, comment: 'Absolutely mesmerizing stay! The heritage wing is beautiful.', date: new Date() },
          { username: 'Sarah M.', rating: 4, comment: 'Excellent service, but check-in was slightly delayed.', date: new Date() }
        ]
      },
      {
        name: 'Novotel Mumbai Juhu Beach',
        location: 'Mumbai',
        images: [
          'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80'
        ],
        rating: 4.4,
        description: 'Novotel Mumbai Juhu Beach is located directly on Juhu Beach, offering breathtaking sunset views over the Arabian Sea, modern guest rooms, and an outdoor swimming pool.',
        amenities: ['Free WiFi', 'Pool', 'Gym', 'Sea View', 'Bar', 'Kids Play Area'],
        breakfastIncluded: false,
        nearbyAttractions: ['Juhu Beach', 'ISKCON Temple', 'Prithvi Theatre'],
        lat: 19.1012,
        lng: 72.8258,
        roomTypes: [
          { name: 'Superior Room (Queen Bed)', pricePerNight: 7500, totalRooms: 30, availableRooms: 18, amenities: ['Queen Bed', 'AC', 'Workspace'], cancelPolicy: 'Non-refundable' },
          { name: 'Premier Sea View Room', pricePerNight: 10500, totalRooms: 15, availableRooms: 8, amenities: ['King Bed', 'Sea View', 'Mini Fridge'], cancelPolicy: 'Free cancellation 24h prior' }
        ],
        reviews: [
          { username: 'Ananya S.', rating: 4, comment: 'Loved the pool and the proximity to the beach!', date: new Date() }
        ]
      },
      {
        name: 'The Leela Palace Delhi',
        location: 'Delhi',
        images: [
          'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=800&q=80'
        ],
        rating: 4.8,
        description: 'Located in Chanakyapuri, the diplomatic enclave of New Delhi, The Leela Palace represents a blend of Lutyens architecture and royal Indian culture with exquisite rooftop pools and grand dining options.',
        amenities: ['Rooftop Pool', 'Free WiFi', 'Luxury Spa', 'Fine Dining', 'Gym', '24h Butler'],
        breakfastIncluded: true,
        nearbyAttractions: ['India Gate', 'Rashtrapati Bhavan', 'Qutub Minar'],
        lat: 28.5796,
        lng: 77.1952,
        roomTypes: [
          { name: 'Grande Deluxe Room', pricePerNight: 11000, totalRooms: 25, availableRooms: 15, amenities: ['King Bed', 'Marble Bath', 'Rain Shower'], cancelPolicy: 'Free cancellation 24h prior' },
          { name: 'Royal Club Suite', pricePerNight: 22000, totalRooms: 8, availableRooms: 4, amenities: ['Club Access', 'Airport Pick-up', 'Premium Spirits'], cancelPolicy: 'Free cancellation 48h prior' }
        ],
        reviews: [
          { username: 'Vikram A.', rating: 5, comment: 'Simply the best luxury hotel in Delhi. Exceptional hospitality.', date: new Date() }
        ]
      },
      {
        name: 'Red Fox Hotel Delhi Airport',
        location: 'Delhi',
        images: [
          'https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&w=800&q=80'
        ],
        rating: 4.1,
        description: 'Conveniently located near the Indira Gandhi International Airport (Aerocity), Red Fox Hotel provides smart, clean, and highly functional rooms for budget-conscious travelers.',
        amenities: ['Free WiFi', 'Fitness Center', 'Airport Shuttle', 'Restaurant', 'Meeting Rooms'],
        breakfastIncluded: true,
        nearbyAttractions: ['Aerocity Mall', 'Cyber Hub Gurgaon'],
        lat: 28.5492,
        lng: 77.1215,
        roomTypes: [
          { name: 'Standard Room', pricePerNight: 3500, totalRooms: 50, availableRooms: 35, amenities: ['Twin Beds', 'AC', 'Tea/Coffee Maker'], cancelPolicy: 'Free cancellation 24h prior' },
          { name: 'Superior Room', pricePerNight: 4500, totalRooms: 20, availableRooms: 12, amenities: ['Queen Bed', 'Workspace', 'Mini Safe'], cancelPolicy: 'Free cancellation 12h prior' }
        ],
        reviews: [
          { username: 'Amit D.', rating: 4, comment: 'Great budget hotel right next to the airport. Clean rooms.', date: new Date() }
        ]
      },
      {
        name: 'Rambagh Palace',
        location: 'Jaipur',
        images: [
          'https://images.unsplash.com/photo-1598977123418-45f04b615e0e?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=800&q=80'
        ],
        rating: 4.9,
        description: 'Known as the "Jewel of Jaipur", Rambagh Palace is a majestic heritage hotel, originally built in 1835. It offers guests grand palace rooms, peacock-filled gardens, and imperial dining.',
        amenities: ['Heritage Gardens', 'Indoor/Outdoor Pools', 'Spa', 'Vintage Car Tour', 'Fine Dining'],
        breakfastIncluded: true,
        nearbyAttractions: ['City Palace', 'Hawa Mahal', 'Amber Fort'],
        lat: 26.8981,
        lng: 75.8098,
        roomTypes: [
          { name: 'Palace Room', pricePerNight: 16000, totalRooms: 15, availableRooms: 8, amenities: ['Four-poster Bed', 'Garden View', 'Deep Soaking Tub'], cancelPolicy: 'Free cancellation 72h prior' },
          { name: 'Historical Suite', pricePerNight: 30000, totalRooms: 5, availableRooms: 2, amenities: ['Royal Living Area', 'Butler Service', 'Heritage Artifacts'], cancelPolicy: 'Free cancellation 7 days prior' }
        ],
        reviews: [
          { username: 'Priya R.', rating: 5, comment: 'Lived like royalty! The peacock garden is breathtaking.', date: new Date() }
        ]
      },
      {
        name: 'Zuri White Sands Goa Resort',
        location: 'Goa',
        images: [
          'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=800&q=80'
        ],
        rating: 4.6,
        description: 'Set on Varca beach, this scenic beach resort offers luxury villas, standard guest rooms, a large meandering pool, a relaxing spa, and exciting water sports.',
        amenities: ['Beachfront', 'Meandering Pool', 'Casino', 'Spa', 'Pool Bar', 'Free WiFi'],
        breakfastIncluded: true,
        nearbyAttractions: ['Varca Beach', 'Colva Beach', 'Margao Market'],
        lat: 15.2212,
        lng: 73.9312,
        roomTypes: [
          { name: 'Superior Room (Garden View)', pricePerNight: 8500, totalRooms: 40, availableRooms: 25, amenities: ['Balcony', 'AC', 'Shower'], cancelPolicy: 'Free cancellation 48h prior' },
          { name: 'Premium Beachfront Room', pricePerNight: 13500, totalRooms: 15, availableRooms: 6, amenities: ['Direct Beach Access', 'Ocean View', 'Bathtub'], cancelPolicy: 'Free cancellation 48h prior' }
        ],
        reviews: [
          { username: 'Rahul G.', rating: 4, comment: 'Awesome pool and beach access. Perfect for families.', date: new Date() }
        ]
      }
    ];
    await Hotel.insertMany(hotelsData);
    console.log(`Seeded ${hotelsData.length} hotels!`);

    // 3. SEED BUSES
    const buses = [];
    const busOperators = [
      'Zingbus',
      'IntrCity SmartBus',
      'VRL Travels',
      'Neeta Tours',
      'RS Yadav Travels'
    ];

    const busRoutes = [
      { from: 'Delhi', to: 'Jaipur', duration: '5h 30m', basePrice: 650 },
      { from: 'Jaipur', to: 'Delhi', duration: '5h 45m', basePrice: 680 },
      { from: 'Mumbai', to: 'Pune', duration: '3h 30m', basePrice: 450 },
      { from: 'Pune', to: 'Mumbai', duration: '3h 45m', basePrice: 470 },
      { from: 'Delhi', to: 'Agra', duration: '4h 00m', basePrice: 550 },
      { from: 'Agra', to: 'Delhi', duration: '4h 15m', basePrice: 530 }
    ];

    // Seed buses for the next 7 days
    for (let day = 0; day < 7; day++) {
      for (const route of busRoutes) {
        // Create 3 buses per route per day (morning, afternoon, evening)
        const times = [
          { depH: 6, depM: 0, arrH: 11, arrM: 30 },
          { depH: 13, depM: 15, arrH: 18, arrM: 45 },
          { depH: 21, depM: 30, arrH: 3, arrM: 0 } // overnight
        ];

        times.forEach((time, index) => {
          const operator = busOperators[Math.floor(Math.random() * busOperators.length)];
          const depTime = getRelativeDate(day, time.depH, time.depM);
          const arrTime = getRelativeDate(day, time.arrH + (time.arrH < time.depH ? 24 : 0), time.arrM);

          const isAC = Math.random() > 0.3;
          const isSleeper = Math.random() > 0.5;
          const typeStr = `${isAC ? 'A/C' : 'Non-A/C'} ${isSleeper ? 'Sleeper (2+1)' : 'Seater (2+2)'}`;

          buses.push({
            operator: operator,
            busType: typeStr,
            from: route.from,
            to: route.to,
            departureTime: depTime,
            arrivalTime: arrTime,
            duration: route.duration,
            availableSeats: 20,
            rating: 3.8 + parseFloat((Math.random() * 1.1).toFixed(1)),
            price: route.basePrice + (index * 150) + (isAC ? 200 : 0) + (isSleeper ? 150 : 0),
            seatLayout: generateBusSeats(),
            boardingPoints: [`${route.from} ISBT`, `${route.from} Bypass Junction`],
            droppingPoints: [`${route.to} Main Stand`, `${route.to} Bypass Gate`],
            cancellationPolicy: 'Full refund up to 12 hours before travel. No refund afterwards.'
          });
        });
      }
    }
    await Bus.insertMany(buses);
    console.log(`Seeded ${buses.length} buses!`);

    // Create an Admin user if none exists
    const adminExists = await User.findOne({ email: 'admin@travelease.com' });
    if (!adminExists) {
      await User.create({
        name: 'TravelEase Admin',
        email: 'admin@travelease.com',
        password: 'adminpassword', // Will be hashed automatically by pre-save
        role: 'admin',
        isVerified: true
      });
      console.log('Admin user created (email: admin@travelease.com, password: adminpassword)');
    }

    // Create a default User if none exists
    const userExists = await User.findOne({ email: 'user@travelease.com' });
    if (!userExists) {
      await User.create({
        name: 'John Doe',
        email: 'user@travelease.com',
        password: 'userpassword', // Will be hashed automatically by pre-save
        role: 'user',
        isVerified: true
      });
      console.log('Standard user created (email: user@travelease.com, password: userpassword)');
    }

    console.log('Database seeding successfully finished!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
};

seedData();
