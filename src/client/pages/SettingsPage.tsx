import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

export function SettingsPage() {
  const { user, refreshUser, logout } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [institution, setInstitution] = useState(user?.institution || '');
  const [programme, setProgramme] = useState(user?.programme || '');
  const [semester, setSemester] = useState(user?.current_semester || 'Semester 1');
  const [currency, setCurrency] = useState(user?.currency || 'MYR');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [msg, setMsg] = useState('');

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify({
        full_name: fullName,
        institution,
        programme,
        current_semester: semester,
        currency,
      }),
    });
    await refreshUser();
    setMsg('Profile updated successfully.');
  };

  const generateRecovery = async () => {
    const res = await apiFetch<{ recovery_code: string }>('/api/auth/recovery-code/generate', {
      method: 'POST',
    });
    setRecoveryCode(res.recovery_code);
  };

  const exportData = async () => {
    const data = await apiFetch('/api/auth/export');
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `edupulse-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const deleteAccount = async () => {
    if (!window.confirm('Are you sure you want to permanently delete your account and all records?')) return;
    await apiFetch('/api/auth/account', { method: 'DELETE' });
    await logout();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile &amp; Settings</h1>
          <p className="page-subtitle">Manage your academic profile, recovery code, and data export.</p>
        </div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h2 className="card-title">Personal Information</h2>
          <form onSubmit={saveProfile}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Institution</label>
              <input className="form-input" value={institution} onChange={(e) => setInstitution(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Programme</label>
              <input className="form-input" value={programme} onChange={(e) => setProgramme(e.target.value)} />
            </div>
            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label">Current Semester</label>
                <input className="form-input" value={semester} onChange={(e) => setSemester(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Currency</label>
                <select className="form-select" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                  <option value="MYR">MYR</option>
                  <option value="SGD">SGD</option>
                  <option value="USD">USD</option>
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-primary">Save Changes</button>
          </form>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="card">
            <h2 className="card-title">Password Recovery Code</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
              Generate a one-time recovery code to reset your password without email.
            </p>
            <button className="btn btn-secondary btn-sm" onClick={generateRecovery}>
              Generate Recovery Code
            </button>
            {recoveryCode && (
              <div className="alert alert-warning" style={{ marginTop: '0.75rem', marginBottom: 0 }}>
                Save this code: <strong>{recoveryCode}</strong>
              </div>
            )}
          </div>

          <div className="card">
            <h2 className="card-title">Data &amp; Account</h2>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button className="btn btn-outline btn-sm" onClick={exportData}>
                Export My Data (JSON)
              </button>
              <button className="btn btn-danger btn-sm" onClick={deleteAccount}>
                Delete Account
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
