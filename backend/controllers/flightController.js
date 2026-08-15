const flightService = require('../services/flightService');

/**
 * @desc    Search flights
 * @route   GET /api/flights/search
 * @access  Public
 */
const searchFlights = async (req, res, next) => {
  try {
    const flights = await flightService.searchFlights(req.query);
    res.status(200).json({
      success: true,
      count: flights.length,
      data: flights
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get flight details
 * @route   GET /api/flights/:id
 * @access  Public
 */
const getFlightById = async (req, res, next) => {
  try {
    const flight = await flightService.getFlightById(req.params.id);

    if (!flight) {
      res.status(404);
      return next(new Error('Flight not found'));
    }

    res.status(200).json({
      success: true,
      data: flight
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  searchFlights,
  getFlightById
};
