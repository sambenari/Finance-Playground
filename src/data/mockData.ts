import type { Expense, Income, SavingsAccount, SavingsGoal, SavingsContribution, Investment, PensionPlan } from '../types';

export const initialExpenses: Expense[] = [
  { id: 'e1', vendor: 'Mortgage', category: 'Housing', amount: 750, date: '2025-05-01', type: 'recurring', recurrenceInterval: 'monthly', notes: 'Monthly mortgage payment' },
  { id: 'e2', vendor: 'Council Tax', category: 'Housing', amount: 165, date: '2025-05-05', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'e3', vendor: 'Home Insurance', category: 'Housing', amount: 17, date: '2025-05-01', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'e4', vendor: 'British Gas', category: 'Utilities', amount: 82.14, date: '2025-05-01', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'e5', vendor: 'Water Bill', category: 'Utilities', amount: 35, date: '2025-05-02', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'e6', vendor: 'Broadband', category: 'Utilities', amount: 45, date: '2025-05-05', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'e7', vendor: 'Electricity', category: 'Utilities', amount: 86.40, date: '2025-05-10', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'e8', vendor: 'Mobile Phone', category: 'Utilities', amount: 35, date: '2025-05-15', type: 'recurring', recurrenceInterval: 'monthly', recurrenceCount: 24 },
  { id: 'e9', vendor: 'TV Licence', category: 'Utilities', amount: 13.25, date: '2025-05-01', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'e10', vendor: 'Water Filter', category: 'Utilities', amount: 58.21, date: '2025-05-20', type: 'recurring', recurrenceInterval: 'quarterly' },
  { id: 'e11', vendor: 'Sainsbury\'s', category: 'Groceries', amount: 124.37, date: '2025-05-12', type: 'recurring', recurrenceInterval: 'weekly' },
  { id: 'e12', vendor: 'Tesco', category: 'Groceries', amount: 87.50, date: '2025-05-05', type: 'recurring', recurrenceInterval: 'weekly' },
  { id: 'e13', vendor: 'M&S Food', category: 'Groceries', amount: 45.80, date: '2025-05-18', type: 'one-off' },
  { id: 'e14', vendor: 'Ocado', category: 'Groceries', amount: 70.33, date: '2025-05-22', type: 'one-off' },
  { id: 'e15', vendor: 'Trainline', category: 'Transport', amount: 64.80, date: '2025-05-08', type: 'one-off' },
  { id: 'e16', vendor: 'Car Insurance', category: 'Transport', amount: 58.32, date: '2025-05-15', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'e17', vendor: 'Fuel', category: 'Transport', amount: 55, date: '2025-05-10', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'e18', vendor: 'Car Tax', category: 'Transport', amount: 12.92, date: '2025-05-01', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'e19', vendor: 'Oyster Card', category: 'Transport', amount: 110, date: '2025-05-01', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'e20', vendor: 'Netflix', category: 'Subscriptions', amount: 10, date: '2025-05-15', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'e21', vendor: 'Spotify', category: 'Subscriptions', amount: 10.99, date: '2025-05-12', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'e22', vendor: 'Amazon.co.uk', category: 'Subscriptions', amount: 79.99, date: '2025-05-03', type: 'recurring', recurrenceInterval: 'annually' },
  { id: 'e23', vendor: 'Disney+', category: 'Subscriptions', amount: 7.99, date: '2025-05-20', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'e24', vendor: 'Gym Membership', category: 'Subscriptions', amount: 45, date: '2025-05-01', type: 'recurring', recurrenceInterval: 'monthly', recurrenceCount: 12 },
  { id: 'e25', vendor: 'iCloud', category: 'Subscriptions', amount: 6.99, date: '2025-05-10', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'e26', vendor: 'Cinema', category: 'Leisure', amount: 28, date: '2025-05-14', type: 'one-off' },
  { id: 'e27', vendor: 'Restaurant', category: 'Leisure', amount: 86, date: '2025-05-20', type: 'one-off' },
  { id: 'e28', vendor: 'Pub', category: 'Leisure', amount: 50, date: '2025-05-25', type: 'one-off' },
  { id: 'e29', vendor: 'IKEA', category: 'Home', amount: 60, date: '2025-05-16', type: 'one-off' },
  { id: 'e30', vendor: 'Dentist', category: 'Health', amount: 65, date: '2025-05-22', type: 'one-off' },
  { id: 'e31', vendor: 'Clothing', category: 'Personal', amount: 45, date: '2025-05-18', type: 'one-off' },
  { id: 'e32', vendor: 'Gift', category: 'Other', amount: 30, date: '2025-05-28', type: 'one-off' },
  { id: 'e33', vendor: 'Home redecoration', category: 'Home', amount: 2200, date: '2025-06-15', type: 'one-off' },
  { id: 'e34', vendor: 'Summer holiday', category: 'Leisure', amount: 1800, date: '2025-07-10', type: 'one-off' },
  { id: 'e35', vendor: 'University fees (Year 1)', category: 'Education', amount: 9250, date: '2025-09-01', type: 'one-off' },
];

export const initialIncome: Income[] = [
  { id: 'i1', source: 'Salary - James', amount: 3200, date: '2025-05-25', type: 'recurring', recurrenceInterval: 'monthly', notes: 'After tax' },
  { id: 'i2', source: 'Salary - Sarah', amount: 1250, date: '2025-05-25', type: 'recurring', recurrenceInterval: 'monthly', notes: 'Part-time, after tax' },
  { id: 'i3', source: 'Freelance Work', amount: 400, date: '2025-05-15', type: 'one-off', notes: 'Web design project' },
  { id: 'i4', source: 'Investment Dividends', amount: 125, date: '2025-05-01', type: 'recurring', recurrenceInterval: 'quarterly' },
  { id: 'i5', source: 'Savings Interest', amount: 68, date: '2025-05-01', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'i6', source: 'Child Benefit', amount: 96.55, date: '2025-05-05', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'i7', source: 'eBay Sales', amount: 110, date: '2025-05-20', type: 'one-off' },
];

export const initialSavingsAccounts: SavingsAccount[] = [
  { id: 'sa1', provider: 'Marcus by Goldman Sachs', purpose: 'Online Savings', interestRate: 4.20, balance: 15990, access: 'Easy access' },
  { id: 'sa2', provider: 'Vanguard Cash Plus', purpose: 'Emergency Fund', interestRate: 3.60, balance: 7850, access: 'Easy access' },
  { id: 'sa3', provider: 'Lloyds Bank', purpose: 'House Deposit', interestRate: 2.85, balance: 14000, access: 'Notice (30 days)' },
  { id: 'sa4', provider: 'Premium Bonds', purpose: 'Education Fund', interestRate: 0, balance: 4860, access: 'Locked' },
  { id: 'sa5', provider: 'Trading 212 Cash ISA', purpose: 'New Car Fund', interestRate: 5.00, balance: 3800, access: 'Easy access' },
  { id: 'sa6', provider: 'Starling Bank', purpose: 'Holiday Fund', interestRate: 3.25, balance: 7250, access: 'Easy access' },
];

export const initialSavingsGoals: SavingsGoal[] = [
  { id: 'sg1', name: 'Emergency Fund', target: 20000, saved: 15990, targetDate: '2025-12-31', color: '#3b82f6' },
  { id: 'sg2', name: 'House Deposit', target: 20000, saved: 14000, targetDate: '2026-12-31', color: '#10b981' },
  { id: 'sg3', name: 'Holiday', target: 10000, saved: 7250, targetDate: '2025-09-30', color: '#f59e0b' },
  { id: 'sg4', name: 'Education', target: 7500, saved: 4860, targetDate: '2026-08-31', color: '#8b5cf6' },
  { id: 'sg5', name: 'New Car', target: 6000, saved: 3800, targetDate: '2025-11-30', color: '#ef4444' },
  { id: 'sg6', name: 'Other', target: 5000, saved: 2920, targetDate: '2025-12-31', color: '#6b7280' },
];

export const initialSavingsContributions: SavingsContribution[] = [
  { id: 'sc1', accountId: 'sa3', goalId: 'sg2', amount: 500, date: '2025-06-01', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'sc2', accountId: 'sa2', goalId: 'sg1', amount: 250, date: '2025-06-05', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'sc3', accountId: 'sa6', goalId: 'sg3', amount: 150, date: '2025-06-10', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'sc4', accountId: 'sa4', goalId: 'sg4', amount: 175, date: '2025-06-15', type: 'recurring', recurrenceInterval: 'monthly' },
  { id: 'sc5', accountId: 'sa5', goalId: 'sg5', amount: 200, date: '2025-06-20', type: 'recurring', recurrenceInterval: 'monthly' },
];

export const initialInvestments: Investment[] = [
  { id: 'inv1', name: 'Vanguard FTSE Global All Cap', type: 'Equities', value: 45000, purchaseValue: 38000, purchaseDate: '2020-03-15' },
  { id: 'inv2', name: 'iShares S&P 500 ETF', type: 'Equities', value: 22500, purchaseValue: 18000, purchaseDate: '2021-01-10' },
  { id: 'inv3', name: 'Scottish Mortgage Trust', type: 'Equities', value: 18729, purchaseValue: 15000, purchaseDate: '2019-06-20' },
  { id: 'inv4', name: 'UK Government Bonds', type: 'Bonds', value: 25000, purchaseValue: 24000, purchaseDate: '2022-09-01' },
  { id: 'inv5', name: 'Corporate Bond Fund', type: 'Bonds', value: 14195, purchaseValue: 13000, purchaseDate: '2022-01-15' },
  { id: 'inv6', name: 'Property REIT Fund', type: 'Property', value: 15678, purchaseValue: 14000, purchaseDate: '2021-07-01' },
  { id: 'inv7', name: 'Cash ISA Reserve', type: 'Cash', value: 7839, purchaseValue: 7500, purchaseDate: '2024-01-01' },
  { id: 'inv8', name: 'Gold ETC', type: 'Commodities', value: 5200, purchaseValue: 4500, purchaseDate: '2023-03-15' },
  { id: 'inv9', name: 'Silver ETC', type: 'Commodities', value: 2639, purchaseValue: 2500, purchaseDate: '2023-06-01' },
];

export const initialPension: PensionPlan[] = [
  { id: 'p1', provider: 'Aviva', type: 'Workplace Pension', currentValue: 285000, monthlyContribution: 450, employerContribution: 225, projectedAt67: 642000, notes: 'Defined contribution scheme' },
  { id: 'p2', provider: 'Scottish Widows', type: 'Previous Employer', currentValue: 124000, monthlyContribution: 0, employerContribution: 0, projectedAt67: 198000, notes: 'Frozen pot from previous role' },
  { id: 'p3', provider: 'NEST', type: 'SIPP', currentValue: 43500, monthlyContribution: 200, employerContribution: 0, projectedAt67: 95000, notes: 'Self-invested personal pension' },
  { id: 'p4', provider: 'State Pension', type: 'State', currentValue: 0, monthlyContribution: 0, employerContribution: 0, projectedAt67: 230000, notes: '35 qualifying years projected' },
];

export const categoryBudgets: Record<string, number> = {
  Housing: 1050,
  Utilities: 420,
  Groceries: 450,
  Transport: 380,
  Subscriptions: 250,
  Leisure: 250,
  Health: 100,
  Personal: 100,
  Home: 150,
  Education: 200,
  Other: 100,
};

export const historicalCashflow = [
  { month: 'Dec 2024', income: 4600, expenses: 2580, savings: 900 },
  { month: 'Jan 2025', income: 4700, expenses: 2650, savings: 950 },
  { month: 'Feb 2025', income: 4550, expenses: 2480, savings: 1000 },
  { month: 'Mar 2025', income: 4900, expenses: 2700, savings: 1050 },
  { month: 'Apr 2025', income: 4600, expenses: 2850, savings: 1000 },
  { month: 'May 2025', income: 4850, expenses: 2732, savings: 1125 },
];

export const historicalInvestments = [
  { month: 'Dec 2024', value: 140000 },
  { month: 'Jan 2025', value: 142500 },
  { month: 'Feb 2025', value: 145800 },
  { month: 'Mar 2025', value: 148200 },
  { month: 'Apr 2025', value: 148140 },
  { month: 'May 2025', value: 156780 },
];

export const historicalSavings = [
  { month: 'Dec 2024', contributions: 900, target: 1100, total: 40200 },
  { month: 'Jan 2025', contributions: 950, target: 1100, total: 41600 },
  { month: 'Feb 2025', contributions: 1000, target: 1100, total: 43100 },
  { month: 'Mar 2025', contributions: 1050, target: 1100, total: 44800 },
  { month: 'Apr 2025', contributions: 1000, target: 1100, total: 46380 },
  { month: 'May 2025', contributions: 1125, target: 1100, total: 48620 },
];

export const spendingTrend = [
  { month: 'Dec 2024', expenses: 2100, recurring: 1600, oneOff: 500, budget: 2800 },
  { month: 'Jan 2025', expenses: 2350, recurring: 1650, oneOff: 700, budget: 2800 },
  { month: 'Feb 2025', expenses: 2180, recurring: 1580, oneOff: 600, budget: 2800 },
  { month: 'Mar 2025', expenses: 2700, recurring: 1700, oneOff: 1000, budget: 2800 },
  { month: 'Apr 2025', expenses: 2850, recurring: 1750, oneOff: 1100, budget: 2800 },
  { month: 'May 2025', expenses: 2732, recurring: 1245, oneOff: 1487, budget: 2800 },
];
