const express = require('express');
const router = express.Router();
const Reservation = require('../models/Reservation');
const auth = require('../middleware/auth');
const axios = require('axios');
const amqp = require('amqplib');

// Get available rooms
router.get('/available-rooms', async (req, res) => {
    const { startTime, endTime } = req.query;
    try {
        // Get all rooms
        const roomServiceResponse = await axios.get('http://room-service:3002/api/rooms');
        const allRooms = roomServiceResponse.data;

        // Get all reservations in the given time slot
        const conflictingReservations = await Reservation.find({
            $or: [
                { startTime: { $lt: endTime }, endTime: { $gt: startTime } }
            ]
        });

        const reservedRoomIds = conflictingReservations.map(res => res.roomId.toString());

        const availableRooms = allRooms.filter(room => !reservedRoomIds.includes(room._id.toString()));

        res.json(availableRooms);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Create a reservation
router.post('/', auth, async (req, res) => {
  const { roomId, startTime, endTime } = req.body;
  const userId = req.user.id;

  try {
    // Check for conflicting reservations
    const conflictingReservation = await Reservation.findOne({
      roomId,
      status: 'confirmed',
      $or: [
        { startTime: { $lt: endTime }, endTime: { $gt: startTime } }
      ]
    });

    if (conflictingReservation) {
      return res.status(400).json({ msg: 'Room not available for this time slot' });
    }

    const newReservation = new Reservation({
      roomId,
      userId,
      startTime,
      endTime
    });

    const reservation = await newReservation.save();

    // Send confirmation message to RabbitMQ
    const connection = await amqp.connect(process.env.RABBITMQ_URL);
    const channel = await connection.createChannel();
    const queue = 'reservation_confirmations';
    await channel.assertQueue(queue, { durable: true });
    channel.sendToQueue(queue, Buffer.from(JSON.stringify(reservation)));
    console.log(" [x] Sent %s", reservation);
    await channel.close();
    await connection.close();

    res.json(reservation);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Get my reservations
router.get('/my-reservations', auth, async (req, res) => {
    try {
        const reservations = await Reservation.find({ userId: req.user.id });
        res.json(reservations);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Get all reservations (admin only)
router.get('/', auth, async (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ msg: 'Forbidden' });
    }
    try {
        const reservations = await Reservation.find();
        res.json(reservations);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Cancel a reservation
router.put('/cancel/:id', auth, async (req, res) => {
    try {
        let reservation = await Reservation.findById(req.params.id);
        if (!reservation) {
            return res.status(404).json({ msg: 'Reservation not found' });
        }
        // A user can only cancel their own reservation, unless they are an admin
        if (reservation.userId.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(401).json({ msg: 'User not authorized' });
        }
        reservation.status = 'cancelled';
        await reservation.save();
        res.json(reservation);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
