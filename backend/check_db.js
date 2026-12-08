const { pool } = require('./config/db');
async function run() {
  try {
    const rides = await pool.query("SELECT * FROM rides");
    console.log("RIDES:", JSON.stringify(rides.rows, null, 2));
    const bookings = await pool.query("SELECT * FROM bookings");
    console.log("BOOKINGS:", JSON.stringify(bookings.rows, null, 2));
  } catch (e) { console.error(e); }
  process.exit();
}
run();
