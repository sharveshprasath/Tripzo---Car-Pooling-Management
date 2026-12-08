const { pool } = require('../config/db');

const getUserDashboard = async (req, res) => {
  if (!req.session.user_id || req.session.role !== 'user') return res.status(401).json({ error: "Unauthorized" });
  try {
    const rides = await pool.query(`
      SELECT r.*, 
        u.name as driver_name, u.phone as driver_phone, u.vehicle, u.vehicle_no,
        COALESCE((SELECT SUM(seats) FROM bookings WHERE ride_id = r.id AND status != 'Rejected'), 0) as booked_seats,
        COALESCE((SELECT SUM(male) FROM bookings WHERE ride_id = r.id AND status != 'Rejected'), 0) as booked_male,
        COALESCE((SELECT SUM(female) FROM bookings WHERE ride_id = r.id AND status != 'Rejected'), 0) as booked_female,
        COALESCE((SELECT ROUND(AVG(rating), 1) FROM bookings r2 JOIN rides rd ON r2.ride_id = rd.id WHERE rd.driver_id = r.driver_id AND rating IS NOT NULL), 5.0) as driver_rating
      FROM rides r JOIN users u ON r.driver_id = u.id WHERE r.seats > 0 AND r.date >= CURRENT_DATE
    `);
    const bookings = await pool.query(`
      SELECT b.id, b.ride_id, r.source, r.destination, r.date, r.time, b.status, 
             u.name as driver_name, u.phone as driver_phone, u.vehicle, u.vehicle_no,
             b.user_place, b.dropoff_place, b.male, b.female, b.otp, b.seats,
             b.payment_status, b.payment_method, b.rating, b.feedback,
             r.distance as ride_distance, r.price as ride_price, b.passenger_distance,
             COALESCE((SELECT SUM(seats) FROM bookings WHERE ride_id = r.id AND status != 'Rejected'), 0) as total_booked_seats
      FROM bookings b JOIN rides r ON b.ride_id = r.id JOIN users u ON r.driver_id = u.id
      WHERE b.passenger_id = $1 ORDER BY b.id DESC`, [req.session.user_id]);
    res.json({ name: req.session.name, rides: rides.rows, bookings: bookings.rows });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

const getDriverDashboard = async (req, res) => {
  if (!req.session.user_id || req.session.role !== 'carowner') return res.status(401).json({ error: "Unauthorized" });
  try {
    const rides = await pool.query('SELECT * FROM rides WHERE driver_id = $1 ORDER BY date DESC', [req.session.user_id]);
    const requests = await pool.query(`
      SELECT b.id, u.name as passenger_name, u.phone as passenger_phone, r.source, r.destination, 
             b.user_place, b.dropoff_place, b.seats, b.male, b.female, b.amount, b.otp, b.status,
             b.payment_status, b.payment_method, b.rating, b.feedback,
             r.distance as ride_distance, r.price as ride_price, b.passenger_distance,
             COALESCE((SELECT SUM(seats) FROM bookings WHERE ride_id = r.id AND status != 'Rejected'), 0) as total_booked_seats
      FROM bookings b JOIN rides r ON b.ride_id = r.id JOIN users u ON b.passenger_id = u.id
      WHERE r.driver_id = $1 ORDER BY b.id DESC`, [req.session.user_id]);
      
    const reviews = await pool.query(`
      SELECT b.rating, b.feedback, u.name as passenger_name, r.date 
      FROM bookings b JOIN rides r ON b.ride_id = r.id JOIN users u ON b.passenger_id = u.id 
      WHERE r.driver_id = $1 AND b.rating IS NOT NULL ORDER BY b.id DESC
    `, [req.session.user_id]);

    // 'Giga-Sync' Identity Restoration: Lookup by ID, Email, OR Name (Case-Insensitive)
    const userSearch = await pool.query(
      'SELECT id, phone, email, vehicle, vehicle_no, seats FROM users WHERE id = $1 OR LOWER(email) = LOWER($2) OR LOWER(name) = LOWER($3)', 
      [req.session.user_id, req.session.email || '', req.session.name || '']
    );
    const profile = userSearch.rows[0] || {};
    
    // Auto-repair Session ID if mismatched
    if (userSearch.rows[0] && userSearch.rows[0].id && req.session.user_id !== userSearch.rows[0].id) {
        req.session.user_id = userSearch.rows[0].id;
    }

    res.json({ 
        name: req.session.name, 
        rides: rides.rows, 
        requests: requests.rows, 
        reviews: reviews.rows,
        vehicleCapacity: profile.seats || 4, // Default to 4 if seats are 0/null to unlock form
        profile: {
            ...profile,
            email: profile.email || req.session.email || 'Missing Registration'
        }
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

const getAdminDashboard = async (req, res) => {
  if (!req.session.user_id || req.session.role !== 'admin') return res.status(401).json({ error: "Unauthorized" });
  try {
    const users = await pool.query("SELECT * FROM users WHERE role = 'user' ORDER BY id DESC");
    const drivers = await pool.query("SELECT * FROM users WHERE role = 'carowner' ORDER BY id DESC");
    const rides = await pool.query("SELECT r.*, u.name as driver_name FROM rides r JOIN users u ON r.driver_id = u.id ORDER BY r.date DESC");
    const bookings = await pool.query(`
      SELECT b.*, u.name as passenger_name, r.source, r.destination
      FROM bookings b JOIN users u ON b.passenger_id = u.id JOIN rides r ON b.ride_id = r.id ORDER BY b.id DESC`);
    res.json({ users: users.rows, drivers: drivers.rows, rides: rides.rows, bookings: bookings.rows });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

const updateProfile = async (req, res) => {
  if (!req.session.user_id) return res.status(401).json({ error: "Unauthorized" });
  const { phone, vehicle, vehicle_no, seats } = req.body;
  try {
    await pool.query(
      'UPDATE users SET phone = $1, vehicle = $2, vehicle_no = $3, seats = $4 WHERE id = $5',
      [phone, vehicle, vehicle_no, seats, req.session.user_id]
    );
    res.json({ status: "success" });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

const https = require('https');

const geocode = async (req, res) => {
  let { city } = req.body;
  if (!city) return res.status(400).json({ error: "City is required" });

  // Switch to Photon API (powered by OSM but more lenient for dev environments)
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(city)}&limit=1`;
  
  const options = { timeout: 10000 };

  https.get(url, options, (resp) => {
    const { statusCode } = resp;
    let data = '';
    
    if (statusCode !== 200) {
      console.error(`Photon Geocode Error Status: ${statusCode}`);
      resp.resume();
      return res.status(statusCode).json({ error: `Maps service returned error ${statusCode}` });
    }

    resp.on('data', (chunk) => { data += chunk; });
    resp.on('end', () => {
      try {
        const results = JSON.parse(data);
        if (results && results.features && results.features.length > 0) {
          const mainResult = results.features[0];
          res.json({ 
            lat: String(mainResult.geometry.coordinates[1]), 
            lon: String(mainResult.geometry.coordinates[0]) 
          });
        } else {
          res.status(404).json({ error: "Location not found in map directory" });
        }
      } catch (e) { 
        console.error("JSON Parse Error in Geocode:", e.message);
        res.status(500).json({ error: "Maps parsing failed (provider side)" }); 
      }
    });
  }).on("error", (err) => {
    console.error("Network Error in Geocode:", err.message);
    res.status(500).json({ error: "Network connection refused" });
  });
};

const searchLocation = async (req, res) => {
  const { query } = req.body;
  if (!query) return res.status(400).json({ error: "Query is required" });

  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=10`;
  const options = { timeout: 10000 };

  https.get(url, options, (resp) => {
    const { statusCode } = resp;
    let data = '';

    if (statusCode !== 200) {
      console.error(`Photon Search Error Status: ${statusCode}`);
      resp.resume();
      return res.status(statusCode).json({ error: `Search service error ${statusCode}` });
    }

    resp.on('data', (chunk) => { data += chunk; });
    resp.on('end', () => {
      try {
        const results = JSON.parse(data);
        const mappedResults = (results.features || []).map(f => {
            const p = f.properties;
            const parts = [p.name, p.city, p.state, p.country].filter(Boolean);
            return {
                display_name: parts.join(', '),
                lat: String(f.geometry.coordinates[1]),
                lon: String(f.geometry.coordinates[0])
            };
        });
        res.json(mappedResults);
      } catch (e) { 
        console.error("JSON Parse Error in Search:", e.message);
        res.status(500).json({ error: "Search parsing failed (provider side)" }); 
      }
    });
  }).on("error", (err) => {
    console.error("Network Error in Search:", err.message);
    res.status(500).json({ error: "Network connection refused" });
  });
};

module.exports = { getUserDashboard, getDriverDashboard, getAdminDashboard, updateProfile, geocode, searchLocation };
