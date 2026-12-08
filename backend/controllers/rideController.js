const { pool } = require('../config/db');
const { calculateDistance } = require('../utils/math');
const { sendBookingEmail } = require('../utils/email');

const addRide = async (req, res) => {
  if (!req.session.user_id || req.session.role !== 'carowner') return res.status(401).json({ error: "Unauthorized" });
  
  // Sanitize numeric inputs to handle empty strings from frontend
  const { source, destination, date, time } = req.body;
  const p_val = req.body.price ? Math.max(0, parseFloat(req.body.price)) : 0;
  const s_val = req.body.seats ? Math.max(1, parseInt(req.body.seats)) : 1;
  
  const s_lat = req.body.source_lat ? parseFloat(req.body.source_lat) : null;
  const s_lon = req.body.source_lon ? parseFloat(req.body.source_lon) : null;
  const d_lat = req.body.dest_lat ? parseFloat(req.body.dest_lat) : null;
  const d_lon = req.body.dest_lon ? parseFloat(req.body.dest_lon) : null;
  
  const distance = calculateDistance(s_lat, s_lon, d_lat, d_lon);
  
  try {
    await pool.query(`INSERT INTO rides (driver_id, source, destination, source_lat, source_lon, dest_lat, dest_lon, date, time, price, seats, distance)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [req.session.user_id, source, destination, s_lat, s_lon, d_lat, d_lon, date, time, p_val, s_val, distance]);
    res.json({ status: "success" });
  } catch (e) {
    console.error("Add Ride DB Error:", e.message);
    res.status(500).json({ error: `Database Error: ${e.message}` });
  }
};

const bookRide = async (req, res) => {
  if (!req.session.user_id || req.session.role !== 'user') return res.status(401).json({ error: "Unauthorized" });
  const { rideId } = req.params;
  const { seats, male, female, place, user_lat, user_lon, dropoff_place, dropoff_lat, dropoff_lon, passenger_distance } = req.body;
  
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const rideResult = await client.query('SELECT * FROM rides WHERE id = $1 FOR UPDATE', [rideId]);
    const ride = rideResult.rows[0];
    
    if (ride && ride.seats >= seats) {
      await client.query('UPDATE rides SET seats = seats - $1 WHERE id = $2', [seats, rideId]);
      
      const amount = parseFloat(passenger_distance || ride.distance) * parseFloat(ride.price) * parseInt(seats);
      const otp = Math.floor(1000 + Math.random() * 9000);
      
      await client.query(`INSERT INTO bookings (ride_id, passenger_id, seats, male, female, amount, otp, user_place, user_lat, user_lon, dropoff_place, dropoff_lat, dropoff_lon, passenger_distance)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
        [rideId, req.session.user_id, seats, male, female, amount, otp, place, user_lat || '0', user_lon || '0', dropoff_place, dropoff_lat || '0', dropoff_lon || '0', passenger_distance || 0]);
        
      await client.query('COMMIT');
      res.json({ status: "success" });
    } else {
      await client.query('ROLLBACK');
      res.status(400).json({ error: "Not enough seats" });
    }
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: e.message });
  } finally {
    client.release();
  }
};

const acceptBooking = async (req, res) => {
  if (!req.session.user_id || req.session.role !== 'carowner') return res.status(401).json({ error: "Unauthorized" });
  const { bookingId } = req.params;
  try {
    const bookingResult = await pool.query(`
      SELECT b.*, u.email as passenger_email, u.name as passenger_name, d.phone as driver_phone
      FROM bookings b JOIN users u ON b.passenger_id = u.id JOIN rides r ON b.ride_id = r.id JOIN users d ON r.driver_id = d.id
      WHERE b.id = $1`, [bookingId]);
    const booking = bookingResult.rows[0];
    if (booking && booking.status.toLowerCase() === 'pending') {
      await pool.query('UPDATE bookings SET status = $1 WHERE id = $2', ['Accepted', bookingId]);
      
      try {
        await sendBookingEmail(booking.passenger_email, booking.passenger_name, {
            user_place: booking.user_place,
            driver_phone: booking.driver_phone,
            otp: booking.otp
        });
      } catch (emailErr) {
        console.error("Email delivery failed, but booking accepted:", emailErr.message);
      }
      
      res.json({ status: "success" });
    } else { 
      const reason = !booking ? "ID Not Found" : `Status is ${booking.status}`;
      console.log(`Accept Failed: ${reason}`);
      res.status(400).json({ error: `Cannot accept: ${reason}` }); 
    }
  } catch (e) { res.status(500).json({ error: e.message }); }
};

const rejectBooking = async (req, res) => {
  if (!req.session.user_id || req.session.role !== 'carowner') return res.status(401).json({ error: "Unauthorized" });
  const { bookingId } = req.params;
  try {
    const bookingResult = await pool.query('SELECT * FROM bookings WHERE id = $1', [bookingId]);
    const booking = bookingResult.rows[0];
    if (booking && booking.status.toLowerCase() === 'pending') {
      await pool.query('UPDATE bookings SET status = $1 WHERE id = $2', ['Rejected', bookingId]);
      await pool.query('UPDATE rides SET seats = seats + $1 WHERE id = $2', [booking.seats, booking.ride_id]);
      res.json({ status: "success" });
    } else {
      const reason = !booking ? "ID Not Found" : `Status is ${booking.status}`;
      res.status(400).json({ error: `Cannot reject: ${reason}` });
    }
  } catch (e) { res.status(500).json({ error: e.message }); }
};

const startRide = async (req, res) => {
  if (!req.session.user_id || req.session.role !== 'carowner') return res.status(401).json({ error: "Unauthorized" });
  const { bookingId, otp } = req.body;
  try {
    const bookingResult = await pool.query('SELECT * FROM bookings WHERE id = $1', [bookingId]);
    const booking = bookingResult.rows[0];
    if (booking) {
      if (booking.status.toLowerCase() !== 'accepted') {
        return res.status(400).json({ error: "Booking must be 'Accepted' before starting the ride." });
      }
      if (parseInt(booking.otp) === parseInt(otp)) {
        await pool.query('UPDATE bookings SET status = $1 WHERE id = $2', ['Started', bookingId]);
        res.json({ status: "success" });
      } else {
        res.status(400).json({ error: "Invalid OTP. Please check with passenger." });
      }
    } else { res.status(404).json({ error: "Booking not found" }); }
  } catch (e) { res.status(500).json({ error: e.message }); }
};

const getBookingDetails = async (req, res) => {
  const { bookingId } = req.params;
  try {
    const query = `
      SELECT b.id as booking_id, b.user_lat, b.user_lon, b.user_place, b.status,
             b.dropoff_lat, b.dropoff_lon, b.dropoff_place,
             b.live_driver_lat, b.live_driver_lon, b.live_passenger_lat, b.live_passenger_lon,
             r.source_lat, r.source_lon, r.dest_lat, r.dest_lon, r.source, r.destination,
             u.name as driver_name, u.phone as driver_phone
      FROM bookings b
      JOIN rides r ON b.ride_id = r.id
      JOIN users u ON r.driver_id = u.id
      WHERE b.id = $1`;
    const result = await pool.query(query, [bookingId]);
    if (result.rows.length === 0) return res.status(404).json({ error: "Booking not found" });
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

const deleteRide = async (req, res) => {
  if (!req.session.user_id || req.session.role !== 'carowner') return res.status(401).json({ error: "Unauthorized" });
  const { rideId } = req.params;
  try {
    // Delete bookings associated with the ride first to prevent foreign key issues
    await pool.query('DELETE FROM bookings WHERE ride_id = $1', [rideId]);
    const result = await pool.query('DELETE FROM rides WHERE id = $1 AND driver_id = $2', [rideId, req.session.user_id]);
    
    if (result.rowCount === 0) return res.status(404).json({ error: "Ride not found or unauthorized to delete" });
    res.json({ status: "success" });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
const endRide = async (req, res) => {
  if (!req.session.user_id || req.session.role !== 'carowner') return res.status(401).json({ error: "Unauthorized" });
  try {
    const { bookingId } = req.params;
    await pool.query("UPDATE bookings SET status = 'completed' WHERE id = $1 AND (SELECT driver_id FROM rides WHERE id = bookings.ride_id) = $2", [bookingId, req.session.user_id]);
    res.json({ status: "success" });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

const processPayment = async (req, res) => {
  if (!req.session.user_id || req.session.role !== 'user') return res.status(401).json({ error: "Unauthorized" });
  try {
    const { bookingId } = req.params;
    const { paymentMethod } = req.body;
    await pool.query("UPDATE bookings SET payment_status = 'paid', payment_method = $1 WHERE id = $2 AND passenger_id = $3", [paymentMethod || "online", bookingId, req.session.user_id]);
    res.json({ status: "success" });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

const submitFeedback = async (req, res) => {
  if (!req.session.user_id || req.session.role !== 'user') return res.status(401).json({ error: "Unauthorized" });
  try {
    const { bookingId } = req.params;
    const { rating, feedback } = req.body;
    await pool.query("UPDATE bookings SET rating = $1, feedback = $2 WHERE id = $3 AND passenger_id = $4", [rating, feedback, bookingId, req.session.user_id]);
    res.json({ status: "success" });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

const finishRide = async (req, res) => {
  if (!req.session.user_id || req.session.role !== 'carowner') return res.status(401).json({ error: "Unauthorized" });
  try {
    const { bookingId } = req.params;
    await pool.query("UPDATE bookings SET status = 'finished' WHERE id = $1 AND (SELECT driver_id FROM rides WHERE id = bookings.ride_id) = $2 AND payment_status = 'paid'", [bookingId, req.session.user_id]);
    res.json({ status: "success" });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

const getDriverReviews = async (req, res) => {
  try {
    const { driverId } = req.params;
    const reviews = await pool.query(`
      SELECT b.rating, b.feedback, u.name as passenger_name, r.date 
      FROM bookings b JOIN rides r ON b.ride_id = r.id JOIN users u ON b.passenger_id = u.id 
      WHERE r.driver_id = $1 AND b.rating IS NOT NULL ORDER BY b.id DESC LIMIT 20
    `, [driverId]);
    res.json({ reviews: reviews.rows });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

const updateLocation = async (req, res) => {
  const { bookingId } = req.params;
  const { lat, lon } = req.body;
  const { user_id, role } = req.session;

  if (!user_id) return res.status(401).json({ error: "Unauthorized" });

  try {
    let query = "";
    if (role === 'carowner') {
      query = `UPDATE bookings SET live_driver_lat = $1, live_driver_lon = $2 WHERE id = $3 AND (SELECT driver_id FROM rides WHERE id = bookings.ride_id) = $4`;
    } else if (role === 'user') {
      query = `UPDATE bookings SET live_passenger_lat = $1, live_passenger_lon = $2 WHERE id = $3 AND passenger_id = $4`;
    } else {
      return res.status(403).json({ error: "Forbidden" });
    }

    const result = await pool.query(query, [lat, lon, bookingId, user_id]);
    if (result.rowCount === 0) return res.status(404).json({ error: "Booking not found or unauthorized" });
    
    res.json({ status: "success" });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

const getSession = (req, res) => {
  if (!req.session.user_id) return res.status(401).json({ error: "Unauthorized" });
  res.json({ role: req.session.role, user_id: req.session.user_id });
};

module.exports = { addRide, bookRide, acceptBooking, rejectBooking, startRide, getBookingDetails, deleteRide, endRide, processPayment, submitFeedback, finishRide, getDriverReviews, getSession, updateLocation };
