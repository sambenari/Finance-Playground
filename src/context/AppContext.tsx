import React, { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import type { AppState, ActivePage, Expense, Income, SavingsAccount, SavingsGoal, SavingsContribution, Investment, PensionPlan, Category } from '../types';
import { api } from '../api';
import { useAuth } from './AuthContext';

interface AppContextType {
  state: AppState;
  loading: boolean;
  activePage: ActivePage;
  setActivePage: (page: ActivePage) => void;
  setSelectedDate: (date: string) => void;
  // Expenses CRUD
  addExpense: (e: Omit<Expense, 'id'>) => void;
  updateExpense: (e: Expense) => void;
  deleteExpense: (id: string) => void;
  // Income CRUD
  addIncome: (i: Omit<Income, 'id'>) => void;
  updateIncome: (i: Income) => void;
  deleteIncome: (id: string) => void;
  // Savings CRUD
  addSavingsAccount: (a: Omit<SavingsAccount, 'id'>) => void;
  updateSavingsAccount: (a: SavingsAccount) => void;
  deleteSavingsAccount: (id: string) => void;
  addSavingsGoal: (g: Omit<SavingsGoal, 'id'>) => void;
  updateSavingsGoal: (g: SavingsGoal) => void;
  deleteSavingsGoal: (id: string) => void;
  addSavingsContribution: (c: Omit<SavingsContribution, 'id'>) => void;
  updateSavingsContribution: (c: SavingsContribution) => void;
  deleteSavingsContribution: (id: string) => void;
  // Investments CRUD
  addInvestment: (i: Omit<Investment, 'id'>) => void;
  updateInvestment: (i: Investment) => void;
  deleteInvestment: (id: string) => void;
  // Pension CRUD
  addPension: (p: Omit<PensionPlan, 'id'>) => void;
  updatePension: (p: PensionPlan) => void;
  deletePension: (id: string) => void;
  // Categories CRUD
  addCategory: (c: Omit<Category, 'id' | 'sortOrder'>) => Promise<void>;
  updateCategory: (c: Category) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  // Category budgets
  updateCategoryBudgets: (budgets: Record<string, number>) => void;
  // Computed values
  monthlyExpenses: number;
  recurringExpenses: number;
  oneOffExpenses: number;
  monthlyIncome: number;
  totalSavings: number;
  monthlySaved: number;
  totalInvestments: number;
  totalPension: number;
  netWorth: number;
  savingsRate: number;
}

const AppContext = createContext<AppContextType | null>(null);

const now = new Date();
const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

const emptyState: AppState = {
  selectedDate: currentMonth,
  expenses: [],
  income: [],
  savingsAccounts: [],
  savingsGoals: [],
  savingsContributions: [],
  investments: [],
  pension: [],
  categories: [],
  categoryBudgets: {},
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  const [activePage, setActivePage] = useState<ActivePage>('dashboard');
  const [state, setState] = useState<AppState>(emptyState);
  const [loading, setLoading] = useState(true);

  // Load all data from API when token is available
  useEffect(() => {
    if (!token) {
      setState(emptyState);
      setLoading(false);
      return;
    }

    setLoading(true);
    Promise.all([
      api.getExpenses(),
      api.getIncome(),
      api.getSavingsAccounts(),
      api.getSavingsGoals(),
      api.getSavingsContributions(),
      api.getInvestments(),
      api.getPension(),
      api.getCategories(),
      api.getCategoryBudgets(),
    ])
      .then(([expenses, income, savingsAccounts, savingsGoals, savingsContributions, investments, pension, categories, categoryBudgets]) => {
        setState(s => ({
          ...s,
          expenses,
          income,
          savingsAccounts,
          savingsGoals,
          savingsContributions,
          investments,
          pension,
          categories,
          categoryBudgets,
        }));
      })
      .catch(err => console.error('Failed to load data:', err))
      .finally(() => setLoading(false));
  }, [token]);

  const setSelectedDate = useCallback((date: string) => {
    setState(s => ({ ...s, selectedDate: date }));
  }, []);

  // ─── Expenses CRUD ──────────────────────────────────────────────
  const addExpense = useCallback((item: Omit<Expense, 'id'>) => {
    api.createExpense(item).then(created => {
      setState(s => ({ ...s, expenses: [...s.expenses, created] }));
    });
  }, []);

  const updateExpense = useCallback((item: Expense) => {
    api.updateExpense(item.id, item).then(updated => {
      setState(s => ({ ...s, expenses: s.expenses.map(x => x.id === updated.id ? updated : x) }));
    });
  }, []);

  const deleteExpense = useCallback((id: string) => {
    api.deleteExpense(id).then(() => {
      setState(s => ({ ...s, expenses: s.expenses.filter(x => x.id !== id) }));
    });
  }, []);

  // ─── Income CRUD ────────────────────────────────────────────────
  const addIncome = useCallback((item: Omit<Income, 'id'>) => {
    api.createIncome(item).then(created => {
      setState(s => ({ ...s, income: [...s.income, created] }));
    });
  }, []);

  const updateIncome = useCallback((item: Income) => {
    api.updateIncome(item.id, item).then(updated => {
      setState(s => ({ ...s, income: s.income.map(x => x.id === updated.id ? updated : x) }));
    });
  }, []);

  const deleteIncome = useCallback((id: string) => {
    api.deleteIncome(id).then(() => {
      setState(s => ({ ...s, income: s.income.filter(x => x.id !== id) }));
    });
  }, []);

  // ─── Savings Accounts CRUD ──────────────────────────────────────
  const addSavingsAccount = useCallback((item: Omit<SavingsAccount, 'id'>) => {
    api.createSavingsAccount(item).then(created => {
      setState(s => ({ ...s, savingsAccounts: [...s.savingsAccounts, created] }));
    });
  }, []);

  const updateSavingsAccount = useCallback((item: SavingsAccount) => {
    api.updateSavingsAccount(item.id, item).then(updated => {
      setState(s => ({ ...s, savingsAccounts: s.savingsAccounts.map(x => x.id === updated.id ? updated : x) }));
    });
  }, []);

  const deleteSavingsAccount = useCallback((id: string) => {
    api.deleteSavingsAccount(id).then(() => {
      setState(s => ({ ...s, savingsAccounts: s.savingsAccounts.filter(x => x.id !== id) }));
    });
  }, []);

  // ─── Savings Goals CRUD ─────────────────────────────────────────
  const addSavingsGoal = useCallback((item: Omit<SavingsGoal, 'id'>) => {
    api.createSavingsGoal(item).then(created => {
      setState(s => ({ ...s, savingsGoals: [...s.savingsGoals, created] }));
    });
  }, []);

  const updateSavingsGoal = useCallback((item: SavingsGoal) => {
    api.updateSavingsGoal(item.id, item).then(updated => {
      setState(s => ({ ...s, savingsGoals: s.savingsGoals.map(x => x.id === updated.id ? updated : x) }));
    });
  }, []);

  const deleteSavingsGoal = useCallback((id: string) => {
    api.deleteSavingsGoal(id).then(() => {
      setState(s => ({ ...s, savingsGoals: s.savingsGoals.filter(x => x.id !== id) }));
    });
  }, []);

  // ─── Savings Contributions CRUD ─────────────────────────────────
  const addSavingsContribution = useCallback((item: Omit<SavingsContribution, 'id'>) => {
    api.createSavingsContribution(item).then(created => {
      setState(s => ({ ...s, savingsContributions: [...s.savingsContributions, created] }));
    });
  }, []);

  const updateSavingsContribution = useCallback((item: SavingsContribution) => {
    api.updateSavingsContribution(item.id, item).then(updated => {
      setState(s => ({ ...s, savingsContributions: s.savingsContributions.map(x => x.id === updated.id ? updated : x) }));
    });
  }, []);

  const deleteSavingsContribution = useCallback((id: string) => {
    api.deleteSavingsContribution(id).then(() => {
      setState(s => ({ ...s, savingsContributions: s.savingsContributions.filter(x => x.id !== id) }));
    });
  }, []);

  // ─── Investments CRUD ───────────────────────────────────────────
  const addInvestment = useCallback((item: Omit<Investment, 'id'>) => {
    api.createInvestment(item).then(created => {
      setState(s => ({ ...s, investments: [...s.investments, created] }));
    });
  }, []);

  const updateInvestment = useCallback((item: Investment) => {
    api.updateInvestment(item.id, item).then(updated => {
      setState(s => ({ ...s, investments: s.investments.map(x => x.id === updated.id ? updated : x) }));
    });
  }, []);

  const deleteInvestment = useCallback((id: string) => {
    api.deleteInvestment(id).then(() => {
      setState(s => ({ ...s, investments: s.investments.filter(x => x.id !== id) }));
    });
  }, []);

  // ─── Pension CRUD ───────────────────────────────────────────────
  const addPension = useCallback((item: Omit<PensionPlan, 'id'>) => {
    api.createPension(item).then(created => {
      setState(s => ({ ...s, pension: [...s.pension, created] }));
    });
  }, []);

  const updatePension = useCallback((item: PensionPlan) => {
    api.updatePension(item.id, item).then(updated => {
      setState(s => ({ ...s, pension: s.pension.map(x => x.id === updated.id ? updated : x) }));
    });
  }, []);

  const deletePension = useCallback((id: string) => {
    api.deletePension(id).then(() => {
      setState(s => ({ ...s, pension: s.pension.filter(x => x.id !== id) }));
    });
  }, []);

  // ─── Categories CRUD ─────────────────────────────────────────────
  const addCategory = useCallback(async (item: Omit<Category, 'id' | 'sortOrder'>) => {
    const created = await api.createCategory(item);
    setState(s => ({ ...s, categories: [...s.categories, created] }));
  }, []);

  const updateCategory = useCallback(async (item: Category) => {
    const updated = await api.updateCategory(item.id, item);
    setState(s => ({
      ...s,
      categories: s.categories.map(x => x.id === updated.id ? updated : x),
      // If name changed, update budget keys and expense categories in local state
      expenses: s.expenses.map(e => {
        const oldCat = s.categories.find(c => c.id === item.id);
        if (oldCat && oldCat.name !== item.name && e.category === oldCat.name) {
          return { ...e, category: item.name };
        }
        return e;
      }),
      categoryBudgets: (() => {
        const oldCat = s.categories.find(c => c.id === item.id);
        if (oldCat && oldCat.name !== item.name && s.categoryBudgets[oldCat.name] !== undefined) {
          const newBudgets = { ...s.categoryBudgets };
          newBudgets[item.name] = newBudgets[oldCat.name];
          delete newBudgets[oldCat.name];
          return newBudgets;
        }
        return s.categoryBudgets;
      })(),
    }));
  }, []);

  const deleteCategory = useCallback(async (id: string) => {
    await api.deleteCategory(id);
    setState(s => ({ ...s, categories: s.categories.filter(x => x.id !== id) }));
  }, []);

  // ─── Category Budgets ────────────────────────────────────────────
  const updateCategoryBudgets = useCallback((budgets: Record<string, number>) => {
    api.updateCategoryBudgets(budgets).then(updated => {
      setState(s => ({ ...s, categoryBudgets: updated }));
    });
  }, []);

  // ─── Computed values ────────────────────────────────────────────
  const selectedMonth = state.selectedDate;

  const filteredExpenses = useMemo(() =>
    state.expenses.filter(e => e.date.startsWith(selectedMonth) || (e.type === 'recurring' && e.date <= `${selectedMonth}-31`)),
    [state.expenses, selectedMonth]
  );

  const monthlyExpenses = useMemo(() =>
    filteredExpenses.reduce((sum, e) => {
      if (e.date.startsWith(selectedMonth)) return sum + e.amount;
      if (e.type === 'recurring') return sum + e.amount;
      return sum;
    }, 0),
    [filteredExpenses, selectedMonth]
  );

  const recurringExpenses = useMemo(() =>
    state.expenses.filter(e => e.type === 'recurring' && e.date <= `${selectedMonth}-31`).reduce((s, e) => s + e.amount, 0),
    [state.expenses, selectedMonth]
  );

  const oneOffExpenses = useMemo(() =>
    state.expenses.filter(e => e.type === 'one-off' && e.date.startsWith(selectedMonth)).reduce((s, e) => s + e.amount, 0),
    [state.expenses, selectedMonth]
  );

  const monthlyIncome = useMemo(() =>
    state.income.filter(i => i.date.startsWith(selectedMonth) || i.type === 'recurring').reduce((s, i) => s + i.amount, 0),
    [state.income, selectedMonth]
  );

  const totalSavings = useMemo(() =>
    state.savingsAccounts.reduce((s, a) => s + a.balance, 0),
    [state.savingsAccounts]
  );

  const monthlySaved = useMemo(() =>
    state.savingsContributions.reduce((s, c) => s + c.amount, 0),
    [state.savingsContributions]
  );

  const totalInvestments = useMemo(() =>
    state.investments.reduce((s, i) => s + i.value, 0),
    [state.investments]
  );

  const totalPension = useMemo(() =>
    state.pension.reduce((s, p) => s + p.currentValue, 0),
    [state.pension]
  );

  const netWorth = totalSavings + totalInvestments + totalPension;
  const savingsRate = monthlyIncome > 0 ? Math.round(((monthlyIncome - monthlyExpenses) / monthlyIncome) * 100) : 0;

  return (
    <AppContext.Provider value={{
      state, loading, activePage, setActivePage, setSelectedDate,
      addExpense, updateExpense, deleteExpense,
      addIncome, updateIncome, deleteIncome,
      addSavingsAccount, updateSavingsAccount, deleteSavingsAccount,
      addSavingsGoal, updateSavingsGoal, deleteSavingsGoal,
      addSavingsContribution, updateSavingsContribution, deleteSavingsContribution,
      addInvestment, updateInvestment, deleteInvestment,
      addPension, updatePension, deletePension,
      addCategory, updateCategory, deleteCategory,
      updateCategoryBudgets,
      monthlyExpenses, recurringExpenses, oneOffExpenses,
      monthlyIncome, totalSavings, monthlySaved,
      totalInvestments, totalPension, netWorth, savingsRate,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
