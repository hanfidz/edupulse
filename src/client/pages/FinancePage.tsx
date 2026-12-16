import React, { useEffect, useState } from 'react';
import { Plus, Trash2, TrendingUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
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
  const currency = user?.currency || 'MYR';
  const [overview, setOverview] = useState<Overview | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accName, setAccName] = useState('');
  const [accType, setAccType] = useState('Bank account');
  const [accBalance, setAccBalance] = useState('');
  const [fixedExpenses, setFixedExpenses] = useState('');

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
    load();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Personal Finance &amp; Safe-to-Spend</h1>
          <p className="page-subtitle">Monitor balances, monthly cash flow, and your daily safe-to-spend budget.</p>
        </div>
      </div>

      {overview && (
        <>
          {overview.remaining_spendable_sen <= 0 && (
            <div className="alert alert-warning">
              Your remaining spendable funds are {formatMoney(overview.remaining_spendable_sen, currency)}. Daily Safe-to-Spend is set to {formatMoney(0, currency)}.
            </div>
          )}

          <div className="grid grid-4" style={{ marginBottom: '1.5rem' }}>
            <div className="card" style={{ backgroundColor: 'var(--sky-light)', borderColor: 'var(--sky)' }}>
              <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--navy)' }}>
                <TrendingUp size={15} color="var(--teal)" /> Daily Safe-to-Spend
              </div>
              <div className="stat-value">{formatMoney(overview.daily_safe_to_spend_sen, currency)}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--navy)' }}>
                {overview.remaining_days} days left &middot; Spent today: {formatMoney(overview.spent_today_sen, currency)}
              </div>
            </div>

            <div className="card">
              <div className="stat-label">Total Current Balance</div>
              <div className="stat-value">{formatMoney(overview.total_balance_sen, currency)}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Spendable: {formatMoney(Math.max(0, overview.remaining_spendable_sen), currency)}
              </div>
            </div>

            <div className="card">
              <div className="stat-label">Monthly Income</div>
              <div className="stat-value" style={{ color: 'var(--success)' }}>
                {formatMoney(overview.monthly_income_sen, currency)}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>This month</div>
            </div>

            <div className="card">
              <div className="stat-label">Monthly Expenses</div>
              <div className="stat-value" style={{ color: 'var(--danger)' }}>
                {formatMoney(overview.monthly_expense_sen, currency)}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Reserved savings: {formatMoney(overview.reserved_savings_sen, currency)}
              </div>
            </div>
          </div>
        </>
      )}

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h2 className="card-title">Financial Accounts</h2>
          <form onSubmit={addAccount} style={{ marginBottom: '1.25rem' }}>
            <div className="grid grid-3">
              <div className="form-group">
                <label className="form-label">Account Name</label>
                <input className="form-input" value={accName} onChange={(e) => setAccName(e.target.value)} required placeholder="e.g. Maybank" />
              </div>
              <div className="form-group">
                <label className="form-label">Type</label>
                <select className="form-select" value={accType} onChange={(e) => setAccType(e.target.value)}>
                  <option>Bank account</option>
                  <option>E-wallet</option>
                  <option>Cash</option>
                  <option>Other</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Balance ({currency})</label>
                <input type="number" step="0.01" className="form-input" value={accBalance} onChange={(e) => setAccBalance(e.target.value)} required />
              </div>
            </div>
            <button type="submit" className="btn btn-primary btn-sm"><Plus size={15} /> Add Account</button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {accounts.map((a) => (
              <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.7rem', background: 'var(--beige)', borderRadius: 8 }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{a.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{a.account_type}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <span style={{ fontWeight: 700, color: 'var(--navy)' }}>{formatMoney(a.balance_sen, currency)}</span>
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
            {accounts.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No accounts yet. Add one above.</p>}
          </div>
        </div>

        <div className="card">
          <h2 className="card-title">Safe-to-Spend Settings</h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
            Formula: (Total Balances &minus; Reserved Savings &minus; Upcoming Fixed Expenses) &divide; Remaining Days in Month.
          </p>
          <form onSubmit={updateFixedExpenses}>
            <div className="form-group">
              <label className="form-label">Upcoming Fixed Expenses This Month ({currency})</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="form-input"
                value={fixedExpenses}
                onChange={(e) => setFixedExpenses(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary">Update Fixed Expenses</button>
          </form>
        </div>
      </div>
    </div>
  );
}
