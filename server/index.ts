import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import db, { initDatabase } from './db.js';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const PORT = process.env.API_PORT || 3001;

const app = express();
app.use(cors());
app.use(express.json());

// Initialize DB
initDatabase();

// ─── Auth Middleware ───────────────────────────────────────────────
interface AuthRequest extends Request {
  userId?: number;
}

function authMiddleware(req: AuthRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    _res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  try {
    const token = authHeader.slice(7);
    const payload = jwt.verify(token, JWT_SECRET) as { userId: number };
    req.userId = payload.userId;
    next();
  } catch {
    _res.status(401).json({ error: 'Invalid token' });
  }
}

// ─── Auth Routes ──────────────────────────────────────────────────
app.post('/api/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as any;
  if (!user || !bcrypt.compareSync(password, user.password)) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }
  const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
  res.json({
    token,
    user: { id: user.id, email: user.email, firstName: user.first_name, lastName: user.last_name, household: user.household, dob: user.dob || null },
  });
});

app.post('/api/auth/register', (req: Request, res: Response) => {
  const { email, password, firstName, lastName, household } = req.body;
  if (!email || !password || !firstName || !lastName) {
    res.status(400).json({ error: 'All fields are required' });
    return;
  }
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'Email already registered' });
    return;
  }
  const hashed = bcrypt.hashSync(password, 10);
  const result = db.prepare(
    'INSERT INTO users (email, password, first_name, last_name, household) VALUES (?, ?, ?, ?, ?)'
  ).run(email, hashed, firstName, lastName, household || 'My Household');
  const userId = result.lastInsertRowid as number;
  const token = jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
  res.json({
    token,
    user: { id: userId, email, firstName, lastName, household: household || 'My Household' },
  });
});

app.get('/api/auth/me', authMiddleware, (req: AuthRequest, res: Response) => {
  const user = db.prepare('SELECT id, email, first_name, last_name, household, dob FROM users WHERE id = ?').get(req.userId!) as any;
  if (!user) { res.status(404).json({ error: 'User not found' }); return; }
  res.json({ id: user.id, email: user.email, firstName: user.first_name, lastName: user.last_name, household: user.household, dob: user.dob || null });
});

app.put('/api/auth/profile', authMiddleware, (req: AuthRequest, res: Response) => {
  const { firstName, lastName, household, email, dob } = req.body;
  db.prepare('UPDATE users SET first_name = ?, last_name = ?, household = ?, email = ?, dob = ? WHERE id = ?')
    .run(firstName, lastName, household, email, dob || null, req.userId!);
  res.json({ id: req.userId, email, firstName, lastName, household, dob: dob || null });
});

app.put('/api/auth/password', authMiddleware, (req: AuthRequest, res: Response) => {
  const { currentPassword, newPassword } = req.body;
  const user = db.prepare('SELECT password FROM users WHERE id = ?').get(req.userId!) as any;
  if (!bcrypt.compareSync(currentPassword, user.password)) {
    res.status(400).json({ error: 'Current password is incorrect' });
    return;
  }
  db.prepare('UPDATE users SET password = ? WHERE id = ?').run(bcrypt.hashSync(newPassword, 10), req.userId!);
  res.json({ success: true });
});

// ─── Generic CRUD Factory ─────────────────────────────────────────
function crudRoutes(
  table: string,
  columns: string[],
  dbToApi: (row: any) => any,
  apiToDb: (body: any) => any[],
) {
  const router = express.Router();
  router.use(authMiddleware);

  // GET all
  router.get('/', (req: AuthRequest, res: Response) => {
    const rows = db.prepare(`SELECT * FROM ${table} WHERE user_id = ?`).all(req.userId!);
    res.json(rows.map(dbToApi));
  });

  // POST create
  router.post('/', (req: AuthRequest, res: Response) => {
    const id = req.body.id || `gen_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const values = apiToDb(req.body);
    const placeholders = columns.map(() => '?').join(', ');
    db.prepare(`INSERT INTO ${table} (id, user_id, ${columns.join(', ')}) VALUES (?, ?, ${placeholders})`)
      .run(id, req.userId!, ...values);
    const row = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(id);
    res.json(dbToApi(row));
  });

  // PUT update
  router.put('/:id', (req: AuthRequest, res: Response) => {
    const values = apiToDb(req.body);
    const setClause = columns.map(c => `${c} = ?`).join(', ');
    db.prepare(`UPDATE ${table} SET ${setClause} WHERE id = ? AND user_id = ?`)
      .run(...values, req.params.id, req.userId!);
    const row = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(req.params.id);
    res.json(dbToApi(row));
  });

  // DELETE
  router.delete('/:id', (req: AuthRequest, res: Response) => {
    db.prepare(`DELETE FROM ${table} WHERE id = ? AND user_id = ?`).run(req.params.id, req.userId!);
    res.json({ success: true });
  });

  return router;
}

// ─── Expenses ─────────────────────────────────────────────────────
app.use('/api/expenses', crudRoutes(
  'expenses',
  ['vendor', 'category', 'amount', 'date', 'type', 'recurrence_count', 'recurrence_interval', 'notes'],
  (r) => ({
    id: r.id, vendor: r.vendor, category: r.category, amount: r.amount,
    date: r.date, type: r.type,
    recurrenceCount: r.recurrence_count ?? undefined,
    recurrenceInterval: r.recurrence_interval ?? undefined,
    notes: r.notes ?? undefined,
  }),
  (b) => [b.vendor, b.category, b.amount, b.date, b.type, b.recurrenceCount ?? null, b.recurrenceInterval ?? null, b.notes ?? null],
));

// ─── Income ───────────────────────────────────────────────────────
app.use('/api/income', crudRoutes(
  'income',
  ['source', 'amount', 'date', 'type', 'recurrence_count', 'recurrence_interval', 'notes'],
  (r) => ({
    id: r.id, source: r.source, amount: r.amount, date: r.date, type: r.type,
    recurrenceCount: r.recurrence_count ?? undefined,
    recurrenceInterval: r.recurrence_interval ?? undefined,
    notes: r.notes ?? undefined,
  }),
  (b) => [b.source, b.amount, b.date, b.type, b.recurrenceCount ?? null, b.recurrenceInterval ?? null, b.notes ?? null],
));

// ─── Savings Accounts ─────────────────────────────────────────────
app.use('/api/savings-accounts', crudRoutes(
  'savings_accounts',
  ['provider', 'purpose', 'interest_rate', 'balance', 'access'],
  (r) => ({
    id: r.id, provider: r.provider, purpose: r.purpose,
    interestRate: r.interest_rate, balance: r.balance, access: r.access,
  }),
  (b) => [b.provider, b.purpose, b.interestRate, b.balance, b.access],
));

// ─── Savings Goals ────────────────────────────────────────────────
app.use('/api/savings-goals', crudRoutes(
  'savings_goals',
  ['name', 'target', 'saved', 'target_date', 'color'],
  (r) => ({
    id: r.id, name: r.name, target: r.target, saved: r.saved,
    targetDate: r.target_date, color: r.color,
  }),
  (b) => [b.name, b.target, b.saved, b.targetDate, b.color],
));

// ─── Savings Contributions ────────────────────────────────────────
app.use('/api/savings-contributions', crudRoutes(
  'savings_contributions',
  ['account_id', 'goal_id', 'amount', 'date', 'type', 'recurrence_count', 'recurrence_interval'],
  (r) => ({
    id: r.id, accountId: r.account_id, goalId: r.goal_id,
    amount: r.amount, date: r.date, type: r.type,
    recurrenceCount: r.recurrence_count ?? undefined,
    recurrenceInterval: r.recurrence_interval ?? undefined,
  }),
  (b) => [b.accountId, b.goalId || null, b.amount, b.date, b.type, b.recurrenceCount ?? null, b.recurrenceInterval ?? null],
));

// ─── Investments ──────────────────────────────────────────────────
app.use('/api/investments', crudRoutes(
  'investments',
  ['name', 'type', 'value', 'purchase_value', 'purchase_date', 'notes'],
  (r) => ({
    id: r.id, name: r.name, type: r.type, value: r.value,
    purchaseValue: r.purchase_value, purchaseDate: r.purchase_date,
    notes: r.notes ?? undefined,
  }),
  (b) => [b.name, b.type, b.value, b.purchaseValue, b.purchaseDate, b.notes ?? null],
));

// ─── Pension Plans ────────────────────────────────────────────────
app.use('/api/pension', crudRoutes(
  'pension_plans',
  ['provider', 'type', 'current_value', 'monthly_contribution', 'employer_contribution', 'projected_at_67', 'notes'],
  (r) => ({
    id: r.id, provider: r.provider, type: r.type, currentValue: r.current_value,
    monthlyContribution: r.monthly_contribution, employerContribution: r.employer_contribution,
    projectedAt67: r.projected_at_67, notes: r.notes ?? undefined,
  }),
  (b) => [b.provider, b.type, b.currentValue, b.monthlyContribution, b.employerContribution, b.projectedAt67, b.notes ?? null],
));

// ─── Categories ───────────────────────────────────────────────────
app.get('/api/categories', authMiddleware, (req: AuthRequest, res: Response) => {
  const rows = db.prepare('SELECT * FROM categories WHERE user_id = ? ORDER BY sort_order, name').all(req.userId!) as any[];
  res.json(rows.map((r: any) => ({ id: r.id, name: r.name, icon: r.icon, color: r.color, sortOrder: r.sort_order })));
});

app.post('/api/categories', authMiddleware, (req: AuthRequest, res: Response) => {
  const { name, icon, color } = req.body;
  const id = `cat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as max_order FROM categories WHERE user_id = ?').get(req.userId!) as any;
  db.prepare('INSERT INTO categories (id, user_id, name, icon, color, sort_order) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, req.userId!, name, icon || '📦', color || '#6b7280', (maxOrder.max_order || 0) + 1);
  const row = db.prepare('SELECT * FROM categories WHERE id = ?').get(id) as any;
  res.json({ id: row.id, name: row.name, icon: row.icon, color: row.color, sortOrder: row.sort_order });
});

app.put('/api/categories/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const { name, icon, color } = req.body;
  const oldRow = db.prepare('SELECT name FROM categories WHERE id = ? AND user_id = ?').get(req.params.id, req.userId!) as any;
  if (!oldRow) { res.status(404).json({ error: 'Category not found' }); return; }

  db.prepare('UPDATE categories SET name = ?, icon = ?, color = ? WHERE id = ? AND user_id = ?')
    .run(name, icon, color, req.params.id, req.userId!);

  // If name changed, update all expenses and budgets referencing the old name
  if (oldRow.name !== name) {
    db.prepare('UPDATE expenses SET category = ? WHERE category = ? AND user_id = ?').run(name, oldRow.name, req.userId!);
    db.prepare('UPDATE category_budgets SET category = ? WHERE category = ? AND user_id = ?').run(name, oldRow.name, req.userId!);
  }

  const row = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id) as any;
  res.json({ id: row.id, name: row.name, icon: row.icon, color: row.color, sortOrder: row.sort_order });
});

app.delete('/api/categories/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  db.prepare('DELETE FROM categories WHERE id = ? AND user_id = ?').run(req.params.id, req.userId!);
  res.json({ success: true });
});

// ─── Category Budgets ─────────────────────────────────────────────
app.get('/api/category-budgets', authMiddleware, (req: AuthRequest, res: Response) => {
  const rows = db.prepare('SELECT category, budget FROM category_budgets WHERE user_id = ?').all(req.userId!) as any[];
  const budgets: Record<string, number> = {};
  rows.forEach((r: any) => { budgets[r.category] = r.budget; });
  res.json(budgets);
});

app.put('/api/category-budgets', authMiddleware, (req: AuthRequest, res: Response) => {
  const budgets = req.body as Record<string, number>;
  // Clear existing budgets and re-insert
  db.prepare('DELETE FROM category_budgets WHERE user_id = ?').run(req.userId!);
  const upsert = db.prepare(
    'INSERT INTO category_budgets (user_id, category, budget) VALUES (?, ?, ?)'
  );
  const run = db.transaction(() => {
    for (const [category, budget] of Object.entries(budgets)) {
      if (budget > 0) upsert.run(req.userId!, category, budget);
    }
  });
  run();
  // Return updated budgets
  const rows = db.prepare('SELECT category, budget FROM category_budgets WHERE user_id = ?').all(req.userId!) as any[];
  const result: Record<string, number> = {};
  rows.forEach((r: any) => { result[r.category] = r.budget; });
  res.json(result);
});

// ─── Start ────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`API server running on http://localhost:${PORT}`);
});
