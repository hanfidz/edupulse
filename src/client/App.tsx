import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { Layout } from './components/Layout';
import {
  AdminLoginPage,
  LoginPage,
  OnboardingPage,
  RecoveryResetPage,
  RegisterPage,
} from './pages/AuthPages';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { StudyToolsPage } from './pages/StudyToolsPage';
import { AcademicsPage } from './pages/AcademicsPage';
import { AssignmentsPage } from './pages/AssignmentsPage';
import { TimetablePage } from './pages/TimetablePage';
import { ExamsPage } from './pages/ExamsPage';
import { AttendancePage } from './pages/AttendancePage';
import { LockerPage } from './pages/LockerPage';
import { FinancePage } from './pages/FinancePage';
import { TransactionsPage } from './pages/TransactionsPage';
import { SavingsPage } from './pages/SavingsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SettingsPage } from './pages/SettingsPage';
import {
  AdminDashboardPage,
  AdminLogsPage,
  AdminSettingsPage,
  AdminUsersPage,
} from './pages/AdminPages';

function ProtectedStudent({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  if (loading) return <div style={{ padding: '2rem', textAlign: 'center' }}>{t('common.loading')}</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  return <Layout>{children}</Layout>;
}

function ProtectedAdmin({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  if (loading) return <div style={{ padding: '2rem', textAlign: 'center' }}>{t('common.loadingShort')}</div>;
  if (!user || user.role !== 'admin') return <Navigate to="/admin/login" replace />;
  return <Layout>{children}</Layout>;
}

export function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <ThemeProvider>
          <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/recovery" element={<RecoveryResetPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />

          {/* Public Landing Page */}
          <Route path="/" element={<LandingPage />} />

          {/* Student Portal */}
          <Route path="/dashboard" element={<ProtectedStudent><DashboardPage /></ProtectedStudent>} />
          <Route path="/study" element={<ProtectedStudent><StudyToolsPage /></ProtectedStudent>} />
          <Route path="/academics" element={<ProtectedStudent><AcademicsPage /></ProtectedStudent>} />
          <Route path="/assignments" element={<ProtectedStudent><AssignmentsPage /></ProtectedStudent>} />
          <Route path="/timetable" element={<ProtectedStudent><TimetablePage /></ProtectedStudent>} />
          <Route path="/exams" element={<ProtectedStudent><ExamsPage /></ProtectedStudent>} />
          <Route path="/attendance" element={<ProtectedStudent><AttendancePage /></ProtectedStudent>} />
          <Route path="/locker" element={<ProtectedStudent><LockerPage /></ProtectedStudent>} />
          <Route path="/finance" element={<ProtectedStudent><FinancePage /></ProtectedStudent>} />
          <Route path="/transactions" element={<ProtectedStudent><TransactionsPage /></ProtectedStudent>} />
          <Route path="/savings" element={<ProtectedStudent><SavingsPage /></ProtectedStudent>} />
          <Route path="/notifications" element={<ProtectedStudent><NotificationsPage /></ProtectedStudent>} />
          <Route path="/settings" element={<ProtectedStudent><SettingsPage /></ProtectedStudent>} />

          {/* Administrator Portal */}
          <Route path="/admin" element={<ProtectedAdmin><AdminDashboardPage /></ProtectedAdmin>} />
          <Route path="/admin/users" element={<ProtectedAdmin><AdminUsersPage /></ProtectedAdmin>} />
          <Route path="/admin/logs" element={<ProtectedAdmin><AdminLogsPage /></ProtectedAdmin>} />
          <Route path="/admin/settings" element={<ProtectedAdmin><AdminSettingsPage /></ProtectedAdmin>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
        </ThemeProvider>
      </LanguageProvider>
    </AuthProvider>
  );
}

export default App;
