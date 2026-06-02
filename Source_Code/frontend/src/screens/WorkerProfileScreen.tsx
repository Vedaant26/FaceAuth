import React, { useState, useEffect } from 'react';
import '../../../global.css';
import './WorkerProfile.css';

interface WorkerData {
  id: string;
  fullName: string;
  age: number;
  dob: string;
  aadhaarNumber: string;
  phone: string;
  jobRole: string;
  worksiteName: string;
  workLocation: string;
  state: string;
  profilePhoto: string;
  status: string;
  createdAt: string;
  email: string;
}

export function WorkerProfileScreen() {
  const [worker, setWorker] = useState<WorkerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    phone: '',
    jobRole: '',
    workLocation: ''
  });

  useEffect(() => {
    fetchWorkerProfile();
  }, []);

  const fetchWorkerProfile = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('/api/worker/profile', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to fetch profile');

      const data = await response.json();
      setWorker(data);
      setFormData({
        phone: data.phone || '',
        jobRole: data.jobRole || '',
        workLocation: data.workLocation || ''
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error loading profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('/api/worker/profile', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) throw new Error('Failed to update profile');

      setEditing(false);
      await fetchWorkerProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error updating profile');
    }
  };

  const maskAadhaar = (aadhaar: string) => {
    if (!aadhaar) return 'N/A';
    return 'XXXX-XXXX-' + aadhaar.slice(-4);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  if (loading) return <div className="spinner"></div>;

  return (
    <div className="worker-profile-screen">
      {error && <div className="alert alert-error">{error}</div>}
      
      {worker && (
        <div className="profile-container">
          <div className="profile-header">
            <div className="profile-photo">
              {worker.profilePhoto ? (
                <img src={worker.profilePhoto} alt={worker.fullName} />
              ) : (
                <div className="photo-placeholder">No Photo</div>
              )}
            </div>
            
            <div className="profile-info-header">
              <h1>{worker.fullName}</h1>
              <p className="email">{worker.email}</p>
              <span className={`badge badge-${worker.status.toLowerCase()}`}>
                {worker.status}
              </span>
            </div>
          </div>

          {!editing ? (
            <div className="profile-details">
              <div className="details-grid">
                <div className="detail-item">
                  <label>Age</label>
                  <p>{worker.age || 'N/A'}</p>
                </div>
                <div className="detail-item">
                  <label>Date of Birth</label>
                  <p>{worker.dob ? formatDate(worker.dob) : 'N/A'}</p>
                </div>
                <div className="detail-item">
                  <label>Aadhaar Number</label>
                  <p className="masked">{maskAadhaar(worker.aadhaarNumber)}</p>
                </div>
                <div className="detail-item">
                  <label>Phone Number</label>
                  <p>{worker.phone || 'N/A'}</p>
                </div>
                <div className="detail-item">
                  <label>Job Role / Designation</label>
                  <p>{worker.jobRole || 'N/A'}</p>
                </div>
                <div className="detail-item">
                  <label>Work Site Name</label>
                  <p>{worker.worksiteName || 'N/A'}</p>
                </div>
                <div className="detail-item">
                  <label>Work Location</label>
                  <p>{worker.workLocation || 'N/A'}</p>
                </div>
                <div className="detail-item">
                  <label>State</label>
                  <p>{worker.state || 'N/A'}</p>
                </div>
                <div className="detail-item">
                  <label>Registration Date</label>
                  <p>{formatDate(worker.createdAt)}</p>
                </div>
                <div className="detail-item">
                  <label>Account Status</label>
                  <span className={`badge badge-${worker.status.toLowerCase()}`}>
                    {worker.status}
                  </span>
                </div>
              </div>

              <div className="button-group">
                <button className="btn btn-primary" onClick={() => setEditing(true)}>
                  Edit Profile
                </button>
                <button className="btn btn-secondary">
                  Change Password
                </button>
              </div>
            </div>
          ) : (
            <div className="edit-form">
              <div className="form-group">
                <label>Phone Number</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  placeholder="Enter phone number"
                />
              </div>

              <div className="form-group">
                <label>Job Role / Designation</label>
                <input
                  type="text"
                  value={formData.jobRole}
                  onChange={(e) => setFormData({...formData, jobRole: e.target.value})}
                  placeholder="Enter job role"
                />
              </div>

              <div className="form-group">
                <label>Work Location</label>
                <input
                  type="text"
                  value={formData.workLocation}
                  onChange={(e) => setFormData({...formData, workLocation: e.target.value})}
                  placeholder="Enter work location"
                />
              </div>

              <div className="button-group">
                <button className="btn btn-primary" onClick={handleSaveProfile}>
                  Save Changes
                </button>
                <button className="btn btn-secondary" onClick={() => setEditing(false)}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
