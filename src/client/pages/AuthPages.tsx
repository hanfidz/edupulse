import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage, Lang } from '../context/LanguageContext';
import { EduPulseLogo } from '../components/ui';

function AuthLangSwitch() {
  const { lang, setLang, t } = useLanguage();
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem' }}>
      <select
        className="form-select"
        value={lang}
        onChange={(e) => setLang(e.target.value as Lang)}
        aria-label={t('common.selectLang')}
        style={{ width: 'auto', padding: '0.28rem 0.55rem', fontSize: '0.78rem' }}
      >
        <option value="en">EN</option>
        <option value="ms">BM</option>
        <option value="ar">AR</option>
      </select>
    </div>
  );
}

export function LoginPage() {
  const { refreshUser } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ user: { onboarding_completed: number } }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, remember_me: rememberMe }),
      });
      await refreshUser();
      navigate(res.user.onboarding_completed ? '/dashboard' : '/onboarding');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <AuthLangSwitch />
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.75rem' }}>
            <EduPulseLogo size={48} />
          </div>
          <h1 style={{ color: 'var(--text-heading)', fontSize: '1.5rem', fontWeight: 700 }}>{t('auth.welcomeTitle')}</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            {t('brand.secondary')}
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">{t('common.email')}</label>
            <input
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="student@university.edu"
            />
          </div>

          <div className="form-group">
            <label className="form-label">{t('common.password')}</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder={t('auth.enterPassword')}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                }}
                aria-label={t('auth.togglePassword')}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', fontSize: '0.85rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
              {t('auth.rememberMe')}
            </label>
            <Link to="/recovery" style={{ color: 'var(--text-link)', fontWeight: 500 }}>
              {t('auth.forgotPassword')}
            </Link>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? t('auth.signingIn') : t('auth.signIn')}
          </button>
        </form>

        <div style={{ marginTop: '1.25rem', textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          {t('auth.noAccount')}{' '}
          <Link to="/register" style={{ color: 'var(--text-link)', fontWeight: 600 }}>
            {t('nav.register')}
          </Link>
        </div>
        <div style={{ marginTop: '0.5rem', textAlign: 'center', fontSize: '0.8rem' }}>
          <Link to="/admin/login" style={{ color: 'var(--text-muted)' }}>
            {t('brand.adminPortal')}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { refreshUser } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          full_name: fullName,
          email,
          password,
          confirm_password: confirmPassword,
        }),
      });
      await refreshUser();
      navigate('/onboarding');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <AuthLangSwitch />
        <h1 style={{ color: 'var(--text-heading)', fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.25rem' }}>
          {t('auth.registerTitle')}
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1.25rem' }}>
          {t('brand.tagline')}
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">{t('common.fullName')}</label>
            <input className="form-input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">{t('common.email')}</label>
            <input type="email" className="form-input" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">{t('auth.passwordMin8')}</label>
            <input type="password" className="form-input" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
          </div>
          <div className="form-group">
            <label className="form-label">{t('auth.confirmPassword')}</label>
            <input type="password" className="form-input" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? t('auth.creatingAccount') : t('auth.createAccount')}
          </button>
        </form>

        <div style={{ marginTop: '1.25rem', textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          {t('auth.alreadyRegistered')}{' '}
          <Link to="/login" style={{ color: 'var(--text-link)', fontWeight: 600 }}>
            {t('auth.signIn')}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function AdminLoginPage() {
  const { refreshUser } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiFetch('/api/auth/admin-login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      await refreshUser();
      navigate('/admin');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <AuthLangSwitch />
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem', color: 'var(--text-heading)' }}>
          <ShieldCheck size={24} />
          <h1 style={{ fontSize: '1.35rem', fontWeight: 700 }}>{t('auth.adminLoginTitle')}</h1>
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
          {t('auth.adminLoginDesc')}
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">{t('auth.adminEmail')}</label>
            <input type="email" className="form-input" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">{t('common.password')}</label>
            <input type="password" className="form-input" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button type="submit" className="btn btn-navy" style={{ width: '100%' }} disabled={loading}>
            {loading ? t('auth.verifying') : t('auth.signInAdmin')}
          </button>
        </form>

        <div style={{ marginTop: '1rem', textAlign: 'center', fontSize: '0.85rem' }}>
          <Link to="/login" style={{ color: 'var(--text-link)' }}>
            {t('auth.backStudentLogin')}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function RecoveryResetPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await apiFetch('/api/auth/recovery-code/reset', {
        method: 'POST',
        body: JSON.stringify({ email, recovery_code: code, new_password: newPassword }),
      });
      setMessage(t('auth.resetSuccess'));
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <AuthLangSwitch />
        <h1 style={{ color: 'var(--text-heading)', fontSize: '1.35rem', fontWeight: 700, marginBottom: '0.5rem' }}>
          {t('auth.resetTitle')}
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
          {t('auth.resetDesc')}
        </p>

        {error && <div className="alert alert-error">{error}</div>}
        {message && <div className="alert alert-success">{message}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">{t('common.email')}</label>
            <input type="email" className="form-input" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">{t('auth.recoveryCode')}</label>
            <input className="form-input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="XXXXX-XXXXX" required />
          </div>
          <div className="form-group">
            <label className="form-label">{t('auth.newPassword')}</label>
            <input type="password" className="form-input" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            {t('auth.resetPassword')}
          </button>
        </form>

        <div style={{ marginTop: '1rem', textAlign: 'center', fontSize: '0.85rem' }}>
          <Link to="/login" style={{ color: 'var(--text-link)' }}>
            {t('auth.backLogin')}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function OnboardingPage() {
  const { user, refreshUser } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [institution, setInstitution] = useState('');
  const [programme, setProgramme] = useState('');
  const [currentSemester, setCurrentSemester] = useState('Semester 1');
  const [academicYear, setAcademicYear] = useState('2026/2027');
  const [currency, setCurrency] = useState('MYR');
  const [timezone, setTimezone] = useState('Asia/Kuala_Lumpur');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiFetch('/api/auth/onboarding', {
        method: 'POST',
        body: JSON.stringify({
          full_name: fullName,
          institution,
          programme,
          current_semester: currentSemester,
          academic_year: academicYear,
          currency,
          timezone,
        }),
      });
      await refreshUser();
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 520 }}>
        <AuthLangSwitch />
        <h1 style={{ color: 'var(--text-heading)', fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.25rem' }}>
          {t('auth.onboardingTitle')}
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1.25rem' }}>
          {t('auth.onboardingDesc')}
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">{t('common.fullName')}</label>
            <input className="form-input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">{t('auth.institutionOpt')}</label>
              <input className="form-input" value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="e.g. Universiti Malaya" />
            </div>
            <div className="form-group">
              <label className="form-label">{t('auth.programmeOpt')}</label>
              <input className="form-input" value={programme} onChange={(e) => setProgramme(e.target.value)} placeholder="e.g. Computer Science" />
            </div>
          </div>
          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">{t('auth.currentSemester')}</label>
              <input className="form-input" value={currentSemester} onChange={(e) => setCurrentSemester(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">{t('auth.academicYearOpt')}</label>
              <input className="form-input" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">{t('auth.preferredCurrency')}</label>
              <select className="form-select" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                <option value="MYR">MYR (Malaysian Ringgit)</option>
                <option value="SGD">SGD (Singapore Dollar)</option>
                <option value="USD">USD (US Dollar)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">{t('common.timezone')}</label>
              <select className="form-select" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
                <option value="Asia/Kuala_Lumpur">Asia/Kuala_Lumpur</option>
                <option value="Asia/Singapore">Asia/Singapore</option>
                <option value="UTC">UTC</option>
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }} disabled={loading}>
            {loading ? t('common.saving') : t('auth.completeSetup')}
          </button>
        </form>
      </div>
    </div>
  );
}
