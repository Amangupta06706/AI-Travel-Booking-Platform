const express = require('express');
const router = express.Router();
const { chatWithAI, generateTripPlan } = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.post('/chat', chatWithAI);
router.post('/trip-plan', generateTripPlan);

module.exports = router;
