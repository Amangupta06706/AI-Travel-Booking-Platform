const Hotel = require('../models/Hotel');

class HotelService {
  /**
   * Search hotels by location and filters
   */
  async searchHotels(params) {
    const { location, rating, minPrice, maxPrice, amenities, sortBy } = params;

    const query = {};

    // 1. Location matching (case-insensitive regex)
    if (location) {
      query.location = new RegExp(location, 'i');
    }

    // 2. Rating filter (greater than or equal to)
    if (rating) {
      query.rating = { $gte: Number(rating) };
    }

    // 3. Amenities filter (all selected amenities must be present)
    if (amenities) {
      const amenitiesList = Array.isArray(amenities) ? amenities : amenities.split(',');
      if (amenitiesList.length > 0) {
        query.amenities = { $all: amenitiesList };
      }
    }

    // We fetch all matching, then filter on price since roomTypes prices are nested.
    let hotels = await Hotel.find(query);

    // Apply price filters based on room options
    if (minPrice || maxPrice) {
      hotels = hotels.filter(hotel => {
        // Find if any room falls in range
        return hotel.roomTypes.some(room => {
          const price = room.pricePerNight;
          const matchMin = minPrice ? price >= Number(minPrice) : true;
          const matchMax = maxPrice ? price <= Number(maxPrice) : true;
          return matchMin && matchMax;
        });
      });
    }

    // Sort options
    if (sortBy === 'price_low') {
      hotels.sort((a, b) => {
        const aMin = Math.min(...a.roomTypes.map(r => r.pricePerNight));
        const bMin = Math.min(...b.roomTypes.map(r => r.pricePerNight));
        return aMin - bMin;
      });
    } else if (sortBy === 'price_high') {
      hotels.sort((a, b) => {
        const aMax = Math.max(...a.roomTypes.map(r => r.pricePerNight));
        const bMax = Math.max(...b.roomTypes.map(r => r.pricePerNight));
        return bMax - aMax;
      });
    } else if (sortBy === 'rating') {
      hotels.sort((a, b) => b.rating - a.rating);
    }

    return hotels;
  }

  /**
   * Get hotel by ID
   */
  async getHotelById(id) {
    return await Hotel.findById(id);
  }

  /**
   * Reserve rooms in hotel
   */
  async bookRoom(hotelId, roomTypeName, numRooms) {
    const hotel = await Hotel.findById(hotelId);
    if (!hotel) throw new Error('Hotel not found');

    const roomType = hotel.roomTypes.find(r => r.name === roomTypeName);
    if (!roomType) throw new Error(`Room type ${roomTypeName} not found`);

    if (roomType.availableRooms < numRooms) {
      throw new Error(`Only ${roomType.availableRooms} rooms of type ${roomTypeName} available`);
    }

    // Deduct rooms
    roomType.availableRooms -= numRooms;
    await hotel.save();
    return hotel;
  }

  /**
   * Release reserved rooms
   */
  async releaseRoom(hotelId, roomTypeName, numRooms) {
    const hotel = await Hotel.findById(hotelId);
    if (!hotel) return;

    const roomType = hotel.roomTypes.find(r => r.name === roomTypeName);
    if (!roomType) return;

    roomType.availableRooms = Math.min(roomType.totalRooms, roomType.availableRooms + numRooms);
    await hotel.save();
  }
}

module.exports = new HotelService();
