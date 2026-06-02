import { Router } from 'express';
import { authenticateToken, authorizeRole } from '../middleware.js';
import { prisma } from '../prismaClient.js';

const router = Router();

router.post('/workers', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  const { worker_id, name, site_id, embedding_front, embedding_left, embedding_right, created_at } = req.body;
  if (!worker_id || !name || !site_id || !embedding_front || !embedding_left || !embedding_right || !created_at) {
    return res.status(400).json({ message: 'Missing worker payload fields' });
  }

  try {
    const worker = await prisma.worker.create({
      data: {
        workerId: worker_id,
        name,
        siteId: site_id,
        embeddingFront: embedding_front,
        embeddingLeft: embedding_left,
        embeddingRight: embedding_right,
        createdAt: new Date(created_at),
        synced: true,
      },
    });
    return res.status(201).json({ worker });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to save worker', error: String(error) });
  }
});

router.post('/attendance', authenticateToken, authorizeRole('ADMIN', 'SUPERVISOR'), async (req, res) => {
  const { attendance_id, worker_id, site_id, timestamp, similarity_score, verified, liveness_passed, embedding } = req.body;
  if (!attendance_id || !site_id || !timestamp || typeof similarity_score !== 'number' || verified == null || liveness_passed == null) {
    return res.status(400).json({ message: 'Missing attendance payload fields' });
  }

  try {
    const attendance = await prisma.attendance.create({
      data: {
        attendanceId: attendance_id,
        workerId: worker_id || null,
        siteId: site_id,
        timestamp: new Date(timestamp),
        similarityScore: similarity_score,
        verified: String(verified),
        livenessPassed: Boolean(liveness_passed),
        synced: true,
      },
    });

    if (verified === 'Unverified' && embedding) {
      await prisma.unverifiedAttendance.create({
        data: {
          attendanceId: attendance_id,
          embedding,
          siteId: site_id,
          timestamp: new Date(timestamp),
        },
      });
    }

    return res.status(201).json({ attendance });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to save attendance', error: String(error) });
  }
});

router.put('/attendance/review', authenticateToken, authorizeRole('ADMIN', 'SUPERVISOR'), async (req, res) => {
  const { attendance_id, review_status, reviewed_by, reviewed_at } = req.body;
  if (!attendance_id || !review_status) {
    return res.status(400).json({ message: 'Missing review payload fields' });
  }

  try {
    const updated = await prisma.unverifiedAttendance.update({
      where: { attendanceId: attendance_id },
      data: {
        reviewStatus: review_status,
        reviewedBy: reviewed_by || null,
        reviewedAt: reviewed_at ? new Date(reviewed_at) : new Date(),
      },
    });
    return res.json({ updated });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update review', error: String(error) });
  }
});

export default router;
