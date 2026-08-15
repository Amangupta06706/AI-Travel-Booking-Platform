const aiService = require('../services/aiService');

/**
 * @desc    Chat with Travel Ease AI Assistant
 * @route   POST /api/ai/chat
 * @access  Private
 */
const chatWithAI = async (req, res, next) => {
  const { message, history } = req.body;

  if (!message) {
    res.status(400);
    return next(new Error('Please provide a message'));
  }

  try {
    const aiResponse = await aiService.getChatResponse(message, history || []);
    res.status(200).json({
      success: true,
      data: aiResponse
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Generate a custom trip plan itinerary
 * @route   POST /api/ai/trip-plan
 * @access  Private
 */
const generateTripPlan = async (req, res, next) => {
  const { destination, budget, days, startDate, travelers, preferences } = req.body;

  if (!destination || !days) {
    res.status(400);
    return next(new Error('Please provide destination and duration (days)'));
  }

  try {
    const tripPlan = await aiService.generateTripPlan({
      destination,
      budget,
      days,
      startDate,
      travelers: travelers || 1,
      preferences
    });

    res.status(200).json({
      success: true,
      data: tripPlan
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  chatWithAI,
  generateTripPlan
};
