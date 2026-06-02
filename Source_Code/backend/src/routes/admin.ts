import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../prismaClient.js';
import { authenticateToken, authorizeRole } from '../middleware.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'secret';
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || 'refresh_secret';
const ACCESS_TOKEN_EXPIRES_IN = '15m';
const REFRESH_TOKEN_EXPIRES_IN = '7d';

// Admin login endpoint
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }

  const admin = await prisma.adminUser.findUnique({
    where: { username }
  });

  if (!admin) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const passwordMatches = await bcrypt.compare(password, admin.passwordHash);
  if (!passwordMatches) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const accessToken = jwt.sign(
    { adminId: admin.id, username: admin.username, role: 'ADMIN' },
    JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRES_IN }
  );

  const refreshToken = jwt.sign(
    { adminId: admin.id, username: admin.username, role: 'ADMIN' },
    REFRESH_TOKEN_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRES_IN }
  );

  return res.json({
    accessToken,
    refreshToken,
    role: 'ADMIN',
    username: admin.username,
    forceChange: admin.forceChange
  });
});

// Get dashboard KPIs
router.get('/dashboard/kpis', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const totalWorkers = await prisma.user.count({ where: { role: 'WORKER' } });
    const activeWorkers = await prisma.user.count({ where: { role: 'WORKER', status: 'ACTIVE' } });
    const pendingApprovals = await prisma.user.count({ where: { role: 'WORKER', status: 'PENDING' } });

    // Today's present count
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayPresentCount = await prisma.attendance.count({
      where: {
        createdAt: { gte: today, lt: tomorrow },
        status: 'PRESENT'
      }
    });

    return res.json({
      totalWorkers,
      activeWorkers,
      pendingApprovals,
      todayPresentCount
    });
  } catch (error) {
    console.error('Error fetching KPIs:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Get today's attendance rate
router.get('/dashboard/attendance-rate', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const activeWorkers = await prisma.user.count({ where: { role: 'WORKER', status: 'ACTIVE' } });
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const presentToday = await prisma.attendance.count({
      where: {
        createdAt: { gte: today, lt: tomorrow },
        status: 'PRESENT'
      }
    });

    const rate = activeWorkers > 0 ? Math.round((presentToday / activeWorkers) * 100) : 0;
    return res.json({ rate, presentToday, activeWorkers });
  } catch (error) {
    console.error('Error fetching attendance rate:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Get monthly trend (daily present count for current month)
router.get('/dashboard/monthly-trend', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const days = [];
    const counts = [];

    for (let d = new Date(monthStart); d <= monthEnd; d.setDate(d.getDate() + 1)) {
      const dayStart = new Date(d);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(d);
      dayEnd.setHours(23, 59, 59, 999);

      const count = await prisma.attendance.count({
        where: {
          createdAt: { gte: dayStart, lte: dayEnd },
          status: 'PRESENT'
        }
      });

      days.push(d.getDate());
      counts.push(count);
    }

    return res.json({ days, counts });
  } catch (error) {
    console.error('Error fetching monthly trend:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;
