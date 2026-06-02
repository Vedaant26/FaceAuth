import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { authenticateToken, authorizeRole } from '../middleware.js';
import { prisma } from '../prismaClient.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'secret';
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || 'refresh_secret';
const ACCESS_TOKEN_EXPIRES_IN = '15m';
const REFRESH_TOKEN_EXPIRES_IN = '7d';

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: {
      id: true,
      email: true,
      password: true,
      role: true,
      status: true,
      workerId: true,
      name: true,
      siteId: true
    }
  });
  if (!user) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const passwordMatches = await bcrypt.compare(password, user.password);
  if (!passwordMatches) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  if (user.role === 'WORKER' && user.status !== 'ACTIVE') {
    return res.status(403).json({ message: 'Worker account requires admin approval before login.' });
  }

  if (user.status === 'REJECTED') {
    return res.status(403).json({ message: 'Your account has been rejected. Contact admin for assistance.' });
  }

  const accessToken = jwt.sign(
    { userId: user.id, email: user.email, role: user.role, workerId: user.workerId || null },
    JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRES_IN }
  );
  const refreshToken = jwt.sign(
    { userId: user.id, email: user.email, role: user.role, workerId: user.workerId || null },
    REFRESH_TOKEN_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRES_IN }
  );

  await prisma.refreshToken.create({
    data: {
      token: refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      userId: user.id,
    },
  });

  return res.json({
    accessToken,
    refreshToken,
    role: user.role,
    email: user.email,
    workerId: user.workerId || null,
    name: user.name || null,
    siteId: user.siteId || null,
  });
});

router.post('/signup', async (req, res) => {
  const {
    email,
    password,
    name,
    workerId,
    siteId,
    fullName,
    age,
    dob,
    aadhaarNumber,
    phone,
    jobRole,
    worksiteName,
    workLocation,
    state,
    profilePhoto
  } = req.body;

  if (!email || !password || !name || !workerId || !siteId) {
    return res.status(400).json({ message: 'Email, password, name, worker ID, and site ID are required' });
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const normalizedWorkerId = String(workerId).trim();

  const existingEmail = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existingEmail) {
    return res.status(409).json({ message: 'Email already registered' });
  }

  const existingWorkerIds = await prisma.$queryRaw<Array<{ id: string }>>`
    SELECT id FROM User WHERE workerId = ${normalizedWorkerId} LIMIT 1
  `;
  if (existingWorkerIds.length > 0) {
    return res.status(409).json({ message: 'Worker ID is already registered' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const hashedAadhaar = aadhaarNumber ? await bcrypt.hash(aadhaarNumber, 10) : null;

  await prisma.user.create({
    data: {
      email: normalizedEmail,
      password: hashedPassword,
      role: 'WORKER',
      status: 'PENDING',
      name: String(name).trim(),
      workerId: normalizedWorkerId,
      siteId: String(siteId).trim(),
      fullName: fullName ? String(fullName).trim() : null,
      age: age ? parseInt(age) : null,
      dob: dob ? new Date(dob) : null,
      aadhaarNumber: hashedAadhaar,
      phone: phone ? String(phone).trim() : null,
      jobRole: jobRole ? String(jobRole).trim() : null,
      worksiteName: worksiteName ? String(worksiteName).trim() : null,
      workLocation: workLocation ? String(workLocation).trim() : null,
      state: state ? String(state).trim() : null,
      profilePhoto: profilePhoto || null
    }
  });

  return res.status(201).json({ message: 'Signup request submitted. Await admin approval.' });
});

router.get('/workers/pending', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  const pendingWorkers = await prisma.user.findMany({
    where: { role: 'WORKER', status: 'PENDING' },
    select: {
      id: true,
      email: true,
      name: true,
      workerId: true,
      siteId: true,
      createdAt: true,
    },
  });

  return res.json({ pendingWorkers });
});

router.post('/workers/approve', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  const { userId, action } = req.body;
  if (!userId || !action || !['approve', 'reject'].includes(action)) {
    return res.status(400).json({ message: 'User ID and valid action are required' });
  }

  const status = action === 'approve' ? 'ACTIVE' : 'REJECTED';
  try {
    const updatedWorker = await prisma.user.update({
      where: { id: userId },
      data: { status },
    });
    return res.json({ updatedWorker });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update worker approval status', error: String(error) });
  }
});

router.post('/refresh', async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ message: 'Refresh token required' });
  }

  try {
    const payload = jwt.verify(refreshToken, REFRESH_TOKEN_SECRET) as { userId: string; email: string; role: string; workerId?: string | null };
    const savedToken = await prisma.refreshToken.findUnique({ where: { token: refreshToken } });
    if (!savedToken || savedToken.expiresAt < new Date()) {
      return res.status(401).json({ message: 'Invalid refresh token' });
    }

    const newAccessToken = jwt.sign(
      { userId: payload.userId, email: payload.email, role: payload.role, workerId: payload.workerId || null },
      JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_EXPIRES_IN }
    );
    return res.json({ accessToken: newAccessToken, role: payload.role, email: payload.email, workerId: payload.workerId || null });
  } catch (error) {
    return res.status(401).json({ message: 'Invalid refresh token' });
  }
});

router.post('/logout', async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ message: 'Refresh token required' });
  }

  await prisma.refreshToken.deleteMany({ where: { token: refreshToken } });
  return res.json({ message: 'Logged out' });
});

// Admin login
router.post('/admin/login', async (req, res) => {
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

// Initialize default admin (one-time setup)
router.post('/admin/init', async (req, res) => {
  const { adminPassword } = req.body;

  try {
    const existingAdmin = await prisma.adminUser.findUnique({
      where: { username: 'admin' }
    });

    if (existingAdmin) {
      return res.status(400).json({ message: 'Admin already initialized' });
    }

    const hashedPassword = await bcrypt.hash(adminPassword || 'Admin@NHAI123', 10);

    const admin = await prisma.adminUser.create({
      data: {
        username: 'admin',
        email: 'admin@nhai.gov.in',
        passwordHash: hashedPassword,
        forceChange: true
      }
    });

    return res.json({
      message: 'Admin initialized successfully',
      username: admin.username,
      forceChange: admin.forceChange
    });
  } catch (error) {
    console.error('Error initializing admin:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Admin change password
router.post('/admin/change-password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const adminId = (req as any).user.adminId;

    if (!adminId) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    const admin = await prisma.adminUser.findUnique({
      where: { id: adminId }
    });

    if (!admin) {
      return res.status(404).json({ message: 'Admin not found' });
    }

    const passwordMatches = await bcrypt.compare(currentPassword, admin.passwordHash);
    if (!passwordMatches) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    await prisma.adminUser.update({
      where: { id: adminId },
      data: { passwordHash: hashedNewPassword, forceChange: false }
    });

    return res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Error changing password:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;
