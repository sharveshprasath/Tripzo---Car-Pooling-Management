const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/carpool_db'
});

async function repair() {
  console.log('--- TRAVEL DATA RECOVERY PROTOCOL ---');
  try {
    const brokenRides = await pool.query('SELECT id, source, destination, seats FROM rides WHERE seats < 1');
    console.log(`Found ${brokenRides.rows.length} rides with invalid/negative seat counts.`);

    for (const ride of brokenRides.rows) {
      console.log(`Repairing Ride #${ride.id}: ${ride.source} -> ${ride.destination} (Current Seats: ${ride.seats})`);
      await pool.query('UPDATE rides SET seats = 4 WHERE id = $1', [ride.id]);
    }

    console.log('--- REPAIR COMPLETE: All rides restored to 4 seats visibility ---');
  } catch (err) {
    console.error('Repair failed:', err.message);
  } finally {
    await pool.end();
  }
}

repair();
