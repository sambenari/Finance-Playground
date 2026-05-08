import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import SummaryCard from './SummaryCard';
import Modal, { FormField, FormInput, FormSelect, FormButtons } from './Modal';
import type { SavingsGoal, SavingsAccount, SavingsContribution } from '../types';
import { PiggyBank, TrendingUp, Target, Shield, Plus, Pencil, Trash2 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { format, parseISO, addWeeks, addMonths, addQuarters, addYears, isBefore, isEqual, startOfMonth, endOfMonth } from 'date-fns';

const fmt = (n: number) => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const TEAL = '#1a7a5e';
const goalColors = ['#1a7a5e', '#e8802a', '#f5c542', '#7c3aed', '#ef4444', '#6b7280'];

type Tab = 'all' | 'goals' | 'accounts' | 'contributions';

export default function Savings() {
  const ctx = useApp();
  const [tab, setTab] = useState<Tab>('all');

  // Goal modal
  const [goalModal, setGoalModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [goalForm, setGoalForm] = useState<Omit<SavingsGoal, 'id'>>({ name: '', target: 0, saved: 0, targetDate: '', color: '#3b82f6' });

  // Account modal
  const [accountModal, setAccountModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<SavingsAccount | null>(null);
  const [accountForm, setAccountForm] = useState<Omit<SavingsAccount, 'id'>>({ provider: '', purpose: '', interestRate: 0, balance: 0, access: 'Easy access' });

  // Contribution modal
  const [contribModal, setContribModal] = useState(false);
  const [editingContrib, setEditingContrib] = useState<SavingsContribution | null>(null);
  const [contribForm, setContribForm] = useState<Omit<SavingsContribution, 'id'>>({
    accountId: '', goalId: '', amount: 0, date: '', type: 'recurring', recurrenceInterval: 'monthly',
  });

  const { savingsGoals, savingsAccounts, savingsContributions } = ctx.state;
  const totalSavings = ctx.totalSavings;
  const selectedMonth = ctx.state.selectedDate; // YYYY-MM

  // ─── Expand recurring contributions into individual occurrences ───
  // Returns all occurrences up to and including the selected month's end
  const expandedContributions = useMemo(() => {
    const monthEnd = endOfMonth(parseISO(`${selectedMonth}-01`));
    const occurrences: Array<SavingsContribution & { occurrenceDate: string }> = [];

    const addFn = (interval: string | undefined) => {
      switch (interval) {
        case 'weekly': return addWeeks;
        case 'quarterly': return addQuarters;
        case 'annually': return addYears;
        default: return addMonths;
      }
    };

    savingsContributions.forEach(c => {
      const startDate = parseISO(c.date);
      if (c.type === 'one-off') {
        // One-off: include if it falls on or before month end
        if (isBefore(startDate, monthEnd) || isEqual(startDate, monthEnd)) {
          occurrences.push({ ...c, occurrenceDate: c.date });
        }
      } else {
        // Recurring: generate occurrences from start date up to month end
        const advance = addFn(c.recurrenceInterval);
        let current = startDate;
        let count = 0;
        while (isBefore(current, monthEnd) || isEqual(current, monthEnd)) {
          if (c.recurrenceCount && count >= c.recurrenceCount) break;
          occurrences.push({ ...c, occurrenceDate: format(current, 'yyyy-MM-dd') });
          count++;
          current = advance(startDate, count);
        }
      }
    });

    return occurrences;
  }, [savingsContributions, selectedMonth]);

  // Contributions for just the selected month
  const thisMonthContribs = useMemo(() =>
    expandedContributions.filter(c => c.occurrenceDate.startsWith(selectedMonth)),
    [expandedContributions, selectedMonth]
  );

  // All cumulative contributions up to selected month (for goal progress)
  const cumulativeContribs = expandedContributions;

  const monthlySaved = useMemo(() =>
    thisMonthContribs.reduce((s, c) => s + c.amount, 0),
    [thisMonthContribs]
  );
  const savingsRate = ctx.monthlyIncome > 0 ? Math.round((monthlySaved / ctx.monthlyIncome) * 100) : 0;

  // Compute effective saved per goal: base saved + cumulative contributions linked to that goal
  const contribByGoal = useMemo(() => {
    const map: Record<string, number> = {};
    cumulativeContribs.forEach(c => {
      if (c.goalId) {
        map[c.goalId] = (map[c.goalId] || 0) + c.amount;
      }
    });
    return map;
  }, [cumulativeContribs]);

  const getGoalSaved = (g: SavingsGoal) => g.saved + (contribByGoal[g.id] || 0);

  const goalProgress = useMemo(() => {
    const totalTarget = savingsGoals.reduce((s, g) => s + g.target, 0);
    const totalSaved = savingsGoals.reduce((s, g) => s + getGoalSaved(g), 0);
    return totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;
  }, [savingsGoals, contribByGoal]);

  const emergencyFund = savingsAccounts.find(a => a.purpose === 'Emergency Fund');
  const emergencyMonths = emergencyFund && ctx.monthlyExpenses > 0 ? (emergencyFund.balance / ctx.monthlyExpenses).toFixed(1) : '0';

  // Goal donut
  const goalDonutData = savingsGoals.map(g => ({ name: g.name, value: getGoalSaved(g) }));
  const goalTotal = savingsGoals.reduce((s, g) => s + getGoalSaved(g), 0);

  // Upcoming contributions (this month's occurrences)
  const upcomingContribs = thisMonthContribs.sort((a, b) => a.occurrenceDate.localeCompare(b.occurrenceDate));

  // Handlers
  const openAddGoal = () => { setEditingGoal(null); setGoalForm({ name: '', target: 0, saved: 0, targetDate: '', color: goalColors[savingsGoals.length % goalColors.length] }); setGoalModal(true); };
  const openEditGoal = (g: SavingsGoal) => { setEditingGoal(g); setGoalForm(g); setGoalModal(true); };
  const handleGoalSubmit = (ev: React.FormEvent) => { ev.preventDefault(); editingGoal ? ctx.updateSavingsGoal({ ...goalForm, id: editingGoal.id }) : ctx.addSavingsGoal(goalForm); setGoalModal(false); };
  const handleGoalDelete = () => { if (editingGoal) { ctx.deleteSavingsGoal(editingGoal.id); setGoalModal(false); } };

  const openAddAccount = () => { setEditingAccount(null); setAccountForm({ provider: '', purpose: '', interestRate: 0, balance: 0, access: 'Easy access' }); setAccountModal(true); };
  const openEditAccount = (a: SavingsAccount) => { setEditingAccount(a); setAccountForm(a); setAccountModal(true); };
  const handleAccountSubmit = (ev: React.FormEvent) => { ev.preventDefault(); editingAccount ? ctx.updateSavingsAccount({ ...accountForm, id: editingAccount.id }) : ctx.addSavingsAccount(accountForm); setAccountModal(false); };
  const handleAccountDelete = () => { if (editingAccount) { ctx.deleteSavingsAccount(editingAccount.id); setAccountModal(false); } };

  const openAddContrib = () => {
    setEditingContrib(null);
    setContribForm({ accountId: savingsAccounts[0]?.id || '', goalId: savingsGoals[0]?.id || '', amount: 0, date: `${ctx.state.selectedDate}-01`, type: 'recurring', recurrenceInterval: 'monthly' });
    setContribModal(true);
  };
  const openEditContrib = (c: SavingsContribution) => { setEditingContrib(c); setContribForm(c); setContribModal(true); };
  const handleContribSubmit = (ev: React.FormEvent) => { ev.preventDefault(); editingContrib ? ctx.updateSavingsContribution({ ...contribForm, id: editingContrib.id }) : ctx.addSavingsContribution(contribForm); setContribModal(false); };
  const handleContribDelete = () => { if (editingContrib) { ctx.deleteSavingsContribution(editingContrib.id); setContribModal(false); } };

  const showAll = tab === 'all';

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {(['all', 'goals', 'accounts', 'contributions'] as Tab[]).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-1.5 text-sm rounded-md transition-colors capitalize ${tab === t ? 'bg-white text-gray-900 shadow-sm font-medium' : 'text-gray-500 hover:text-gray-700'}`}>
              {t}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button onClick={openAddContrib} className="flex items-center gap-2 px-4 py-2 text-white text-sm rounded-lg font-medium" style={{ background: TEAL }}>
            <Plus size={16} /> Add saving
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="flex gap-4 flex-wrap">
        <SummaryCard icon={<PiggyBank size={20} />} title="Total savings" value={fmt(totalSavings)}
          iconBg="#eef6f3" iconColor={TEAL} />
        <SummaryCard icon={<TrendingUp size={20} />} title="Monthly saved" value={fmt(monthlySaved)}
          iconBg="#fef3e8" iconColor="#e8802a" />
        <SummaryCard icon={<TrendingUp size={20} />} title="Total contributed" value={fmt(cumulativeContribs.reduce((s, c) => s + c.amount, 0))}
          iconBg="#e8f0fe" iconColor="#3b6fd4" />
        <SummaryCard icon={<Target size={20} />} title="Goal progress" value={`${goalProgress}%`}
          iconBg="#f3eef6" iconColor="#7c3aed" />
        <SummaryCard icon={<Shield size={20} />} title="Emergency fund" value={`${emergencyMonths} months`}
          iconBg="#fde8e8" iconColor="#d44040" />
      </div>

      {/* Charts Row */}
      {(showAll || tab === 'goals') && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Savings Goals Donut */}
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Savings Goals</h3>
            <div className="flex items-center gap-4">
              <div className="w-36 h-36 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={goalDonutData} cx="50%" cy="50%" innerRadius={30} outerRadius={55} dataKey="value" paddingAngle={2}>
                      {goalDonutData.map((_, i) => <Cell key={i} fill={goalColors[i % goalColors.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => fmt(Number(v))} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-sm font-bold text-gray-900">{fmt(goalTotal)}</span>
                  <span className="text-[10px] text-gray-400">Total</span>
                </div>
              </div>
              <div className="flex-1 space-y-1.5">
                {savingsGoals.map((g, i) => (
                  <div key={g.id} className="flex items-center justify-between text-xs cursor-pointer hover:bg-gray-50 p-1 rounded" onClick={() => openEditGoal(g)}>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: goalColors[i % goalColors.length] }} />
                      <span className="text-gray-600">{g.name}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-gray-500">{g.target > 0 ? Math.round((getGoalSaved(g) / g.target) * 100) : 0}%</span>
                      <span className="text-gray-900 font-medium ml-2">{fmt(getGoalSaved(g))}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Savings Summary */}
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Savings Summary</h3>
            {totalSavings > 0 ? (
              <div className="space-y-4">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-xs text-gray-500">Total Saved</p>
                    <p className="text-2xl font-bold text-gray-900">{fmt(totalSavings)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500">Monthly Contributions</p>
                    <p className="text-lg font-semibold" style={{ color: TEAL }}>{fmt(monthlySaved)}</p>
                  </div>
                </div>
                <div className="space-y-2 pt-2 border-t border-gray-100">
                  {savingsAccounts.map(a => (
                    <div key={a.id} className="flex items-center justify-between text-xs">
                      <span className="text-gray-600">{a.provider}</span>
                      <span className="font-medium text-gray-900">{fmt(a.balance)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="h-52 flex items-center justify-center text-xs text-gray-400">Add savings accounts to see summary</div>
            )}
          </div>

          {/* Upcoming Contributions */}
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Upcoming Contributions</h3>
            <div className="space-y-3">
              {upcomingContribs.map((c, idx) => {
                const goal = savingsGoals.find(g => g.id === c.goalId);
                const account = savingsAccounts.find(a => a.id === c.accountId);
                const label = goal?.name || account?.provider || 'Contribution';
                return (
                  <div key={`${c.id}-${idx}`} className="flex items-center justify-between text-xs cursor-pointer hover:bg-gray-50 rounded-lg p-1.5 -mx-1.5" onClick={() => openEditContrib(c)}>
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 text-[10px] font-bold">
                        {label.charAt(0)}
                      </span>
                      <span className="text-gray-700 font-medium">{label}</span>
                    </div>
                    <div className="text-right flex items-center gap-2">
                      <span className="font-medium text-gray-900">{fmt(c.amount)}</span>
                      <span className="text-gray-400">{format(parseISO(c.occurrenceDate), 'dd MMM yyyy')}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-medium" style={{ background: '#e8f4fe', color: '#2d7dd2' }}>Scheduled</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Savings Accounts Table */}
      {(showAll || tab === 'accounts') && (
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-900">Savings Accounts</h3>
            <button onClick={openAddAccount} className="text-xs font-medium flex items-center gap-1" style={{ color: TEAL }}>
              <Plus size={12} /> Add account
            </button>
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-gray-400 border-b border-gray-100">
                <th className="text-left py-2 font-medium">Provider / Account</th>
                <th className="text-left py-2 font-medium">Purpose</th>
                <th className="text-left py-2 font-medium">Interest Rate</th>
                <th className="text-right py-2 font-medium">Balance</th>
                <th className="text-left py-2 font-medium">Access</th>
                <th className="py-2 w-16"></th>
              </tr>
            </thead>
            <tbody>
              {savingsAccounts.map(a => (
                <tr key={a.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-2.5 text-gray-900 font-medium">{a.provider}</td>
                  <td className="py-2.5 text-gray-600">{a.purpose}</td>
                  <td className="py-2.5 text-gray-600">{a.interestRate > 0 ? `${a.interestRate.toFixed(2)}% AER` : '—'}</td>
                  <td className="py-2.5 text-right font-medium text-gray-900">{fmt(a.balance)}</td>
                  <td className="py-2.5 text-gray-600">{a.access}</td>
                  <td className="py-2.5 text-right">
                    <button onClick={() => openEditAccount(a)} className="p-1 hover:bg-gray-100 rounded text-gray-400"><Pencil size={12} /></button>
                    <button onClick={() => ctx.deleteSavingsAccount(a.id)} className="p-1 hover:bg-red-50 rounded text-gray-400 hover:text-red-600 ml-1"><Trash2 size={12} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Goal Progress */}
      {(showAll || tab === 'goals') && (
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-900">Goal Progress</h3>
            <button onClick={openAddGoal} className="text-xs font-medium flex items-center gap-1" style={{ color: TEAL }}>
              <Plus size={12} /> Add goal
            </button>
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-gray-400 border-b border-gray-100">
                <th className="text-left py-2 font-medium">Goal</th>
                <th className="py-2 font-medium w-36">Progress</th>
                <th className="text-right py-2 font-medium w-24">Target</th>
                <th className="text-right py-2 font-medium w-28">Saved</th>
                <th className="text-right py-2 font-medium w-20">Contribs</th>
                <th className="text-left py-2 font-medium pl-4 w-28">Target Date</th>
                <th className="py-2 w-16"></th>
              </tr>
            </thead>
            <tbody>
              {savingsGoals.map((g, i) => {
                const effectiveSaved = getGoalSaved(g);
                const pct = g.target > 0 ? Math.round((effectiveSaved / g.target) * 100) : 0;
                return (
                  <tr key={g.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: goalColors[i % goalColors.length] }} />
                        <span className="text-gray-900 font-medium">{g.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-100 rounded-full h-2">
                          <div className="h-2 rounded-full" style={{ width: `${Math.min(100, pct)}%`, backgroundColor: goalColors[i % goalColors.length] }} />
                        </div>
                        <span className="text-gray-500 w-8 text-right">{pct}%</span>
                      </div>
                    </td>
                    <td className="py-2.5 text-right text-gray-600">{fmt(g.target)}</td>
                    <td className="py-2.5 text-right font-medium text-gray-900">{fmt(effectiveSaved)}</td>
                    <td className="py-2.5 text-right text-gray-500">{contribByGoal[g.id] ? fmt(contribByGoal[g.id]) : '—'}</td>
                    <td className="py-2.5 text-gray-600 pl-4">{format(parseISO(g.targetDate), 'dd MMM yyyy')}</td>
                    <td className="py-2.5 text-right">
                      <button onClick={() => openEditGoal(g)} className="p-1 hover:bg-gray-100 rounded text-gray-400"><Pencil size={12} /></button>
                      <button onClick={() => ctx.deleteSavingsGoal(g.id)} className="p-1 hover:bg-red-50 rounded text-gray-400 hover:text-red-600 ml-1"><Trash2 size={12} /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Contributions Table */}
      {(showAll || tab === 'contributions') && (
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-gray-900">Contributions</h3>
              {thisMonthContribs.length > 0 && (
                <p className="text-xs text-gray-400 mt-0.5">
                  This month: {fmt(monthlySaved)} · Cumulative total: {fmt(cumulativeContribs.reduce((s, c) => s + c.amount, 0))}
                </p>
              )}
            </div>
            <button onClick={openAddContrib} className="text-xs font-medium flex items-center gap-1" style={{ color: TEAL }}>
              <Plus size={12} /> Add contribution
            </button>
          </div>
          {savingsContributions.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-gray-400 mb-3">No contributions yet. Add one to start tracking your savings.</p>
              <button onClick={openAddContrib}
                className="text-xs font-medium px-4 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50">
                Add your first contribution
              </button>
            </div>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="text-gray-400 border-b border-gray-100">
                  <th className="text-left py-2 font-medium">Account</th>
                  <th className="text-left py-2 font-medium">Goal</th>
                  <th className="text-left py-2 font-medium">Date</th>
                  <th className="text-left py-2 font-medium">Type</th>
                  <th className="text-left py-2 font-medium">Frequency</th>
                  <th className="text-right py-2 font-medium">Amount</th>
                  <th className="py-2 w-16"></th>
                </tr>
              </thead>
              <tbody>
                {thisMonthContribs.map((c, idx) => {
                  const account = savingsAccounts.find(a => a.id === c.accountId);
                  const goal = savingsGoals.find(g => g.id === c.goalId);
                  return (
                    <tr key={`${c.id}-${idx}`} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-2.5 text-gray-900 font-medium">{account?.provider || 'Unknown'}</td>
                      <td className="py-2.5 text-gray-600">{goal?.name || '—'}</td>
                      <td className="py-2.5 text-gray-600">{format(parseISO(c.occurrenceDate), 'dd MMM yyyy')}</td>
                      <td className="py-2.5">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${c.type === 'recurring' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'}`}>
                          {c.type === 'recurring' ? 'Recurring' : 'One-off'}
                        </span>
                      </td>
                      <td className="py-2.5 text-gray-600">
                        {c.type === 'recurring' ? `${c.recurrenceInterval}${c.recurrenceCount ? ` (${c.recurrenceCount}x)` : ' (ongoing)'}` : '—'}
                      </td>
                      <td className="py-2.5 text-right font-medium text-gray-900">{fmt(c.amount)}</td>
                      <td className="py-2.5 text-right">
                        <button onClick={() => openEditContrib(c)} className="p-1 hover:bg-gray-100 rounded text-gray-400"><Pencil size={12} /></button>
                        <button onClick={() => ctx.deleteSavingsContribution(c.id)} className="p-1 hover:bg-red-50 rounded text-gray-400 hover:text-red-600 ml-1"><Trash2 size={12} /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Goal Modal */}
      <Modal isOpen={goalModal} onClose={() => setGoalModal(false)} title={editingGoal ? 'Edit Goal' : 'Add Goal'}>
        <form onSubmit={handleGoalSubmit}>
          <FormField label="Goal Name"><FormInput value={goalForm.name} onChange={e => setGoalForm(f => ({ ...f, name: e.target.value }))} required /></FormField>
          <FormField label="Target Amount (£)"><FormInput type="number" min="0" step="0.01" value={goalForm.target || ''} onChange={e => setGoalForm(f => ({ ...f, target: parseFloat(e.target.value) || 0 }))} required /></FormField>
          <FormField label="Currently Saved (£)"><FormInput type="number" min="0" step="0.01" value={goalForm.saved || ''} onChange={e => setGoalForm(f => ({ ...f, saved: parseFloat(e.target.value) || 0 }))} /></FormField>
          <FormField label="Target Date"><FormInput type="date" value={goalForm.targetDate} onChange={e => setGoalForm(f => ({ ...f, targetDate: e.target.value }))} required /></FormField>
          <FormButtons onCancel={() => setGoalModal(false)} submitLabel={editingGoal ? 'Update' : 'Add Goal'} onDelete={editingGoal ? handleGoalDelete : undefined} />
        </form>
      </Modal>

      {/* Account Modal */}
      <Modal isOpen={accountModal} onClose={() => setAccountModal(false)} title={editingAccount ? 'Edit Account' : 'Add Account'}>
        <form onSubmit={handleAccountSubmit}>
          <FormField label="Provider"><FormInput value={accountForm.provider} onChange={e => setAccountForm(f => ({ ...f, provider: e.target.value }))} required /></FormField>
          <FormField label="Purpose"><FormInput value={accountForm.purpose} onChange={e => setAccountForm(f => ({ ...f, purpose: e.target.value }))} required /></FormField>
          <FormField label="Interest Rate (% AER)"><FormInput type="number" step="0.01" min="0" value={accountForm.interestRate || ''} onChange={e => setAccountForm(f => ({ ...f, interestRate: parseFloat(e.target.value) || 0 }))} /></FormField>
          <FormField label="Balance (£)"><FormInput type="number" min="0" step="0.01" value={accountForm.balance || ''} onChange={e => setAccountForm(f => ({ ...f, balance: parseFloat(e.target.value) || 0 }))} required /></FormField>
          <FormField label="Access Type">
            <FormSelect value={accountForm.access} onChange={e => setAccountForm(f => ({ ...f, access: e.target.value as any }))}>
              <option value="Easy access">Easy access</option>
              <option value="Notice (30 days)">Notice (30 days)</option>
              <option value="Locked">Locked</option>
            </FormSelect>
          </FormField>
          <FormButtons onCancel={() => setAccountModal(false)} submitLabel={editingAccount ? 'Update' : 'Add Account'} onDelete={editingAccount ? handleAccountDelete : undefined} />
        </form>
      </Modal>

      {/* Contribution Modal */}
      <Modal isOpen={contribModal} onClose={() => setContribModal(false)} title={editingContrib ? 'Edit Contribution' : 'Add Contribution'}>
        <form onSubmit={handleContribSubmit}>
          <FormField label="Savings Account">
            <FormSelect value={contribForm.accountId} onChange={e => setContribForm(f => ({ ...f, accountId: e.target.value }))}>
              {savingsAccounts.map(a => <option key={a.id} value={a.id}>{a.provider} - {a.purpose}</option>)}
            </FormSelect>
          </FormField>
          <FormField label="Goal (optional)">
            <FormSelect value={contribForm.goalId} onChange={e => setContribForm(f => ({ ...f, goalId: e.target.value }))}>
              <option value="">— No goal —</option>
              {savingsGoals.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </FormSelect>
          </FormField>
          <FormField label="Amount (£)"><FormInput type="number" min="0" step="0.01" value={contribForm.amount || ''} onChange={e => setContribForm(f => ({ ...f, amount: parseFloat(e.target.value) || 0 }))} required /></FormField>
          <FormField label="Date"><FormInput type="date" value={contribForm.date} onChange={e => setContribForm(f => ({ ...f, date: e.target.value }))} required /></FormField>
          <FormField label="Type">
            <FormSelect value={contribForm.type} onChange={e => setContribForm(f => ({ ...f, type: e.target.value as any }))}>
              <option value="one-off">One-off</option>
              <option value="recurring">Recurring</option>
            </FormSelect>
          </FormField>
          {contribForm.type === 'recurring' && (
            <>
              <FormField label="Frequency">
                <FormSelect value={contribForm.recurrenceInterval} onChange={e => setContribForm(f => ({ ...f, recurrenceInterval: e.target.value as any }))}>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                </FormSelect>
              </FormField>
              <FormField label="Number of payments (blank = ongoing)">
                <FormInput type="number" min="1" value={contribForm.recurrenceCount || ''} placeholder="Leave blank for ongoing"
                  onChange={e => setContribForm(f => ({ ...f, recurrenceCount: e.target.value ? parseInt(e.target.value) : undefined }))} />
              </FormField>
            </>
          )}
          <FormButtons onCancel={() => setContribModal(false)} submitLabel={editingContrib ? 'Update' : 'Add Contribution'} onDelete={editingContrib ? handleContribDelete : undefined} />
        </form>
      </Modal>
    </div>
  );
}
