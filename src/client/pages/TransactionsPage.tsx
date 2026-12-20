import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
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

const INCOME_CATS = ['Allowance', 'Scholarship', 'Part-time income', 'Financial aid', 'Other income'];
const EXPENSE_CATS = [
  'Food',
  'Transportation',
  'Study materials',
  'Shopping',
  'Bills',
  'Accommodation',
  'Personal care',
  'Entertainment',
  'Other expenses',
];

export function TransactionsPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const currency = user?.currency || 'MYR';
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [typeFilter, setTypeFilter] = useState('');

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
    <div className="animate-fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('tx.title')}</h1>
          <p className="page-subtitle">{t('tx.subtitle')}</p>
        </div>
      </div>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h2 className="card-title">{t('tx.recordTitle')}</h2>
          <form onSubmit={handleAdd}>
            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label">{t('common.type')}</label>
                <select
                  className="form-select"
                  value={txType}
                  onChange={(e) => {
                    const next = e.target.value as 'income' | 'expense' | 'transfer';
                    setTxType(next);
                    if (next === 'income') setCategory('Allowance');
                    if (next === 'expense') setCategory('Food');
                  }}
                >
                  <option value="expense">{t('tx.expense')}</option>
                  <option value="income">{t('tx.income')}</option>
                  <option value="transfer">{t('tx.transfer')}</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">{t('tx.account')}</label>
                <select className="form-select" value={accountId} onChange={(e) => setAccountId(e.target.value)} required>
                  {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
            </div>

            {txType === 'transfer' ? (
              <div className="form-group">
                <label className="form-label">{t('tx.toAccount')}</label>
                <select className="form-select" value={toAccountId} onChange={(e) => setToAccountId(e.target.value)} required>
                  <option value="">{t('common.selectDest')}</option>
                  {accounts.filter((a) => a.id !== accountId).map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="form-group">
                <label className="form-label">{t('common.category')}</label>
                <select className="form-select" value={category} onChange={(e) => setCategory(e.target.value)}>
                  {(txType === 'income' ? INCOME_CATS : EXPENSE_CATS).map((c) => (
                    <option key={c} value={c}>{t(`cat.${c}`)}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label">{t('common.amount')} ({currency})</label>
                <input type="number" step="0.01" min="0.01" className="form-input" value={amount} onChange={(e) => setAmount(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">{t('common.date')}</label>
                <input type="date" className="form-input" value={date} onChange={(e) => setDate(e.target.value)} required />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">{t('tx.descOpt')}</label>
              <input className="form-input" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={accounts.length === 0}>
              <Plus size={16} /> {t('tx.saveBtn')}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-title">
            <span>{t('tx.listTitle')}</span>
            <select className="form-select" style={{ width: 'auto' }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="">{t('tx.allTypes')}</option>
              <option value="income">{t('tx.income')}</option>
              <option value="expense">{t('tx.expense')}</option>
              <option value="transfer">{t('tx.transfer')}</option>
            </select>
          </div>
          {transactions.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>{t('tx.noTx')}</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{t('common.date')}</th>
                    <th>{t('common.details')}</th>
                    <th>{t('common.amount')}</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td>{tx.transaction_date}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{t(`cat.${tx.category}`)}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {tx.account_name}{tx.to_account_name ? ` → ${tx.to_account_name}` : ''} {tx.description ? `· ${tx.description}` : ''}
                        </div>
                      </td>
                      <td style={{ fontWeight: 700, color: tx.transaction_type === 'income' ? 'var(--success)' : tx.transaction_type === 'expense' ? 'var(--danger)' : 'var(--text-heading)' }}>
                        {tx.transaction_type === 'income' ? '+' : tx.transaction_type === 'expense' ? '-' : ''}
                        {formatMoney(tx.amount_sen, currency)}
                      </td>
                      <td>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={async () => {
                            await apiFetch(`/api/finance/transactions/${tx.id}`, { method: 'DELETE' });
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
