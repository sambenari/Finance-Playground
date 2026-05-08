import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, Area, AreaChart } from 'recharts';
import { differenceInYears, parseISO } from 'date-fns';

const fmt = (n: number) => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
const TEAL = '#1a7a5e';

// Bank of England 2% CPI target — long-run UK inflation assumption
const DEFAULT_INFLATION = 2;

// UK State Pension 2025/26: £230.25/week = £11,973/year (full new State Pension, 35 qualifying NI years)
const FULL_STATE_PENSION = 11973;
const STATE_PENSION_AGE_DEFAULT = 67;

export default function RetirementSimulator() {
  const ctx = useApp();
  const { user } = useAuth();
  const { pension } = ctx.state;

  // Derive age from DOB, fallback to 30
  const dobAge = useMemo(() => {
    if (!user?.dob) return null;
    return differenceInYears(new Date(), parseISO(user.dob));
  }, [user?.dob]);

  const totalPot = pension.reduce((s, p) => s + p.currentValue, 0);
  const totalMonthly = pension.reduce((s, p) => s + p.monthlyContribution + p.employerContribution, 0);

  const [currentAge, setCurrentAge] = useState(dobAge ?? 30);
  const [retirementAge, setRetirementAge] = useState(67);
  const [monthlyContribution, setMonthlyContribution] = useState(totalMonthly);
  const [currentPot, setCurrentPot] = useState(totalPot);
  const [growthRate, setGrowthRate] = useState(5);
  const [inflationRate, setInflationRate] = useState(DEFAULT_INFLATION);
  const [desiredIncome, setDesiredIncome] = useState(28000);
  const [drawdownRate, setDrawdownRate] = useState(4.4);

  // State Pension controls
  const [includeStatePension, setIncludeStatePension] = useState(true);
  const [statePensionAge, setStatePensionAge] = useState(STATE_PENSION_AGE_DEFAULT);
  const [niYears, setNiYears] = useState(35); // qualifying NI years (max 35 for full amount)
  const statePensionAnnual = Math.round((Math.min(niYears, 35) / 35) * FULL_STATE_PENSION);

  const simulation = useMemo(() => {
    const data: Array<{ age: number; pot: number; potReal: number; contributions: number; statePension: number; totalIncome: number }> = [];
    let pot = currentPot;
    let totalContribs = currentPot;
    const nominalGrowthMonthly = growthRate / 100 / 12;

    for (let age = currentAge; age <= 95; age++) {
      const isRetired = age >= retirementAge;
      const getsStatePension = includeStatePension && age >= statePensionAge;
      // State Pension grows with inflation (triple lock approximation)
      const yearsFromNow = age - currentAge;
      const spThisYear = getsStatePension
        ? statePensionAnnual * Math.pow(1 + inflationRate / 100, yearsFromNow)
        : 0;

      if (!isRetired) {
        for (let m = 0; m < 12; m++) {
          pot = pot * (1 + nominalGrowthMonthly) + monthlyContribution;
          totalContribs += monthlyContribution;
        }
      } else {
        // How much do we need from the pot? Desired income minus State Pension
        const incomeNeededFromPot = Math.max(0, desiredIncome - spThisYear);
        pot = pot * (1 + growthRate / 100) - incomeNeededFromPot;
        if (pot < 0) pot = 0;
      }

      const realPot = pot / Math.pow(1 + inflationRate / 100, yearsFromNow);
      const totalIncome = isRetired ? Math.min(desiredIncome, (pot > 0 ? desiredIncome - spThisYear : 0) + spThisYear) : 0;

      data.push({
        age,
        pot: Math.round(pot),
        potReal: Math.round(realPot),
        contributions: Math.round(totalContribs),
        statePension: Math.round(spThisYear),
        totalIncome: Math.round(totalIncome),
      });
    }
    return data;
  }, [currentAge, retirementAge, monthlyContribution, currentPot, growthRate, inflationRate, desiredIncome, includeStatePension, statePensionAge, statePensionAnnual]);

  const potAtRetirement = simulation.find(d => d.age === retirementAge);
  const projectedPot = potAtRetirement?.pot || 0;
  const projectedPotReal = potAtRetirement?.potReal || 0;
  const sustainableIncome = Math.round(projectedPot * (drawdownRate / 100));
  const totalSustainable = sustainableIncome + (includeStatePension ? statePensionAnnual : 0);
  const runsOutAge = simulation.find(d => d.age > retirementAge && d.pot <= 0)?.age;

  const score = useMemo(() => {
    if (totalSustainable >= desiredIncome * 1.2) return { score: 90, label: 'Excellent', color: TEAL };
    if (totalSustainable >= desiredIncome) return { score: 78, label: 'On track', color: TEAL };
    if (totalSustainable >= desiredIncome * 0.75) return { score: 55, label: 'Needs attention', color: '#e8802a' };
    return { score: 30, label: 'At risk', color: '#ef4444' };
  }, [totalSustainable, desiredIncome]);

  const resetToActuals = () => {
    if (dobAge !== null) setCurrentAge(dobAge);
    setCurrentPot(totalPot);
    setMonthlyContribution(totalMonthly);
    setGrowthRate(5);
    setInflationRate(DEFAULT_INFLATION);
    setRetirementAge(67);
    setDesiredIncome(28000);
    setDrawdownRate(4.4);
    setIncludeStatePension(true);
    setStatePensionAge(STATE_PENSION_AGE_DEFAULT);
    setNiYears(35);
  };

  return (
    <div className="space-y-6">
      {/* Data source banner */}
      {dobAge !== null && (
        <div className="flex items-center justify-between bg-blue-50 border border-blue-100 rounded-xl px-5 py-3">
          <p className="text-xs text-blue-700">
            <span className="font-medium">Pre-filled from your data:</span> Age {dobAge} (from DOB), {fmt(totalPot)} pension pot, {fmt(totalMonthly)}/month contributions, {DEFAULT_INFLATION}% inflation (BoE target), State Pension {fmt(statePensionAnnual)}/yr.
          </p>
          <button onClick={resetToActuals} className="text-xs font-medium text-blue-600 hover:text-blue-800 whitespace-nowrap ml-4">
            Reset to actuals
          </button>
        </div>
      )}
      {dobAge === null && (
        <div className="bg-amber-50 border border-amber-100 rounded-xl px-5 py-3">
          <p className="text-xs text-amber-700">
            <span className="font-medium">Tip:</span> Set your Date of Birth in <button onClick={() => ctx.setActivePage('settings')} className="underline font-medium">Settings</button> to auto-populate your age. Currently using age {currentAge} as a starting point.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Controls */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 space-y-5">
          <h3 className="text-sm font-semibold text-gray-900">Simulation Parameters</h3>

          <div>
            <label className="flex justify-between text-xs text-gray-600 mb-1">
              <span>Current Age</span><span className="font-medium text-gray-900">{currentAge}</span>
            </label>
            <input type="range" min="18" max="65" value={currentAge} onChange={e => setCurrentAge(+e.target.value)} className="w-full accent-teal-600" />
          </div>

          <div>
            <label className="flex justify-between text-xs text-gray-600 mb-1">
              <span>Retirement Age</span><span className="font-medium text-gray-900">{retirementAge}</span>
            </label>
            <input type="range" min={currentAge + 1} max="75" value={retirementAge} onChange={e => setRetirementAge(+e.target.value)} className="w-full accent-teal-600" />
          </div>

          <div>
            <label className="flex justify-between text-xs text-gray-600 mb-1">
              <span>Current Pension Pot</span><span className="font-medium text-gray-900">{fmt(currentPot)}</span>
            </label>
            <input type="range" min="0" max="1000000" step="5000" value={currentPot} onChange={e => setCurrentPot(+e.target.value)} className="w-full accent-teal-600" />
          </div>

          <div>
            <label className="flex justify-between text-xs text-gray-600 mb-1">
              <span>Monthly Contributions</span><span className="font-medium text-gray-900">{fmt(monthlyContribution)}</span>
            </label>
            <input type="range" min="0" max="3000" step="25" value={monthlyContribution} onChange={e => setMonthlyContribution(+e.target.value)} className="w-full accent-teal-600" />
          </div>

          <div>
            <label className="flex justify-between text-xs text-gray-600 mb-1">
              <span>Expected Growth Rate</span><span className="font-medium text-gray-900">{growthRate}%</span>
            </label>
            <input type="range" min="1" max="12" step="0.5" value={growthRate} onChange={e => setGrowthRate(+e.target.value)} className="w-full accent-teal-600" />
          </div>

          <div>
            <label className="flex justify-between text-xs text-gray-600 mb-1">
              <span>Inflation Rate</span><span className="font-medium text-gray-900">{inflationRate}%</span>
            </label>
            <input type="range" min="0" max="6" step="0.5" value={inflationRate} onChange={e => setInflationRate(+e.target.value)} className="w-full accent-teal-600" />
          </div>

          <div>
            <label className="flex justify-between text-xs text-gray-600 mb-1">
              <span>Desired Annual Income</span><span className="font-medium text-gray-900">{fmt(desiredIncome)}</span>
            </label>
            <input type="range" min="10000" max="80000" step="1000" value={desiredIncome} onChange={e => setDesiredIncome(+e.target.value)} className="w-full accent-teal-600" />
          </div>

          <div>
            <label className="flex justify-between text-xs text-gray-600 mb-1">
              <span>Drawdown Rate</span><span className="font-medium text-gray-900">{drawdownRate}%</span>
            </label>
            <input type="range" min="2" max="8" step="0.1" value={drawdownRate} onChange={e => setDrawdownRate(+e.target.value)} className="w-full accent-teal-600" />
          </div>

          {/* State Pension Section */}
          <div className="border-t border-gray-100 pt-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-semibold text-gray-900">UK State Pension</h4>
              <button
                onClick={() => setIncludeStatePension(!includeStatePension)}
                className={`relative w-9 h-5 rounded-full transition-colors ${includeStatePension ? 'bg-teal-500' : 'bg-gray-300'}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${includeStatePension ? 'translate-x-4' : ''}`} />
              </button>
            </div>

            {includeStatePension && (
              <div className="space-y-4">
                <div>
                  <label className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>State Pension Age</span><span className="font-medium text-gray-900">{statePensionAge}</span>
                  </label>
                  <input type="range" min="66" max="70" value={statePensionAge} onChange={e => setStatePensionAge(+e.target.value)} className="w-full accent-teal-600" />
                </div>

                <div>
                  <label className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>Qualifying NI Years</span><span className="font-medium text-gray-900">{niYears} of 35</span>
                  </label>
                  <input type="range" min="0" max="35" value={niYears} onChange={e => setNiYears(+e.target.value)} className="w-full accent-teal-600" />
                </div>

                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Annual State Pension</span>
                    <span className="font-semibold text-gray-900">{fmt(statePensionAnnual)}</span>
                  </div>
                  <div className="flex justify-between text-xs mt-1">
                    <span className="text-gray-500">Monthly</span>
                    <span className="font-medium text-gray-700">{fmt(Math.round(statePensionAnnual / 12))}</span>
                  </div>
                  <div className="flex justify-between text-xs mt-1">
                    <span className="text-gray-500">Weekly</span>
                    <span className="font-medium text-gray-700">{fmt(Math.round(statePensionAnnual / 52))}</span>
                  </div>
                  {niYears < 35 && (
                    <p className="text-[10px] text-amber-600 mt-2">
                      {niYears < 10
                        ? 'You need at least 10 qualifying years to receive any State Pension.'
                        : `${35 - niYears} more NI years for full amount (${fmt(FULL_STATE_PENSION)}/yr).`}
                    </p>
                  )}
                  <p className="text-[10px] text-gray-400 mt-1">Based on 2025/26 full rate of £230.25/week. Grows with inflation (triple lock approximation).</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Chart */}
        <div className="lg:col-span-2 bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900 mb-1">Pension Pot Projection</h3>
          <div className="flex gap-4 mb-4 text-xs text-gray-500 flex-wrap">
            <span className="flex items-center gap-1"><span className="w-3 h-0.5 rounded" style={{ background: TEAL }} /> Nominal pot</span>
            <span className="flex items-center gap-1"><span className="w-3 h-0.5 rounded" style={{ background: '#e8802a' }} /> Real (today's money)</span>
            <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-gray-300 rounded" /> Contributions</span>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={simulation}>
                <defs>
                  <linearGradient id="potGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1a7a5e" stopOpacity={0.15} />
                    <stop offset="100%" stopColor="#1a7a5e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="age" tick={{ fontSize: 10 }} label={{ value: 'Age', position: 'insideBottom', offset: -5, fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={v => v >= 1000000 ? `£${(v / 1000000).toFixed(1)}m` : `£${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v) => fmt(Number(v))} />
                <ReferenceLine x={retirementAge} stroke="#ef4444" strokeDasharray="5 3" label={{ value: 'Retire', position: 'top', fontSize: 10, fill: '#ef4444' }} />
                {includeStatePension && statePensionAge !== retirementAge && (
                  <ReferenceLine x={statePensionAge} stroke="#3b6fd4" strokeDasharray="5 3" label={{ value: 'State Pension', position: 'top', fontSize: 9, fill: '#3b6fd4' }} />
                )}
                <Area type="monotone" dataKey="pot" stroke="#1a7a5e" strokeWidth={2} fill="url(#potGrad)" name="Nominal Pot" />
                <Line type="monotone" dataKey="potReal" stroke="#e8802a" strokeWidth={2} dot={false} name="Real Pot" />
                <Line type="monotone" dataKey="contributions" stroke="#d1d5db" strokeWidth={1} strokeDasharray="5 3" dot={false} name="Contributions" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Results Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 flex flex-col items-center">
          <div className="relative w-28 h-28">
            <svg className="w-full h-full" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" fill="none" stroke="#e5e7eb" strokeWidth="8" />
              <circle cx="50" cy="50" r="42" fill="none" stroke={score.color} strokeWidth="8"
                strokeDasharray={`${score.score * 2.64} 264`} strokeLinecap="round" transform="rotate(-90 50 50)" />
              <text x="50" y="46" textAnchor="middle" fontSize="20" fontWeight="bold" fill="#111827">{score.score}</text>
              <text x="50" y="58" textAnchor="middle" fontSize="9" fill="#9ca3af">/100</text>
            </svg>
          </div>
          <p className="text-sm font-semibold mt-2" style={{ color: score.color }}>{score.label}</p>
          <p className="text-[10px] text-gray-500 text-center mt-1">Retirement readiness score</p>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-xs text-gray-500">Pot at retirement ({retirementAge})</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{fmt(projectedPot)}</p>
          <p className="text-xs text-gray-400 mt-1">In today's money: {fmt(projectedPotReal)}</p>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-xs text-gray-500">Total annual income</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{fmt(totalSustainable)}</p>
          <div className="mt-2 space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">Private pension</span>
              <span className="font-medium text-gray-700">{fmt(sustainableIncome)}</span>
            </div>
            {includeStatePension && (
              <div className="flex justify-between text-xs">
                <span className="text-gray-500">State Pension</span>
                <span className="font-medium text-blue-600">{fmt(statePensionAnnual)}</span>
              </div>
            )}
            <div className="border-t border-gray-100 pt-1">
              <p className="text-xs">
                {totalSustainable >= desiredIncome
                  ? <span className="text-green-600">✓ Exceeds your {fmt(desiredIncome)} target by {fmt(totalSustainable - desiredIncome)}</span>
                  : <span className="text-red-500">Below target by {fmt(desiredIncome - totalSustainable)}</span>}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-xs text-gray-500">Pot sustainability</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {runsOutAge ? `Runs out at ${runsOutAge}` : 'Sustainable to 95+'}
          </p>
          <p className="text-xs text-gray-400 mt-1">
            {runsOutAge
              ? includeStatePension
                ? `State Pension (${fmt(statePensionAnnual)}/yr) continues after pot depletes`
                : `Consider enabling State Pension or increasing contributions`
              : includeStatePension
              ? `State Pension supplements your drawdown`
              : 'Your pension should last comfortably'}
          </p>
        </div>
      </div>

      {/* Income breakdown in retirement */}
      {includeStatePension && (
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Retirement Income Breakdown</h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-[10px] font-medium text-gray-500 uppercase tracking-wider">Before State Pension</p>
              <p className="text-xs text-gray-500 mt-1">Age {retirementAge}–{statePensionAge > retirementAge ? statePensionAge : retirementAge}</p>
              <p className="text-sm font-bold text-gray-900 mt-1">{fmt(sustainableIncome)}/yr</p>
              <p className="text-[10px] text-gray-400">From private pot only</p>
            </div>
            <div className="bg-blue-50 rounded-lg p-3">
              <p className="text-[10px] font-medium text-blue-600 uppercase tracking-wider">After State Pension</p>
              <p className="text-xs text-gray-500 mt-1">Age {Math.max(statePensionAge, retirementAge)}+</p>
              <p className="text-sm font-bold text-gray-900 mt-1">{fmt(totalSustainable)}/yr</p>
              <p className="text-[10px] text-gray-400">{fmt(sustainableIncome)} private + {fmt(statePensionAnnual)} state</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-[10px] font-medium text-gray-500 uppercase tracking-wider">Monthly Income</p>
              <p className="text-xs text-gray-500 mt-1">After State Pension</p>
              <p className="text-sm font-bold text-gray-900 mt-1">{fmt(Math.round(totalSustainable / 12))}/mo</p>
              <p className="text-[10px] text-gray-400">{fmt(Math.round(sustainableIncome / 12))} + {fmt(Math.round(statePensionAnnual / 12))}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-[10px] font-medium text-gray-500 uppercase tracking-wider">State Pension Share</p>
              <p className="text-xs text-gray-500 mt-1">Of total income</p>
              <p className="text-sm font-bold text-gray-900 mt-1">{totalSustainable > 0 ? Math.round((statePensionAnnual / totalSustainable) * 100) : 0}%</p>
              <p className="text-[10px] text-gray-400">{fmt(statePensionAnnual)} of {fmt(totalSustainable)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
