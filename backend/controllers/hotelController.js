const hotelService = require('../services/hotelService');

/**
 * @desc    Search hotels
 * @route   GET /api/hotels/search
 * @access  Public
 */
const searchHotels = async (req, res, next) => {
  try {
    const hotels = await hotelService.searchHotels(req.query);
    res.status(200).json({
      success: true,
      count: hotels.length,
      data: hotels
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get hotel details
 * @route   GET /api/hotels/:id
 * @access  Public
 */
const getHotelById = async (req, res, next) => {
  try {
    const hotel = await hotelService.getHotelById(req.params.id);

    if (!hotel) {
      res.status(404);
      return next(new Error('Hotel not found'));
    }

    res.status(200).json({
      success: true,
      data: hotel
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  searchHotels,
  getHotelById
};
