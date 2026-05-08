export type PaymentType = 'one-off' | 'recurring';

export interface Expense {
  id: string;
  vendor: string;
  category: string;
  amount: number;
  date: string; // ISO date string
  type: PaymentType;
  recurrenceCount?: number; // undefined = indefinite
  recurrenceInterval?: 'weekly' | 'monthly' | 'quarterly' | 'annually';
  notes?: string;
}

export interface Income {
  id: string;
  source: string;
  amount: number;
  date: string;
  type: PaymentType;
  recurrenceCount?: number;
  recurrenceInterval?: 'weekly' | 'monthly' | 'quarterly' | 'annually';
  notes?: string;
}

export interface SavingsAccount {
  id: string;
  provider: string;
  purpose: string;
  interestRate: number;
  balance: number;
  access: 'Easy access' | 'Notice (30 days)' | 'Locked';
}

export interface SavingsGoal {
  id: string;
  name: string;
  target: number;
  saved: number;
  targetDate: string;
  color: string;
}

export interface SavingsContribution {
  id: string;
  accountId: string;
  goalId: string;
  amount: number;
  date: string;
  type: PaymentType;
  recurrenceCount?: number;
  recurrenceInterval?: 'weekly' | 'monthly' | 'quarterly' | 'annually';
}

export interface Investment {
  id: string;
  name: string;
  type: 'Equities' | 'Bonds' | 'Property' | 'Cash' | 'Commodities';
  value: number;
  purchaseValue: number;
  purchaseDate: string;
  notes?: string;
}

export interface PensionPlan {
  id: string;
  provider: string;
  type: string;
  currentValue: number;
  monthlyContribution: number;
  employerContribution: number;
  projectedAt67: number;
  notes?: string;
}

export type ActivePage =
  | 'dashboard'
  | 'expenses'
  | 'savings'
  | 'investments'
  | 'pension'
  | 'income'
  | 'retirement'
  | 'settings';

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  sortOrder: number;
}

export interface AppState {
  selectedDate: string; // YYYY-MM format
  expenses: Expense[];
  income: Income[];
  savingsAccounts: SavingsAccount[];
  savingsGoals: SavingsGoal[];
  savingsContributions: SavingsContribution[];
  investments: Investment[];
  pension: PensionPlan[];
  categories: Category[];
  categoryBudgets: Record<string, number>;
}
