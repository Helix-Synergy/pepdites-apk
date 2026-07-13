const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { Student, Faculty, Member } = require('../models/FormSchemas');
const { sendEmail } = require('../utils/emailSender');
const { otpTemplate } = require('../utils/emailTemplates');

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_key_change_in_production';

// Helper to generate 6 digit OTP
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

// 1. Register Route (Requires Verification)
router.post('/register', async (req, res) => {
    try {
        const { name, email, phone, password } = req.body;
        
        if (!name || !email || !phone || !password) {
            return res.status(400).json({ message: 'All fields are required.' });
        }

        let user = await User.findOne({ email });
        if (user) {
            if (user.isVerified) {
                return res.status(400).json({ message: 'User already exists and is verified. Please login.' });
            }
            // User exists but not verified, update details
            const salt = await bcrypt.genSalt(10);
            user.password = await bcrypt.hash(password, salt);
            user.name = name;
            user.phone = phone;
        } else {
            // Hash password
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);

            user = new User({
                name,
                email,
                phone,
                password: hashedPassword
            });
        }

        // Generate OTP
        const otp = generateOTP();
        user.verificationOtp = otp;
        user.otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
        await user.save();

        // Send OTP via Email
        const emailContent = otpTemplate(user.name, otp);
        await sendEmail(user.email, 'Verify your Peptides Account', emailContent);

        res.status(200).json({ success: true, message: 'OTP sent to email. Please verify.' });
    } catch (error) {
        console.error('Registration Error:', error);
        res.status(500).json({ message: 'Server error during registration.' });
    }
});

// 2. Verify OTP Route
router.post('/verify', async (req, res) => {
    try {
        const { email, otp } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'User not found.' });
        }

        if (user.isVerified) {
            return res.status(400).json({ message: 'User is already verified. Please login.' });
        }

        if (user.verificationOtp !== otp || user.otpExpiry < new Date()) {
            return res.status(400).json({ message: 'Invalid or expired OTP.' });
        }

        // Mark as verified
        user.isVerified = true;
        user.verificationOtp = undefined;
        user.otpExpiry = undefined;
        await user.save();

        // Generate JWT
        const token = jwt.sign({ userId: user._id, role: user.role }, JWT_SECRET, { expiresIn: '30d' });

        res.status(200).json({
            success: true,
            message: 'Email verified successfully!',
            token,
            user: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role }
        });
    } catch (error) {
        console.error('Verification Error:', error);
        res.status(500).json({ message: 'Server error during verification.' });
    }
});

// 3. Login Route
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: 'Invalid credentials.' });
        }

        if (!user.isVerified) {
            return res.status(403).json({ message: 'Email not verified. Please verify your email first.', unverified: true });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials.' });
        }

        const token = jwt.sign({ userId: user._id, role: user.role }, JWT_SECRET, { expiresIn: '30d' });

        res.status(200).json({
            success: true,
            token,
            user: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role }
        });
    } catch (error) {
        console.error('Login Error:', error);
        res.status(500).json({ message: 'Server error during login.' });
    }
});

// 4. Resend OTP Route
router.post('/resend-otp', async (req, res) => {
    try {
        const { email } = req.body;
        const user = await User.findOne({ email });
        
        if (!user) return res.status(404).json({ message: 'User not found.' });
        if (user.isVerified) return res.status(400).json({ message: 'User already verified.' });

        const otp = generateOTP();
        user.verificationOtp = otp;
        user.otpExpiry = new Date(Date.now() + 10 * 60 * 1000);
        await user.save();

        const emailContent = otpTemplate(user.name, otp);
        await sendEmail(user.email, 'Verify your Peptides Account', emailContent);

        res.status(200).json({ success: true, message: 'OTP resent to email.' });
    } catch (error) {
        res.status(500).json({ message: 'Error resending OTP.' });
    }
});

// 5. Get User History
router.get('/history/:email', async (req, res) => {
    try {
        const { email } = req.params;
        if (!email) return res.status(400).json({ message: 'Email required' });

        const students = await Student.find({ email }).lean();
        const faculties = await Faculty.find({ email }).lean();
        const members = await Member.find({ email }).lean();

        let history = [];

        students.forEach(s => {
            history.push({
                type: 'Student Registration',
                name: `${s.firstName || ''} ${s.lastName || ''}`.trim(),
                amount: s.amount || 500,
                id: s._id,
                date: s.createdAt || new Date(),
            });
        });

        faculties.forEach(f => {
            history.push({
                type: 'Faculty Registration',
                name: `${f.firstName || ''} ${f.lastName || ''}`.trim(),
                amount: f.amount || 1000,
                id: f._id,
                date: f.createdAt || new Date(),
            });
        });

        members.forEach(m => {
            history.push({
                type: 'Member Registration',
                name: m.fullName || '',
                amount: m.amount || 2000,
                id: m._id,
                date: m.createdAt || new Date(),
            });
        });

        // Sort by date descending
        history.sort((a, b) => new Date(b.date) - new Date(a.date));

        res.status(200).json({ success: true, history });
    } catch (error) {
        console.error('History Error:', error);
        res.status(500).json({ message: 'Error fetching history.' });
    }
});

// 6. Forgot Password Route (Request OTP)
router.post('/forgot-password', async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ message: 'Email is required' });

        const user = await User.findOne({ email });
        if (!user) return res.status(404).json({ message: 'User not found.' });

        const otp = generateOTP();
        user.resetOtp = otp;
        user.resetOtpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry
        await user.save();

        const emailContent = `
            <h2>Password Reset Request</h2>
            <p>Hello ${user.name},</p>
            <p>You requested to reset your password. Use the following OTP to reset it. It is valid for 10 minutes.</p>
            <h1 style="color: #3b82f6; letter-spacing: 2px;">${otp}</h1>
            <p>If you didn't request this, you can safely ignore this email.</p>
        `;
        await sendEmail(user.email, 'Password Reset OTP - Peptides', emailContent);

        res.status(200).json({ success: true, message: 'Password reset OTP sent to email.' });
    } catch (error) {
        console.error('Forgot Password Error:', error);
        res.status(500).json({ message: 'Error processing forgot password request.' });
    }
});

// 7. Reset Password Route (Verify OTP & Change Password)
router.post('/reset-password', async (req, res) => {
    try {
        const { email, otp, newPassword } = req.body;
        if (!email || !otp || !newPassword) {
            return res.status(400).json({ message: 'Email, OTP, and new password are required.' });
        }

        const user = await User.findOne({ email });
        if (!user) return res.status(404).json({ message: 'User not found.' });

        if (user.resetOtp !== otp || user.resetOtpExpiry < new Date()) {
            return res.status(400).json({ message: 'Invalid or expired OTP.' });
        }

        // Hash new password
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(newPassword, salt);

        // Clear OTP fields
        user.resetOtp = undefined;
        user.resetOtpExpiry = undefined;
        await user.save();

        res.status(200).json({ success: true, message: 'Password reset successfully. You can now login.' });
    } catch (error) {
        console.error('Reset Password Error:', error);
        res.status(500).json({ message: 'Error resetting password.' });
    }
});

module.exports = router;
