require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());

const roomRoutes = require('./routes/rooms');
app.use('/api/rooms', roomRoutes);

mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true, useCreateIndex: true });

const PORT = process.env.PORT || 3002;

app.listen(PORT, () => {
  console.log(`Room service running on port ${PORT}`);
});
