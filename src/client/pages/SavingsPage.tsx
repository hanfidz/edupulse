import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, formatMoney, toSen } from '../lib/api';

interface SavingsGoal {
  id: string;
  name: string;
  target_amount_sen: number;
  current_amount_sen: number;
  target_date: string;
  is_reserved: number;
}

export function SavingsPage() {
  const { user } = useAuth();
  const currency = user?.currency || 'MYR';
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [initial, setInitial] = useState('');
  const [targetDate, setTargetDate] = useState('');

  const load = async () => {
    const res = await apiFetch<{ goals: SavingsGoal[] }>('/api/savings');
    setGoals(res.goals);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/savings', {
      method: 'POST',
      body: JSON.stringify({
        name,
        target_amount_sen: toSen(target),
        current_amount_sen: toSen(initial || '0'),
        target_date: targetDate,
        is_reserved: true,
      }),
    });
    setName('');
    setTarget('');
    setInitial('');
    load();
  };

  const contribute = async (id: string) => {
    const val = window.prompt(`Enter contribution amount (${currency}):`);
    if (!val) return;
    const sen = toSen(val);
    if (sen <= 0) return;
    await apiFetch(`/api/savings/${id}/contribute`, {
      method: 'POST',
      body: JSON.stringify({ amount_sen: sen }),
    });
    load();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Savings Goals</h1>
          <p className="page-subtitle">Reserved savings are excluded from your daily safe-to-spend funds.</p>
        </div>
      </div>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h2 className="card-title">Create Savings Goal</h2>
          <form onSubmit={handleAdd}>
            <div className="form-group">
              <label className="form-label">Goal Name</label>
              <input className="form-input" value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Emergency Savings" />
            </div>
            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label">Target Amount ({currency})</label>
                <input type="number" step="0.01" min="1" className="form-input" value={target} onChange={(e) => setTarget(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Initial Savings ({currency})</label>
                <input type="number" step="0.01" min="0" className="form-input" value={initial} onChange={(e) => setInitial(e.target.value)} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Target Date (Optional)</label>
              <input type="date" className="form-input" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary"><Plus size={16} /> Create Goal</button>
          </form>
        </div>

        <div className="card">
          <h2 className="card-title">Your Goals</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {goals.map((g) => {
              const pct = Math.min(100, Math.round((g.current_amount_sen / g.target_amount_sen) * 100));
              const remaining = Math.max(0, g.target_amount_sen - g.current_amount_sen);
              return (
                <div key={g.id} style={{ padding: '0.85rem', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                    <div style={{ fontWeight: 700, color: 'var(--navy)' }}>{g.name}</div>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => contribute(g.id)}>+ Contribute</button>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={async () => {
                          await apiFetch(`/api/savings/${g.id}`, { method: 'DELETE' });
                          load();
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="progress-track" style={{ marginBottom: '0.4rem' }}>
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    <span>{formatMoney(g.current_amount_sen, currency)} / {formatMoney(g.target_amount_sen, currency)} ({pct}%)</span>
                    <span>Remaining: {formatMoney(remaining, currency)}</span>
                  </div>
                </div>
              );
            })}
            {goals.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No savings goals yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
