const busService = require('../services/busService');

/**
 * @desc    Search buses
 * @route   GET /api/buses/search
 * @access  Public
 */
const searchBuses = async (req, res, next) => {
  try {
    const buses = await busService.searchBuses(req.query);
    res.status(200).json({
      success: true,
      count: buses.length,
      data: buses
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get bus details & seat layout
 * @route   GET /api/buses/:id
 * @access  Public
 */
const getBusById = async (req, res, next) => {
  try {
    const bus = await busService.getBusById(req.params.id);

    if (!bus) {
      res.status(404);
      return next(new Error('Bus not found'));
    }

    res.status(200).json({
      success: true,
      data: bus
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  searchBuses,
  getBusById
};
