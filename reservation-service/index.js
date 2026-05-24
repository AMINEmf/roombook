require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const amqp = require('amqplib');

const app = express();
app.use(express.json());

const reservationRoutes = require('./routes/reservations');
app.use('/api/reservations', reservationRoutes);

mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true, useCreateIndex: true });

const PORT = process.env.PORT || 3003;

app.listen(PORT, () => {
  console.log(`Reservation service running on port ${PORT}`);
});
