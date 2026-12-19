const express = require('express');
const router = express.Router();
const Razorpay = require('razorpay');
const crypto = require('crypto');
const { Student, Faculty } = require('../models/FormSchemas');
const requireAdmin = require('../middleware/requireAdmin');
const { sendEmail } = require('../utils/emailSender');
const { paymentReceiptTemplate } = require('../utils/emailTemplates');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

const constantTimeHexEqual = (expectedHex, suppliedHex) => {
  if (typeof suppliedHex !== 'string' || !/^[a-f0-9]{64}$/i.test(suppliedHex)) return false;
  const expected = Buffer.from(expectedHex, 'hex');
  const supplied = Buffer.from(suppliedHex, 'hex');
  return expected.length === supplied.length && crypto.timingSafeEqual(expected, supplied);
};

const getRegistrationModel = (type) => {
  if (type === 'student') return Student;
  if (type === 'faculty') return Faculty;
  return null;
};

const toPaise = (amount) => Math.round(Number(amount) * 100);

const registrationFees = {
  student: Number(process.env.STUDENT_REGISTRATION_FEE_INR || 500),
  faculty: Number(process.env.FACULTY_REGISTRATION_FEE_INR || 1000)
};
for (const [type, fee] of Object.entries(registrationFees)) {
  if (!Number.isFinite(fee) || fee < 1 || fee > 1000000 || Math.round(fee * 100) !== fee * 100) {
    throw new Error(`Invalid ${type.toUpperCase()}_REGISTRATION_FEE_INR setting.`);
  }
}
const paymentLinkAttempts = new Map();
function limitPublicPaymentLinkCreation(req, res, next) {
  const now = Date.now();
  const key = req.ip || req.socket?.remoteAddress || 'unknown';
  const recent = (paymentLinkAttempts.get(key) || []).filter((timestamp) => now - timestamp < 15 * 60 * 1000);
  if (recent.length >= 5) return res.status(429).json({ message: 'Too many registration payment-link requests. Please try again later.' });
  recent.push(now);
  paymentLinkAttempts.set(key, recent);
  if (paymentLinkAttempts.size > 10000) {
    for (const [ip, attempts] of paymentLinkAttempts) {
      if (!attempts.some((timestamp) => now - timestamp < 15 * 60 * 1000)) paymentLinkAttempts.delete(ip);
    }
  }
  return next();
}


async function markPaymentLinkPaid(paymentLink, options = {}) {
  if (!paymentLink || paymentLink.status !== 'paid') return { updated: false, reason: 'not-paid' };
  const type = String(paymentLink.notes?.type || '').toLowerCase();
  const recordId = String(paymentLink.notes?.record_id || '');
  const Model = getRegistrationModel(type);
  if (!Model || !recordId || !/^[a-f0-9]{24}$/i.test(recordId)) {
    return { updated: false, reason: 'invalid-payment-reference' };
  }

  const record = await Model.findById(recordId);
  if (!record || record.razorpay_order_id !== paymentLink.id) {
    return { updated: false, reason: 'registration-not-found' };
  }

  const expectedAmount = toPaise(record.amount);
  if (!Number.isSafeInteger(expectedAmount) || expectedAmount <= 0 ||
      Number(paymentLink.amount) !== expectedAmount ||
      Number(paymentLink.amount_paid) !== expectedAmount) {
    return { updated: false, reason: 'payment-amount-mismatch' };
  }

  if (record.payment_status === 'Paid') {
    return { updated: false, reason: 'already-paid', record };
  }

  const paymentId = options.paymentId ||
    paymentLink.payments?.find((item) => item.payment_id)?.payment_id ||
    null;
  record.payment_status = 'Paid';
  if (paymentId) record.razorpay_payment_id = paymentId;
  await record.save();

  if (paymentId) {
    const receiptData = {
      invoiceNo: `PKP${Date.now().toString().slice(-6)}`,
      date: new Date().toLocaleDateString('en-IN'),
      recipientName: `${record.firstName || ''} ${record.lastName || ''}`.trim(),
      recipientAddress: record.address || '',
      itemDescription: `Registration Fee for ${type}`,
      amount: record.amount,
      paymentId
    };
    await sendEmail(record.email, 'Payment Receipt - Peptides Knowledge Park', paymentReceiptTemplate(receiptData));
  }

  return { updated: true, record };
};

// 1. Create a Razorpay order for the user-facing checkout flow.
// The amount is bounded here, but final fee pricing must be reconciled to the server-side fee schedule.
router.post('/create-order', async (req, res) => {
  try {
    const amount = Number(req.body?.amount);
    const currency = req.body?.currency || 'INR';
    const receipt = req.body?.receipt;
    if (!Number.isFinite(amount) || amount < 1 || amount > 1000000 ||
        Math.round(amount * 100) !== amount * 100 || currency !== 'INR') {
      return res.status(400).json({ message: 'A valid INR amount between 1 and 1,000,000 is required.' });
    }
    if (receipt !== undefined && (typeof receipt !== 'string' || receipt.length > 40 || !/^[A-Za-z0-9_-]+$/.test(receipt))) {
      return res.status(400).json({ message: 'Invalid receipt reference.' });
    }
    const order = await razorpay.orders.create({
      amount: toPaise(amount),
      currency: 'INR',
      ...(receipt ? { receipt } : {})
    });
    return res.status(201).json({ success: true, order });
  } catch (error) {
    console.error('Razorpay order creation failed:', error.message);
    return res.status(502).json({ message: 'Unable to create payment order.' });
  }
});

// 2. Verify the checkout signature AND confirm the payment is captured against the order.
router.post('/verify-payment', async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (typeof razorpay_order_id !== 'string' || typeof razorpay_payment_id !== 'string' ||
        typeof razorpay_signature !== 'string' || !process.env.RAZORPAY_KEY_SECRET) {
      return res.status(400).json({ success: false, message: 'Missing or invalid payment details.' });
    }

    const expectedSignature = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');
    if (!constantTimeHexEqual(expectedSignature, razorpay_signature)) {
      return res.status(400).json({ success: false, message: 'Invalid payment signature.' });
    }

    const [order, payment] = await Promise.all([
      razorpay.orders.fetch(razorpay_order_id),
      razorpay.payments.fetch(razorpay_payment_id)
    ]);
    if (!order || !payment || payment.order_id !== order.id ||
        payment.status !== 'captured' || payment.captured !== true ||
        Number(payment.amount) !== Number(order.amount) ||
        payment.currency !== order.currency || order.currency !== 'INR') {
      return res.status(400).json({ success: false, message: 'Payment is not captured against the supplied order.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Payment verified successfully.',
      data: { razorpay_order_id: order.id, razorpay_payment_id: payment.id, amount: payment.amount, currency: payment.currency }
    });
  } catch (error) {
    console.error('Payment verification failed:', error.message);
    return res.status(502).json({ success: false, message: 'Unable to verify payment right now.' });
  }
});

// 3. Create payment links. This operation is restricted to administrators.
router.post('/create-payment-link', limitPublicPaymentLinkCreation, async (req, res) => {
  let createdRecord = null;
  try {
    const { type, formData, source } = req.body || {};
    const normalizedType = String(type || '').toLowerCase();
    const Model = getRegistrationModel(normalizedType);
    const amount = registrationFees[normalizedType];
    if (!Model || !Number.isFinite(amount) || !formData || typeof formData !== 'object' || Array.isArray(formData) ||
        typeof formData.email !== 'string' || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(formData.email.trim())) {
      return res.status(400).json({ message: 'Provide a valid student/faculty form and email.' });
    }

    const allowedFields = normalizedType === 'student'
      ? ['firstName', 'lastName', 'email', 'phone', 'qualification', 'university', 'interests', 'gender', 'address', 'state', 'country', 'college', 'course', 'areaOfInterest', 'services', 'howYouKnowAboutUs', 'comment']
      : ['firstName', 'lastName', 'email', 'phone', 'specialization', 'experience', 'gender', 'address', 'state', 'country', 'college', 'department', 'designation', 'services', 'howYouKnowAboutUs', 'comment'];
    const cleanData = {};
    for (const field of allowedFields) {
      if (formData[field] !== undefined && ['string', 'number', 'boolean'].includes(typeof formData[field])) {
        cleanData[field] = typeof formData[field] === 'string' ? formData[field].trim().slice(0, 2000) : formData[field];
      }
    }
    cleanData.email = formData.email.trim().toLowerCase();
    if (formData.mobile && !cleanData.phone) cleanData.phone = String(formData.mobile).trim().slice(0, 30);

    const normalizedSource = source === undefined ? 'Peptides' : source;
    if (!['Peptides', 'MobileApp'].includes(normalizedSource)) {
      return res.status(400).json({ message: 'Invalid registration source.' });
    }

    createdRecord = await Model.create({
      ...cleanData,
      amount,
      payment_status: 'PendingLink',
      source: normalizedSource
    });

    const paymentLink = await razorpay.paymentLink.create({
      amount: toPaise(amount),
      currency: 'INR',
      accept_partial: false,
      description: `Registration Fee for ${normalizedType}`,
      customer: {
        name: `${cleanData.firstName || ''} ${cleanData.lastName || ''}`.trim(),
        email: cleanData.email,
        ...(cleanData.phone ? { contact: cleanData.phone } : {})
      },
      notify: { sms: Boolean(cleanData.phone), email: true },
      reminder_enable: true,
      notes: { record_id: createdRecord._id.toString(), type: normalizedType },
      ...(process.env.CLIENT_URL ? {
        callback_url: `${process.env.CLIENT_URL.replace(/\\/$/, '')}/payment-success`,
        callback_method: 'get'
      } : {})
    });

    createdRecord.razorpay_order_id = paymentLink.id;
    await createdRecord.save();
    return res.status(201).json({
      success: true,
      message: 'Payment link generated.',
      short_url: paymentLink.short_url,
      paymentLinkId: paymentLink.id,
      amount,
      currency: 'INR'
    });
  } catch (error) {
    if (createdRecord) {
      try { await createdRecord.deleteOne(); } catch (cleanupError) {
        console.error('Could not clean up registration after payment-link failure:', cleanupError.message);
      }
    }
    console.error('Payment link creation failed:', error.message);
    return res.status(502).json({ message: 'Unable to create payment link.' });
  }
});

// 4. Synchronize payment-link state. Administrator only.
router.post('/sync-payment-status', requireAdmin, async (req, res) => {
  try {
    const paymentLinkId = req.body?.paymentLinkId;
    if (typeof paymentLinkId !== 'string' || !/^plink_[A-Za-z0-9]+$/.test(paymentLinkId)) {
      return res.status(400).json({ message: 'A valid payment link ID is required.' });
    }
    const linkDetails = await razorpay.paymentLink.fetch(paymentLinkId);
    const result = await markPaymentLinkPaid(linkDetails);
    return res.status(200).json({
      success: true,
      status: linkDetails.status,
      updated: result.updated,
      message: result.reason || (result.updated ? 'Payment status updated.' : 'Payment status checked.')
    });
  } catch (error) {
    console.error('Payment status sync failed:', error.message);
    return res.status(502).json({ success: false, message: 'Unable to synchronize payment status.' });
  }
});

// 5. List payments. Administrator only.
router.get('/all', requireAdmin, async (req, res) => {
  try {
    const filter = {
      $or: [
        { razorpay_payment_id: { $exists: true, $ne: null } },
        { payment_status: { $in: ['Paid', 'PendingLink'] } }
      ]
    };
    const [students, faculty] = await Promise.all([
      Student.find(filter).select('firstName lastName email phone amount razorpay_payment_id payment_status createdAt razorpay_order_id'),
      Faculty.find(filter).select('firstName lastName email phone amount razorpay_payment_id payment_status createdAt razorpay_order_id')
    ]);
    const payments = [
      ...students.map((item) => ({ ...item.toObject(), type: 'student' })),
      ...faculty.map((item) => ({ ...item.toObject(), type: 'faculty' }))
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return res.status(200).json({ success: true, payments });
  } catch (error) {
    console.error('Payment list failed:', error.message);
    return res.status(500).json({ message: 'Unable to fetch payments.' });
  }
});

// 6. Razorpay webhook. Exact raw bytes and signature are mandatory in every environment.
router.post('/webhook', async (req, res) => {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.get('X-Razorpay-Signature') || '';
    if (!secret || !Buffer.isBuffer(req.rawBody) || !/^[a-f0-9]{64}$/i.test(signature)) {
      return res.status(401).json({ message: 'Webhook signature is required.' });
    }
    const expected = crypto.createHmac('sha256', secret).update(req.rawBody).digest();
    const supplied = Buffer.from(signature, 'hex');
    if (supplied.length !== expected.length || !crypto.timingSafeEqual(expected, supplied)) {
      return res.status(401).json({ message: 'Invalid webhook signature.' });
    }

    const event = req.body?.event;
    if (event === 'payment_link.paid') {
      const paymentLink = req.body?.payload?.payment_link?.entity;
      const paymentId = req.body?.payload?.payment?.entity?.id ||
        paymentLink?.payments?.find((item) => item.payment_id)?.payment_id || null;
      const result = await markPaymentLinkPaid(paymentLink, { paymentId });
      if (!result.updated && !['already-paid'].includes(result.reason)) {
        console.error('Payment-link webhook not reconciled:', result.reason);
        return res.status(422).json({ message: 'Payment could not be matched to a registration record.' });
      }
    }

    return res.status(200).json({ status: 'ok' });
  } catch (error) {
    console.error('Razorpay webhook processing failed:', error.message);
    return res.status(500).json({ message: 'Webhook processing failed.' });
  }
});

module.exports = router;
