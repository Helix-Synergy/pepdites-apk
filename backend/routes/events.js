const express = require('express');
const router = express.Router();
const Event = require('../models/Event');
const requireAdmin = require('../middleware/requireAdmin');

// GET all events
router.get('/', async (req, res) => {
    try {
        const events = await Event.find().sort({ date: 1 });
        res.status(200).json(events);
    } catch (error) {
        console.error('Error fetching events:', error);
        res.status(500).json({ message: 'Error fetching events' });
    }
});

// POST a new event (Admin only ideally)
router.post('/', requireAdmin, async (req, res) => {
    try {
        const { title, date, location, type, description } = req.body;
        if (!title || !date || !location) {
            return res.status(400).json({ message: 'Title, Date, and Location are required.' });
        }

        const newEvent = new Event({ title, date, location, type, description });
        await newEvent.save();

        res.status(201).json({ success: true, event: newEvent });
    } catch (error) {
        console.error('Error creating event:', error);
        res.status(500).json({ message: 'Error creating event' });
    }
});

// DELETE an event
router.delete('/:id', requireAdmin, async (req, res) => {
    try {
        const eventId = req.params.id;
        const deletedEvent = await Event.findByIdAndDelete(eventId);
        if (!deletedEvent) {
            return res.status(404).json({ message: 'Event not found.' });
        }
        res.status(200).json({ success: true, message: 'Event deleted successfully.' });
    } catch (error) {
        console.error('Error deleting event:', error);
        res.status(500).json({ message: 'Error deleting event' });
    }
});

module.exports = router;
