const { pool } = require('./config/db');
async function check() {
  try {
    const res = await pool.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'rides'");
    console.log(res.rows);
  } catch (e) { console.error(e.message); }
  process.exit();
}
check();
