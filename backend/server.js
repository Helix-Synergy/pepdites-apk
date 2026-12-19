require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const connectDB = require('./config/db');
const requireAdmin = require('./middleware/requireAdmin');

const contactRoutes = require('./routes/contact');
const studentRoutes = require('./routes/studentRegistration');
const facultyRoutes = require('./routes/facultyRegistration');
const memberRoutes = require('./routes/becomeMember');
const collaborateRoute = require('./routes/collaborate');
const paymentRoutes = require('./routes/payment');
const visitorRoute = require('./routes/visitorRoute');
const authRoutes = require('./routes/auth');
const eventsRoutes = require('./routes/events');
const { Student, Faculty, Member } = require('./models/FormSchemas');

const app = express();
const PORT = process.env.PORT || 5000;
const uploadDir = path.join(__dirname, 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be configured with at least 32 characters.');
}
if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required.');
if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
  throw new Error('RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are required.');
}

const allowedOrigins = (process.env.ALLOWED_ORIGINS || (
  process.env.NODE_ENV === 'production' ? '' : 'http://localhost:8081,http://localhost:19006,http://localhost:5173'
)).split(',').map((origin) => origin.trim()).filter(Boolean);
if (process.env.NODE_ENV === 'production' && !allowedOrigins.length) {
  throw new Error('ALLOWED_ORIGINS must be configured in production.');
}

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin not allowed by CORS'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Razorpay-Signature']
}));
app.use(express.json({
  limit: '2mb',
  verify: (req, res, buffer) => { req.rawBody = Buffer.from(buffer); }
}));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Uploaded identity/payment material is private; only administrators can retrieve it.
app.get('/uploads/:filename', requireAdmin, (req, res) => {
  const filename = req.params.filename;
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(filename) || filename.includes('..')) {
    return res.status(400).json({ message: 'Invalid file name.' });
  }
  const filePath = path.join(uploadDir, filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ message: 'File not found.' });
  return res.sendFile(filePath);
});

app.use('/api/contact', contactRoutes);
app.use('/api/register-student', studentRoutes);
app.use('/api/register-faculty', facultyRoutes);
app.use('/api/become-member', memberRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/visitors', visitorRoute);

app.get('/api/stats', async (req, res) => {
  try {
    const studentCount = await Student.countDocuments();
    const facultyCount = await Faculty.countDocuments();
    const memberCount = await Member.countDocuments();
    return res.json({ totalUsers: studentCount + facultyCount + memberCount });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch statistics.' });
  }
});

app.use('/api', collaborateRoute);
app.get('/', (req, res) => res.send('Backend is alive!'));

app.use((err, req, res, next) => {
  if (err && err.message === 'Origin not allowed by CORS') return res.status(403).json({ message: 'Origin not allowed.' });
  if (err && err.name === 'MulterError') return res.status(400).json({ message: 'File upload rejected.', code: err.code });
  if (err && err.message === 'Only JPG, PNG, and WebP images are allowed.') return res.status(400).json({ message: err.message });
  console.error('Request error:', err.message);
  return res.status(500).json({ message: 'Internal server error.' });
});

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  } catch (error) {
    console.error('Startup failed:', error.message);
    process.exit(1);
  }
}
startServer();
