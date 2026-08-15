const Flight = require('../models/Flight');

class FlightService {
  /**
   * Search flights based on criteria
   */
  async searchFlights(params) {
    const { from, to, departureDate, classType, passengers = 1, sortBy, airline, stops, departureTimeRange } = params;

    const query = {};

    // 1. Location match (case-insensitive regex for flexibility, e.g. "Delhi" matches "Delhi (DEL)")
    if (from) {
      query.from = new RegExp(from.split(' ')[0], 'i');
    }
    if (to) {
      query.to = new RegExp(to.split(' ')[0], 'i');
    }

    // 2. Date match (match flights between 00:00:00 and 23:59:59 of departureDate)
    if (departureDate) {
      const startOfDay = new Date(departureDate);
      startOfDay.setHours(0, 0, 0, 0);
      
      const endOfDay = new Date(departureDate);
      endOfDay.setHours(23, 59, 59, 999);

      query.departureTime = {
        $gte: startOfDay,
        $lte: endOfDay
      };
    }

    // 3. Class match
    if (classType) {
      query.class = classType;
    }

    // 4. Passenger capacity check
    query.availableSeats = { $gte: Number(passengers) };

    // 5. Apply filters before fetching if sent
    if (airline) {
      query.airline = new RegExp(airline, 'i');
    }
    if (stops !== undefined && stops !== '') {
      query.stops = Number(stops);
    }

    let dbQuery = Flight.find(query);

    // Sort options
    if (sortBy === 'price_low') {
      dbQuery = dbQuery.sort({ price: 1 });
    } else if (sortBy === 'price_high') {
      dbQuery = dbQuery.sort({ price: -1 });
    } else if (sortBy === 'duration') {
      // In MongoDB we'll sort by price as fallback or write custom logic.
      // Duration string sort is complex, we'll do price sort and manual duration sort if needed,
      // or sort on price for simplicity. Let's sort on price first.
      dbQuery = dbQuery.sort({ price: 1 });
    } else {
      dbQuery = dbQuery.sort({ departureTime: 1 });
    }

    let results = await dbQuery.exec();

    // Filter by departure time range in Javascript if requested
    if (departureTimeRange) {
      // morning, afternoon, evening, night
      results = results.filter(flight => {
        const hour = new Date(flight.departureTime).getHours();
        if (departureTimeRange === 'morning') return hour >= 6 && hour < 12;
        if (departureTimeRange === 'afternoon') return hour >= 12 && hour < 17;
        if (departureTimeRange === 'evening') return hour >= 17 && hour < 21;
        if (departureTimeRange === 'night') return (hour >= 21 && hour <= 23) || (hour >= 0 && hour < 6);
        return true;
      });
    }

    // If sorting by duration is requested:
    if (sortBy === 'duration') {
      results.sort((a, b) => {
        const getMinutes = (durStr) => {
          const matches = durStr.match(/(\d+)h\s*(\d+)m/);
          if (matches) {
            return parseInt(matches[1]) * 60 + parseInt(matches[2]);
          }
          return 9999;
        };
        return getMinutes(a.duration) - getMinutes(b.duration);
      });
    }

    return results;
  }

  /**
   * Get flight details by ID
   */
  async getFlightById(id) {
    return await Flight.findById(id);
  }

  /**
   * Book seats on a flight
   */
  async bookSeats(flightId, seatIds) {
    const flight = await Flight.findById(flightId);
    if (!flight) throw new Error('Flight not found');

    // Check if seats are available
    for (const seatId of seatIds) {
      const seat = flight.seatMap.find(s => s.seatId === seatId);
      if (!seat) throw new Error(`Seat ${seatId} not found on this flight`);
      if (seat.isBooked) throw new Error(`Seat ${seatId} is already booked`);
    }

    // Mark seats as booked
    flight.seatMap.forEach(seat => {
      if (seatIds.includes(seat.seatId)) {
        seat.isBooked = true;
      }
    });

    flight.availableSeats = Math.max(0, flight.availableSeats - seatIds.length);
    await flight.save();
    return flight;
  }

  /**
   * Release booked seats (in case of cancellation)
   */
  async releaseSeats(flightId, seatIds) {
    const flight = await Flight.findById(flightId);
    if (!flight) return;

    flight.seatMap.forEach(seat => {
      if (seatIds.includes(seat.seatId)) {
        seat.isBooked = false;
      }
    });

    flight.availableSeats = flight.availableSeats + seatIds.length;
    await flight.save();
  }
}

module.exports = new FlightService();
