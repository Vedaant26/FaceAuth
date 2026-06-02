import React, { useState, useEffect, useRef } from 'react';
import '../../../global.css';
import './MarkAttendanceScreen.css';

interface AttendanceRecord {
  id: string;
  timestamp: string;
  status: string;
  checkInTime: string;
}

export function MarkAttendanceScreen() {
  const [todayStatus, setTodayStatus] = useState<string | null>(null);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [recognizing, setRecognizing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [recentLog, setRecentLog] = useState<AttendanceRecord[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const MAX_ATTEMPTS = 3;

  useEffect(() => {
    checkTodayStatus();
    fetchRecentLog();
  }, []);

  const checkTodayStatus = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const today = new Date().toISOString().split('T')[0];
      
      const response = await fetch(`/api/worker/attendance/detail?view=monthly&month=${new Date().getMonth() + 1}&year=${new Date().getFullYear()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.data) {
          const todayAttendance = data.data.find((a: any) => a.date === today);
          if (todayAttendance?.status) {
            setTodayStatus(todayAttendance.status);
            setCheckedAt(todayAttendance.date);
          }
        }
      }
    } catch (err) {
      console.error('Error checking status:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecentLog = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('/api/worker/attendance/recent', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setRecentLog(data.slice(0, 7));
      }
    } catch (err) {
      console.error('Error fetching recent log:', err);
    }
  };

  const startFaceRecognition = async () => {
    try {
      setRecognizing(true);
      setError(null);
      setSuccess(null);

      // Get webcam access
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' }
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      // Wait for video to load
      await new Promise(resolve => {
        if (videoRef.current) {
          videoRef.current.onloadedmetadata = resolve;
        }
      });

      // Capture frame after a delay
      setTimeout(() => captureAndRecognize(stream), 1500);
    } catch (err) {
      setError('Failed to access camera. Please check permissions.');
      setRecognizing(false);
    }
  };

  const captureAndRecognize = (stream: MediaStream) => {
    if (!videoRef.current || !canvasRef.current) return;

    const context = canvasRef.current.getContext('2d');
    if (!context) return;

    context.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);

    // Stop video stream
    stream.getTracks().forEach(track => track.stop());

    // Simulate face recognition (in real implementation, call face recognition API)
    simulateFaceRecognition();
  };

  const simulateFaceRecognition = async () => {
    try {
      // In a real app, you would call your face recognition backend
      // For now, we'll simulate success with random confidence
      const confidence = Math.random();
      
      if (confidence > 0.7) {
        // Success
        await markAttendance(confidence);
      } else {
        // Failed
        const newAttempts = attempts + 1;
        setAttempts(newAttempts);

        if (newAttempts >= MAX_ATTEMPTS) {
          setError(`Maximum attempts (${MAX_ATTEMPTS}) reached. Admin override required.`);
        } else {
          setError(`Face recognition failed. Attempt ${newAttempts}/${MAX_ATTEMPTS}`);
        }
        setRecognizing(false);
      }
    } catch (err) {
      setError('Error during face recognition');
      setRecognizing(false);
    }
  };

  const markAttendance = async (faceMatchScore: number) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('/api/worker/attendance/mark', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ faceMatchScore })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message);
      }

      setSuccess('✅ Attendance marked successfully!');
      setTodayStatus('PRESENT');
      checkTodayStatus();
      fetchRecentLog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error marking attendance');
    } finally {
      setRecognizing(false);
    }
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const getTodayDateFormatted = () => {
    const today = new Date();
    return today.toLocaleDateString('en-IN', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  };

  if (loading) return <div className="spinner"></div>;

  return (
    <div className="mark-attendance-screen">
      <div className="attendance-container">
        <h1>Mark Attendance</h1>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {/* Today's Status Card */}
        <div className="today-card card card-border-left-accent">
          <h2>Today - {getTodayDateFormatted()}</h2>
          {todayStatus ? (
            <div className="status-display">
              <p className="status-icon">
                {todayStatus === 'PRESENT' && '✅'}
                {todayStatus === 'ABSENT' && '❌'}
                {todayStatus === 'HOLIDAY' && '🏖️'}
              </p>
              <div>
                <p className="status-label">Status: <strong>{todayStatus}</strong></p>
                {checkedAt && <p className="checked-time">Checked in at: {formatTime(checkedAt)}</p>}
              </div>
            </div>
          ) : (
            <p className="status-pending">Attendance not yet marked for today</p>
          )}
        </div>

        {/* Face Recognition Section */}
        {!todayStatus && (
          <div className="face-recognition-section">
            <div className="camera-placeholder">
              <video ref={videoRef} autoPlay playsInline muted style={{ display: 'none' }} />
              <canvas ref={canvasRef} style={{ display: 'none' }} width={640} height={480} />
              <div className="camera-icon">📷</div>
              <p>Point camera at your face</p>
            </div>

            <button
              className="btn btn-primary face-btn"
              onClick={startFaceRecognition}
              disabled={recognizing}
            >
              {recognizing ? (
                <>
                  <div className="spinner-small"></div>
                  Recognizing...
                </>
              ) : (
                <>📸 Start Face Recognition</>
              )}
            </button>

            {attempts > 0 && (
              <p className="attempts-info">
                Attempts: {attempts}/{MAX_ATTEMPTS}
              </p>
            )}
          </div>
        )}

        {todayStatus && (
          <div className="already-marked-section">
            <div className="alert alert-success">
              <strong>✅ Attendance Already Marked</strong>
              <p>You have already marked your attendance for today. Come back tomorrow to mark again.</p>
            </div>
          </div>
        )}

        {/* Recent Attendance Log */}
        <div className="recent-log card card-border-left">
          <h3>Last 7 Days</h3>
          <div className="log-table">
            <div className="log-header">
              <span>Date</span>
              <span>Status</span>
              <span>Time</span>
            </div>
            {recentLog.length > 0 ? (
              recentLog.map((record) => (
                <div key={record.id} className="log-row">
                  <span>{formatDate(record.timestamp)}</span>
                  <span className="status-badge">
                    {record.status === 'PRESENT' && '✅ Present'}
                    {record.status === 'ABSENT' && '❌ Absent'}
                    {record.status === 'HOLIDAY' && '🏖️ Holiday'}
                  </span>
                  <span>{formatTime(record.checkInTime)}</span>
                </div>
              ))
            ) : (
              <div className="log-empty">
                <p>No attendance records for the last 7 days</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
