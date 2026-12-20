import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import { useLanguage } from '../context/LanguageContext';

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
  const { t } = useLanguage();
  const [stats, setStats] = useState<AdminStats | null>(null);

  useEffect(() => {
    apiFetch<AdminStats>('/api/admin/stats').then(setStats).catch(() => {});
  }, []);

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('admin.dashTitle')}</h1>
          <p className="page-subtitle">{t('admin.dashSubtitle')}</p>
        </div>
      </div>

      {stats && (
        <div className="grid grid-4">
          <div className="card">
            <div className="stat-label">{t('admin.totalUsers')}</div>
            <div className="stat-value">{stats.total_users}</div>
          </div>
          <div className="card">
            <div className="stat-label">{t('admin.totalStudents')}</div>
            <div className="stat-value">{stats.total_students}</div>
          </div>
          <div className="card">
            <div className="stat-label">{t('admin.activeAccounts')}</div>
            <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.active_accounts}</div>
          </div>
          <div className="card">
            <div className="stat-label">{t('admin.newReg7d')}</div>
            <div className="stat-value" style={{ color: 'var(--text-link)' }}>{stats.new_registrations_7d}</div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminUsersPage() {
  const { t } = useLanguage();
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
    <div className="animate-fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('admin.usersTitle')}</h1>
          <p className="page-subtitle">{t('admin.usersSubtitle')}</p>
        </div>
      </div>

      <div className="card">
        <input
          className="form-input"
          placeholder={t('admin.searchUsers')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: 340, marginBottom: '1rem' }}
        />

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t('common.name')}</th>
                <th>{t('common.email')}</th>
                <th>{t('admin.role')}</th>
                <th>{t('common.status')}</th>
                <th>{t('admin.registered')}</th>
                <th>{t('common.action')}</th>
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
                      {u.status === 'active' ? t('admin.deactivate') : t('admin.activate')}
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
  const { t } = useLanguage();
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  useEffect(() => {
    apiFetch<{ logs: ActivityLog[] }>('/api/admin/logs').then((r) => setLogs(r.logs)).catch(() => {});
  }, []);

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('admin.logsTitle')}</h1>
          <p className="page-subtitle">{t('admin.logsSubtitle')}</p>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t('admin.timestamp')}</th>
                <th>{t('admin.adminCol')}</th>
                <th>{t('common.action')}</th>
                <th>{t('common.details')}</th>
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
                <tr><td colSpan={4} style={{ color: 'var(--text-muted)' }}>{t('admin.noLogs')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminSettingsPage() {
  const { t } = useLanguage();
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
    setMsg(t('admin.settingsSaved'));
  };

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('admin.settingsTitle')}</h1>
          <p className="page-subtitle">{t('admin.settingsSubtitle')}</p>
        </div>
      </div>
      {msg && <div className="alert alert-success">{msg}</div>}
      <div className="card" style={{ maxWidth: 480 }}>
        <div className="form-group">
          <label className="form-label">{t('admin.allowReg')}</label>
          <select className="form-select" value={allowReg} onChange={(e) => setAllowReg(e.target.value)}>
            <option value="true">{t('admin.enabled')}</option>
            <option value="false">{t('admin.disabled')}</option>
          </select>
        </div>
        <button className="btn btn-primary" onClick={save}>{t('admin.saveSettings')}</button>
      </div>
    </div>
  );
}
