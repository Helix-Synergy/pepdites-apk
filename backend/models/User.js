const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, required: true },
    password: { type: String, required: true },
    role: { type: String, default: 'user' },
    
    // Email Verification Fields
    isVerified: { type: Boolean, default: false },
    verificationOtp: { type: String },
    otpExpiry: { type: Date },

    // Password Reset Fields
    resetOtp: { type: String },
    resetOtpExpiry: { type: Date },

    source: { type: String, default: 'MobileApp' },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', UserSchema);
