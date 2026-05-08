import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import SummaryCard from './SummaryCard';
import Modal, { FormField, FormInput, FormSelect, FormButtons } from './Modal';
import type { PensionPlan } from '../types';
import { Landmark, TrendingUp, Target, Calendar, Plus, Pencil, Trash2, Info } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { differenceInYears, parseISO } from 'date-fns';

const fmt = (n: number) => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
const fmtDetailed = (n: number) => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const TEAL = '#1a7a5e';
const RETIREMENT_AGE = 67;
const barColors = ['#1a7a5e', '#e8802a', '#f5c542', '#7c3aed'];

// UK FCA standard pension projection growth rates (nominal, before inflation)
const GROWTH_RATES = [
  { label: 'Low (2%)', rate: 0.02, color: '#94a3b8' },
  { label: 'Medium (5%)', rate: 0.05, color: '#1a7a5e' },
  { label: 'High (8%)', rate: 0.08, color: '#3b6fd4' },
];
const DEFAULT_GROWTH_INDEX = 1; // Medium 5%

/**
 * Project a pension pot forward to retirement.
 * FV = currentValue × (1 + r_m)^months + monthlyContrib × [((1 + r_m)^months - 1) / r_m]
 */
function projectPension(currentValue: number, monthlyContrib: number, yearsToRetirement: number, annualRate: number): number {
  if (yearsToRetirement <= 0) return currentValue;
  const months = yearsToRetirement * 12;
  const monthlyRate = Math.pow(1 + annualRate, 1 / 12) - 1;
  const growthFactor = Math.pow(1 + monthlyRate, months);
  const fvLump = currentValue * growthFactor;
  const fvContribs = monthlyContrib > 0 ? monthlyContrib * ((growthFactor - 1) / monthlyRate) : 0;
  return fvLump + fvContribs;
}

export default function Pension() {
  const ctx = useApp();
  const { user } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PensionPlan | null>(null);
  const [form, setForm] = useState<Omit<PensionPlan, 'id'>>({ provider: '', type: 'Workplace Pension', currentValue: 0, monthlyContribution: 0, employerContribution: 0, projectedAt67: 0, notes: '' });
  const [selectedGrowth, setSelectedGrowth] = useState(DEFAULT_GROWTH_INDEX);

  const { pension } = ctx.state;

  // Calculate age and years to retirement from DOB
  const age = useMemo(() => {
    if (!user?.dob) return null;
    return differenceInYears(new Date(), parseISO(user.dob));
  }, [user?.dob]);

  const yearsToRetirement = age !== null ? Math.max(0, RETIREMENT_AGE - age) : null;

  const growthRate = GROWTH_RATES[selectedGrowth].rate;

  // Calculate projected values for each pension
  const pensionWithProjections = useMemo(() => {
    return pension.map(p => {
      const monthlyTotal = p.monthlyContribution + p.employerContribution;
      // Calculate projections at all three growth rates
      const projections = GROWTH_RATES.map(g =>
        yearsToRetirement !== null
          ? projectPension(p.currentValue, monthlyTotal, yearsToRetirement, g.rate)
          : null
      );
      // Selected growth rate projection
      const autoProjected = yearsToRetirement !== null
        ? projectPension(p.currentValue, monthlyTotal, yearsToRetirement, growthRate)
        : null;
      return { ...p, autoProjected, projections };
    });
  }, [pension, yearsToRetirement, growthRate]);

  const totalCurrent = pension.reduce((s, p) => s + p.currentValue, 0);
  const monthlyContribs = pension.reduce((s, p) => s + p.monthlyContribution + p.employerContribution, 0);

  // Use auto-calculated projections when DOB is available, otherwise fall back to manual entries
  const totalProjected = useMemo(() => {
    if (yearsToRetirement !== null) {
      return pensionWithProjections.reduce((s, p) => s + (p.autoProjected || 0), 0);
    }
    return pension.reduce((s, p) => s + p.projectedAt67, 0);
  }, [pensionWithProjections, yearsToRetirement, pension]);

  const projectedAnnual = Math.round(totalProjected * 0.044);

  // Chart data showing all three growth scenarios
  const chartData = useMemo(() => {
    if (yearsToRetirement !== null) {
      return pensionWithProjections.map(p => ({
        name: p.provider,
        current: p.currentValue,
        low: p.projections[0] || 0,
        medium: p.projections[1] || 0,
        high: p.projections[2] || 0,
      }));
    }
    return pension.map(p => ({
      name: p.provider,
      current: p.currentValue,
      projected: p.projectedAt67,
    }));
  }, [pensionWithProjections, yearsToRetirement, pension]);

  const openAdd = () => { setEditing(null); setForm({ provider: '', type: 'Workplace Pension', currentValue: 0, monthlyContribution: 0, employerContribution: 0, projectedAt67: 0, notes: '' }); setModalOpen(true); };
  const openEdit = (p: PensionPlan) => { setEditing(p); setForm(p); setModalOpen(true); };
  const handleSubmit = (ev: React.FormEvent) => { ev.preventDefault(); editing ? ctx.updatePension({ ...form, id: editing.id }) : ctx.addPension(form); setModalOpen(false); };
  const handleDelete = () => { if (editing) { ctx.deletePension(editing.id); setModalOpen(false); } };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {yearsToRetirement !== null && (
            <div className="flex items-center gap-1 bg-white rounded-lg border border-gray-200 p-1">
              {GROWTH_RATES.map((g, i) => (
                <button
                  key={g.label}
                  onClick={() => setSelectedGrowth(i)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    selectedGrowth === i
                      ? 'text-white shadow-sm'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                  }`}
                  style={selectedGrowth === i ? { background: g.color } : undefined}
                >
                  {g.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2 text-white text-sm rounded-lg font-medium" style={{ background: '#1a7a5e' }}>
          <Plus size={16} /> Add pension
        </button>
      </div>

      <div className="flex gap-4 flex-wrap">
        <SummaryCard icon={<Landmark size={20} />} title="Total Pension Value" value={fmt(totalCurrent)}
          iconBg="#eef6f3" iconColor={TEAL} />
        <SummaryCard icon={<Target size={20} />} title={`Projected at ${RETIREMENT_AGE}`} value={fmt(totalProjected)}
          subtitle={yearsToRetirement !== null ? `${yearsToRetirement} yrs to go · ${GROWTH_RATES[selectedGrowth].label} growth` : 'Set DOB in Settings'}
          iconBg="#e8f0fe" iconColor="#3b6fd4" />
        <SummaryCard icon={<TrendingUp size={20} />} title="Projected Annual Income" value={fmt(projectedAnnual)}
          subtitle="at 4.4% drawdown"
          iconBg="#fef3e8" iconColor="#e8802a" />
        <SummaryCard icon={<Calendar size={20} />} title="Monthly Contributions" value={fmtDetailed(monthlyContribs)}
          subtitle={age !== null ? `Age ${age} · Employee + Employer` : 'Employee + Employer'}
          iconBg="#f3eef6" iconColor="#7c3aed" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">
            {yearsToRetirement !== null ? 'Pension Pots - Growth Scenarios' : 'Pension Pots - Current vs Projected'}
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical">
                <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={v => v >= 1000000 ? `£${(v / 1000000).toFixed(1)}m` : `£${(v / 1000).toFixed(0)}k`} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={120} />
                <Tooltip formatter={(v) => fmt(Number(v))} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="current" fill="#1a7a5e" name="Current" radius={[0, 4, 4, 0]} barSize={10} />
                {yearsToRetirement !== null ? (
                  <>
                    <Bar dataKey="low" fill="#94a3b8" name="Low (2%)" radius={[0, 4, 4, 0]} barSize={10} />
                    <Bar dataKey="medium" fill="#2dd4a8" name="Medium (5%)" radius={[0, 4, 4, 0]} barSize={10} />
                    <Bar dataKey="high" fill="#3b6fd4" name="High (8%)" radius={[0, 4, 4, 0]} barSize={10} />
                  </>
                ) : (
                  <Bar dataKey="projected" fill="#a8e6cf" name="Projected at 67" radius={[0, 4, 4, 0]} barSize={10} />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Retirement Readiness</h3>
          {(() => {
            const targetIncome = 25000;
            const score = totalProjected === 0 ? 0 : Math.min(100, Math.round((projectedAnnual / targetIncome) * 100));
            const dashLength = Math.round((score / 100) * 264);
            const label = score >= 70 ? 'On track' : score >= 40 ? 'Needs attention' : score > 0 ? 'At risk' : 'No data';
            const labelColor = score >= 70 ? 'text-green-600' : score >= 40 ? 'text-amber-600' : score > 0 ? 'text-red-500' : 'text-gray-400';
            const strokeColor = score >= 70 ? '#2dd4a8' : score >= 40 ? '#f59e0b' : score > 0 ? '#ef4444' : '#e5e7eb';
            return (
              <div className="flex flex-col items-center py-4">
                <div className="relative w-40 h-40">
                  <svg className="w-full h-full" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="#e5e7eb" strokeWidth="8" />
                    <circle cx="50" cy="50" r="42" fill="none" stroke={strokeColor} strokeWidth="8"
                      strokeDasharray={`${dashLength} 264`} strokeLinecap="round" transform="rotate(-90 50 50)" />
                    <text x="50" y="46" textAnchor="middle" fontSize="24" fontWeight="bold" fill="#111827">{score}</text>
                    <text x="50" y="60" textAnchor="middle" fontSize="10" fill="#9ca3af">/100</text>
                  </svg>
                </div>
                <p className={`text-sm font-semibold mt-3 ${labelColor}`}>{label}</p>
                <p className="text-xs text-gray-500 text-center mt-1">
                  {age !== null
                    ? `Age ${age}, ${yearsToRetirement} years to retirement at ${RETIREMENT_AGE}. Projected ${fmt(projectedAnnual)}/year income at ${GROWTH_RATES[selectedGrowth].label} growth.`
                    : totalProjected > 0
                    ? `Projected ${fmt(projectedAnnual)}/year income at ${RETIREMENT_AGE}. Set your DOB in Settings for auto-calculated projections.`
                    : 'Add pension plans to see your retirement readiness score.'}
                </p>
                <button onClick={() => ctx.setActivePage('retirement')} className="mt-3 text-xs font-medium" style={{ color: TEAL }}>
                  Open Retirement Simulator →
                </button>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Growth breakdown card - only when DOB is set */}
      {yearsToRetirement !== null && pension.length > 0 && (
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-4">
            <h3 className="text-sm font-semibold text-gray-900">Projection Breakdown</h3>
            <div className="group relative">
              <Info size={14} className="text-gray-400 cursor-help" />
              <div className="hidden group-hover:block absolute left-6 top-0 z-10 w-72 p-3 bg-gray-900 text-white text-xs rounded-lg shadow-lg">
                <p className="font-medium mb-1">How projections are calculated</p>
                <p>Using compound growth on your current pot value plus future value of monthly contributions (employee + employer) over {yearsToRetirement} years.</p>
                <p className="mt-1">Growth rates are based on FCA standard projection rates: Low (2%), Medium (5%), High (8%) — nominal, before inflation.</p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {GROWTH_RATES.map((g, gi) => {
              const total = pensionWithProjections.reduce((s, p) => s + (p.projections[gi] || 0), 0);
              const annualIncome = Math.round(total * 0.044);
              const monthlyIncome = Math.round(annualIncome / 12);
              return (
                <div key={g.label} className={`rounded-xl p-4 border ${selectedGrowth === gi ? 'border-2' : 'border-gray-100'}`}
                  style={selectedGrowth === gi ? { borderColor: g.color, background: `${g.color}08` } : undefined}>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: g.color }} />
                    <span className="text-xs font-semibold text-gray-700">{g.label}</span>
                  </div>
                  <p className="text-lg font-bold text-gray-900">{fmt(total)}</p>
                  <p className="text-[10px] text-gray-500 mt-0.5">Total pot at {RETIREMENT_AGE}</p>
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <p className="text-sm font-semibold text-gray-800">{fmt(annualIncome)}<span className="text-xs font-normal text-gray-500">/year</span></p>
                    <p className="text-xs text-gray-500">{fmt(monthlyIncome)}/month at 4.4% drawdown</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">Pension Plans</h3>
        <table className="w-full text-xs">
          <thead>
            <tr className="text-gray-400 border-b border-gray-100">
              <th className="text-left py-2 font-medium">Provider</th>
              <th className="text-left py-2 font-medium">Type</th>
              <th className="text-right py-2 font-medium">Current Value</th>
              <th className="text-right py-2 font-medium">Monthly (You)</th>
              <th className="text-right py-2 font-medium">Monthly (Employer)</th>
              <th className="text-right py-2 font-medium">Projected at {RETIREMENT_AGE}</th>
              <th className="text-left py-2 font-medium">Notes</th>
              <th className="py-2 w-16"></th>
            </tr>
          </thead>
          <tbody>
            {pensionWithProjections.map((p, i) => {
              const displayProjected = p.autoProjected !== null ? p.autoProjected : p.projectedAt67;
              return (
                <tr key={p.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: barColors[i % barColors.length] }} />
                      <span className="text-gray-900 font-medium">{p.provider}</span>
                    </div>
                  </td>
                  <td className="py-3 text-gray-600">{p.type}</td>
                  <td className="py-3 text-right font-medium text-gray-900">{fmt(p.currentValue)}</td>
                  <td className="py-3 text-right text-gray-600">{p.monthlyContribution > 0 ? fmtDetailed(p.monthlyContribution) : '—'}</td>
                  <td className="py-3 text-right text-gray-600">{p.employerContribution > 0 ? fmtDetailed(p.employerContribution) : '—'}</td>
                  <td className="py-3 text-right font-medium text-blue-600">
                    {fmt(displayProjected)}
                    {p.autoProjected !== null && (
                      <span className="text-[9px] text-gray-400 block">auto · {GROWTH_RATES[selectedGrowth].label}</span>
                    )}
                  </td>
                  <td className="py-3 text-gray-500 max-w-[150px] truncate">{p.notes}</td>
                  <td className="py-3 text-right">
                    <button onClick={() => openEdit(p)} className="p-1 hover:bg-gray-100 rounded text-gray-400"><Pencil size={12} /></button>
                    <button onClick={() => ctx.deletePension(p.id)} className="p-1 hover:bg-red-50 rounded text-gray-400 hover:text-red-600 ml-1"><Trash2 size={12} /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Pension' : 'Add Pension'}>
        <form onSubmit={handleSubmit}>
          <FormField label="Provider"><FormInput value={form.provider} onChange={e => setForm(f => ({ ...f, provider: e.target.value }))} required /></FormField>
          <FormField label="Type">
            <FormSelect value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
              {['Workplace Pension', 'Previous Employer', 'SIPP', 'State', 'Other'].map(t => <option key={t}>{t}</option>)}
            </FormSelect>
          </FormField>
          <FormField label="Current Value (£)"><FormInput type="number" min="0" step="0.01" value={form.currentValue || ''} onChange={e => setForm(f => ({ ...f, currentValue: parseFloat(e.target.value) || 0 }))} required /></FormField>
          <FormField label="Your Monthly Contribution (£)"><FormInput type="number" min="0" step="0.01" value={form.monthlyContribution || ''} onChange={e => setForm(f => ({ ...f, monthlyContribution: parseFloat(e.target.value) || 0 }))} /></FormField>
          <FormField label="Employer Monthly Contribution (£)"><FormInput type="number" min="0" step="0.01" value={form.employerContribution || ''} onChange={e => setForm(f => ({ ...f, employerContribution: parseFloat(e.target.value) || 0 }))} /></FormField>
          {!user?.dob && (
            <FormField label="Projected Value at 67 (£)"><FormInput type="number" min="0" step="0.01" value={form.projectedAt67 || ''} onChange={e => setForm(f => ({ ...f, projectedAt67: parseFloat(e.target.value) || 0 }))} /></FormField>
          )}
          {user?.dob && (
            <div className="mb-3 p-3 rounded-lg bg-blue-50 border border-blue-100 text-blue-700 text-xs flex items-center gap-2">
              <Info size={14} />
              Projection auto-calculated from your DOB (age {age}), {yearsToRetirement} years to {RETIREMENT_AGE}, at selected growth rate.
            </div>
          )}
          <FormField label="Notes"><FormInput value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></FormField>
          <FormButtons onCancel={() => setModalOpen(false)} submitLabel={editing ? 'Update' : 'Add'} onDelete={editing ? handleDelete : undefined} />
        </form>
      </Modal>
    </div>
  );
}
