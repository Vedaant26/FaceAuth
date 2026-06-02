import React, { useState, useEffect } from 'react';
import '../../../global.css';
import './AttendanceSummaryScreen.css';

interface AttendanceSummary {
  currentMonth: {
    present: number;
    absent: number;
    holiday: number;
    attendancePercent: number;
  };
  yearToDate: {
    totalWorkdays: number;
    totalPresent: number;
    totalAbsent: number;
    totalHolidays: number;
  };
  streak: number;
}

export function AttendanceSummaryScreen() {
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAttendanceSummary();
  }, []);

  const fetchAttendanceSummary = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('/api/worker/attendance/summary', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to fetch attendance summary');

      const data = await response.json();
      setSummary(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error loading attendance summary');
    } finally {
      setLoading(false);
    }
  };

  const renderAttendanceChart = () => {
    if (!summary) return null;

    const { present, absent, holiday } = summary.currentMonth;
    const total = present + absent + holiday || 1;

    const presentPercent = (present / total) * 100;
    const absentPercent = (absent / total) * 100;
    const holidayPercent = (holiday / total) * 100;

    return (
      <div className="chart-container">
        <div className="donut-chart">
          <svg viewBox="0 0 100 100" className="donut-svg">
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="var(--color-success)"
              strokeWidth="8"
              strokeDasharray={`${presentPercent * 2.51} 251`}
              transform="rotate(-90 50 50)"
            />
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="var(--color-error)"
              strokeWidth="8"
              strokeDasharray={`${absentPercent * 2.51} 251`}
              strokeDashoffset={`${-presentPercent * 2.51}`}
              transform="rotate(-90 50 50)"
            />
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="var(--color-info)"
              strokeWidth="8"
              strokeDasharray={`${holidayPercent * 2.51} 251`}
              strokeDashoffset={`${-(presentPercent + absentPercent) * 2.51}`}
              transform="rotate(-90 50 50)"
            />
            <text
              x="50"
              y="50"
              textAnchor="middle"
              dy="0.3em"
              className="donut-text"
            >
              {summary.currentMonth.attendancePercent}%
            </text>
          </svg>
        </div>

        <div className="chart-legend">
          <div className="legend-item">
            <span className="legend-color" style={{ backgroundColor: 'var(--color-success)' }}></span>
            <span>Present: {present}</span>
          </div>
          <div className="legend-item">
            <span className="legend-color" style={{ backgroundColor: 'var(--color-error)' }}></span>
            <span>Absent: {absent}</span>
          </div>
          <div className="legend-item">
            <span className="legend-color" style={{ backgroundColor: 'var(--color-info)' }}></span>
            <span>Holiday: {holiday}</span>
          </div>
        </div>
      </div>
    );
  };

  if (loading) return <div className="spinner"></div>;

  return (
    <div className="attendance-summary-screen">
      {error && <div className="alert alert-error">{error}</div>}

      {summary && (
        <div className="summary-container">
          <h1>Attendance Summary</h1>

          {/* Current Month Stats Cards */}
          <div className="stats-cards">
            <div className="stat-card present-card">
              <div className="stat-icon">✅</div>
              <div className="stat-content">
                <p className="stat-label">Present</p>
                <p className="stat-value">{summary.currentMonth.present}</p>
              </div>
            </div>

            <div className="stat-card absent-card">
              <div className="stat-icon">❌</div>
              <div className="stat-content">
                <p className="stat-label">Absent</p>
                <p className="stat-value">{summary.currentMonth.absent}</p>
              </div>
            </div>

            <div className="stat-card holiday-card">
              <div className="stat-icon">🏖️</div>
              <div className="stat-content">
                <p className="stat-label">Holiday</p>
                <p className="stat-value">{summary.currentMonth.holiday}</p>
              </div>
            </div>

            <div className="stat-card attendance-card">
              <div className="stat-icon">📊</div>
              <div className="stat-content">
                <p className="stat-label">Attendance %</p>
                <p className="stat-value">{summary.currentMonth.attendancePercent}%</p>
              </div>
            </div>
          </div>

          {/* Month Chart */}
          <div className="card card-border-left">
            <h2>This Month Breakdown</h2>
            {renderAttendanceChart()}
          </div>

          {/* Year-to-Date Stats */}
          <div className="ytd-section">
            <h2>Year-to-Date Statistics</h2>
            <div className="ytd-grid">
              <div className="card card-border-left">
                <h3>Total Workdays</h3>
                <p className="big-number">{summary.yearToDate.totalWorkdays}</p>
              </div>
              <div className="card card-border-left">
                <h3>Total Present</h3>
                <p className="big-number" style={{ color: 'var(--color-success)' }}>
                  {summary.yearToDate.totalPresent}
                </p>
              </div>
              <div className="card card-border-left">
                <h3>Total Absent</h3>
                <p className="big-number" style={{ color: 'var(--color-error)' }}>
                  {summary.yearToDate.totalAbsent}
                </p>
              </div>
              <div className="card card-border-left">
                <h3>Total Holidays</h3>
                <p className="big-number" style={{ color: 'var(--color-info)' }}>
                  {summary.yearToDate.totalHolidays}
                </p>
              </div>
            </div>
          </div>

          {/* Streak */}
          <div className="card card-border-left-accent">
            <h3>🔥 Attendance Streak</h3>
            <p className="streak-text">
              You've been present for <strong>{summary.streak}</strong> consecutive days!
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
