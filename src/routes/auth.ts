import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../db';

const router = express.Router();

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'fallback_secret_key',
      { expiresIn: '24h' }
    );

    res.json({ token, role: user.role });
  } catch (error) {
    res.status(500).json({ error: 'Server error during login' });
  }
});

// Setup Initial Admin user if table is empty (Helper route solely for initialization)
router.post('/setup-admin', async (req, res) => {
  try {
    const count = await prisma.user.count();
    if (count > 0) {
      return res.status(400).json({ error: 'Admin already setup. Please login.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('AuraAdmin2026!', salt); // Default secure password

    const admin = await prisma.user.create({
      data: {
        email: 'admin@auraperfumes.de',
        password: hashedPassword,
        role: 'ADMIN'
      }
    });

    res.json({ message: 'Admin account created successfully.', email: admin.email });
  } catch (error) {
    console.error('Setup Admin Error:', error);
    res.status(500).json({ error: 'Error setting up admin account', details: String(error) });
  }
});

export default router;
