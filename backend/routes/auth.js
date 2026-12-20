const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { Student, Faculty, Member } = require('../models/FormSchemas');
const { sendEmail } = require('../utils/emailSender');
const { otpTemplate } = require('../utils/emailTemplates');
const authenticate = require('../middleware/auth');

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be configured with at least 32 characters.');
}

const generateOTP = () => crypto.randomInt(100000, 1000000).toString();
const normalizeEmail = (value) => typeof value === 'string' ? value.trim().toLowerCase() : '';
const validEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const issueToken = (user) => jwt.sign(
  { userId: user._id.toString(), role: user.role },
  JWT_SECRET,
  { expiresIn: '30d' }
);

// 1. Register route (email verification required).
router.post('/register', async (req, res) => {
  try {
    const { name, phone, password } = req.body || {};
    const email = normalizeEmail(req.body?.email);
    if (typeof name !== 'string' || name.trim().length < 2 || name.length > 120 ||
        !validEmail(email) || typeof phone !== 'string' || !/^[+0-9()\s-]{8,20}$/.test(phone) ||
        typeof password !== 'string' || password.length < 12 || password.length > 128) {
      return res.status(400).json({ message: 'Provide a valid name, email, phone number, and password of at least 12 characters.' });
    }

    let user = await User.findOne({ email });
    if (user?.isVerified) {
      return res.status(409).json({ message: 'User already exists and is verified. Please login.' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    if (user) {
      user.password = hashedPassword;
      user.name = name.trim();
      user.phone = phone.trim();
    } else {
      user = new User({ name: name.trim(), email, phone: phone.trim(), password: hashedPassword });
    }

    const otp = generateOTP();
    user.verificationOtp = otp;
    user.otpExpiry = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();
    await sendEmail(user.email, 'Verify your Peptides Account', otpTemplate(user.name, otp));

    return res.status(200).json({ success: true, message: 'OTP sent to email. Please verify.' });
  } catch (error) {
    console.error('Registration error:', error.message);
    return res.status(500).json({ message: 'Server error during registration.' });
  }
});

// 2. Verify email OTP.
router.post('/verify', async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const otp = typeof req.body?.otp === 'string' ? req.body.otp : '';
    if (!validEmail(email) || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ message: 'A valid email and six-digit OTP are required.' });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Invalid or expired OTP.' });
    if (user.isVerified) return res.status(400).json({ message: 'User is already verified. Please login.' });
    if (!user.verificationOtp || user.verificationOtp !== otp || !user.otpExpiry || user.otpExpiry <= new Date()) {
      return res.status(400).json({ message: 'Invalid or expired OTP.' });
    }

    user.isVerified = true;
    user.verificationOtp = undefined;
    user.otpExpiry = undefined;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Email verified successfully!',
      token: issueToken(user),
      user: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role }
    });
  } catch (error) {
    console.error('Verification error:', error.message);
    return res.status(500).json({ message: 'Server error during verification.' });
  }
});

// 3. Login.
router.post('/login', async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = req.body?.password;
    if (!validEmail(email) || typeof password !== 'string' || !password) {
      return res.status(400).json({ message: 'Valid email and password are required.' });
    }

    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }
    if (!user.isVerified) {
      return res.status(403).json({ message: 'Email not verified. Please verify your email first.', unverified: true });
    }

    return res.status(200).json({
      success: true,
      token: issueToken(user),
      user: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role }
    });
  } catch (error) {
    console.error('Login error:', error.message);
    return res.status(500).json({ message: 'Server error during login.' });
  }
});

// 4. Resend verification OTP. Avoid account enumeration.
router.post('/resend-otp', async (req, res) => {
  const neutralResponse = { success: true, message: 'If the account can receive a verification code, one will be sent.' };
  try {
    const email = normalizeEmail(req.body?.email);
    if (!validEmail(email)) return res.status(200).json(neutralResponse);
    const user = await User.findOne({ email });
    if (!user || user.isVerified) return res.status(200).json(neutralResponse);

    const otp = generateOTP();
    user.verificationOtp = otp;
    user.otpExpiry = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();
    await sendEmail(user.email, 'Verify your Peptides Account', otpTemplate(user.name, otp));
    return res.status(200).json(neutralResponse);
  } catch (error) {
    console.error('OTP resend error:', error.message);
    return res.status(200).json(neutralResponse);
  }
});

// 5. Get registration history for the authenticated account only.
// Administrators may request another account's history.
router.get('/history/:email', authenticate, async (req, res) => {
  try {
    const email = normalizeEmail(req.params.email);
    const isAdmin = ['admin', 'superadmin', 'super admin'].includes(String(req.user.role || '').toLowerCase());
    if (!validEmail(email)) return res.status(400).json({ message: 'Valid email required.' });
    if (!isAdmin && email !== normalizeEmail(req.user.email)) {
      return res.status(403).json({ message: 'You may only access your own registration history.' });
    }

    const [students, faculties, members] = await Promise.all([
      Student.find({ email }).select('firstName lastName amount createdAt').lean(),
      Faculty.find({ email }).select('firstName lastName amount createdAt').lean(),
      Member.find({ email }).select('firstName lastName fullName amount createdAt').lean()
    ]);
    const history = [
      ...students.map((item) => ({
        type: 'Student Registration',
        name: `${item.firstName || ''} ${item.lastName || ''}`.trim(),
        amount: item.amount || 500,
        id: item._id,
        date: item.createdAt || null
      })),
      ...faculties.map((item) => ({
        type: 'Faculty Registration',
        name: `${item.firstName || ''} ${item.lastName || ''}`.trim(),
        amount: item.amount || 1000,
        id: item._id,
        date: item.createdAt || null
      })),
      ...members.map((item) => ({
        type: 'Member Registration',
        name: item.fullName || `${item.firstName || ''} ${item.lastName || ''}`.trim(),
        amount: item.amount || 2000,
        id: item._id,
        date: item.createdAt || null
      }))
    ].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

    return res.status(200).json({ success: true, history });
  } catch (error) {
    console.error('History lookup error:', error.message);
    return res.status(500).json({ message: 'Error fetching history.' });
  }
});

// 6. Request a password reset OTP without revealing whether the account exists.
router.post('/forgot-password', async (req, res) => {
  const neutralResponse = { success: true, message: 'If an account exists for this email, a password reset code will be sent.' };
  try {
    const email = normalizeEmail(req.body?.email);
    if (!validEmail(email)) return res.status(200).json(neutralResponse);
    const user = await User.findOne({ email });
    if (!user) return res.status(200).json(neutralResponse);

    const otp = generateOTP();
    user.resetOtp = otp;
    user.resetOtpExpiry = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();
    const emailContent = `
      <h2>Password Reset Request</h2>
      <p>Hello ${user.name.replace(/[&<>"']/g, '')},</p>
      <p>Use the following code to reset your password. It is valid for 10 minutes.</p>
      <h1 style="color: #3b82f6; letter-spacing: 2px;">${otp}</h1>
      <p>If you did not request this, you can ignore this email.</p>
    `;
    await sendEmail(user.email, 'Password Reset OTP - Peptides', emailContent);
    return res.status(200).json(neutralResponse);
  } catch (error) {
    console.error('Forgot password error:', error.message);
    return res.status(200).json(neutralResponse);
  }
});

// 7. Reset password.
router.post('/reset-password', async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const otp = typeof req.body?.otp === 'string' ? req.body.otp : '';
    const newPassword = req.body?.newPassword;
    if (!validEmail(email) || !/^\d{6}$/.test(otp) || typeof newPassword !== 'string' || newPassword.length < 12 || newPassword.length > 128) {
      return res.status(400).json({ message: 'Provide a valid email, six-digit OTP, and password of at least 12 characters.' });
    }

    const user = await User.findOne({ email });
    if (!user || !user.resetOtp || user.resetOtp !== otp || !user.resetOtpExpiry || user.resetOtpExpiry <= new Date()) {
      return res.status(400).json({ message: 'Invalid or expired password reset code.' });
    }
    user.password = await bcrypt.hash(newPassword, 12);
    user.resetOtp = undefined;
    user.resetOtpExpiry = undefined;
    await user.save();

    return res.status(200).json({ success: true, message: 'Password reset successfully. You can now login.' });
  } catch (error) {
    console.error('Password reset error:', error.message);
    return res.status(500).json({ message: 'Error resetting password.' });
  }
});

module.exports = router;
