import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, formatMoney, toSen } from '../lib/api';

interface Transaction {
  id: string;
  account_name: string;
  to_account_name?: string;
  transaction_type: 'income' | 'expense' | 'transfer';
  category: string;
  amount_sen: number;
  transaction_date: string;
  description: string;
}

interface Account {
  id: string;
  name: string;
}

export function TransactionsPage() {
  const { user } = useAuth();
  const currency = user?.currency || 'MYR';
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [typeFilter, setTypeFilter] = useState('');

  // Form
  const [txType, setTxType] = useState<'income' | 'expense' | 'transfer'>('expense');
  const [accountId, setAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [category, setCategory] = useState('Food');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');

  const load = async () => {
    const [tRes, aRes] = await Promise.all([
      apiFetch<{ transactions: Transaction[] }>(`/api/finance/transactions${typeFilter ? `?type=${typeFilter}` : ''}`),
      apiFetch<{ accounts: Account[] }>('/api/finance/accounts'),
    ]);
    setTransactions(tRes.transactions);
    setAccounts(aRes.accounts);
    if (aRes.accounts.length > 0 && !accountId) setAccountId(aRes.accounts[0].id);
  };

  useEffect(() => {
    load().catch(() => {});
  }, [typeFilter]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/finance/transactions', {
      method: 'POST',
      body: JSON.stringify({
        account_id: accountId,
        to_account_id: txType === 'transfer' ? toAccountId : null,
        transaction_type: txType,
        category: txType === 'transfer' ? 'Transfer' : category,
        amount_sen: toSen(amount),
        transaction_date: date,
        description,
      }),
    });
    setAmount('');
    setDescription('');
    load();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Transaction History</h1>
          <p className="page-subtitle">Record income, expenses, and transfers between your accounts.</p>
        </div>
      </div>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h2 className="card-title">Record Transaction</h2>
          <form onSubmit={handleAdd}>
            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label">Type</label>
                <select className="form-select" value={txType} onChange={(e) => setTxType(e.target.value as 'income' | 'expense' | 'transfer')}>
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                  <option value="transfer">Transfer</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Account</label>
                <select className="form-select" value={accountId} onChange={(e) => setAccountId(e.target.value)} required>
                  {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
            </div>

            {txType === 'transfer' ? (
              <div className="form-group">
                <label className="form-label">To Account</label>
                <select className="form-select" value={toAccountId} onChange={(e) => setToAccountId(e.target.value)} required>
                  <option value="">Select destination</option>
                  {accounts.filter((a) => a.id !== accountId).map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" value={category} onChange={(e) => setCategory(e.target.value)}>
                  {txType === 'income' ? (
                    <>
                      <option>Allowance</option>
                      <option>Scholarship</option>
                      <option>Part-time income</option>
                      <option>Financial aid</option>
                      <option>Other income</option>
                    </>
                  ) : (
                    <>
                      <option>Food</option>
                      <option>Transportation</option>
                      <option>Study materials</option>
                      <option>Shopping</option>
                      <option>Bills</option>
                      <option>Accommodation</option>
                      <option>Personal care</option>
                      <option>Entertainment</option>
                      <option>Other expenses</option>
                    </>
                  )}
                </select>
              </div>
            )}

            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label">Amount ({currency})</label>
                <input type="number" step="0.01" min="0.01" className="form-input" value={amount} onChange={(e) => setAmount(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input type="date" className="form-input" value={date} onChange={(e) => setDate(e.target.value)} required />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Description (Optional)</label>
              <input className="form-input" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={accounts.length === 0}>
              <Plus size={16} /> Save Transaction
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-title">
            <span>Transactions</span>
            <select className="form-select" style={{ width: 'auto' }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="">All Types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
              <option value="transfer">Transfer</option>
            </select>
          </div>
          {transactions.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No transactions recorded yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Details</th>
                    <th>Amount</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t) => (
                    <tr key={t.id}>
                      <td>{t.transaction_date}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{t.category}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {t.account_name}{t.to_account_name ? ` → ${t.to_account_name}` : ''} {t.description ? `· ${t.description}` : ''}
                        </div>
                      </td>
                      <td style={{ fontWeight: 700, color: t.transaction_type === 'income' ? 'var(--success)' : t.transaction_type === 'expense' ? 'var(--danger)' : 'var(--navy)' }}>
                        {t.transaction_type === 'income' ? '+' : t.transaction_type === 'expense' ? '-' : ''}
                        {formatMoney(t.amount_sen, currency)}
                      </td>
                      <td>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={async () => {
                            await apiFetch(`/api/finance/transactions/${t.id}`, { method: 'DELETE' });
                            load();
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
