const API_URL = 'http://localhost:3001/api';

function getToken() {
  return localStorage.getItem('finance_token');
}

function headers(): HeadersInit {
  const h: HeadersInit = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, { headers: headers(), ...options });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

export const api = {
  // Data loading
  getExpenses: () => request<any[]>('/expenses'),
  getIncome: () => request<any[]>('/income'),
  getSavingsAccounts: () => request<any[]>('/savings-accounts'),
  getSavingsGoals: () => request<any[]>('/savings-goals'),
  getSavingsContributions: () => request<any[]>('/savings-contributions'),
  getInvestments: () => request<any[]>('/investments'),
  getPension: () => request<any[]>('/pension'),
  getCategoryBudgets: () => request<Record<string, number>>('/category-budgets'),

  // Expenses
  createExpense: (data: any) => request<any>('/expenses', { method: 'POST', body: JSON.stringify(data) }),
  updateExpense: (id: string, data: any) => request<any>(`/expenses/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteExpense: (id: string) => request<any>(`/expenses/${id}`, { method: 'DELETE' }),

  // Income
  createIncome: (data: any) => request<any>('/income', { method: 'POST', body: JSON.stringify(data) }),
  updateIncome: (id: string, data: any) => request<any>(`/income/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteIncome: (id: string) => request<any>(`/income/${id}`, { method: 'DELETE' }),

  // Savings Accounts
  createSavingsAccount: (data: any) => request<any>('/savings-accounts', { method: 'POST', body: JSON.stringify(data) }),
  updateSavingsAccount: (id: string, data: any) => request<any>(`/savings-accounts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteSavingsAccount: (id: string) => request<any>(`/savings-accounts/${id}`, { method: 'DELETE' }),

  // Savings Goals
  createSavingsGoal: (data: any) => request<any>('/savings-goals', { method: 'POST', body: JSON.stringify(data) }),
  updateSavingsGoal: (id: string, data: any) => request<any>(`/savings-goals/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteSavingsGoal: (id: string) => request<any>(`/savings-goals/${id}`, { method: 'DELETE' }),

  // Savings Contributions
  createSavingsContribution: (data: any) => request<any>('/savings-contributions', { method: 'POST', body: JSON.stringify(data) }),
  updateSavingsContribution: (id: string, data: any) => request<any>(`/savings-contributions/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteSavingsContribution: (id: string) => request<any>(`/savings-contributions/${id}`, { method: 'DELETE' }),

  // Investments
  createInvestment: (data: any) => request<any>('/investments', { method: 'POST', body: JSON.stringify(data) }),
  updateInvestment: (id: string, data: any) => request<any>(`/investments/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteInvestment: (id: string) => request<any>(`/investments/${id}`, { method: 'DELETE' }),

  // Pension
  createPension: (data: any) => request<any>('/pension', { method: 'POST', body: JSON.stringify(data) }),
  updatePension: (id: string, data: any) => request<any>(`/pension/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deletePension: (id: string) => request<any>(`/pension/${id}`, { method: 'DELETE' }),

  // Categories
  getCategories: () => request<any[]>('/categories'),
  createCategory: (data: any) => request<any>('/categories', { method: 'POST', body: JSON.stringify(data) }),
  updateCategory: (id: string, data: any) => request<any>(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCategory: (id: string) => request<any>(`/categories/${id}`, { method: 'DELETE' }),

  // Category Budgets
  updateCategoryBudgets: (data: Record<string, number>) => request<any>('/category-budgets', { method: 'PUT', body: JSON.stringify(data) }),
};
