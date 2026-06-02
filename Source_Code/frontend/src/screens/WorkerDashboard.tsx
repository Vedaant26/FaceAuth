import React, { useEffect, useMemo, useState } from 'react';
import { dbService, type AttendanceRecord } from '../services/dbService';
import { getUserName, getUserSite, getUserWorkerId } from '../services/authService';

interface WorkerDashboardProps {
  onNavigate?: (screen: string) => void;
}

export const WorkerDashboard: React.FC<WorkerDashboardProps> = ({ onNavigate }) => {
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const workerId = getUserWorkerId();
  const workerName = getUserName() || 'Worker';
  const workerSite = getUserSite() || 'Unknown Site';

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        await dbService.init();
        const records = await dbService.getAllAttendance();
        setAttendanceRecords(records);
      } catch (err) {
        setError('Unable to load attendance history.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const workerRecords = useMemo(() => {
    if (!workerId) return [];
    return attendanceRecords.filter(record => record.worker_id === workerId);
  }, [attendanceRecords, workerId]);

  const filteredByDate = useMemo(() => {
    if (!selectedDate) return workerRecords;
    return workerRecords.filter(record => record.timestamp.slice(0, 10) === selectedDate);
  }, [workerRecords, selectedDate]);

  const filteredByMonth = useMemo(() => {
    if (!selectedMonth) return filteredByDate;
    return filteredByDate.filter(record => record.timestamp.slice(0, 7) === selectedMonth);
  }, [filteredByDate, selectedMonth]);

  const todayCount = workerRecords.filter(record => record.timestamp.slice(0, 10) === new Date().toISOString().slice(0, 10)).length;
  const currentMonthCount = workerRecords.filter(record => record.timestamp.slice(0, 7) === new Date().toISOString().slice(0, 7)).length;
  const totalVerified = workerRecords.filter(record => record.verified === 'Verified').length;
  const totalPending = workerRecords.filter(record => record.verified === 'Unverified').length;

  if (!workerId) {
    return (
      <div className="flex flex-col gap-4 py-4">
        <button onClick={() => onNavigate?.('dashboard')} className="w-fit rounded-xl border border-outline-variant px-4 py-2 text-sm text-on-surface transition hover:bg-surface-container-low">
          Back
        </button>
        <div className="rounded-3xl border border-outline-variant bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-semibold text-error">Worker profile incomplete</p>
          <p className="mt-3 text-sm text-on-surface-variant">Your account is not linked to a registered worker ID yet. Please contact your administrator for approval or profile completion.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-black text-primary tracking-tight">Welcome back, {workerName}</h2>
          <p className="text-xs uppercase tracking-[0.22em] text-on-surface-variant">Worker ID: {workerId} · Site: {workerSite}</p>
        </div>
        <button onClick={() => onNavigate?.('settings')} className="rounded-2xl border border-outline-variant bg-surface-container-low px-4 py-2 text-sm font-semibold transition hover:bg-surface-container-high">
          Account Settings
        </button>
      </div>

      <section className="grid gap-4 md:grid-cols-4">
        <div className="rounded-3xl border border-outline-variant bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-[0.2em] text-outline mb-2">Total Records</p>
          <p className="text-3xl font-black text-primary">{workerRecords.length}</p>
        </div>
        <div className="rounded-3xl border border-outline-variant bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-[0.2em] text-outline mb-2">Today</p>
          <p className="text-3xl font-black text-secondary">{todayCount}</p>
        </div>
        <div className="rounded-3xl border border-outline-variant bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-[0.2em] text-outline mb-2">This Month</p>
          <p className="text-3xl font-black text-primary">{currentMonthCount}</p>
        </div>
        <div className="rounded-3xl border border-outline-variant bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-[0.2em] text-outline mb-2">Verified</p>
          <p className="text-3xl font-black text-secondary">{totalVerified}</p>
          <p className="mt-1 text-[10px] uppercase text-on-surface-variant">Unverified: {totalPending}</p>
        </div>
      </section>

      <section className="rounded-3xl border border-outline-variant bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-lg font-bold text-on-surface">Filter attendance</h3>
            <p className="text-xs text-on-surface-variant">Search by day or month, then inspect each sign-in event.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-outline">
              <span>Date</span>
              <input
                type="date"
                value={selectedDate}
                onChange={e => setSelectedDate(e.target.value)}
                className="rounded-2xl border border-outline-variant px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-outline">
              <span>Month</span>
              <input
                type="month"
                value={selectedMonth}
                onChange={e => setSelectedMonth(e.target.value)}
                className="rounded-2xl border border-outline-variant px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </label>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-outline-variant bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-outline-variant">
          <div>
            <h3 className="text-lg font-bold text-on-surface">Attendance history</h3>
            <p className="text-xs text-on-surface-variant">Showing {filteredByMonth.length} record{filteredByMonth.length !== 1 ? 's' : ''} for this worker.</p>
          </div>
          <button
            onClick={() => {
              setSelectedDate('');
              setSelectedMonth(new Date().toISOString().slice(0, 7));
            }}
            className="rounded-full border border-outline-variant bg-surface-container-low px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-on-surface transition hover:bg-surface-container-high"
          >
            Reset Filters
          </button>
        </div>

        {loading ? (
          <div className="mt-8 flex items-center justify-center text-sm text-on-surface-variant">
            <span className="material-symbols-outlined mr-2 animate-spin">sync</span>
            Loading attendance…
          </div>
        ) : filteredByMonth.length === 0 ? (
          <div className="mt-10 text-center text-sm text-on-surface-variant">
            No attendance records found for this date selection.
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-outline-variant text-xs uppercase tracking-[0.2em] text-on-surface-variant">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Site</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Sync</th>
                </tr>
              </thead>
              <tbody>
                {filteredByMonth.map(record => (
                  <tr key={record.attendance_id} className="border-b border-surface-container-low hover:bg-surface-container-low/70 transition-colors">
                    <td className="px-4 py-4">{new Date(record.timestamp).toLocaleString()}</td>
                    <td className="px-4 py-4 font-semibold">{record.site_id}</td>
                    <td className="px-4 py-4 text-sm text-on-surface-variant">{record.verified}</td>
                    <td className="px-4 py-4 font-medium text-secondary">{record.similarity_score.toFixed(2)}</td>
                    <td className="px-4 py-4 uppercase text-[11px] tracking-[0.12em] text-on-surface-variant">{record.sync_status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {error && (
        <div className="rounded-3xl border border-error/20 bg-error-container/10 p-4 text-sm text-error">
          {error}
        </div>
      )}
    </div>
  );
};
