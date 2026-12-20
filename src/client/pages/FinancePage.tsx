import React, { useEffect, useState } from 'react';
import { Plus, Trash2, TrendingUp, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { apiFetch, formatMoney, toSen } from '../lib/api';

interface Overview {
  total_balance_sen: number;
  reserved_savings_sen: number;
  upcoming_fixed_expenses_sen: number;
  remaining_spendable_sen: number;
  remaining_days: number;
  daily_safe_to_spend_sen: number;
  spent_today_sen: number;
  monthly_income_sen: number;
  monthly_expense_sen: number;
}

interface Account {
  id: string;
  name: string;
  account_type: string;
  balance_sen: number;
}

export function FinancePage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const currency = user?.currency || 'MYR';
  const [overview, setOverview] = useState<Overview | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accName, setAccName] = useState('');
  const [accType, setAccType] = useState('Bank account');
  const [accBalance, setAccBalance] = useState('');
  const [fixedExpenses, setFixedExpenses] = useState('');
  const [quickAllowance, setQuickAllowance] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [ov, acc] = await Promise.all([
      apiFetch<Overview>('/api/finance/overview'),
      apiFetch<{ accounts: Account[] }>('/api/finance/accounts'),
    ]);
    setOverview(ov);
    setAccounts(acc.accounts);
    setFixedExpenses((ov.upcoming_fixed_expenses_sen / 100).toFixed(2));
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const addQuickAllowance = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountSen = toSen(quickAllowance);
    if (amountSen <= 0) return;

    let targetAccountId = accounts[0]?.id;
    if (!targetAccountId) {
      const created = await apiFetch<{ id: string }>('/api/finance/accounts', {
        method: 'POST',
        body: JSON.stringify({ name: 'Pocket Money / Elaun', account_type: 'Cash', balance_sen: 0 }),
      });
      targetAccountId = created.id;
    }

    await apiFetch('/api/finance/transactions', {
      method: 'POST',
      body: JSON.stringify({
        account_id: targetAccountId,
        transaction_type: 'income',
        category: 'Allowance',
        amount_sen: amountSen,
        transaction_date: new Date().toISOString().slice(0, 10),
        description: 'Monthly Allowance / Pocket Money',
      }),
    });
    setQuickAllowance('');
    setMsg(t('fin.allowanceAddedMsg'));
    load();
  };

  const addAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/finance/accounts', {
      method: 'POST',
      body: JSON.stringify({
        name: accName,
        account_type: accType,
        balance_sen: toSen(accBalance || '0'),
      }),
    });
    setAccName('');
    setAccBalance('');
    load();
  };

  const updateFixedExpenses = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/finance/budget', {
      method: 'PUT',
      body: JSON.stringify({ upcoming_fixed_expenses_sen: toSen(fixedExpenses || '0') }),
    });
    setMsg(t('fin.fixedUpdatedMsg'));
    load();
  };

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('fin.title')}</h1>
          <p className="page-subtitle">{t('fin.subtitle')}</p>
        </div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}

      {overview && (
        <>
          {overview.remaining_spendable_sen <= 0 && (
            <div className="alert alert-warning">
              {t('fin.safeDaily')}: {formatMoney(0, currency)}
            </div>
          )}

          {/* Hero Daily Safe-to-Spend + Quick Allowance */}
          <div className="grid grid-2" style={{ marginBottom: '1.5rem' }}>
            <div
              className="card card-interactive"
              style={{
                backgroundColor: 'var(--sky-light)',
                borderColor: 'var(--sky)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
              }}
            >
              <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--text-heading)', fontWeight: 600 }}>
                <TrendingUp size={17} color="var(--text-link)" /> {t('fin.safeDaily')}
              </div>
              <div style={{ fontSize: '2.4rem', fontWeight: 800, color: 'var(--text-heading)', fontFamily: 'Outfit, sans-serif', fontVariantNumeric: 'tabular-nums' }}>
                {formatMoney(overview.daily_safe_to_spend_sen, currency)}{' '}
                <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-link)' }}>/ {t('fin.perDay')}</span>
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-main)', marginTop: '0.35rem' }}>
                {overview.remaining_days} {t('fin.daysLeft')} &middot; {t('fin.spentToday')}:{' '}
                <strong>{formatMoney(overview.spent_today_sen, currency)}</strong>
              </div>
            </div>

            <div className="card">
              <h2 className="card-title" style={{ marginBottom: '0.5rem' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Wallet size={18} color="var(--teal)" /> {t('fin.quickAllowance')}
                </span>
              </h2>
              <form onSubmit={addQuickAllowance} style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '0.75rem' }}>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  className="form-input"
                  style={{ flex: 1, minWidth: 160 }}
                  value={quickAllowance}
                  onChange={(e) => setQuickAllowance(e.target.value)}
                  placeholder={t('fin.allowancePlaceholder')}
                  required
                />
                <button type="submit" className="btn btn-primary">
                  <Plus size={16} /> {t('fin.addAllowanceBtn')}
                </button>
              </form>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.75rem' }}>
                {t('fin.formulaNote')}
              </p>
            </div>
          </div>

          <div className="grid grid-4" style={{ marginBottom: '1.5rem' }}>
            <div className="card">
              <div className="stat-label">{t('fin.totalBalance')}</div>
              <div className="stat-value">{formatMoney(overview.total_balance_sen, currency)}</div>
            </div>
            <div className="card">
              <div className="stat-label">{t('fin.monthlyIncome')}</div>
              <div className="stat-value" style={{ color: 'var(--success)' }}>
                {formatMoney(overview.monthly_income_sen, currency)}
              </div>
            </div>
            <div className="card">
              <div className="stat-label">{t('fin.monthlyExpense')}</div>
              <div className="stat-value" style={{ color: 'var(--danger)' }}>
                {formatMoney(overview.monthly_expense_sen, currency)}
              </div>
            </div>
            <div className="card">
              <div className="stat-label">{t('fin.reservedSavings')}</div>
              <div className="stat-value">{formatMoney(overview.reserved_savings_sen, currency)}</div>
            </div>
          </div>
        </>
      )}

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h2 className="card-title">{t('fin.accounts')}</h2>
          <form onSubmit={addAccount} style={{ marginBottom: '1.25rem' }}>
            <div className="grid grid-3">
              <div className="form-group">
                <label className="form-label">{t('common.name')}</label>
                <input className="form-input" value={accName} onChange={(e) => setAccName(e.target.value)} required placeholder="e.g. Maybank" />
              </div>
              <div className="form-group">
                <label className="form-label">{t('common.type')}</label>
                <select className="form-select" value={accType} onChange={(e) => setAccType(e.target.value)}>
                  {['Bank account', 'E-wallet', 'Cash', 'Other'].map((at) => (
                    <option key={at} value={at}>{t(`accType.${at}`)}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">{t('fin.accountBalance')} ({currency})</label>
                <input type="number" step="0.01" className="form-input" value={accBalance} onChange={(e) => setAccBalance(e.target.value)} required />
              </div>
            </div>
            <button type="submit" className="btn btn-primary btn-sm"><Plus size={15} /> {t('fin.addAccount')}</button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {accounts.map((a) => (
              <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.7rem', background: 'var(--bg-subtle)', borderRadius: 10 }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{a.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t(`accType.${a.account_type}`)}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <span style={{ fontWeight: 700 }}>{formatMoney(a.balance_sen, currency)}</span>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={async () => {
                      await apiFetch(`/api/finance/accounts/${a.id}`, { method: 'DELETE' });
                      load();
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h2 className="card-title">{t('fin.fixedExpenses')}</h2>
          <form onSubmit={updateFixedExpenses}>
            <div className="form-group">
              <label className="form-label">{t('fin.fixedExpenses')} ({currency})</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="form-input"
                value={fixedExpenses}
                onChange={(e) => setFixedExpenses(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary">{t('common.save')}</button>
          </form>
        </div>
      </div>
    </div>
  );
}
