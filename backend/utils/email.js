const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  logger: false, // Optional: set to true to see full SMTP logs
  debug: false
});

const sendOtpEmail = async (to, name, otp, purpose = "Verification") => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to,
    subject: `Your ${purpose} Code — Tripzo`,
    text: `Hello ${name},\n\nYour ${purpose.toLowerCase()} OTP is: ${otp}\n\nEnter this code to continue.\n\n— Tripzo Team`
  };
  try {
    console.log(`[Email] Attempting to send OTP to: ${to}`);
    const info = await transporter.sendMail(mailOptions);
    console.log(`[Email] Success! MessageID: ${info.messageId}`);
  } catch (e) {
    console.error(`[Email] FAILED to send to ${to}:`, e.message);
  }
};

const sendBookingEmail = async (to, name, details) => {
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to,
        subject: "🚗 Ride Booking Accepted — Tripzo",
        text: `Hello ${name},\n\nYour ride is ACCEPTED! 🎉\n\n- Pickup: ${details.user_place}\n- Driver Phone: ${details.driver_phone}\n- Ride OTP: ${details.otp}\n\nSafe travels!`
    };
    try { await transporter.sendMail(mailOptions); } catch (e) { console.error("Email error:", e); }
};

module.exports = { sendOtpEmail, sendBookingEmail };
