import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import SummaryCard from './SummaryCard';
import Modal, { FormField, FormInput, FormSelect, FormButtons } from './Modal';
import type { Expense } from '../types';
import { CreditCard, RefreshCw, Zap, Target, TrendingUp, Plus, Pencil, Trash2 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { format, parseISO } from 'date-fns';
import BudgetManager from './BudgetManager';

const fmt = (n: number) => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const TEAL = '#1a7a5e';
const DEFAULT_CATEGORY_COLORS: Record<string, string> = {
  Housing: '#e8802a', Utilities: '#1a7a5e', Groceries: '#f5c542', Transport: '#7c3aed',
  Subscriptions: '#ec4899', Leisure: '#ef4444', Health: '#06b6d4', Personal: '#84cc16',
  Home: '#f97316', Education: '#6366f1', Other: '#6b7280',
};

type Tab = 'all' | 'recurring' | 'one-off' | 'budgets';

export default function Expenses() {
  const ctx = useApp();
  const [tab, setTab] = useState<Tab>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);

  // Build category colors map from dynamic categories, falling back to defaults
  const categoryColors = useMemo(() => {
    const colors: Record<string, string> = { ...DEFAULT_CATEGORY_COLORS };
    ctx.state.categories.forEach(c => { colors[c.name] = c.color; });
    return colors;
  }, [ctx.state.categories]);

  // Dynamic category list for the form dropdown
  const categoryNames = useMemo(() => {
    if (ctx.state.categories.length > 0) {
      return ctx.state.categories.map(c => c.name);
    }
    return ['Housing', 'Utilities', 'Groceries', 'Transport', 'Subscriptions', 'Leisure', 'Health', 'Personal', 'Home', 'Education', 'Other'];
  }, [ctx.state.categories]);

  const defaultCategory = categoryNames[0] || 'Other';

  const emptyExpense: Omit<Expense, 'id'> = {
    vendor: '', category: defaultCategory, amount: 0, date: new Date().toISOString().slice(0, 10),
    type: 'one-off', recurrenceInterval: 'monthly',
  };

  const [form, setForm] = useState(emptyExpense);

  const selectedMonth = ctx.state.selectedDate;

  // Filter expenses to selected month for display
  const allMonthExpenses = useMemo(() =>
    ctx.state.expenses.filter(e => e.date.startsWith(selectedMonth)),
    [ctx.state.expenses, selectedMonth]
  );

  const filtered = useMemo(() => {
    if (tab === 'recurring') return allMonthExpenses.filter(e => e.type === 'recurring');
    if (tab === 'one-off') return allMonthExpenses.filter(e => e.type === 'one-off');
    return allMonthExpenses;
  }, [allMonthExpenses, tab]);

  // Category breakdown
  const breakdown = useMemo(() => {
    const cats: Record<string, number> = {};
    allMonthExpenses.forEach(e => { cats[e.category] = (cats[e.category] || 0) + e.amount; });
    const total = Object.values(cats).reduce((s, v) => s + v, 0);
    return Object.entries(cats)
      .map(([name, value]) => ({ name, value: Math.round(value), pct: total > 0 ? Math.round((value / total) * 100) : 0 }))
      .sort((a, b) => b.value - a.value);
  }, [allMonthExpenses]);

  const categoryBudgets = ctx.state.categoryBudgets;
  const totalExpenses = allMonthExpenses.reduce((s, e) => s + e.amount, 0);
  const recurringTotal = allMonthExpenses.filter(e => e.type === 'recurring').reduce((s, e) => s + e.amount, 0);
  const oneOffTotal = allMonthExpenses.filter(e => e.type === 'one-off').reduce((s, e) => s + e.amount, 0);
  const budgetTotal = Object.values(categoryBudgets).reduce((s, v) => s + v, 0);
  const budgetRemaining = budgetTotal - totalExpenses;

  // Upcoming payments (recurring expenses for next month)
  const upcomingPayments = ctx.state.expenses
    .filter(e => e.type === 'recurring')
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  // Budget progress per category
  const budgetProgress = useMemo(() => {
    return Object.entries(categoryBudgets)
      .map(([cat, budget]) => {
        const spent = allMonthExpenses.filter(e => e.category === cat).reduce((s, e) => s + e.amount, 0);
        return { category: cat, spent: Math.round(spent), budget, progress: budget > 0 ? Math.round((spent / budget) * 100) : 0 };
      })
      .filter(b => b.spent > 0)
      .sort((a, b) => b.progress - a.progress);
  }, [allMonthExpenses]);

  // Largest expenses
  const largest = [...allMonthExpenses].sort((a, b) => b.amount - a.amount).slice(0, 5);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...emptyExpense, date: `${selectedMonth}-01` });
    setModalOpen(true);
  };

  const openEdit = (e: Expense) => {
    setEditing(e);
    setForm(e);
    setModalOpen(true);
  };

  const handleSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (editing) {
      ctx.updateExpense({ ...form, id: editing.id } as Expense);
    } else {
      ctx.addExpense(form);
    }
    setModalOpen(false);
  };

  const handleDelete = () => {
    if (editing) {
      ctx.deleteExpense(editing.id);
      setModalOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {(['all', 'recurring', 'one-off', 'budgets'] as Tab[]).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-1.5 text-sm rounded-md transition-colors capitalize ${tab === t ? 'bg-white text-gray-900 shadow-sm font-medium' : 'text-gray-500 hover:text-gray-700'}`}
            >
              {t === 'one-off' ? 'One-off' : t === 'budgets' ? 'Budgets & Categories' : t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
        {tab !== 'budgets' && (
          <button
            onClick={openAdd}
            className="flex items-center gap-2 px-4 py-2 text-white text-sm rounded-lg transition-colors font-medium"
            style={{ background: TEAL }}
          >
            <Plus size={16} /> Add expense
          </button>
        )}
      </div>

      {tab === 'budgets' ? (
        <BudgetManager />
      ) : (
      <>
      {/* Summary Cards */}
      <div className="flex gap-4 flex-wrap">
        <SummaryCard icon={<CreditCard size={20} />} title="Monthly expenses" value={fmt(totalExpenses)}
          iconBg="#fde8e8" iconColor="#d44040" />
        <SummaryCard icon={<RefreshCw size={20} />} title="Recurring expenses" value={fmt(recurringTotal)}
          iconBg="#fef3e8" iconColor="#e8802a" />
        <SummaryCard icon={<Zap size={20} />} title="One-off expenses" value={fmt(oneOffTotal)}
          iconBg="#eef6f3" iconColor={TEAL} />
        {budgetTotal > 0 && (
          <SummaryCard icon={<Target size={20} />} title="Budget remaining" value={fmt(budgetRemaining)}
            change={{ value: `${budgetRemaining >= 0 ? 'Under' : 'Over'} budget`, positive: budgetRemaining >= 0 }}
            subtitle={`of ${fmt(budgetTotal)} total`}
            iconBg="#e8f0fe" iconColor="#3b6fd4" />
        )}
        <SummaryCard icon={<TrendingUp size={20} />} title="Expense count"
          value={`${allMonthExpenses.length}`}
          subtitle={`${allMonthExpenses.filter(e => e.type === 'recurring').length} recurring, ${allMonthExpenses.filter(e => e.type === 'one-off').length} one-off`}
          iconBg="#f3eef6" iconColor="#7c3aed" />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Expense Breakdown */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Expense Breakdown</h3>
          <div className="flex items-center gap-4">
            <div className="w-36 h-36 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={breakdown} cx="50%" cy="50%" innerRadius={30} outerRadius={55} dataKey="value" paddingAngle={2}>
                    {breakdown.map((d) => (
                      <Cell key={d.name} fill={categoryColors[d.name] || '#6b7280'} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => fmt(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-sm font-bold text-gray-900">{fmt(totalExpenses)}</span>
                <span className="text-[10px] text-gray-400">Total</span>
              </div>
            </div>
            <div className="flex-1 space-y-1.5">
              {breakdown.slice(0, 7).map(d => (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: categoryColors[d.name] || '#6b7280' }} />
                    <span className="text-gray-600">{d.name}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-gray-500">{d.pct}%</span>
                    <span className="text-gray-900 font-medium ml-2">{fmt(d.value)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Spending Summary */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Spending Summary</h3>
          {totalExpenses > 0 ? (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-600">Recurring</span>
                  <span className="font-medium text-gray-900">{fmt(recurringTotal)}</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full">
                  <div className="h-2 rounded-full" style={{ width: `${totalExpenses > 0 ? (recurringTotal / totalExpenses) * 100 : 0}%`, background: '#e8802a' }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-600">One-off</span>
                  <span className="font-medium text-gray-900">{fmt(oneOffTotal)}</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full">
                  <div className="h-2 rounded-full" style={{ width: `${totalExpenses > 0 ? (oneOffTotal / totalExpenses) * 100 : 0}%`, background: TEAL }} />
                </div>
              </div>
              <div className="pt-2 border-t border-gray-100">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-600 font-medium">Total</span>
                  <span className="font-bold text-gray-900">{fmt(totalExpenses)}</span>
                </div>
              </div>
              {budgetTotal > 0 && (
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-600">Budget usage</span>
                    <span className="font-medium text-gray-900">{Math.round((totalExpenses / budgetTotal) * 100)}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full">
                    <div className={`h-2 rounded-full ${totalExpenses > budgetTotal ? 'bg-red-500' : 'bg-green-500'}`}
                      style={{ width: `${Math.min(100, (totalExpenses / budgetTotal) * 100)}%` }} />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="h-52 flex items-center justify-center text-xs text-gray-400">No expenses this month</div>
          )}
        </div>

        {/* Upcoming Payments */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Upcoming Payments</h3>
          <div className="space-y-3">
            {upcomingPayments.map(e => (
              <div key={e.id} className="flex items-center justify-between text-xs cursor-pointer hover:bg-gray-50 rounded-lg p-1.5 -mx-1.5"
                onClick={() => openEdit(e)}>
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 text-[10px] font-bold">
                    {e.vendor.charAt(0)}
                  </span>
                  <span className="text-gray-700 font-medium">{e.vendor}</span>
                </div>
                <div className="text-right flex items-center gap-2">
                  <span className="font-medium text-gray-900">{fmt(e.amount)}</span>
                  <span className="text-gray-400">{format(parseISO(e.date), 'dd MMM yyyy')}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-medium" style={{ background: '#e8f4fe', color: '#2d7dd2' }}>Scheduled</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Largest Expenses Table */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Largest Expenses</h3>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-gray-400 border-b border-gray-100">
                <th className="text-left py-2 font-medium">Vendor</th>
                <th className="text-left py-2 font-medium">Category</th>
                <th className="text-left py-2 font-medium">Date</th>
                <th className="text-left py-2 font-medium">Type</th>
                <th className="text-right py-2 font-medium">Amount</th>
                <th className="py-2 w-8"></th>
              </tr>
            </thead>
            <tbody>
              {largest.map(e => (
                <tr key={e.id} className="border-b border-gray-50 hover:bg-gray-50 cursor-pointer" onClick={() => openEdit(e)}>
                  <td className="py-2.5 text-gray-900 font-medium">{e.vendor}</td>
                  <td className="py-2.5 text-gray-600">{e.category}</td>
                  <td className="py-2.5 text-gray-600">{format(parseISO(e.date), 'dd MMM yyyy')}</td>
                  <td className="py-2.5">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded ${e.type === 'recurring' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'}`}>
                      {e.type === 'recurring' ? 'Recurring' : 'One-off'}
                    </span>
                  </td>
                  <td className="py-2.5 text-right font-medium text-gray-900">{fmt(e.amount)}</td>
                  <td className="py-2.5"><Pencil size={12} className="text-gray-300" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Category Budget Progress */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Category Budget Progress</h3>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-gray-400 border-b border-gray-100">
                <th className="text-left py-2 font-medium">Category</th>
                <th className="text-right py-2 font-medium">Spent</th>
                <th className="text-right py-2 font-medium">Budget</th>
                <th className="py-2 font-medium w-32">Progress</th>
              </tr>
            </thead>
            <tbody>
              {budgetProgress.map(b => (
                <tr key={b.category} className="border-b border-gray-50">
                  <td className="py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded bg-gray-100 flex items-center justify-center text-[10px]">
                        {b.category === 'Housing' ? '🏠' : b.category === 'Utilities' ? '⚡' : b.category === 'Groceries' ? '🛒' : b.category === 'Transport' ? '🚗' : b.category === 'Leisure' ? '🎭' : '📦'}
                      </span>
                      <span className="text-gray-700 font-medium">{b.category}</span>
                    </div>
                  </td>
                  <td className="py-2.5 text-right text-gray-900 font-medium">{fmt(b.spent)}</td>
                  <td className="py-2.5 text-right text-gray-500">{fmt(b.budget)}</td>
                  <td className="py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-100 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all ${b.progress > 90 ? 'bg-red-500' : b.progress > 75 ? 'bg-amber-500' : 'bg-green-500'}`}
                          style={{ width: `${Math.min(100, b.progress)}%` }}
                        />
                      </div>
                      <span className="text-gray-500 w-8 text-right">{b.progress}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* All Expenses Table */}
      <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gray-900">All Expenses</h3>
          <span className="text-xs text-gray-400">{filtered.length} items</span>
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr className="text-gray-400 border-b border-gray-100">
              <th className="text-left py-2 font-medium">Vendor</th>
              <th className="text-left py-2 font-medium">Category</th>
              <th className="text-left py-2 font-medium">Date</th>
              <th className="text-left py-2 font-medium">Type</th>
              <th className="text-left py-2 font-medium">Recurrence</th>
              <th className="text-right py-2 font-medium">Amount</th>
              <th className="py-2 w-16"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.sort((a, b) => b.amount - a.amount).map(e => (
              <tr key={e.id} className="border-b border-gray-50 hover:bg-gray-50">
                <td className="py-2.5 text-gray-900 font-medium">{e.vendor}</td>
                <td className="py-2.5 text-gray-600">{e.category}</td>
                <td className="py-2.5 text-gray-600">{format(parseISO(e.date), 'dd MMM yyyy')}</td>
                <td className="py-2.5">
                  <span className={`text-[10px] px-1.5 py-0.5 rounded ${e.type === 'recurring' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'}`}>
                    {e.type === 'recurring' ? 'Recurring' : 'One-off'}
                  </span>
                </td>
                <td className="py-2.5 text-gray-500">
                  {e.type === 'recurring'
                    ? `${e.recurrenceInterval}${e.recurrenceCount ? ` (${e.recurrenceCount}x)` : ' (ongoing)'}`
                    : '—'}
                </td>
                <td className="py-2.5 text-right font-medium text-gray-900">{fmt(e.amount)}</td>
                <td className="py-2.5 text-right">
                  <button onClick={() => openEdit(e)} className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-600"><Pencil size={12} /></button>
                  <button onClick={() => ctx.deleteExpense(e.id)} className="p-1 hover:bg-red-50 rounded text-gray-400 hover:text-red-600 ml-1"><Trash2 size={12} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </>
      )}

      {/* Add/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Expense' : 'Add Expense'}>
        <form onSubmit={handleSubmit}>
          <FormField label="Vendor">
            <FormInput value={form.vendor} onChange={e => setForm(f => ({ ...f, vendor: e.target.value }))} required />
          </FormField>
          <FormField label="Category">
            <FormSelect value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
              {categoryNames.map(c => <option key={c} value={c}>{c}</option>)}
            </FormSelect>
          </FormField>
          <FormField label="Amount (£)">
            <FormInput type="number" step="0.01" min="0" value={form.amount || ''} onChange={e => setForm(f => ({ ...f, amount: parseFloat(e.target.value) || 0 }))} required />
          </FormField>
          <FormField label="Date">
            <FormInput type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required />
          </FormField>
          <FormField label="Type">
            <FormSelect value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as 'one-off' | 'recurring' }))}>
              <option value="one-off">One-off</option>
              <option value="recurring">Recurring</option>
            </FormSelect>
          </FormField>
          {form.type === 'recurring' && (
            <>
              <FormField label="Frequency">
                <FormSelect value={form.recurrenceInterval} onChange={e => setForm(f => ({ ...f, recurrenceInterval: e.target.value as any }))}>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="annually">Annually</option>
                </FormSelect>
              </FormField>
              <FormField label="Number of payments (blank = ongoing)">
                <FormInput type="number" min="1" value={form.recurrenceCount || ''} placeholder="Leave blank for ongoing"
                  onChange={e => setForm(f => ({ ...f, recurrenceCount: e.target.value ? parseInt(e.target.value) : undefined }))} />
              </FormField>
            </>
          )}
          <FormField label="Notes">
            <FormInput value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional" />
          </FormField>
          <FormButtons onCancel={() => setModalOpen(false)} submitLabel={editing ? 'Update' : 'Add Expense'} onDelete={editing ? handleDelete : undefined} />
        </form>
      </Modal>
    </div>
  );
}
