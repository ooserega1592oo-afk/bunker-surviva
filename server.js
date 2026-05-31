const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const crypto = require('crypto');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// MongoDB Connection
// REPLACE 'mongodb://localhost:27017/bunker' with your real MongoDB URI (e.g., from MongoDB Atlas)
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/bunker';
mongoose.connect(MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// User Schema
const userSchema = new mongoose.Schema({
  vk_id: { type: Number, required: true, unique: true },
  name: String,
  xp: { type: Number, default: 0 },
  level: { type: Number, default: 1 },
  coins: { type: Number, default: 0 },
  matches: { type: Number, default: 5 },
  hasRaven: { type: Boolean, default: false },
  lastRavenCollect: { type: Date, default: new Date(0) },
  energy: { type: Number, default: 3 },
  maxEnergy: { type: Number, default: 3 },
  lastEnergyUpdate: { type: Date, default: Date.now },
  startDate: { type: Date, default: Date.now },
  cardLevel: { type: Number, default: 1 },
  totalGames: { type: Number, default: 0 },
  pet: {
    bought: { type: Boolean, default: false },
    hunger: { type: Number, default: 100 },
    health: { type: Number, default: 100 },
    food: { type: Number, default: 2 },
    medicine: { type: Number, default: 2 }
  },
  battlePass: {
    level: { type: Number, default: 1 },
    completedToday: { type: Boolean, default: false },
    lastCompletedDate: { type: Date, default: new Date(0) }
  },
  bossCombat: {
    currentBossIndex: { type: Number, default: 0 },
    skillPoints: { type: Number, default: 0 },
    strength: { type: Number, default: 1 },
    endurance: { type: Number, default: 1 },
    agility: { type: Number, default: 1 },
    cooldownUntil: { type: Date, default: new Date(0) }
  }
});

const User = mongoose.model('User', userSchema);

// Middleware to verify VK Sign (Simple version)
// In production, use the VK Secret Key to verify the signature
const verifyVkSign = (req, res, next) => {
  const { vk_id } = req.body;
  if (!vk_id) return res.status(400).send('No VK ID provided');
  // Add real verification here using process.env.VK_SECRET
  next();
};

// Routes
app.post('/api/sync', verifyVkSign, async (req, res) => {
  const { vk_id, name, ...gameState } = req.body;
  
  try {
    let user = await User.findOneAndUpdate(
      { vk_id },
      { 
        $set: { 
          ...gameState,
          name,
        }
      },
      { upsert: true, new: true }
    );
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/leaderboard', async (req, res) => {
  try {
    const top = await User.find()
      .sort({ xp: -1 })
      .limit(50)
      .select('name xp level vk_id');
    res.json(top);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/user/:vk_id', async (req, res) => {
  try {
    const user = await User.findOne({ vk_id: req.params.vk_id });
    if (!user) return res.status(404).send('User not found');
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
