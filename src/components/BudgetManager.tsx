import { useState } from 'react';
import { useApp } from '../context/AppContext';
import type { Category } from '../types';
import Modal, { FormField, FormInput, FormButtons } from './Modal';
import { Plus, Pencil, Tag } from 'lucide-react';

const fmt = (n: number) => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

const ICON_OPTIONS = ['🏠', '⚡', '🛒', '🚗', '🎬', '💊', '👤', '🏡', '🎓', '📦', '💳', '🎮', '✈️', '🍔', '👶', '🐾', '💼', '🎁', '📱', '🏋️'];

export default function BudgetManager() {
  const ctx = useApp();
  const { categories, categoryBudgets } = ctx.state;

  // Category modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('📦');
  const [catColor, setCatColor] = useState('#6b7280');

  // Budget editing
  const [budgetEdits, setBudgetEdits] = useState<Record<string, string>>({});
  const [budgetDirty, setBudgetDirty] = useState(false);

  const openAddCategory = () => {
    setEditingCat(null);
    setCatName('');
    setCatIcon('📦');
    setCatColor('#6b7280');
    setCatModalOpen(true);
  };

  const openEditCategory = (cat: Category) => {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatIcon(cat.icon);
    setCatColor(cat.color);
    setCatModalOpen(true);
  };

  const handleCatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCat) {
      await ctx.updateCategory({ ...editingCat, name: catName, icon: catIcon, color: catColor });
    } else {
      await ctx.addCategory({ name: catName, icon: catIcon, color: catColor });
    }
    setCatModalOpen(false);
  };

  const handleCatDelete = async () => {
    if (editingCat) {
      await ctx.deleteCategory(editingCat.id);
      setCatModalOpen(false);
    }
  };

  const getBudgetValue = (catName: string) => {
    if (budgetEdits[catName] !== undefined) return budgetEdits[catName];
    return categoryBudgets[catName]?.toString() || '';
  };

  const setBudgetValue = (catName: string, value: string) => {
    setBudgetEdits(prev => ({ ...prev, [catName]: value }));
    setBudgetDirty(true);
  };

  const saveBudgets = () => {
    const newBudgets: Record<string, number> = { ...categoryBudgets };
    for (const [cat, val] of Object.entries(budgetEdits)) {
      const num = parseFloat(val);
      if (isNaN(num) || num <= 0) {
        delete newBudgets[cat];
      } else {
        newBudgets[cat] = num;
      }
    }
    ctx.updateCategoryBudgets(newBudgets);
    setBudgetEdits({});
    setBudgetDirty(false);
  };

  // Get spending per category for current month
  const selectedMonth = ctx.state.selectedDate;
  const monthExpenses = ctx.state.expenses.filter(e => e.date.startsWith(selectedMonth));
  const spentByCategory: Record<string, number> = {};
  monthExpenses.forEach(e => {
    spentByCategory[e.category] = (spentByCategory[e.category] || 0) + e.amount;
  });

  const budgetTotal = Object.values(categoryBudgets).reduce((s, v) => s + v, 0);
  const spentTotal = Object.values(spentByCategory).reduce((s, v) => s + v, 0);

  return (
    <div className="space-y-6">
      {/* Categories Section */}
      <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Tag size={16} className="text-gray-400" />
            <h3 className="text-sm font-semibold text-gray-900">Expense Categories</h3>
            <span className="text-xs text-gray-400">{categories.length} categories</span>
          </div>
          <button onClick={openAddCategory}
            className="flex items-center gap-1.5 px-3 py-1.5 text-white text-xs rounded-lg font-medium"
            style={{ background: '#1a7a5e' }}>
            <Plus size={14} /> Add Category
          </button>
        </div>

        {categories.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm text-gray-400 mb-3">No categories yet. Add some to organize your expenses.</p>
            <button onClick={openAddCategory}
              className="text-xs font-medium px-4 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50">
              Create your first category
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
            {categories.map(cat => (
              <div key={cat.id}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg border border-gray-100 hover:border-gray-200 hover:bg-gray-50 group cursor-pointer transition-colors"
                onClick={() => openEditCategory(cat)}
              >
                <span className="text-base">{cat.icon}</span>
                <span className="text-xs font-medium text-gray-700 flex-1 truncate">{cat.name}</span>
                <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                <Pencil size={11} className="text-gray-300 group-hover:text-gray-500 shrink-0" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Budget Management Section */}
      {categories.length > 0 && (
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-gray-900">Monthly Budgets</h3>
              <p className="text-xs text-gray-400 mt-0.5">
                Total budget: {fmt(budgetTotal)} · Spent this month: {fmt(Math.round(spentTotal))}
                {budgetTotal > 0 && (
                  <span className={` ml-1 font-medium ${spentTotal > budgetTotal ? 'text-red-500' : 'text-green-600'}`}>
                    ({Math.round((spentTotal / budgetTotal) * 100)}%)
                  </span>
                )}
              </p>
            </div>
            {budgetDirty && (
              <button onClick={saveBudgets}
                className="px-4 py-1.5 text-white text-xs rounded-lg font-medium"
                style={{ background: '#1a7a5e' }}>
                Save Budgets
              </button>
            )}
          </div>

          <table className="w-full text-xs">
            <thead>
              <tr className="text-gray-400 border-b border-gray-100">
                <th className="text-left py-2 font-medium">Category</th>
                <th className="text-right py-2 font-medium w-28">Monthly Budget</th>
                <th className="text-right py-2 font-medium w-20">Spent</th>
                <th className="py-2 font-medium w-36">Progress</th>
              </tr>
            </thead>
            <tbody>
              {categories.map(cat => {
                const budget = parseFloat(getBudgetValue(cat.name)) || 0;
                const spent = spentByCategory[cat.name] || 0;
                const progress = budget > 0 ? Math.round((spent / budget) * 100) : 0;
                return (
                  <tr key={cat.id} className="border-b border-gray-50">
                    <td className="py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm">{cat.icon}</span>
                        <span className="text-gray-700 font-medium">{cat.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5">
                      <div className="flex items-center justify-end">
                        <span className="text-gray-400 mr-1">£</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={getBudgetValue(cat.name)}
                          onChange={e => setBudgetValue(cat.name, e.target.value)}
                          placeholder="0"
                          className="w-20 text-right px-2 py-1 border border-gray-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-teal-500/30 focus:border-teal-500"
                        />
                      </div>
                    </td>
                    <td className="py-2.5 text-right text-gray-900 font-medium">
                      {spent > 0 ? fmt(Math.round(spent)) : '—'}
                    </td>
                    <td className="py-2.5">
                      {budget > 0 ? (
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-100 rounded-full h-1.5">
                            <div
                              className={`h-1.5 rounded-full transition-all ${progress > 100 ? 'bg-red-500' : progress > 80 ? 'bg-amber-500' : 'bg-green-500'}`}
                              style={{ width: `${Math.min(100, progress)}%` }}
                            />
                          </div>
                          <span className={`w-8 text-right font-medium ${progress > 100 ? 'text-red-500' : 'text-gray-500'}`}>
                            {progress}%
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-300">No budget set</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Category Modal */}
      <Modal isOpen={catModalOpen} onClose={() => setCatModalOpen(false)}
        title={editingCat ? 'Edit Category' : 'Add Category'}>
        <form onSubmit={handleCatSubmit}>
          <FormField label="Category Name">
            <FormInput value={catName} onChange={e => setCatName(e.target.value)}
              placeholder="e.g. Groceries" required />
          </FormField>

          <FormField label="Icon">
            <div className="grid grid-cols-10 gap-1.5 mt-1">
              {ICON_OPTIONS.map(icon => (
                <button key={icon} type="button"
                  onClick={() => setCatIcon(icon)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-base transition-colors ${
                    catIcon === icon ? 'ring-2 ring-teal-500 bg-teal-50' : 'hover:bg-gray-100 border border-gray-100'
                  }`}>
                  {icon}
                </button>
              ))}
            </div>
          </FormField>

          <FormField label="Color">
            <div className="flex gap-2 mt-1">
              {['#1a7a5e', '#e8802a', '#f5c542', '#7c3aed', '#ef4444', '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1', '#6b7280'].map(c => (
                <button key={c} type="button"
                  onClick={() => setCatColor(c)}
                  className={`w-7 h-7 rounded-full transition-transform ${catColor === c ? 'ring-2 ring-offset-2 ring-teal-500 scale-110' : 'hover:scale-105'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </FormField>

          <FormButtons
            onCancel={() => setCatModalOpen(false)}
            submitLabel={editingCat ? 'Update' : 'Add Category'}
            onDelete={editingCat ? handleCatDelete : undefined}
          />
        </form>
      </Modal>
    </div>
  );
}
