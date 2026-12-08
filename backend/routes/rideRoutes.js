const express = require('express');
const router = express.Router();
const rideController = require('../controllers/rideController');

router.post('/add_ride', rideController.addRide);
router.post('/book_ride/:rideId', rideController.bookRide);
router.post('/accept/:bookingId', rideController.acceptBooking);
router.post('/reject/:bookingId', rideController.rejectBooking);
router.post('/start_ride', rideController.startRide);
router.get('/booking_details/:bookingId', rideController.getBookingDetails);
router.delete('/delete_ride/:rideId', rideController.deleteRide);
router.post('/end_ride/:bookingId', rideController.endRide);
router.post('/process_payment/:bookingId', rideController.processPayment);
router.post('/submit_feedback/:bookingId', rideController.submitFeedback);
router.post('/finish_ride/:bookingId', rideController.finishRide);
router.get('/driver_reviews/:driverId', rideController.getDriverReviews);
router.get('/session', rideController.getSession);
router.post('/update_location/:bookingId', rideController.updateLocation);

module.exports = router;
