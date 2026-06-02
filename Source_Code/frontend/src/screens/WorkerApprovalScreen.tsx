import React, { useEffect, useState } from 'react';
import { fetchPendingWorkerApprovals, reviewWorkerApproval } from '../services/authService';

interface WorkerApprovalScreenProps {
  onBack: () => void;
}

interface PendingWorker {
  id: string;
  email: string;
  name: string;
  workerId: string;
  siteId: string;
  createdAt: string;
}

export const WorkerApprovalScreen: React.FC<WorkerApprovalScreenProps> = ({ onBack }) => {
  const [pendingWorkers, setPendingWorkers] = useState<PendingWorker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadPending = async () => {
    setLoading(true);
    setError(null);
    try {
      const records = await fetchPendingWorkerApprovals();
      setPendingWorkers(records);
    } catch (err) {
      setError('Unable to load pending approvals.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPending();
  }, []);

  const handleReview = async (userId: string, action: 'approve' | 'reject') => {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      await reviewWorkerApproval(userId, action);
      setMessage(`Worker ${action === 'approve' ? 'approved' : 'rejected'} successfully.`);
      await loadPending();
    } catch (err) {
      setError('Review action failed.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 py-4">
      <div className="flex items-center justify-between gap-4">
        <button onClick={onBack} className="rounded-xl border border-outline-variant px-4 py-2 text-sm hover:bg-surface-container-low transition">
          Back
        </button>
        <div>
          <h2 className="text-2xl font-black text-primary">Worker Approval Queue</h2>
          <p className="text-xs text-on-surface-variant">Approve or reject worker signup requests for site access.</p>
        </div>
      </div>

      {message && (
        <div className="rounded-2xl border border-secondary/20 bg-secondary-container/20 p-4 text-sm text-secondary">{message}</div>
      )}

      {error && (
        <div className="rounded-2xl border border-error/20 bg-error-container/20 p-4 text-sm text-error">{error}</div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-10 text-sm text-on-surface-variant">
          <span className="material-symbols-outlined mr-2 animate-spin">sync</span>
          Loading approval queue…
        </div>
      ) : pendingWorkers.length === 0 ? (
        <div className="rounded-3xl border border-outline-variant bg-white p-10 text-center text-sm text-on-surface-variant shadow-sm">
          <p className="font-semibold text-on-surface">No worker signup requests pending approval.</p>
          <p className="mt-2">When workers submit their request, they will appear here for administrator review.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {pendingWorkers.map(worker => (
            <div key={worker.id} className="rounded-3xl border border-outline-variant bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-on-surface">{worker.name}</p>
                  <p className="text-xs text-on-surface-variant">{worker.email}</p>
                </div>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">Pending</span>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-surface-container-low p-3 text-sm">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-outline">Worker ID</p>
                  <p className="mt-1 font-medium text-on-surface">{worker.workerId}</p>
                </div>
                <div className="rounded-2xl bg-surface-container-low p-3 text-sm">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-outline">Site</p>
                  <p className="mt-1 font-medium text-on-surface">{worker.siteId}</p>
                </div>
                <div className="rounded-2xl bg-surface-container-low p-3 text-sm">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-outline">Requested</p>
                  <p className="mt-1 font-medium text-on-surface">{new Date(worker.createdAt).toLocaleDateString()}</p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  onClick={() => handleReview(worker.id, 'approve')}
                  className="rounded-2xl bg-secondary px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110"
                >
                  Approve
                </button>
                <button
                  onClick={() => handleReview(worker.id, 'reject')}
                  className="rounded-2xl border border-error/20 bg-error-container/10 px-4 py-2 text-sm font-semibold text-error transition hover:bg-error-container/20"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
