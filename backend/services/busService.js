const Bus = require('../models/Bus');

class BusService {
  /**
   * Search buses by criteria
   */
  async searchBuses(params) {
    const { from, to, departureDate, passengers = 1, sortBy, operator, busType, acType, seatingType } = params;

    const query = {};

    // 1. From & To match
    if (from) {
      query.from = new RegExp(from, 'i');
    }
    if (to) {
      query.to = new RegExp(to, 'i');
    }

    // 2. Date match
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

    // 3. Passenger capacity check
    query.availableSeats = { $gte: Number(passengers) };

    // 4. Operator filter
    if (operator) {
      query.operator = new RegExp(operator, 'i');
    }

    // Apply DB query
    let dbQuery = Bus.find(query);

    // Sort options
    if (sortBy === 'price_low') {
      dbQuery = dbQuery.sort({ price: 1 });
    } else if (sortBy === 'price_high') {
      dbQuery = dbQuery.sort({ price: -1 });
    } else if (sortBy === 'rating') {
      dbQuery = dbQuery.sort({ rating: -1 });
    } else {
      dbQuery = dbQuery.sort({ departureTime: 1 });
    }

    let results = await dbQuery.exec();

    // Filters in memory (for simpler text manipulation of type e.g. "A/C Sleeper")
    if (acType) {
      const isAC = acType === 'ac';
      results = results.filter(bus => {
        const hasAC = bus.busType.toLowerCase().includes('a/c') || bus.busType.toLowerCase().includes('ac');
        return isAC ? hasAC : !hasAC;
      });
    }

    if (seatingType) {
      results = results.filter(bus => {
        const isSleeper = bus.busType.toLowerCase().includes('sleeper');
        return seatingType === 'sleeper' ? isSleeper : !isSleeper;
      });
    }

    // Sort by duration if requested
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
   * Get bus by ID
   */
  async getBusById(id) {
    return await Bus.findById(id);
  }

  /**
   * Book seats on a bus
   */
  async bookSeats(busId, seatIds) {
    const bus = await Bus.findById(busId);
    if (!bus) throw new Error('Bus not found');

    // Verify seats
    for (const seatId of seatIds) {
      const seat = bus.seatLayout.find(s => s.seatId === seatId);
      if (!seat) throw new Error(`Seat ${seatId} not found on this bus`);
      if (seat.isBooked) throw new Error(`Seat ${seatId} is already booked`);
    }

    // Mark booked
    bus.seatLayout.forEach(seat => {
      if (seatIds.includes(seat.seatId)) {
        seat.isBooked = true;
      }
    });

    bus.availableSeats = Math.max(0, bus.availableSeats - seatIds.length);
    await bus.save();
    return bus;
  }

  /**
   * Release seats
   */
  async releaseSeats(busId, seatIds) {
    const bus = await Bus.findById(busId);
    if (!bus) return;

    bus.seatLayout.forEach(seat => {
      if (seatIds.includes(seat.seatId)) {
        seat.isBooked = false;
      }
    });

    bus.availableSeats = bus.availableSeats + seatIds.length;
    await bus.save();
  }
}

module.exports = new BusService();
