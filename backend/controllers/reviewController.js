const Review = require('../models/Review');
const Hotel = require('../models/Hotel');
const Flight = require('../models/Flight');
const Bus = require('../models/Bus');

/**
 * @desc    Get reviews for a target item (hotel/flight/bus)
 * @route   GET /api/reviews/:targetId
 * @access  Public
 */
const getReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ targetId: req.params.targetId }).populate('userId', 'name').sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: reviews.length,
      data: reviews
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new review
 * @route   POST /api/reviews
 * @access  Private
 */
const createReview = async (req, res, next) => {
  const { targetId, targetType, rating, comment } = req.body;

  try {
    const review = await Review.create({
      userId: req.user.id,
      name: req.user.name,
      targetId,
      targetType,
      rating: Number(rating),
      comment
    });

    // Automatically recalculate and update overall average rating of target
    const reviews = await Review.find({ targetId });
    const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

    if (targetType === 'HOTEL') {
      await Hotel.findByIdAndUpdate(targetId, {
        rating: parseFloat(avgRating.toFixed(1)),
        $push: { reviews: { username: req.user.name, rating: Number(rating), comment, date: new Date() } }
      });
    } else if (targetType === 'FLIGHT') {
      await Flight.findByIdAndUpdate(targetId, {
        rating: parseFloat(avgRating.toFixed(1))
      });
    } else if (targetType === 'BUS') {
      await Bus.findByIdAndUpdate(targetId, {
        rating: parseFloat(avgRating.toFixed(1))
      });
    }

    res.status(201).json({
      success: true,
      data: review
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getReviews,
  createReview
};
