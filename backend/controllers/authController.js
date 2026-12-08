const { pool } = require('../config/db');
const { sendOtpEmail } = require('../utils/email');

const login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1 AND password = $2', [email, password]);
    const user = result.rows[0];
    if (user) {
      if (user.role === 'user') {
        const otp = Math.floor(1000 + Math.random() * 9000);
        req.session.login_otp = otp;
        req.session.pending_login = { id: user.id, role: user.role, name: user.name, email: user.email };
        await sendOtpEmail(user.email, user.name, otp, "Login");
        return res.json({ status: "otp_required", email: user.email });
      } else {
        req.session.user_id = user.id; req.session.role = user.role;
        req.session.name = user.name; req.session.email = user.email;
        return res.json({ status: "success", role: user.role, name: user.name, redirect_url: user.role === 'carowner' ? "/driver_dashboard" : "/admin_dashboard" });
      }
    }
    res.status(401).json({ error: "Invalid credentials" });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

const verifyLoginOtp = async (req, res) => {
  const { otp } = req.body;
  if (String(otp) === String(req.session.login_otp)) {
    const pending = req.session.pending_login;
    if (!pending) return res.status(401).json({ error: "Session expired" });
    req.session.user_id = pending.id; req.session.role = pending.role;
    req.session.name = pending.name; req.session.email = pending.email;
    delete req.session.login_otp; delete req.session.pending_login;
    res.json({ status: "success", role: pending.role, name: pending.name, redirect_url: "/user_dashboard" });
  } else { res.status(401).json({ error: "Invalid OTP" }); }
};

const register = async (req, res) => {
  const { name, phone, email, password, role, vehicle, vehicle_no, seats } = req.body;
  try {
    const exists = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (exists.rows.length > 0) return res.status(409).json({ error: "User already exists" });
    const otp = Math.floor(1000 + Math.random() * 9000);
    req.session.register_otp = otp;
    req.session.register_data = { name, phone, email, password, role: role || 'user', vehicle, vehicle_no, seats: seats || 0 };
    await sendOtpEmail(email, name, otp, "Registration");
    res.json({ status: "otp_sent" });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

const verifyRegisterOtp = async (req, res) => {
  const { otp } = req.body;
  if (String(otp) === String(req.session.register_otp)) {
    const data = req.session.register_data;
    if (!data) return res.status(401).json({ error: "Session expired" });
    try {
      await pool.query('INSERT INTO users (name, phone, email, password, role, vehicle, vehicle_no, seats) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
        [data.name, data.phone, data.email, data.password, data.role, data.vehicle, data.vehicle_no, data.seats]);
      delete req.session.register_otp; delete req.session.register_data;
      res.json({ status: "success" });
    } catch (e) { res.status(500).json({ error: e.message }); }
  } else { res.status(401).json({ error: "Invalid OTP" }); }
};

const logout = (req, res) => {
  req.session.destroy(); res.json({ status: "success" });
};

module.exports = { login, verifyLoginOtp, register, verifyRegisterOtp, logout };
