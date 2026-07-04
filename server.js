const express = require('express');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize database
(async () => {
  try {
    await db.init();
    console.log('Database system initialized.');
  } catch (err) {
    console.error('Failed to initialize database:', err);
  }
})();

// GET all users
app.get('/api/users', async (req, res) => {
  try {
    const users = await db.getAllUsers();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH update availability
app.patch('/api/users/:id/availability', async (req, res) => {
  const { id } = req.params;
  const { is_available } = req.body;

  if (is_available === undefined) {
    return res.status(400).json({ error: 'is_available boolean parameter is required' });
  }

  try {
    const isAvailableBool = !!is_available;
    const updatedUser = await db.updateAvailability(id, isAvailableBool);
    res.json(updatedUser);
  } catch (err) {
    if (err.message === 'User not found') {
      res.status(404).json({ error: err.message });
    } else {
      res.status(500).json({ error: err.message });
    }
  }
});

// POST create user
app.post('/api/users', async (req, res) => {
  const { name, email, role, department, avatar, is_available } = req.body;

  if (!name || !email || !role || !department) {
    return res.status(400).json({ error: 'name, email, role, and department are required' });
  }

  try {
    const newUser = await db.createUser({
      name,
      email,
      role,
      department,
      avatar,
      is_available: is_available !== undefined ? !!is_available : true
    });
    res.status(201).json(newUser);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE user
app.delete('/api/users/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.deleteUser(id);
    res.json(result);
  } catch (err) {
    if (err.message === 'User not found') {
      res.status(404).json({ error: err.message });
    } else {
      res.status(500).json({ error: err.message });
    }
  }
});

// Fallback route
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
