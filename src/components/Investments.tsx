import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import SummaryCard from './SummaryCard';
import Modal, { FormField, FormInput, FormSelect, FormButtons } from './Modal';
import type { Investment } from '../types';
import { TrendingUp, BarChart3, PieChart as PieIcon, Plus, Pencil, Trash2 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { format, parseISO } from 'date-fns';

const fmt = (n: number) => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const typeColors: Record<string, string> = { Equities: '#1a7a5e', Bonds: '#e8802a', Property: '#f5c542', Cash: '#6b7280', Commodities: '#7c3aed' };

export default function Investments() {
  const ctx = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Investment | null>(null);
  const [form, setForm] = useState<Omit<Investment, 'id'>>({ name: '', type: 'Equities', value: 0, purchaseValue: 0, purchaseDate: '', notes: '' });

  const { investments } = ctx.state;
  const totalValue = ctx.totalInvestments;
  const totalCost = investments.reduce((s, i) => s + i.purchaseValue, 0);
  const totalGain = totalValue - totalCost;
  const totalGainPct = totalCost > 0 ? ((totalGain / totalCost) * 100).toFixed(2) : '0';

  const byType = useMemo(() => {
    const map: Record<string, { value: number; cost: number }> = {};
    investments.forEach(i => {
      if (!map[i.type]) map[i.type] = { value: 0, cost: 0 };
      map[i.type].value += i.value;
      map[i.type].cost += i.purchaseValue;
    });
    return Object.entries(map).map(([type, d]) => ({
      type, value: d.value, cost: d.cost,
      gain: d.value - d.cost,
      pct: totalValue > 0 ? Math.round((d.value / totalValue) * 100) : 0,
    }));
  }, [investments, totalValue]);

  const openAdd = () => { setEditing(null); setForm({ name: '', type: 'Equities', value: 0, purchaseValue: 0, purchaseDate: '', notes: '' }); setModalOpen(true); };
  const openEdit = (i: Investment) => { setEditing(i); setForm(i); setModalOpen(true); };
  const handleSubmit = (ev: React.FormEvent) => { ev.preventDefault(); editing ? ctx.updateInvestment({ ...form, id: editing.id }) : ctx.addInvestment(form); setModalOpen(false); };
  const handleDelete = () => { if (editing) { ctx.deleteInvestment(editing.id); setModalOpen(false); } };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div />
        <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2 text-white text-sm rounded-lg font-medium" style={{ background: '#1a7a5e' }}>
          <Plus size={16} /> Add investment
        </button>
      </div>

      <div className="flex gap-4 flex-wrap">
        <SummaryCard icon={<BarChart3 size={20} />} title="Total Value" value={fmt(totalValue)} />
        <SummaryCard icon={<TrendingUp size={20} />} title="Total Gain/Loss" value={fmt(totalGain)}
          change={{ value: `${totalGainPct}% all time`, positive: totalGain >= 0 }} />
        <SummaryCard icon={<PieIcon size={20} />} title="Total Cost Basis" value={fmt(totalCost)} />
        <SummaryCard icon={<TrendingUp size={20} />} title="Holdings" value={`${investments.length}`}
          subtitle={`${byType.length} asset types`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Performance Summary */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Portfolio Performance</h3>
          {totalValue > 0 ? (
            <div className="space-y-4">
              <div className="flex justify-between items-end">
                <div>
                  <p className="text-xs text-gray-500">Total Value</p>
                  <p className="text-2xl font-bold text-gray-900">{fmt(totalValue)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Cost Basis</p>
                  <p className="text-lg font-semibold text-gray-600">{fmt(totalCost)}</p>
                </div>
              </div>
              <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${Math.min(100, totalCost > 0 ? (totalValue / (totalCost * 1.5)) * 100 : 0)}%`, background: totalGain >= 0 ? '#1a7a5e' : '#ef4444' }} />
              </div>
              <div className={`text-sm font-medium ${totalGain >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                {totalGain >= 0 ? '+' : ''}{fmt(totalGain)} ({totalGainPct}%)
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-100">
                {byType.map(d => (
                  <div key={d.type} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: typeColors[d.type] || '#6b7280' }} />
                      {d.type}
                    </span>
                    <span className={`font-medium ${d.gain >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                      {d.gain >= 0 ? '+' : ''}{fmt(d.gain)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-56 flex items-center justify-center text-xs text-gray-400">Add investments to see performance</div>
          )}
        </div>

        {/* Asset Allocation */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Asset Allocation</h3>
          <div className="flex items-center gap-6">
            <div className="w-44 h-44">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={byType} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" paddingAngle={2}>
                    {byType.map(d => <Cell key={d.type} fill={typeColors[d.type] || '#6b7280'} />)}
                  </Pie>
                  <Tooltip formatter={(v) => fmt(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-3">
              {byType.map(d => (
                <div key={d.type} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: typeColors[d.type] || '#6b7280' }} />
                    <span className="text-gray-700 font-medium">{d.type}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-gray-500">{d.pct}%</span>
                    <span className="font-medium text-gray-900 ml-2">{fmt(d.value)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Holdings Table */}
      <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">Holdings</h3>
        <table className="w-full text-xs">
          <thead>
            <tr className="text-gray-400 border-b border-gray-100">
              <th className="text-left py-2 font-medium">Name</th>
              <th className="text-left py-2 font-medium">Type</th>
              <th className="text-right py-2 font-medium">Value</th>
              <th className="text-right py-2 font-medium">Cost</th>
              <th className="text-right py-2 font-medium">Gain/Loss</th>
              <th className="text-left py-2 font-medium">Purchase Date</th>
              <th className="py-2 w-16"></th>
            </tr>
          </thead>
          <tbody>
            {investments.sort((a, b) => b.value - a.value).map(inv => {
              const gain = inv.value - inv.purchaseValue;
              const gainPct = inv.purchaseValue > 0 ? ((gain / inv.purchaseValue) * 100).toFixed(1) : '0';
              return (
                <tr key={inv.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-2.5 text-gray-900 font-medium">{inv.name}</td>
                  <td className="py-2.5"><span className="text-[10px] px-1.5 py-0.5 rounded" style={{ backgroundColor: `${typeColors[inv.type]}15`, color: typeColors[inv.type] }}>{inv.type}</span></td>
                  <td className="py-2.5 text-right font-medium text-gray-900">{fmt(inv.value)}</td>
                  <td className="py-2.5 text-right text-gray-600">{fmt(inv.purchaseValue)}</td>
                  <td className={`py-2.5 text-right font-medium ${gain >= 0 ? 'text-green-600' : 'text-red-500'}`}>{gain >= 0 ? '+' : ''}{fmt(gain)} ({gainPct}%)</td>
                  <td className="py-2.5 text-gray-600">{format(parseISO(inv.purchaseDate), 'dd MMM yyyy')}</td>
                  <td className="py-2.5 text-right">
                    <button onClick={() => openEdit(inv)} className="p-1 hover:bg-gray-100 rounded text-gray-400"><Pencil size={12} /></button>
                    <button onClick={() => ctx.deleteInvestment(inv.id)} className="p-1 hover:bg-red-50 rounded text-gray-400 hover:text-red-600 ml-1"><Trash2 size={12} /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Investment' : 'Add Investment'}>
        <form onSubmit={handleSubmit}>
          <FormField label="Name"><FormInput value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required /></FormField>
          <FormField label="Type">
            <FormSelect value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as any }))}>
              {['Equities', 'Bonds', 'Property', 'Cash', 'Commodities'].map(t => <option key={t}>{t}</option>)}
            </FormSelect>
          </FormField>
          <FormField label="Current Value (£)"><FormInput type="number" min="0" step="0.01" value={form.value || ''} onChange={e => setForm(f => ({ ...f, value: parseFloat(e.target.value) || 0 }))} required /></FormField>
          <FormField label="Purchase Value (£)"><FormInput type="number" min="0" step="0.01" value={form.purchaseValue || ''} onChange={e => setForm(f => ({ ...f, purchaseValue: parseFloat(e.target.value) || 0 }))} required /></FormField>
          <FormField label="Purchase Date"><FormInput type="date" value={form.purchaseDate} onChange={e => setForm(f => ({ ...f, purchaseDate: e.target.value }))} required /></FormField>
          <FormField label="Notes"><FormInput value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></FormField>
          <FormButtons onCancel={() => setModalOpen(false)} submitLabel={editing ? 'Update' : 'Add'} onDelete={editing ? handleDelete : undefined} />
        </form>
      </Modal>
    </div>
  );
}
