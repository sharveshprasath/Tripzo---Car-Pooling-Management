const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/carpool_db'
});

async function check() {
  const res = await pool.query('SELECT id, status FROM bookings');
  console.log(JSON.stringify(res.rows, null, 2));
  await pool.end();
}

check();
