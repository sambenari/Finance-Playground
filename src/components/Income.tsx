import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import SummaryCard from './SummaryCard';
import Modal, { FormField, FormInput, FormSelect, FormButtons } from './Modal';
import type { Income as IncomeType } from '../types';
import { Banknote, TrendingUp, RefreshCw, Zap, Plus, Pencil, Trash2 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { format, parseISO } from 'date-fns';

const fmt = (n: number) => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const sourceColors = ['#1a7a5e', '#e8802a', '#f5c542', '#7c3aed', '#ef4444', '#ec4899', '#06b6d4'];

type Tab = 'all' | 'recurring' | 'one-off';

export default function Income() {
  const ctx = useApp();
  const [tab, setTab] = useState<Tab>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<IncomeType | null>(null);
  const [form, setForm] = useState<Omit<IncomeType, 'id'>>({ source: '', amount: 0, date: '', type: 'recurring', recurrenceInterval: 'monthly', notes: '' });

  const selectedMonth = ctx.state.selectedDate;
  const allIncome = ctx.state.income;

  const monthIncome = useMemo(() =>
    allIncome.filter(i => i.date.startsWith(selectedMonth) || i.type === 'recurring'),
    [allIncome, selectedMonth]
  );

  const filtered = useMemo(() => {
    if (tab === 'recurring') return monthIncome.filter(i => i.type === 'recurring');
    if (tab === 'one-off') return monthIncome.filter(i => i.type === 'one-off');
    return monthIncome;
  }, [monthIncome, tab]);

  const totalIncome = monthIncome.reduce((s, i) => s + i.amount, 0);
  const recurringIncome = monthIncome.filter(i => i.type === 'recurring').reduce((s, i) => s + i.amount, 0);
  const oneOffIncome = monthIncome.filter(i => i.type === 'one-off').reduce((s, i) => s + i.amount, 0);

  // Breakdown by source
  const breakdown = useMemo(() => {
    const map: Record<string, number> = {};
    monthIncome.forEach(i => { map[i.source] = (map[i.source] || 0) + i.amount; });
    return Object.entries(map).map(([name, value]) => ({
      name, value, pct: totalIncome > 0 ? Math.round((value / totalIncome) * 100) : 0,
    })).sort((a, b) => b.value - a.value);
  }, [monthIncome, totalIncome]);


  const openAdd = () => { setEditing(null); setForm({ source: '', amount: 0, date: `${selectedMonth}-01`, type: 'recurring', recurrenceInterval: 'monthly', notes: '' }); setModalOpen(true); };
  const openEdit = (i: IncomeType) => { setEditing(i); setForm(i); setModalOpen(true); };
  const handleSubmit = (ev: React.FormEvent) => { ev.preventDefault(); editing ? ctx.updateIncome({ ...form, id: editing.id } as IncomeType) : ctx.addIncome(form); setModalOpen(false); };
  const handleDelete = () => { if (editing) { ctx.deleteIncome(editing.id); setModalOpen(false); } };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {(['all', 'recurring', 'one-off'] as Tab[]).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-1.5 text-sm rounded-md transition-colors capitalize ${tab === t ? 'bg-white text-gray-900 shadow-sm font-medium' : 'text-gray-500 hover:text-gray-700'}`}>
              {t === 'one-off' ? 'One-off' : t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2 text-white text-sm rounded-lg font-medium" style={{ background: '#1a7a5e' }}>
          <Plus size={16} /> Add income
        </button>
      </div>

      <div className="flex gap-4 flex-wrap">
        <SummaryCard icon={<Banknote size={20} />} title="Total Income" value={fmt(totalIncome)} />
        <SummaryCard icon={<RefreshCw size={20} />} title="Recurring Income" value={fmt(recurringIncome)} />
        <SummaryCard icon={<Zap size={20} />} title="One-off Income" value={fmt(oneOffIncome)} />
        <SummaryCard icon={<TrendingUp size={20} />} title="Net Income" value={fmt(totalIncome - ctx.monthlyExpenses)}
          subtitle={`${ctx.savingsRate}% savings rate`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Breakdown */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Income Sources</h3>
          <div className="flex items-center gap-4">
            <div className="w-36 h-36 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={breakdown} cx="50%" cy="50%" innerRadius={30} outerRadius={55} dataKey="value" paddingAngle={2}>
                    {breakdown.map((_, i) => <Cell key={i} fill={sourceColors[i % sourceColors.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => fmt(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-sm font-bold text-gray-900">{fmt(totalIncome)}</span>
              </div>
            </div>
            <div className="flex-1 space-y-2">
              {breakdown.map((d, i) => (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: sourceColors[i % sourceColors.length] }} />
                    <span className="text-gray-600">{d.name}</span>
                  </div>
                  <span className="font-medium text-gray-900">{fmt(d.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Income Summary */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Income Summary</h3>
          {totalIncome > 0 ? (
            <div className="space-y-4">
              <div className="flex justify-between items-end">
                <div>
                  <p className="text-xs text-gray-500">Total</p>
                  <p className="text-2xl font-bold text-gray-900">{fmt(totalIncome)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Net after expenses</p>
                  <p className={`text-lg font-semibold ${totalIncome - ctx.monthlyExpenses >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                    {fmt(totalIncome - ctx.monthlyExpenses)}
                  </p>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-600">Recurring</span>
                  <span className="font-medium text-gray-900">{fmt(recurringIncome)} ({totalIncome > 0 ? Math.round((recurringIncome / totalIncome) * 100) : 0}%)</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full">
                  <div className="h-2 rounded-full" style={{ width: `${totalIncome > 0 ? (recurringIncome / totalIncome) * 100 : 0}%`, background: '#1a7a5e' }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-600">One-off</span>
                  <span className="font-medium text-gray-900">{fmt(oneOffIncome)} ({totalIncome > 0 ? Math.round((oneOffIncome / totalIncome) * 100) : 0}%)</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full">
                  <div className="h-2 rounded-full" style={{ width: `${totalIncome > 0 ? (oneOffIncome / totalIncome) * 100 : 0}%`, background: '#e8802a' }} />
                </div>
              </div>
            </div>
          ) : (
            <div className="h-52 flex items-center justify-center text-xs text-gray-400">Add income to see summary</div>
          )}
        </div>
      </div>

      {/* Income Table */}
      <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">All Income</h3>
        <table className="w-full text-xs">
          <thead>
            <tr className="text-gray-400 border-b border-gray-100">
              <th className="text-left py-2 font-medium">Source</th>
              <th className="text-left py-2 font-medium">Date</th>
              <th className="text-left py-2 font-medium">Type</th>
              <th className="text-left py-2 font-medium">Recurrence</th>
              <th className="text-right py-2 font-medium">Amount</th>
              <th className="text-left py-2 font-medium">Notes</th>
              <th className="py-2 w-16"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.sort((a, b) => b.amount - a.amount).map(i => (
              <tr key={i.id} className="border-b border-gray-50 hover:bg-gray-50">
                <td className="py-2.5 text-gray-900 font-medium">{i.source}</td>
                <td className="py-2.5 text-gray-600">{format(parseISO(i.date), 'dd MMM yyyy')}</td>
                <td className="py-2.5">
                  <span className={`text-[10px] px-1.5 py-0.5 rounded ${i.type === 'recurring' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'}`}>
                    {i.type === 'recurring' ? 'Recurring' : 'One-off'}
                  </span>
                </td>
                <td className="py-2.5 text-gray-500">
                  {i.type === 'recurring' ? `${i.recurrenceInterval}${i.recurrenceCount ? ` (${i.recurrenceCount}x)` : ' (ongoing)'}` : '—'}
                </td>
                <td className="py-2.5 text-right font-medium text-gray-900">{fmt(i.amount)}</td>
                <td className="py-2.5 text-gray-500 max-w-[150px] truncate">{i.notes || '—'}</td>
                <td className="py-2.5 text-right">
                  <button onClick={() => openEdit(i)} className="p-1 hover:bg-gray-100 rounded text-gray-400"><Pencil size={12} /></button>
                  <button onClick={() => ctx.deleteIncome(i.id)} className="p-1 hover:bg-red-50 rounded text-gray-400 hover:text-red-600 ml-1"><Trash2 size={12} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Income' : 'Add Income'}>
        <form onSubmit={handleSubmit}>
          <FormField label="Source"><FormInput value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))} required /></FormField>
          <FormField label="Amount (£)"><FormInput type="number" step="0.01" min="0" value={form.amount || ''} onChange={e => setForm(f => ({ ...f, amount: parseFloat(e.target.value) || 0 }))} required /></FormField>
          <FormField label="Date"><FormInput type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required /></FormField>
          <FormField label="Type">
            <FormSelect value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as any }))}>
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
          <FormField label="Notes"><FormInput value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></FormField>
          <FormButtons onCancel={() => setModalOpen(false)} submitLabel={editing ? 'Update' : 'Add Income'} onDelete={editing ? handleDelete : undefined} />
        </form>
      </Modal>
    </div>
  );
}
