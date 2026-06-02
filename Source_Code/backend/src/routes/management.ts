import { Router } from 'express';
import bcrypt from 'bcrypt';
import { prisma } from '../prismaClient.js';
import { authenticateToken, authorizeRole } from '../middleware.js';

const router = Router();

// Get all workers with filtering and pagination
router.get('/workers', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { status, state, site, role, page = 1, pageSize = 20 } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(pageSize as string);

    const where: any = { role: 'WORKER' };
    if (status) where.status = status;
    if (state) where.state = state;
    if (site) where.worksiteName = site;
    if (role) where.jobRole = role;

    const [workers, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          fullName: true,
          worksiteName: true,
          workLocation: true,
          status: true,
          createdAt: true,
          profilePhoto: true,
          phone: true,
          aadhaarNumber: true,
          state: true,
          jobRole: true
        },
        skip,
        take: parseInt(pageSize as string),
        orderBy: { createdAt: 'desc' }
      }),
      prisma.user.count({ where })
    ]);

    return res.json({
      workers,
      total,
      page: parseInt(page as string),
      pageSize: parseInt(pageSize as string),
      totalPages: Math.ceil(total / parseInt(pageSize as string))
    });
  } catch (error) {
    console.error('Error fetching workers:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Get single worker profile
router.get('/workers/:workerId', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { workerId } = req.params;

    const worker = await prisma.user.findUnique({
      where: { id: workerId },
      select: {
        id: true,
        fullName: true,
        age: true,
        dob: true,
        phone: true,
        jobRole: true,
        worksiteName: true,
        workLocation: true,
        state: true,
        profilePhoto: true,
        status: true,
        rejectionReason: true,
        email: true,
        createdAt: true
      }
    });

    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }

    return res.json(worker);
  } catch (error) {
    console.error('Error fetching worker:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Edit worker details
router.put('/workers/:workerId', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { workerId } = req.params;
    const { fullName, phone, jobRole, worksiteName, workLocation, state } = req.body;

    const updated = await prisma.user.update({
      where: { id: workerId },
      data: {
        ...(fullName && { fullName }),
        ...(phone && { phone }),
        ...(jobRole && { jobRole }),
        ...(worksiteName && { worksiteName }),
        ...(workLocation && { workLocation }),
        ...(state && { state })
      }
    });

    return res.json({
      message: 'Worker updated successfully',
      worker: updated
    });
  } catch (error) {
    console.error('Error updating worker:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Force reset worker password
router.post('/workers/:workerId/force-reset-password', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { workerId } = req.params;
    const tempPassword = `NHAI@${Math.random().toString(36).substring(2, 11)}`;
    const hashedPassword = await bcrypt.hash(tempPassword, 10);

    await prisma.user.update({
      where: { id: workerId },
      data: {
        password: hashedPassword,
        forceResetRequired: true
      }
    });

    return res.json({
      message: 'Password reset successful',
      tempPassword,
      notification: 'Worker must change password on next login'
    });
  } catch (error) {
    console.error('Error resetting password:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Deactivate worker
router.post('/workers/:workerId/deactivate', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { workerId } = req.params;

    await prisma.user.update({
      where: { id: workerId },
      data: { status: 'INACTIVE' }
    });

    return res.json({ message: 'Worker deactivated successfully' });
  } catch (error) {
    console.error('Error deactivating worker:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Reactivate worker
router.post('/workers/:workerId/reactivate', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { workerId } = req.params;

    await prisma.user.update({
      where: { id: workerId },
      data: { status: 'ACTIVE' }
    });

    return res.json({ message: 'Worker reactivated successfully' });
  } catch (error) {
    console.error('Error reactivating worker:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Get pending worker approvals
router.get('/approvals/pending', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const pending = await prisma.user.findMany({
      where: { role: 'WORKER', status: 'PENDING' },
      select: {
        id: true,
        fullName: true,
        aadhaarNumber: true,
        phone: true,
        worksiteName: true,
        workLocation: true,
        profilePhoto: true,
        createdAt: true
      }
    });

    return res.json(pending);
  } catch (error) {
    console.error('Error fetching pending approvals:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Approve worker signup
router.post('/approvals/approve/:workerId', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { workerId } = req.params;

    await prisma.user.update({
      where: { id: workerId },
      data: { status: 'ACTIVE' }
    });

    return res.json({ message: 'Worker approved successfully' });
  } catch (error) {
    console.error('Error approving worker:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Reject worker signup
router.post('/approvals/reject/:workerId', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { workerId } = req.params;
    const { reason } = req.body;

    await prisma.user.update({
      where: { id: workerId },
      data: { status: 'REJECTED', rejectionReason: reason || 'No reason provided' }
    });

    return res.json({ message: 'Worker rejected successfully' });
  } catch (error) {
    console.error('Error rejecting worker:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Get approved/rejected history
router.get('/approvals/history', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { status, page = 1, pageSize = 20 } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(pageSize as string);
    const statusFilter = status ? (typeof status === 'string' ? [status] : [status[0]]) : ['APPROVED', 'REJECTED'];

    const [workers, total] = await Promise.all([
      prisma.user.findMany({
        where: { role: 'WORKER', status: { in: statusFilter as any } },
        skip,
        take: parseInt(pageSize as string),
        orderBy: { updatedAt: 'desc' }
      }),
      prisma.user.count({ where: { role: 'WORKER', status: { in: statusFilter as any } } })
    ]);

    return res.json({
      workers,
      total,
      page: parseInt(page as string),
      pageSize: parseInt(pageSize as string)
    });
  } catch (error) {
    console.error('Error fetching approval history:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Get pending password change requests
router.get('/password-requests/pending', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const pending = await prisma.passwordChangeRequest.findMany({
      where: { status: 'PENDING' },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            worksiteName: true,
            createdAt: true
          }
        }
      }
    });

    return res.json(pending);
  } catch (error) {
    console.error('Error fetching password requests:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Approve password change
router.post('/password-requests/:requestId/approve', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { requestId } = req.params;

    const request = await prisma.passwordChangeRequest.findUnique({
      where: { id: requestId }
    });

    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    await prisma.user.update({
      where: { id: request.userId },
      data: { password: request.newPasswordHash }
    });

    await prisma.passwordChangeRequest.update({
      where: { id: requestId },
      data: { status: 'APPROVED', resolvedAt: new Date(), resolvedByAdmin: (req as any).user.adminId }
    });

    return res.json({ message: 'Password change approved successfully' });
  } catch (error) {
    console.error('Error approving password change:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Reject password change
router.post('/password-requests/:requestId/reject', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { requestId } = req.params;
    const { reason } = req.body;

    await prisma.passwordChangeRequest.update({
      where: { id: requestId },
      data: {
        status: 'REJECTED',
        rejectionReason: reason || 'Rejected by admin',
        resolvedAt: new Date(),
        resolvedByAdmin: (req as any).user.adminId
      }
    });

    return res.json({ message: 'Password change rejected' });
  } catch (error) {
    console.error('Error rejecting password change:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Get attendance for a day
router.get('/attendance/daily', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date ? new Date(date as string) : new Date();
    targetDate.setHours(0, 0, 0, 0);
    const nextDate = new Date(targetDate);
    nextDate.setDate(nextDate.getDate() + 1);

    const attendance = await prisma.attendance.findMany({
      where: {
        createdAt: { gte: targetDate, lt: nextDate }
      },
      include: {
        worker: {
          select: {
            fullName: true,
            worksiteName: true,
            workLocation: true
          }
        }
      },
      orderBy: { checkInTime: 'asc' }
    });

    return res.json({ date: targetDate, attendance });
  } catch (error) {
    console.error('Error fetching daily attendance:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Get attendance for a worker in a month
router.get('/attendance/worker/:workerId', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { workerId } = req.params;
    const { month, year } = req.query;

    const now = new Date();
    const targetMonth = month ? parseInt(month as string) - 1 : now.getMonth();
    const targetYear = year ? parseInt(year as string) : now.getFullYear();

    const monthStart = new Date(targetYear, targetMonth, 1);
    const monthEnd = new Date(targetYear, targetMonth + 1, 0);

    const attendance = await prisma.attendance.findMany({
      where: {
        workerId,
        createdAt: { gte: monthStart, lte: monthEnd }
      },
      orderBy: { createdAt: 'asc' }
    });

    const summary = {
      present: attendance.filter(a => a.status === 'PRESENT').length,
      absent: attendance.filter(a => a.status === 'ABSENT').length,
      holiday: attendance.filter(a => a.status === 'HOLIDAY').length,
      total: attendance.length
    };

    return res.json({ attendance, summary, month: targetMonth + 1, year: targetYear });
  } catch (error) {
    console.error('Error fetching worker attendance:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Override attendance status (manual mark)
router.post('/attendance/override/:workerId', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { workerId } = req.params;
    const { date, status, reason } = req.body;

    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);
    const nextDate = new Date(targetDate);
    nextDate.setDate(nextDate.getDate() + 1);

    let attendance = await prisma.attendance.findFirst({
      where: {
        workerId,
        createdAt: { gte: targetDate, lt: nextDate }
      }
    });

    if (attendance) {
      attendance = await prisma.attendance.update({
        where: { id: attendance.id },
        data: {
          status,
          overrideByAdmin: true,
          overrideReason: reason
        }
      });
    } else {
      attendance = await prisma.attendance.create({
        data: {
          attendanceId: `${workerId}-${date}-override`,
          workerId,
          siteId: 'admin-override',
          timestamp: targetDate,
          status,
          overrideByAdmin: true,
          overrideReason: reason,
          similarityScore: 0,
          verified: 'false',
          livenessPassed: false
        }
      });
    }

    return res.json({ message: 'Attendance override successful', attendance });
  } catch (error) {
    console.error('Error overriding attendance:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Holiday management
router.get('/holidays', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const holidays = await prisma.holiday.findMany({
      orderBy: { date: 'asc' }
    });

    return res.json(holidays);
  } catch (error) {
    console.error('Error fetching holidays:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

router.post('/holidays', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { date, label } = req.body;

    const holiday = await prisma.holiday.create({
      data: {
        date: new Date(date),
        label,
        createdByAdmin: (req as any).user.adminId
      }
    });

    return res.json({ message: 'Holiday added successfully', holiday });
  } catch (error) {
    console.error('Error adding holiday:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

router.delete('/holidays/:holidayId', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { holidayId } = req.params;

    await prisma.holiday.delete({
      where: { id: holidayId }
    });

    return res.json({ message: 'Holiday deleted successfully' });
  } catch (error) {
    console.error('Error deleting holiday:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;
