const express = require('express');
const router = express.Router();
const { getStats, getAllBookings, getAllRefunds, approveRefund } = require('../controllers/adminController');
const { protect, admin } = require('../middleware/authMiddleware');

router.use(protect);
router.use(admin);

router.get('/stats', getStats);
router.get('/bookings', getAllBookings);
router.get('/refunds', getAllRefunds);
router.post('/refunds/:id/approve', approveRefund);

module.exports = router;
