const express = require('express');
const router = express.Router();
const Room = require('../models/Room');
const auth = require('../middleware/auth');

// Get all rooms
router.get('/', async (req, res) => {
  try {
    const rooms = await Room.find();
    res.json(rooms);
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// Add a new room (admin only)
router.post('/', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ msg: 'Forbidden' });
  }
  const { name, capacity, description } = req.body;
  try {
    const newRoom = new Room({ name, capacity, description });
    const room = await newRoom.save();
    res.json(room);
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// Update a room (admin only)
router.put('/:id', auth, async (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ msg: 'Forbidden' });
    }
    const { name, capacity, description } = req.body;
    try {
        let room = await Room.findById(req.params.id);
        if (!room) {
            return res.status(404).json({ msg: 'Room not found' });
        }
        room.name = name || room.name;
        room.capacity = capacity || room.capacity;
        room.description = description || room.description;
        await room.save();
        res.json(room);
    } catch (err) {
        res.status(500).send('Server error');
    }
});

// Delete a room (admin only)
router.delete('/:id', auth, async (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ msg: 'Forbidden' });
    }
    try {
        let room = await Room.findById(req.params.id);
        if (!room) {
            return res.status(404).json({ msg: 'Room not found' });
        }
        await room.remove();
        res.json({ msg: 'Room removed' });
    } catch (err) {
        res.status(500).send('Server error');
    }
});


module.exports = router;
