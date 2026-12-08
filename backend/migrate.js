const { pool } = require('./config/db');

const migrate = async () => {
    try {
        await pool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS dropoff_lat numeric`);
        await pool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS dropoff_lon numeric`);
        await pool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS dropoff_place varchar(255)`);
        await pool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS passenger_distance numeric`);
        await pool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS live_driver_lat numeric`);
        await pool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS live_driver_lon numeric`);
        await pool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS live_passenger_lat numeric`);
        await pool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS live_passenger_lon numeric`);
        console.log("Migration successful");
    } catch (e) {
        console.log("Error or already added: " + e.message);
    }
    process.exit();
}
migrate();
