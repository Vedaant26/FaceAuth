import React, { useState, useEffect } from 'react';
import '../../../global.css';
import './AdminWorkerDirectoryScreen.css';

interface Worker {
  id: string;
  fullName: string;
  worksiteName: string;
  workLocation: string;
  status: string;
  createdAt: string;
  profilePhoto: string;
  phone: string;
  state: string;
  jobRole: string;
}

export function AdminWorkerDirectoryScreen() {
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  const [filters, setFilters] = useState({
    status: '',
    state: '',
    site: '',
    role: ''
  });

  useEffect(() => {
    fetchWorkers();
  }, [page, filters]);

  const fetchWorkers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('access_token');
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: '20',
        ...(filters.status && { status: filters.status }),
        ...(filters.state && { state: filters.state }),
        ...(filters.site && { site: filters.site }),
        ...(filters.role && { role: filters.role })
      });

      const response = await fetch(`/api/admin/management/workers?${params}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to fetch workers');

      const data = await response.json();
      setWorkers(data.workers);
      setTotalPages(data.totalPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error loading workers');
    } finally {
      setLoading(false);
    }
  };

  const handleForceResetPassword = async (workerId: string) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`/api/admin/management/workers/${workerId}/force-reset-password`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to reset password');

      const data = await response.json();
      alert(`Temporary password: ${data.tempPassword}\n\nWorker must change this on next login.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error resetting password');
    }
  };

  const handleDeactivate = async (workerId: string) => {
    if (window.confirm('Are you sure you want to deactivate this worker?')) {
      try {
        const token = localStorage.getItem('access_token');
        const response = await fetch(`/api/admin/management/workers/${workerId}/deactivate`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) throw new Error('Failed to deactivate worker');
        await fetchWorkers();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error deactivating worker');
      }
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN');
  };

  const getStatusBadgeClass = (status: string) => {
    return `badge badge-${status.toLowerCase()}`;
  };

  if (loading) return <div className="spinner"></div>;

  return (
    <div className="admin-worker-directory-screen">
      {error && <div className="alert alert-error">{error}</div>}

      <div className="directory-container">
        <h1>Worker Directory</h1>

        {/* Filters */}
        <div className="filters-section">
          <div className="filter-group">
            <label>Status</label>
            <select value={filters.status} onChange={(e) => { setFilters({...filters, status: e.target.value}); setPage(1); }}>
              <option value="">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="PENDING">Pending</option>
              <option value="REJECTED">Rejected</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>

          <div className="filter-group">
            <label>State</label>
            <input
              type="text"
              placeholder="Filter by state"
              value={filters.state}
              onChange={(e) => { setFilters({...filters, state: e.target.value}); setPage(1); }}
            />
          </div>

          <div className="filter-group">
            <label>Work Site</label>
            <input
              type="text"
              placeholder="Filter by site"
              value={filters.site}
              onChange={(e) => { setFilters({...filters, site: e.target.value}); setPage(1); }}
            />
          </div>

          <div className="filter-group">
            <label>Job Role</label>
            <input
              type="text"
              placeholder="Filter by role"
              value={filters.role}
              onChange={(e) => { setFilters({...filters, role: e.target.value}); setPage(1); }}
            />
          </div>
        </div>

        {/* Workers Table */}
        {workers.length > 0 ? (
          <div className="workers-table-wrapper">
            <table className="workers-table">
              <thead>
                <tr>
                  <th>Photo</th>
                  <th>Name</th>
                  <th>Site</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Registered</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {workers.map((worker) => (
                  <tr key={worker.id}>
                    <td className="photo-cell">
                      {worker.profilePhoto ? (
                        <img src={worker.profilePhoto} alt={worker.fullName} className="worker-photo" />
                      ) : (
                        <div className="photo-placeholder">👤</div>
                      )}
                    </td>
                    <td className="name-cell">
                      <strong>{worker.fullName}</strong>
                      <p className="role">{worker.jobRole}</p>
                    </td>
                    <td>{worker.worksiteName}</td>
                    <td>{worker.workLocation}</td>
                    <td>
                      <span className={getStatusBadgeClass(worker.status)}>
                        {worker.status}
                      </span>
                    </td>
                    <td className="small-text">{formatDate(worker.createdAt)}</td>
                    <td className="actions-cell">
                      <div className="action-buttons">
                        <button className="btn btn-small btn-secondary" title="View Profile">
                          👁️
                        </button>
                        <button className="btn btn-small btn-secondary" title="View Attendance">
                          📅
                        </button>
                        <button className="btn btn-small btn-secondary" title="Edit">
                          ✏️
                        </button>
                        <button
                          className="btn btn-small btn-primary"
                          onClick={() => handleForceResetPassword(worker.id)}
                          title="Force Reset Password"
                        >
                          🔑
                        </button>
                        <button
                          className="btn btn-small btn-danger"
                          onClick={() => handleDeactivate(worker.id)}
                          title="Deactivate"
                        >
                          🚫
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="no-workers">
            <p>No workers found matching the selected filters.</p>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="pagination">
            <button
              className="btn btn-small btn-secondary"
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
            >
              ← Previous
            </button>
            <span className="page-info">
              Page {page} of {totalPages}
            </span>
            <button
              className="btn btn-small btn-secondary"
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
            >
              Next →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
