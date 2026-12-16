import { Hono } from 'hono';
import { Env, AppVariables } from '../types';
import { requireAuth } from '../lib/auth';
import { generateId } from '../lib/crypto';

const finance = new Hono<{ Bindings: Env; Variables: AppVariables }>();
finance.use('*', requireAuth);

function getMonthKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function getRemainingDaysInMonth(date = new Date()): number {
  const year = date.getFullYear();
  const month = date.getMonth();
  const lastDay = new Date(year, month + 1, 0).getDate();
  const today = date.getDate();
  return Math.max(1, lastDay - today + 1); // Includes today
}

// --- Overview & Safe-to-Spend ---
finance.get('/overview', async (c) => {
  const user = c.get('user');
  const now = new Date();
  const monthKey = getMonthKey(now);
  const todayStr = now.toISOString().slice(0, 10);

  const [accountsRes, reservedRes, budgetRes, monthlyRes, todaySpendRes] = await Promise.all([
    c.env.DB.prepare('SELECT COALESCE(SUM(balance_sen), 0) as total_balance_sen FROM financial_accounts WHERE user_id = ?')
      .bind(user.id)
      .first<{ total_balance_sen: number }>(),
    c.env.DB.prepare('SELECT COALESCE(SUM(current_amount_sen), 0) as reserved_sen FROM savings_goals WHERE user_id = ? AND is_reserved = 1')
      .bind(user.id)
      .first<{ reserved_sen: number }>(),
    c.env.DB.prepare('SELECT upcoming_fixed_expenses_sen FROM budgets WHERE user_id = ? AND month_key = ?')
      .bind(user.id, monthKey)
      .first<{ upcoming_fixed_expenses_sen: number }>(),
    c.env.DB.prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN transaction_type = 'income' THEN amount_sen ELSE 0 END), 0) as monthly_income_sen,
         COALESCE(SUM(CASE WHEN transaction_type = 'expense' THEN amount_sen ELSE 0 END), 0) as monthly_expense_sen
       FROM transactions
       WHERE user_id = ? AND substr(transaction_date, 1, 7) = ?`
    )
      .bind(user.id, monthKey)
      .first<{ monthly_income_sen: number; monthly_expense_sen: number }>(),
    c.env.DB.prepare(
      `SELECT COALESCE(SUM(amount_sen), 0) as spent_today_sen
       FROM transactions
       WHERE user_id = ? AND transaction_type = 'expense' AND transaction_date = ?`
    )
      .bind(user.id, todayStr)
      .first<{ spent_today_sen: number }>(),
  ]);

  const totalBalanceSen = accountsRes?.total_balance_sen ?? 0;
  const reservedSavingsSen = reservedRes?.reserved_sen ?? 0;
  const upcomingFixedExpensesSen = budgetRes?.upcoming_fixed_expenses_sen ?? 0;
  const remainingDays = getRemainingDaysInMonth(now);

  const remainingSpendableSen = totalBalanceSen - reservedSavingsSen - upcomingFixedExpensesSen;
  const dailySafeToSpendSen =
    remainingSpendableSen > 0 ? Math.floor(remainingSpendableSen / remainingDays) : 0;

  return c.json({
    total_balance_sen: totalBalanceSen,
    reserved_savings_sen: reservedSavingsSen,
    upcoming_fixed_expenses_sen: upcomingFixedExpensesSen,
    remaining_spendable_sen: remainingSpendableSen,
    remaining_days: remainingDays,
    daily_safe_to_spend_sen: dailySafeToSpendSen,
    spent_today_sen: todaySpendRes?.spent_today_sen ?? 0,
    monthly_income_sen: monthlyRes?.monthly_income_sen ?? 0,
    monthly_expense_sen: monthlyRes?.monthly_expense_sen ?? 0,
    month_key: monthKey,
  });
});

finance.put('/budget', async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{ upcoming_fixed_expenses_sen?: number; month_key?: string }>();
  const monthKey = body.month_key || getMonthKey();
  const fixedSen = Math.max(0, Math.round(Number(body.upcoming_fixed_expenses_sen ?? 0)));

  await c.env.DB.prepare(
    `INSERT INTO budgets (id, user_id, month_key, upcoming_fixed_expenses_sen)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, month_key) DO UPDATE SET
       upcoming_fixed_expenses_sen = excluded.upcoming_fixed_expenses_sen,
       updated_at = datetime('now')`
  )
    .bind(generateId(), user.id, monthKey, fixedSen)
    .run();

  return c.json({ message: 'Budget settings updated' });
});

// --- Financial Accounts ---
finance.get('/accounts', async (c) => {
  const user = c.get('user');
  const rows = await c.env.DB.prepare('SELECT * FROM financial_accounts WHERE user_id = ? ORDER BY created_at ASC')
    .bind(user.id)
    .all();
  return c.json({ accounts: rows.results });
});

finance.post('/accounts', async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{ name?: string; account_type?: string; balance_sen?: number }>();
  const name = (body.name ?? '').trim();
  if (!name) return c.json({ error: 'Account name is required.' }, 400);

  const balanceSen = Math.round(Number(body.balance_sen ?? 0));
  const id = generateId();
  await c.env.DB.prepare(
    'INSERT INTO financial_accounts (id, user_id, name, account_type, balance_sen) VALUES (?, ?, ?, ?, ?)'
  )
    .bind(id, user.id, name, body.account_type ?? 'Bank account', balanceSen)
    .run();

  return c.json({ id, message: 'Account created' }, 201);
});

finance.put('/accounts/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const body = await c.req.json<{ name?: string; account_type?: string; balance_sen?: number }>();
  const name = (body.name ?? '').trim();
  if (!name) return c.json({ error: 'Account name is required.' }, 400);

  const res = await c.env.DB.prepare(
    `UPDATE financial_accounts SET name = ?, account_type = ?, balance_sen = ?, updated_at = datetime('now')
     WHERE id = ? AND user_id = ?`
  )
    .bind(name, body.account_type ?? 'Bank account', Math.round(Number(body.balance_sen ?? 0)), id, user.id)
    .run();

  if (res.meta.changes === 0) return c.json({ error: 'Account not found.' }, 404);
  return c.json({ message: 'Account updated' });
});

finance.delete('/accounts/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const res = await c.env.DB.prepare('DELETE FROM financial_accounts WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run();
  if (res.meta.changes === 0) return c.json({ error: 'Account not found.' }, 404);
  return c.json({ message: 'Account deleted' });
});

// --- Transactions ---
finance.get('/transactions', async (c) => {
  const user = c.get('user');
  const type = c.req.query('type');
  const accountId = c.req.query('account_id');
  const month = c.req.query('month');

  let query = `SELECT t.*, a.name as account_name, a2.name as to_account_name
               FROM transactions t
               JOIN financial_accounts a ON a.id = t.account_id
               LEFT JOIN financial_accounts a2 ON a2.id = t.to_account_id
               WHERE t.user_id = ?`;
  const params: string[] = [user.id];

  if (type) {
    query += ' AND t.transaction_type = ?';
    params.push(type);
  }
  if (accountId) {
    query += ' AND (t.account_id = ? OR t.to_account_id = ?)';
    params.push(accountId, accountId);
  }
  if (month) {
    query += ' AND substr(t.transaction_date, 1, 7) = ?';
    params.push(month);
  }
  query += ' ORDER BY t.transaction_date DESC, t.created_at DESC';

  const rows = await c.env.DB.prepare(query).bind(...params).all();
  return c.json({ transactions: rows.results });
});

finance.post('/transactions', async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{
    account_id?: string;
    to_account_id?: string | null;
    transaction_type?: 'income' | 'expense' | 'transfer';
    category?: string;
    amount_sen?: number;
    transaction_date?: string;
    description?: string;
  }>();

  const amountSen = Math.round(Number(body.amount_sen ?? 0));
  if (!body.account_id || !body.transaction_type || amountSen <= 0 || !body.transaction_date) {
    return c.json({ error: 'Account, type, positive amount, and date are required.' }, 400);
  }

  if (body.transaction_type === 'transfer' && (!body.to_account_id || body.to_account_id === body.account_id)) {
    return c.json({ error: 'Please select a different destination account for transfer.' }, 400);
  }

  const id = generateId();
  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare(
      `INSERT INTO transactions (id, user_id, account_id, to_account_id, transaction_type, category, amount_sen, transaction_date, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      id,
      user.id,
      body.account_id,
      body.to_account_id || null,
      body.transaction_type,
      (body.category ?? 'General').trim(),
      amountSen,
      body.transaction_date,
      (body.description ?? '').trim()
    ),
  ];

  if (body.transaction_type === 'income') {
    stmts.push(
      c.env.DB.prepare('UPDATE financial_accounts SET balance_sen = balance_sen + ? WHERE id = ? AND user_id = ?').bind(
        amountSen,
        body.account_id,
        user.id
      )
    );
  } else if (body.transaction_type === 'expense') {
    stmts.push(
      c.env.DB.prepare('UPDATE financial_accounts SET balance_sen = balance_sen - ? WHERE id = ? AND user_id = ?').bind(
        amountSen,
        body.account_id,
        user.id
      )
    );
  } else if (body.transaction_type === 'transfer' && body.to_account_id) {
    stmts.push(
      c.env.DB.prepare('UPDATE financial_accounts SET balance_sen = balance_sen - ? WHERE id = ? AND user_id = ?').bind(
        amountSen,
        body.account_id,
        user.id
      ),
      c.env.DB.prepare('UPDATE financial_accounts SET balance_sen = balance_sen + ? WHERE id = ? AND user_id = ?').bind(
        amountSen,
        body.to_account_id,
        user.id
      )
    );
  }

  await c.env.DB.batch(stmts);
  return c.json({ id, message: 'Transaction recorded' }, 201);
});

finance.delete('/transactions/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');

  const tx = await c.env.DB.prepare('SELECT * FROM transactions WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .first<{
      account_id: string;
      to_account_id: string | null;
      transaction_type: string;
      amount_sen: number;
    }>();

  if (!tx) return c.json({ error: 'Transaction not found.' }, 404);

  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?').bind(id, user.id),
  ];

  if (tx.transaction_type === 'income') {
    stmts.push(
      c.env.DB.prepare('UPDATE financial_accounts SET balance_sen = balance_sen - ? WHERE id = ? AND user_id = ?').bind(
        tx.amount_sen,
        tx.account_id,
        user.id
      )
    );
  } else if (tx.transaction_type === 'expense') {
    stmts.push(
      c.env.DB.prepare('UPDATE financial_accounts SET balance_sen = balance_sen + ? WHERE id = ? AND user_id = ?').bind(
        tx.amount_sen,
        tx.account_id,
        user.id
      )
    );
  } else if (tx.transaction_type === 'transfer' && tx.to_account_id) {
    stmts.push(
      c.env.DB.prepare('UPDATE financial_accounts SET balance_sen = balance_sen + ? WHERE id = ? AND user_id = ?').bind(
        tx.amount_sen,
        tx.account_id,
        user.id
      ),
      c.env.DB.prepare('UPDATE financial_accounts SET balance_sen = balance_sen - ? WHERE id = ? AND user_id = ?').bind(
        tx.amount_sen,
        tx.to_account_id,
        user.id
      )
    );
  }

  await c.env.DB.batch(stmts);
  return c.json({ message: 'Transaction deleted and balance restored' });
});

export default finance;
