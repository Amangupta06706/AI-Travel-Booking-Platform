const express = require('express');
const router = express.Router();
const {
  createBooking,
  getBookingById,
  getUserBookings,
  cancelBooking,
  downloadTicketPDF
} = require('../controllers/bookingController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.post('/', createBooking);
router.get('/', getUserBookings);
router.get('/:id', getBookingById);
router.post('/:id/cancel', cancelBooking);
router.get('/:id/ticket', downloadTicketPDF);

module.exports = router;
