import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  CheckSquare,
  Calendar,
  UserCheck,
  Wallet,
  ArrowLeftRight,
  PiggyBank,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  Shield,
  Users,
  Activity,
  Timer,
  Sun,
  Moon,
  GraduationCap,
  FolderLock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage, Lang } from '../context/LanguageContext';
import { EduPulseLogo } from './ui';
import { apiFetch } from '../lib/api';

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { prefs, toggleTheme } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (user?.role === 'student') {
      apiFetch<{ unread_count: number }>('/api/notifications')
        .then((res) => setUnreadCount(res.unread_count))
        .catch(() => {});
    }
  }, [user]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const studentNav = [
    { section: t('nav.section.overview'), items: [{ to: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard }] },
    {
      section: t('nav.section.academics'),
      items: [
        { to: '/academics', label: t('nav.academics'), icon: BookOpen },
        { to: '/assignments', label: t('nav.assignments'), icon: CheckSquare },
        { to: '/timetable', label: t('nav.timetable'), icon: Calendar },
        { to: '/exams', label: 'Examinations', icon: GraduationCap },
        { to: '/attendance', label: t('nav.attendance'), icon: UserCheck },
        { to: '/study', label: t('nav.study'), icon: Timer },
      ],
    },
    {
      section: 'My Resources',
      items: [
        { to: '/locker', label: 'Digital Locker', icon: FolderLock },
      ],
    },
    {
      section: t('nav.section.finance'),
      items: [
        { to: '/finance', label: t('nav.finance'), icon: Wallet },
        { to: '/transactions', label: t('nav.transactions'), icon: ArrowLeftRight },
        { to: '/savings', label: t('nav.savings'), icon: PiggyBank },
      ],
    },
    {
      section: t('nav.section.account'),
      items: [
        { to: '/notifications', label: t('nav.notifications'), icon: Bell },
        { to: '/settings', label: t('nav.settings'), icon: Settings },
      ],
    },
  ];

  const adminNav = [
    {
      section: t('nav.section.admin'),
      items: [
        { to: '/admin', label: t('nav.adminDashboard'), icon: Shield },
        { to: '/admin/users', label: t('nav.adminUsers'), icon: Users },
        { to: '/admin/logs', label: t('nav.adminLogs'), icon: Activity },
        { to: '/admin/settings', label: t('nav.adminSettings'), icon: Settings },
      ],
    },
  ];

  const navGroups = user?.role === 'admin' ? adminNav : studentNav;

  return (
    <div className="app-shell">
      {sidebarOpen && <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <EduPulseLogo size={38} />
          <div className="sidebar-brand">
            <h1>EduPulse</h1>
            <span>{user?.role === 'admin' ? t('brand.adminPortal') : t('brand.studentCompanion')}</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navGroups.map((group) => (
            <div key={group.section}>
              <div className="nav-section-label">{group.section}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/' || item.to === '/admin'}
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            onClick={handleLogout}
            className="nav-link"
            style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            <LogOut size={18} />
            <span>{t('nav.logout')}</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label={t('common.toggleNav')}
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <span style={{ fontWeight: 600, color: 'var(--text-heading)' }}>
              {user?.role === 'admin' ? t('brand.adminHeader') : t('brand.tagline')}
            </span>
          </div>

          <div className="topbar-right">
            <select
              className="form-select"
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              aria-label={t('common.selectLang')}
              style={{ width: 'auto', padding: '0.32rem 0.6rem', fontSize: '0.8rem' }}
            >
              <option value="en">EN</option>
              <option value="ms">BM</option>
              <option value="ar">AR</option>
            </select>
            <button
              onClick={toggleTheme}
              className="btn btn-outline btn-sm"
              aria-label={t('common.toggleTheme')}
              title={prefs.theme_mode === 'light' ? t('common.darkMode') : t('common.lightMode')}
              style={{ padding: '0.4rem 0.55rem' }}
            >
              {prefs.theme_mode === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
            {user?.role === 'student' && (
              <NavLink to="/notifications" style={{ position: 'relative', display: 'inline-flex', color: 'var(--navy)' }}>
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: -6,
                      right: -6,
                      background: 'var(--danger)',
                      color: '#fff',
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      borderRadius: '999px',
                      padding: '0 5px',
                      minWidth: 16,
                      textAlign: 'center',
                    }}
                  >
                    {unreadCount}
                  </span>
                )}
              </NavLink>
            )}
            <div style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-heading)' }}>
              {user?.full_name}
            </div>
          </div>
        </header>

        <main className="content-container">{children}</main>
      </div>
    </div>
  );
}
