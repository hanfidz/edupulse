import React, { useState } from 'react';
import { Palette, RotateCcw, Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { ColorPicker } from '../components/ui';
import { apiFetch } from '../lib/api';

const FINANCE_CATEGORIES = [
  'Food',
  'Transportation',
  'Study materials',
  'Shopping',
  'Bills',
  'Accommodation',
  'Savings',
];

export function SettingsPage() {
  const { user, refreshUser, logout } = useAuth();
  const { prefs, updatePrefs, resetPrefs, toggleTheme } = useTheme();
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

  const updateFinanceColor = async (category: string, hex: string) => {
    await updatePrefs({
      finance_colors: {
        ...prefs.finance_colors,
        [category]: hex,
      },
    });
    setMsg(`Updated colour for ${category}.`);
  };

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile &amp; Settings</h1>
          <p className="page-subtitle">Manage your academic profile, appearance, category colours, and data.</p>
        </div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="grid grid-2" style={{ alignItems: 'start', marginBottom: '1.5rem' }}>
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
            <h2 className="card-title">
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Palette size={18} color="var(--teal)" /> Appearance &amp; Personalisation
              </span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={async () => {
                  await resetPrefs();
                  setMsg('Appearance preferences reset to default.');
                }}
              >
                <RotateCcw size={14} /> Reset
              </button>
            </h2>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', borderRadius: 10, backgroundColor: 'var(--bg-subtle)', marginBottom: '1rem' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Theme Mode</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Currently using {prefs.theme_mode === 'light' ? 'Light' : 'Dark'} mode
                </div>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={toggleTheme}>
                {prefs.theme_mode === 'light' ? <><Moon size={15} /> Dark Mode</> : <><Sun size={15} /> Light Mode</>}
              </button>
            </div>

            <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.6rem' }}>
              Finance Category Colours (Persisted to D1)
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {FINANCE_CATEGORIES.map((cat) => (
                <div key={cat} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.85rem' }}>{cat}</span>
                  <ColorPicker
                    value={prefs.finance_colors[cat] || '#567C8B'}
                    onChange={(hex) => updateFinanceColor(cat, hex)}
                  />
                </div>
              ))}
            </div>
          </div>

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
