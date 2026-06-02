import React, { useState, useEffect } from 'react';
import '../../../global.css';
import './AdminDashboardScreen.css';

interface KPI {
  totalWorkers: number;
  activeWorkers: number;
  pendingApprovals: number;
  todayPresentCount: number;
}

interface AttendanceRate {
  rate: number;
  presentToday: number;
  activeWorkers: number;
}

interface MonthlyTrend {
  days: number[];
  counts: number[];
}

interface Holiday {
  id: string;
  date: string;
  label: string;
}

export function AdminDashboardScreen() {
  const [kpis, setKpis] = useState<KPI | null>(null);
  const [attendanceRate, setAttendanceRate] = useState<AttendanceRate | null>(null);
  const [trend, setTrend] = useState<MonthlyTrend | null>(null);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showHolidayForm, setShowHolidayForm] = useState(false);
  const [newHoliday, setNewHoliday] = useState({ date: '', label: '' });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('access_token');
      
      const [kpiRes, rateRes, trendRes, holidayRes] = await Promise.all([
        fetch('/api/admin/dashboard/kpis', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/admin/dashboard/attendance-rate', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/admin/dashboard/monthly-trend', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/admin/management/holidays', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      if (!kpiRes.ok || !rateRes.ok || !trendRes.ok || !holidayRes.ok) {
        throw new Error('Failed to fetch dashboard data');
      }

      const kpiData = await kpiRes.json();
      const rateData = await rateRes.json();
      const trendData = await trendRes.json();
      const holidayData = await holidayRes.json();

      setKpis(kpiData);
      setAttendanceRate(rateData);
      setTrend(trendData);
      setHolidays(holidayData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error loading dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleAddHoliday = async () => {
    if (!newHoliday.date || !newHoliday.label) {
      setError('Please fill in all fields');
      return;
    }

    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('/api/admin/management/holidays', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newHoliday)
      });

      if (!response.ok) throw new Error('Failed to add holiday');

      setNewHoliday({ date: '', label: '' });
      setShowHolidayForm(false);
      await fetchDashboardData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error adding holiday');
    }
  };

  const handleDeleteHoliday = async (holidayId: string) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`/api/admin/management/holidays/${holidayId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to delete holiday');
      await fetchDashboardData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error deleting holiday');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN');
  };

  if (loading) return <div className="spinner"></div>;

  return (
    <div className="admin-dashboard-screen">
      {error && <div className="alert alert-error">{error}</div>}

      <div className="dashboard-container">
        <h1>Admin Control Panel</h1>

        {/* KPI Cards */}
        {kpis && (
          <div className="kpi-cards">
            <div className="kpi-card">
              <h3>👥 Total Workers</h3>
              <p className="kpi-value">{kpis.totalWorkers}</p>
            </div>
            <div className="kpi-card">
              <h3>✅ Active Workers</h3>
              <p className="kpi-value">{kpis.activeWorkers}</p>
            </div>
            <div className="kpi-card">
              <h3>⏳ Pending Approvals</h3>
              <p className="kpi-value pending">{kpis.pendingApprovals}</p>
            </div>
            <div className="kpi-card">
              <h3>📊 Present Today</h3>
              <p className="kpi-value">{kpis.todayPresentCount}</p>
            </div>
          </div>
        )}

        {/* Pending Approvals Alert */}
        {kpis && kpis.pendingApprovals > 0 && (
          <div className="alert alert-warning">
            <strong>⚠️ {kpis.pendingApprovals} workers awaiting approval</strong>
            <p>Please review pending signup requests in the Signup Approvals section.</p>
          </div>
        )}

        {/* Attendance Rate & Trend */}
        <div className="charts-section">
          {attendanceRate && (
            <div className="card card-border-left">
              <h2>Today's Attendance Rate</h2>
              <div className="attendance-rate-display">
                <div className="rate-circle">
                  <svg viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="45" fill="none" stroke="#E0E0E0" strokeWidth="8" />
                    <circle
                      cx="50"
                      cy="50"
                      r="45"
                      fill="none"
                      stroke="var(--color-success)"
                      strokeWidth="8"
                      strokeDasharray={`${attendanceRate.rate * 2.827} 282.7`}
                      transform="rotate(-90 50 50)"
                    />
                    <text x="50" y="50" textAnchor="middle" dy="0.3em" className="rate-text">
                      {attendanceRate.rate}%
                    </text>
                  </svg>
                </div>
                <div className="rate-info">
                  <p><strong>{attendanceRate.presentToday}</strong> of <strong>{attendanceRate.activeWorkers}</strong> workers present</p>
                </div>
              </div>
            </div>
          )}

          {trend && (
            <div className="card card-border-left">
              <h2>Monthly Trend</h2>
              <div className="trend-chart">
                <svg viewBox="0 0 600 200" className="trend-svg">
                  {/* Grid lines */}
                  <line x1="50" y1="150" x2="550" y2="150" stroke="#E0E0E0" strokeWidth="1" />
                  <line x1="50" y1="100" x2="550" y2="100" stroke="#E0E0E0" strokeWidth="1" />
                  <line x1="50" y1="50" x2="550" y2="50" stroke="#E0E0E0" strokeWidth="1" />

                  {/* Bars */}
                  {trend.counts.map((count, idx) => {
                    const barHeight = (count / Math.max(...trend.counts, 1)) * 150;
                    const x = 50 + (idx * 500 / (trend.counts.length - 1 || 1));
                    const y = 150 - barHeight;
                    return (
                      <rect
                        key={idx}
                        x={x - 8}
                        y={y}
                        width="16"
                        height={barHeight}
                        fill="var(--color-bright-blue)"
                        rx="2"
                      />
                    );
                  })}

                  {/* Axes */}
                  <line x1="50" y1="30" x2="50" y2="150" stroke="var(--color-deep-navy)" strokeWidth="2" />
                  <line x1="50" y1="150" x2="550" y2="150" stroke="var(--color-deep-navy)" strokeWidth="2" />
                </svg>
              </div>
            </div>
          )}
        </div>

        {/* Holiday Management */}
        <div className="card card-border-left">
          <div className="holiday-header">
            <h2>🏖️ Holiday Management</h2>
            <button className="btn btn-small btn-primary" onClick={() => setShowHolidayForm(!showHolidayForm)}>
              {showHolidayForm ? '✕ Cancel' : '+ Add Holiday'}
            </button>
          </div>

          {showHolidayForm && (
            <div className="holiday-form">
              <div className="form-group">
                <label>Date</label>
                <input
                  type="date"
                  value={newHoliday.date}
                  onChange={(e) => setNewHoliday({...newHoliday, date: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label>Holiday Name/Label</label>
                <input
                  type="text"
                  placeholder="e.g., Republic Day"
                  value={newHoliday.label}
                  onChange={(e) => setNewHoliday({...newHoliday, label: e.target.value})}
                />
              </div>
              <button className="btn btn-primary" onClick={handleAddHoliday}>
                Add Holiday
              </button>
            </div>
          )}

          {holidays.length > 0 ? (
            <div className="holidays-list">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Holiday</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {holidays.map((holiday) => (
                    <tr key={holiday.id}>
                      <td>{formatDate(holiday.date)}</td>
                      <td>{holiday.label}</td>
                      <td>
                        <button
                          className="btn btn-small btn-danger"
                          onClick={() => handleDeleteHoliday(holiday.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="no-holidays">No holidays scheduled</p>
          )}
        </div>
      </div>
    </div>
  );
}
