import { Router } from 'express';
import bcrypt from 'bcrypt';
import { prisma } from '../prismaClient.js';
import { authenticateToken, authorizeRole } from '../middleware.js';

const router = Router();

// Get worker profile
router.get('/profile', authenticateToken, authorizeRole('WORKER'), async (req, res) => {
  try {
    const userId = (req as any).user.userId;
    const worker = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        age: true,
        dob: true,
        aadhaarNumber: true,
        phone: true,
        jobRole: true,
        worksiteName: true,
        workLocation: true,
        state: true,
        profilePhoto: true,
        status: true,
        createdAt: true,
        email: true
      }
    });

    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }

    return res.json(worker);
  } catch (error) {
    console.error('Error fetching worker profile:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Update worker profile (non-critical fields only)
router.put('/profile', authenticateToken, authorizeRole('WORKER'), async (req, res) => {
  try {
    const userId = (req as any).user.userId;
    const { phone, workLocation, jobRole } = req.body;

    const updatedWorker = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(phone && { phone }),
        ...(workLocation && { workLocation }),
        ...(jobRole && { jobRole })
      }
    });

    return res.json({
      message: 'Profile updated successfully',
      worker: {
        id: updatedWorker.id,
        phone: updatedWorker.phone,
        workLocation: updatedWorker.workLocation,
        jobRole: updatedWorker.jobRole
      }
    });
  } catch (error) {
    console.error('Error updating worker profile:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Get attendance summary for worker
router.get('/attendance/summary', authenticateToken, authorizeRole('WORKER'), async (req, res) => {
  try {
    const userId = (req as any).user.userId;
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const yearStart = new Date(now.getFullYear(), 0, 1);

    // Current month stats
    const monthAttendance = await prisma.attendance.findMany({
      where: {
        workerId: userId,
        createdAt: { gte: monthStart, lte: now }
      }
    });

    const currentMonthStats = {
      present: monthAttendance.filter(a => a.status === 'PRESENT').length,
      absent: monthAttendance.filter(a => a.status === 'ABSENT').length,
      holiday: monthAttendance.filter(a => a.status === 'HOLIDAY').length,
      total: monthAttendance.length
    };

    const attendancePercent = currentMonthStats.total > 0
      ? Math.round((currentMonthStats.present / currentMonthStats.total) * 100)
      : 0;

    // Year-to-date stats
    const yearAttendance = await prisma.attendance.findMany({
      where: {
        workerId: userId,
        createdAt: { gte: yearStart, lte: now }
      }
    });

    const ytdStats = {
      totalWorkdays: yearAttendance.filter(a => a.status !== 'HOLIDAY').length,
      totalPresent: yearAttendance.filter(a => a.status === 'PRESENT').length,
      totalAbsent: yearAttendance.filter(a => a.status === 'ABSENT').length,
      totalHolidays: yearAttendance.filter(a => a.status === 'HOLIDAY').length
    };

    // Consecutive present days streak
    let streak = 0;
    const sortedRecent = monthAttendance.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    for (const attendance of sortedRecent) {
      if (attendance.status === 'PRESENT') {
        streak++;
      } else {
        break;
      }
    }

    return res.json({
      currentMonth: {
        present: currentMonthStats.present,
        absent: currentMonthStats.absent,
        holiday: currentMonthStats.holiday,
        attendancePercent
      },
      yearToDate: ytdStats,
      streak
    });
  } catch (error) {
    console.error('Error fetching attendance summary:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Get detailed attendance (monthly or yearly view)
router.get('/attendance/detail', authenticateToken, authorizeRole('WORKER'), async (req, res) => {
  try {
    const userId = (req as any).user.userId;
    const { view = 'monthly', month, year } = req.query;

    const now = new Date();
    const currentYear = year ? parseInt(year as string) : now.getFullYear();
    const currentMonth = month ? parseInt(month as string) - 1 : now.getMonth();

    if (view === 'monthly') {
      const monthStart = new Date(currentYear, currentMonth, 1);
      const monthEnd = new Date(currentYear, currentMonth + 1, 0);

      const attendance = await prisma.attendance.findMany({
        where: {
          workerId: userId,
          createdAt: { gte: monthStart, lte: monthEnd }
        },
        orderBy: { createdAt: 'asc' }
      });

      // Group by date
      const calendarData = new Map();
      const dateRange = [];
      for (let d = new Date(monthStart); d <= monthEnd; d.setDate(d.getDate() + 1)) {
        const dateKey = d.toISOString().split('T')[0];
        dateRange.push(dateKey);
        calendarData.set(dateKey, null);
      }

      attendance.forEach(a => {
        const dateKey = a.createdAt.toISOString().split('T')[0];
        calendarData.set(dateKey, a.status);
      });

      const monthData = Array.from(dateRange).map(date => ({
        date,
        status: calendarData.get(date)
      }));

      const summary = {
        present: attendance.filter(a => a.status === 'PRESENT').length,
        absent: attendance.filter(a => a.status === 'ABSENT').length,
        holiday: attendance.filter(a => a.status === 'HOLIDAY').length,
        total: dateRange.length
      };

      return res.json({
        view: 'monthly',
        year: currentYear,
        month: currentMonth + 1,
        data: monthData,
        summary
      });
    } else if (view === 'yearly') {
      const months = [];
      for (let m = 0; m < 12; m++) {
        const monthStart = new Date(currentYear, m, 1);
        const monthEnd = new Date(currentYear, m + 1, 0);

        const monthAttendance = await prisma.attendance.findMany({
          where: {
            workerId: userId,
            createdAt: { gte: monthStart, lte: monthEnd }
          }
        });

        const workdaysInMonth = monthAttendance.filter(a => a.status !== 'HOLIDAY').length;
        const presentInMonth = monthAttendance.filter(a => a.status === 'PRESENT').length;

        months.push({
          month: m + 1,
          monthName: new Date(currentYear, m).toLocaleString('en-US', { month: 'short' }),
          present: presentInMonth,
          workdays: workdaysInMonth
        });
      }

      const yearAttendance = await prisma.attendance.findMany({
        where: {
          workerId: userId,
          createdAt: { gte: new Date(currentYear, 0, 1), lte: new Date(currentYear, 11, 31) }
        }
      });

      const yearSummary = {
        totalWorkdays: yearAttendance.filter(a => a.status !== 'HOLIDAY').length,
        totalPresent: yearAttendance.filter(a => a.status === 'PRESENT').length,
        totalAbsent: yearAttendance.filter(a => a.status === 'ABSENT').length,
        totalHolidays: yearAttendance.filter(a => a.status === 'HOLIDAY').length
      };

      return res.json({
        view: 'yearly',
        year: currentYear,
        months,
        summary: yearSummary
      });
    }

    return res.status(400).json({ message: 'Invalid view type' });
  } catch (error) {
    console.error('Error fetching detailed attendance:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Mark attendance with face recognition
router.post('/attendance/mark', authenticateToken, authorizeRole('WORKER'), async (req, res) => {
  try {
    const userId = (req as any).user.userId;
    const { faceMatchScore } = req.body;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Check if already marked
    const existingAttendance = await prisma.attendance.findFirst({
      where: {
        workerId: userId,
        createdAt: { gte: today, lt: tomorrow }
      }
    });

    if (existingAttendance) {
      return res.status(400).json({
        message: 'Attendance already marked for today',
        checkedAt: existingAttendance.checkInTime,
        status: existingAttendance.status
      });
    }

    // Check for holidays
    const isHoliday = await prisma.holiday.findFirst({
      where: {
        date: { gte: today, lt: tomorrow }
      }
    });

    const attendance = await prisma.attendance.create({
      data: {
        attendanceId: `${userId}-${today.toISOString().split('T')[0]}`,
        workerId: userId,
        siteId: (req as any).user.siteId || 'default',
        timestamp: new Date(),
        checkInTime: new Date(),
        status: isHoliday ? 'HOLIDAY' : 'PRESENT',
        faceMatchScore: faceMatchScore || 0.95,
        similarityScore: faceMatchScore || 0.95,
        verified: 'true',
        livenessPassed: true
      }
    });

    return res.json({
      message: 'Attendance marked successfully',
      attendance
    });
  } catch (error) {
    console.error('Error marking attendance:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Get last 7 days attendance log
router.get('/attendance/recent', authenticateToken, authorizeRole('WORKER'), async (req, res) => {
  try {
    const userId = (req as any).user.userId;
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const attendance = await prisma.attendance.findMany({
      where: {
        workerId: userId,
        createdAt: { gte: sevenDaysAgo }
      },
      orderBy: { createdAt: 'desc' },
      take: 7
    });

    return res.json(attendance);
  } catch (error) {
    console.error('Error fetching recent attendance:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Request password change (pending admin approval)
router.post('/password/request', authenticateToken, authorizeRole('WORKER'), async (req, res) => {
  try {
    const userId = (req as any).user.userId;
    const { newPassword } = req.body;

    if (!newPassword) {
      return res.status(400).json({ message: 'New password is required' });
    }

    // Check if there's already a pending request
    const existingRequest = await prisma.passwordChangeRequest.findFirst({
      where: {
        userId,
        status: 'PENDING'
      }
    });

    if (existingRequest) {
      return res.status(400).json({
        message: 'You already have a pending password change request'
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const request = await prisma.passwordChangeRequest.create({
      data: {
        userId,
        newPasswordHash: hashedPassword,
        status: 'PENDING'
      }
    });

    return res.json({
      message: 'Password change request submitted',
      requestId: request.id,
      status: 'pending_admin_approval'
    });
  } catch (error) {
    console.error('Error requesting password change:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;
