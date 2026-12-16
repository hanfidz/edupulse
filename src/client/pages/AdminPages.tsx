import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';

interface AdminStats {
  total_users: number;
  total_students: number;
  active_accounts: number;
  inactive_accounts: number;
  new_registrations_7d: number;
}

interface AdminUser {
  id: string;
  full_name: string;
  email: string;
  role: string;
  status: 'active' | 'inactive';
  institution: string;
  created_at: string;
}

interface ActivityLog {
  id: string;
  admin_name: string;
  action: string;
  details: string;
  created_at: string;
}

export function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);

  useEffect(() => {
    apiFetch<AdminStats>('/api/admin/stats').then(setStats).catch(() => {});
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Administrator Dashboard</h1>
          <p className="page-subtitle">Platform-wide account statistics and system health.</p>
        </div>
      </div>

      {stats && (
        <div className="grid grid-4">
          <div className="card">
            <div className="stat-label">Total System Users</div>
            <div className="stat-value">{stats.total_users}</div>
          </div>
          <div className="card">
            <div className="stat-label">Registered Students</div>
            <div className="stat-value">{stats.total_students}</div>
          </div>
          <div className="card">
            <div className="stat-label">Active Accounts</div>
            <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.active_accounts}</div>
          </div>
          <div className="card">
            <div className="stat-label">New Registrations (7d)</div>
            <div className="stat-value" style={{ color: 'var(--teal)' }}>{stats.new_registrations_7d}</div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState('');

  const load = async () => {
    const res = await apiFetch<{ users: AdminUser[] }>(
      `/api/admin/users${search ? `?search=${encodeURIComponent(search)}` : ''}`
    );
    setUsers(res.users);
  };

  useEffect(() => {
    load().catch(() => {});
  }, [search]);

  const toggleStatus = async (u: AdminUser) => {
    const next = u.status === 'active' ? 'inactive' : 'active';
    await apiFetch(`/api/admin/users/${u.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    load();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">User Management</h1>
          <p className="page-subtitle">Manage registered accounts without accessing private student records.</p>
        </div>
      </div>

      <div className="card">
        <input
          className="form-input"
          placeholder="Search by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: 340, marginBottom: '1rem' }}
        />

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Registered</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 600 }}>{u.full_name}</td>
                  <td>{u.email}</td>
                  <td><span className="badge badge-sky">{u.role}</span></td>
                  <td>
                    <span className={`badge ${u.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                      {u.status}
                    </span>
                  </td>
                  <td>{u.created_at.slice(0, 10)}</td>
                  <td>
                    <button className="btn btn-outline btn-sm" onClick={() => toggleStatus(u)}>
                      {u.status === 'active' ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminLogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  useEffect(() => {
    apiFetch<{ logs: ActivityLog[] }>('/api/admin/logs').then((r) => setLogs(r.logs)).catch(() => {});
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Activity Logs</h1>
          <p className="page-subtitle">Audit trail of privileged administrative actions.</p>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Admin</th>
                <th>Action</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td>{l.created_at}</td>
                  <td>{l.admin_name}</td>
                  <td><span className="badge badge-sky">{l.action}</span></td>
                  <td>{l.details}</td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr><td colSpan={4} style={{ color: 'var(--text-muted)' }}>No activity logs recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminSettingsPage() {
  const [allowReg, setAllowReg] = useState('true');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    apiFetch<{ settings: { key: string; value: string }[] }>('/api/admin/settings')
      .then((res) => {
        const reg = res.settings.find((s) => s.key === 'allow_student_registration');
        if (reg) setAllowReg(reg.value);
      })
      .catch(() => {});
  }, []);

  const save = async () => {
    await apiFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({ allow_student_registration: allowReg }),
    });
    setMsg('System settings saved.');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">System Settings</h1>
          <p className="page-subtitle">Platform-wide configuration.</p>
        </div>
      </div>
      {msg && <div className="alert alert-success">{msg}</div>}
      <div className="card" style={{ maxWidth: 480 }}>
        <div className="form-group">
          <label className="form-label">Allow New Student Registrations</label>
          <select className="form-select" value={allowReg} onChange={(e) => setAllowReg(e.target.value)}>
            <option value="true">Enabled</option>
            <option value="false">Disabled</option>
          </select>
        </div>
        <button className="btn btn-primary" onClick={save}>Save Settings</button>
      </div>
    </div>
  );
}
