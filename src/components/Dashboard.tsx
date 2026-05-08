
import { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import SummaryCard from './SummaryCard';
import { Wallet, TrendingUp, CreditCard, PiggyBank, Banknote, ArrowRight } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { format, parseISO } from 'date-fns';

const fmt = (n: number) => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

const TEAL = '#1a7a5e';
const ORANGE = '#e8802a';
const NAVY = '#1a2332';

export default function Dashboard() {
  const ctx = useApp();
  const { state } = ctx;

  // Asset allocation from real data
  const investmentsByType = state.investments.reduce((acc, inv) => {
    acc[inv.type] = (acc[inv.type] || 0) + inv.value;
    return acc;
  }, {} as Record<string, number>);

  const allocationData = Object.entries(investmentsByType).map(([name, value]) => ({
    name,
    value: Math.round(value),
    pct: ctx.totalInvestments > 0 ? Math.round((value / ctx.totalInvestments) * 100) : 0,
  }));

  const allocationColors = [TEAL, '#e8802a', '#f5c542', '#6b7280', '#7c3aed'];

  // Pension forecast from real data
  const pensionProjected = state.pension.reduce((s, p) => s + p.projectedAt67, 0);
  const pensionAnnualIncome = Math.round(pensionProjected * 0.044);

  // Upcoming one-off expenses (future dates)
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = state.expenses
    .filter(e => e.type === 'one-off' && e.date > today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);

  // Recurring expenses
  const recurringList = state.expenses
    .filter(e => e.type === 'recurring')
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 4);

  const recurringTotal = recurringList.reduce((s, e) => s + e.amount, 0);

  // Cash balance
  const cashBalance = state.savingsAccounts
    .filter(a => a.access === 'Easy access')
    .reduce((s, a) => s + a.balance, 0);

  const cashMonths = ctx.monthlyExpenses > 0 ? (cashBalance / ctx.monthlyExpenses).toFixed(1) : '—';

  // Investment performance from real data
  const totalCost = state.investments.reduce((s, i) => s + i.purchaseValue, 0);
  const investmentGain = ctx.totalInvestments - totalCost;
  const investmentGainPct = totalCost > 0 ? ((investmentGain / totalCost) * 100).toFixed(2) : '0';

  // Build investment chart from real data (show current value as single point if no history)
  const investmentChartData = useMemo(() => {
    if (ctx.totalInvestments === 0) return [];
    // Show cost basis vs current as simple two-point chart
    return [
      { label: 'Cost', value: totalCost },
      { label: 'Current', value: ctx.totalInvestments },
    ];
  }, [totalCost, ctx.totalInvestments]);

  // Cashflow data from real data for current month
  const cashflowData = useMemo(() => {
    if (ctx.monthlyIncome === 0 && ctx.monthlyExpenses === 0) return [];
    const savings = ctx.monthlyIncome - ctx.monthlyExpenses;
    return [{ label: state.selectedDate, income: ctx.monthlyIncome, expenses: ctx.monthlyExpenses, savings: Math.max(0, savings) }];
  }, [ctx.monthlyIncome, ctx.monthlyExpenses, state.selectedDate]);

  // Retirement readiness score (computed from pension data)
  const retirementScore = useMemo(() => {
    if (pensionAnnualIncome === 0) return 0;
    if (pensionAnnualIncome >= 30000) return 90;
    if (pensionAnnualIncome >= 20000) return 78;
    if (pensionAnnualIncome >= 15000) return 55;
    return 30;
  }, [pensionAnnualIncome]);

  const retirementLabel = retirementScore >= 70 ? 'On track' : retirementScore >= 40 ? 'Needs attention' : retirementScore > 0 ? 'At risk' : 'No data';
  const retirementColor = retirementScore >= 70 ? TEAL : retirementScore >= 40 ? ORANGE : retirementScore > 0 ? '#ef4444' : '#9ca3af';

  return (
    <div className="space-y-6">
      {/* Summary Row */}
      <div className="flex gap-4 flex-wrap">
        <SummaryCard icon={<Wallet size={20} />} title="Net Worth" value={fmt(ctx.netWorth)}
          iconBg="#eef6f3" iconColor={TEAL} />
        <SummaryCard icon={<Banknote size={20} />} title="Monthly Income" value={fmt(ctx.monthlyIncome)}
          iconBg="#fef3e8" iconColor={ORANGE} />
        <SummaryCard icon={<CreditCard size={20} />} title="Monthly Expenses" value={fmt(ctx.monthlyExpenses)}
          iconBg="#fde8e8" iconColor="#d44040" />
        <SummaryCard icon={<PiggyBank size={20} />} title="Total Savings" value={fmt(ctx.totalSavings)}
          iconBg="#e8f0fe" iconColor="#3b6fd4" />
        <SummaryCard icon={<TrendingUp size={20} />} title="Savings Rate" value={`${ctx.savingsRate}%`}
          iconBg="#f3eef6" iconColor="#7c3aed" />
        <SummaryCard icon={<Banknote size={20} />} title="Cash Balance" value={fmt(Math.round(cashBalance))}
          subtitle={`${cashMonths} months of expenses`}
          iconBg="#fef9e8" iconColor="#b8860b" />
      </div>

      {/* Middle Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Investments Performance */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100/80">
          <h3 className="text-sm font-semibold text-gray-900 mb-1">Investments Performance</h3>
          <div className="mt-2">
            <p className="text-xs text-gray-500">Total Value</p>
            <p className="text-2xl font-bold text-gray-900">{fmt(ctx.totalInvestments)}</p>
            {totalCost > 0 && (
              <div className={`flex items-center gap-1 text-xs mt-1 font-medium ${investmentGain >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                <TrendingUp size={12} />
                <span>{investmentGain >= 0 ? '+' : ''}£{Math.abs(investmentGain).toLocaleString()} ({investmentGainPct}%)</span>
              </div>
            )}
          </div>
          {investmentChartData.length > 0 && (
            <div className="mt-4 h-32">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={investmentChartData}>
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                  <YAxis hide />
                  <Tooltip formatter={(v) => fmt(Number(v))} />
                  <Line type="monotone" dataKey="value" stroke={TEAL} strokeWidth={2} dot />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
          {investmentChartData.length === 0 && (
            <div className="mt-4 h-32 flex items-center justify-center text-xs text-gray-400">No investment data yet</div>
          )}
        </div>

        {/* Pension Forecast */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100/80">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: '#fef3e8' }}>
              <span className="text-base">🏦</span>
            </div>
            <h3 className="text-sm font-semibold text-gray-900">Pension Forecast</h3>
          </div>
          <p className="text-xs text-gray-500">Projected annual income (at 67)</p>
          <p className="text-2xl font-bold text-gray-900">{fmt(pensionAnnualIncome)}</p>
          <p className="text-xs text-gray-400 mt-1">Today's money</p>
          <div className="mt-6 flex justify-between items-center">
            <span className="text-xs text-gray-500">Pension pot at 67</span>
            <span className="text-sm font-semibold text-gray-900">{fmt(pensionProjected)}</span>
          </div>
          {state.pension.length === 0 && (
            <p className="text-xs text-gray-400 mt-4 text-center">Add pension plans to see forecasts</p>
          )}
        </div>

        {/* Retirement Readiness */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100/80">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Retirement Readiness</h3>
          <div className="flex flex-col items-center">
            <div className="relative w-32 h-32">
              <svg className="w-full h-full" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="42" fill="none" stroke="#e5e7eb" strokeWidth="8" />
                <circle
                  cx="50" cy="50" r="42" fill="none"
                  stroke={retirementColor}
                  strokeWidth="8"
                  strokeDasharray={`${retirementScore * 2.64} 264`}
                  strokeLinecap="round"
                  transform="rotate(-90 50 50)"
                />
                <text x="50" y="46" textAnchor="middle" fontSize="22" fontWeight="bold" fill={NAVY}>{retirementScore}</text>
                <text x="50" y="60" textAnchor="middle" fontSize="10" fill="#9ca3af">/100</text>
              </svg>
            </div>
            <p className="text-sm font-semibold mt-2" style={{ color: retirementColor }}>{retirementLabel}</p>
            <p className="text-xs text-gray-500 text-center mt-1">
              {retirementScore > 0 ? 'Based on your pension data.' : 'Add pension plans to see your score.'}
            </p>
            <button
              onClick={() => ctx.setActivePage('retirement')}
              className="text-xs mt-3 flex items-center gap-1 font-medium" style={{ color: TEAL }}
            >
              View simulator <ArrowRight size={12} />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cashflow Overview */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100/80">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Cashflow Overview</h3>
          {cashflowData.length > 0 ? (
            <>
              <div className="space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <div className="flex items-center gap-2"><span className="w-3 h-0.5 rounded" style={{ background: TEAL }} /> Income</div>
                  <span className="font-medium text-gray-900">{fmt(ctx.monthlyIncome)}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <div className="flex items-center gap-2"><span className="w-3 h-0.5 rounded" style={{ background: '#ef4444' }} /> Expenses</div>
                  <span className="font-medium text-gray-900">{fmt(ctx.monthlyExpenses)}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <div className="flex items-center gap-2"><span className="w-3 h-0.5 rounded" style={{ background: '#6b7280' }} /> Net</div>
                  <span className={`font-medium ${ctx.monthlyIncome - ctx.monthlyExpenses >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                    {fmt(ctx.monthlyIncome - ctx.monthlyExpenses)}
                  </span>
                </div>
              </div>
              <div className="mt-4 h-3 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${Math.min(100, ctx.monthlyIncome > 0 ? (ctx.monthlyExpenses / ctx.monthlyIncome) * 100 : 0)}%`, background: ctx.monthlyExpenses > ctx.monthlyIncome ? '#ef4444' : TEAL }} />
              </div>
              <p className="text-[10px] text-gray-400 mt-1">{ctx.savingsRate}% savings rate</p>
            </>
          ) : (
            <div className="h-44 flex items-center justify-center text-xs text-gray-400">Add income and expenses to see cashflow</div>
          )}
        </div>

        {/* Asset Allocation */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100/80">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Asset Allocation</h3>
          {allocationData.length > 0 ? (
            <div className="flex items-center gap-4">
              <div className="w-40 h-40">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={allocationData} cx="50%" cy="50%" innerRadius={35} outerRadius={65} dataKey="value" paddingAngle={2}>
                      {allocationData.map((_, i) => (
                        <Cell key={i} fill={allocationColors[i % allocationColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => fmt(Number(v))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 space-y-2">
                {allocationData.map((d, i) => (
                  <div key={d.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: allocationColors[i % allocationColors.length] }} />
                      <span className="text-gray-600">{d.name}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-gray-900 font-medium">{d.pct}%</span>
                      <span className="text-gray-400 ml-2">{fmt(d.value)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-40 flex items-center justify-center text-xs text-gray-400">Add investments to see allocation</div>
          )}
          <button
            onClick={() => ctx.setActivePage('investments')}
            className="text-xs mt-3 flex items-center gap-1 font-medium" style={{ color: TEAL }}
          >
            View investments <ArrowRight size={12} />
          </button>
        </div>

        {/* Upcoming & Recurring Expenses */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100/80 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Upcoming One-off Expenses</h3>
            {upcoming.length > 0 ? (
              <div className="space-y-2">
                {upcoming.map(e => (
                  <div key={e.id} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: '#f5f6fa' }}>
                        {e.category === 'Home' ? '🏠' : e.category === 'Leisure' ? '✈️' : '📋'}
                      </span>
                      <span className="text-gray-700">{e.vendor}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-medium text-gray-900">{fmt(e.amount)}</span>
                      <span className="text-gray-400 ml-2">{format(parseISO(e.date), 'dd MMM yyyy')}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400">No upcoming one-off expenses</p>
            )}
            <button
              onClick={() => ctx.setActivePage('expenses')}
              className="text-xs mt-2 flex items-center gap-1 font-medium" style={{ color: TEAL }}
            >
              View all upcoming <ArrowRight size={12} />
            </button>
          </div>

          <div className="border-t border-gray-100 pt-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-sm font-semibold text-gray-900">Recurring Expenses</h3>
              <span className="text-xs text-gray-500">Monthly total: <span className="font-medium text-gray-900">{fmt(Math.round(recurringTotal))}</span></span>
            </div>
            {recurringList.length > 0 ? (
              <div className="space-y-2">
                {recurringList.map(e => (
                  <div key={e.id} className="flex items-center justify-between text-xs">
                    <span className="text-gray-700">{e.vendor}</span>
                    <div className="text-right">
                      <span className="font-medium text-gray-900">{fmt(e.amount)}</span>
                      <span className="text-gray-400 ml-2">Due {format(parseISO(e.date), 'dd MMM yyyy')}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400">No recurring expenses</p>
            )}
            <button
              onClick={() => ctx.setActivePage('expenses')}
              className="text-xs mt-2 flex items-center gap-1 font-medium" style={{ color: TEAL }}
            >
              View all recurring <ArrowRight size={12} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
