import React, { useState, useEffect } from 'react';
import '../../../global.css';
import './DetailedAttendanceScreen.css';

interface AttendanceData {
  date: string;
  status: string | null;
}

interface DetailedAttendance {
  view: string;
  year: number;
  month?: number;
  data?: AttendanceData[];
  months?: any[];
  summary: {
    present: number;
    absent: number;
    holiday: number;
    total?: number;
  };
}

export function DetailedAttendanceScreen() {
  const [view, setView] = useState<'monthly' | 'yearly'>('monthly');
  const [attendance, setAttendance] = useState<DetailedAttendance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    fetchAttendance();
  }, [view, selectedMonth, selectedYear]);

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('access_token');
      const params = new URLSearchParams({
        view,
        month: view === 'monthly' ? selectedMonth.toString() : '',
        year: selectedYear.toString()
      });

      const response = await fetch(`/api/worker/attendance/detail?${params}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to fetch attendance');

      const data = await response.json();
      setAttendance(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error loading attendance');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string | null) => {
    switch (status) {
      case 'PRESENT':
        return '#388E3C';
      case 'ABSENT':
        return '#D32F2F';
      case 'HOLIDAY':
        return '#1976D2';
      default:
        return '#E0E0E0';
    }
  };

  const getStatusIcon = (status: string | null) => {
    switch (status) {
      case 'PRESENT':
        return '✅';
      case 'ABSENT':
        return '❌';
      case 'HOLIDAY':
        return '🏖️';
      default:
        return '⬜';
    }
  };

  const renderMonthlyView = () => {
    if (!attendance || !attendance.data) return null;

    const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
    const firstDay = new Date(selectedYear, selectedMonth - 1, 1).getDay();

    const calendarDays = [];
    for (let i = 0; i < firstDay; i++) {
      calendarDays.push(null);
    }

    for (let i = 1; i <= daysInMonth; i++) {
      const dateStr = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      const dayData = attendance.data.find(d => d.date === dateStr);
      calendarDays.push(dayData || { date: dateStr, status: null });
    }

    return (
      <div className="monthly-view">
        <div className="calendar-header">
          <div className="nav-controls">
            <button onClick={() => setSelectedMonth(selectedMonth === 1 ? 12 : selectedMonth - 1)}>←</button>
            <span className="month-year">
              {new Date(selectedYear, selectedMonth - 1).toLocaleString('en-US', { month: 'long', year: 'numeric' })}
            </span>
            <button onClick={() => setSelectedMonth(selectedMonth === 12 ? 1 : selectedMonth + 1)}>→</button>
          </div>
        </div>

        <div className="weekdays-header">
          <div>Sun</div>
          <div>Mon</div>
          <div>Tue</div>
          <div>Wed</div>
          <div>Thu</div>
          <div>Fri</div>
          <div>Sat</div>
        </div>

        <div className="calendar-grid">
          {calendarDays.map((day, idx) => (
            <div
              key={idx}
              className="calendar-day"
              style={{ backgroundColor: day?.status ? getStatusColor(day.status) : 'transparent' }}
            >
              {day?.date && (
                <>
                  <span className="day-number">{new Date(day.date).getDate()}</span>
                  {day.status && <span className="day-icon">{getStatusIcon(day.status)}</span>}
                </>
              )}
            </div>
          ))}
        </div>

        <div className="calendar-summary">
          <p>✅ Present: {attendance.summary.present}</p>
          <p>❌ Absent: {attendance.summary.absent}</p>
          <p>🏖️ Holiday: {attendance.summary.holiday}</p>
          <p>📊 Total Days: {attendance.summary.total}</p>
        </div>
      </div>
    );
  };

  const renderYearlyView = () => {
    if (!attendance || !attendance.months) return null;

    return (
      <div className="yearly-view">
        <div className="year-selector">
          <button onClick={() => setSelectedYear(selectedYear - 1)}>←</button>
          <span>{selectedYear}</span>
          <button onClick={() => setSelectedYear(selectedYear + 1)}>→</button>
        </div>

        <div className="months-grid">
          {attendance.months.map((month) => {
            const intensity = month.workdays > 0 ? (month.present / month.workdays) * 100 : 0;
            const bgColor = `rgba(0, 80, 157, ${intensity / 100})`;

            return (
              <div
                key={month.month}
                className="month-card"
                style={{ backgroundColor: bgColor }}
              >
                <p className="month-name">{month.monthName}</p>
                <p className="month-stats">{month.present}/{month.workdays}</p>
                <div className="intensity-bar">
                  <div className="intensity-fill" style={{ width: intensity + '%' }}></div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="yearly-summary">
          <h3>Total Year Summary</h3>
          <div className="summary-grid">
            <div>Total Workdays: <strong>{attendance.summary.total}</strong></div>
            <div>Total Present: <strong style={{ color: 'var(--color-success)' }}>{attendance.summary.present}</strong></div>
            <div>Total Absent: <strong style={{ color: 'var(--color-error)' }}>{attendance.summary.absent}</strong></div>
            <div>Total Holidays: <strong style={{ color: 'var(--color-info)' }}>{attendance.summary.holiday}</strong></div>
          </div>
        </div>
      </div>
    );
  };

  if (loading) return <div className="spinner"></div>;

  return (
    <div className="detailed-attendance-screen">
      {error && <div className="alert alert-error">{error}</div>}

      <div className="attendance-header">
        <h1>Detailed Attendance Record</h1>
        <div className="view-tabs">
          <button
            className={`tab ${view === 'monthly' ? 'active' : ''}`}
            onClick={() => setView('monthly')}
          >
            Monthly
          </button>
          <button
            className={`tab ${view === 'yearly' ? 'active' : ''}`}
            onClick={() => setView('yearly')}
          >
            Yearly
          </button>
        </div>
      </div>

      <div className="attendance-content">
        {view === 'monthly' ? renderMonthlyView() : renderYearlyView()}
      </div>

      <div className="export-section">
        <button className="btn btn-primary">
          📥 Export as PDF
        </button>
        <button className="btn btn-secondary">
          📥 Export as CSV
        </button>
      </div>
    </div>
  );
}
