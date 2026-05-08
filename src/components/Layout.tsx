import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import type { ActivePage } from '../types';
import {
  LayoutDashboard, CreditCard, PiggyBank, TrendingUp, Landmark,
  Banknote, Calculator, Settings, ChevronLeft, ChevronRight, Users, Lock, Shield,
  RefreshCw, Monitor, ChevronDown, LogOut
} from 'lucide-react';

const navItems: Array<{ id: ActivePage; label: string; icon: React.ReactNode }> = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
  { id: 'expenses', label: 'Expenses', icon: <CreditCard size={20} /> },
  { id: 'savings', label: 'Savings', icon: <PiggyBank size={20} /> },
  { id: 'investments', label: 'Investments', icon: <TrendingUp size={20} /> },
  { id: 'pension', label: 'Pension', icon: <Landmark size={20} /> },
  { id: 'income', label: 'Income', icon: <Banknote size={20} /> },
  { id: 'retirement', label: 'Retirement Simulator', icon: <Calculator size={20} /> },
  { id: 'settings', label: 'Settings', icon: <Settings size={20} /> },
];

const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const pageTitles: Record<ActivePage, string> = {
  dashboard: 'Financial Control Dashboard',
  expenses: 'Expenses',
  savings: 'Savings',
  investments: 'Investments',
  pension: 'Pension',
  income: 'Income',
  retirement: 'Retirement Simulator',
  settings: 'Settings',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  const { activePage, setActivePage, state, setSelectedDate } = useApp();
  const { user, logout } = useAuth();
  const initials = user ? `${user.firstName[0]}${user.lastName[0]}` : '??';
  const [year, month] = state.selectedDate.split('-').map(Number);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(year);
  const datePickerRef = useRef<HTMLDivElement>(null);

  // Close picker when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (datePickerRef.current && !datePickerRef.current.contains(e.target as Node)) {
        setDatePickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const prevMonth = () => {
    const d = new Date(year, month - 2, 1);
    setSelectedDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };
  const nextMonth = () => {
    const d = new Date(year, month, 1);
    setSelectedDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };
  const selectMonth = (m: number) => {
    setSelectedDate(`${pickerYear}-${String(m).padStart(2, '0')}`);
    setDatePickerOpen(false);
  };
  const togglePicker = () => {
    setPickerYear(year);
    setDatePickerOpen(o => !o);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#f5f6fa]">
      {/* Sidebar — dark navy */}
      <aside className="w-56 flex flex-col shrink-0" style={{ background: '#1a2332' }}>
        {/* Logo */}
        <div className="px-5 py-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: '#2dd4a8' }}>
              <Shield size={18} className="text-white" />
            </div>
            <span className="font-bold text-white text-lg tracking-tight">Finance Playground</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-2 px-3 space-y-0.5">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                activePage === item.id
                  ? 'font-medium'
                  : 'hover:bg-white/5'
              }`}
              style={
                activePage === item.id
                  ? { background: '#3b5998', color: '#fff' }
                  : { color: '#8b97a8' }
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Household */}
        <div className="px-3 py-3 mx-3 border-t border-white/10">
          <div className="flex items-center gap-2.5 px-2 py-2">
            <Users size={18} className="text-gray-400" />
            <div className="flex-1">
              <p className="text-[10px] text-gray-500">Household</p>
              <p className="text-xs font-medium text-gray-300">{user?.household || 'My Household'}</p>
            </div>
            <ChevronDown size={14} className="text-gray-500" />
          </div>
        </div>

        {/* Security */}
        <div className="px-3 py-4 mx-3 border-t border-white/10">
          <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg" style={{ background: 'rgba(45, 212, 168, 0.08)' }}>
            <Shield size={16} style={{ color: '#2dd4a8' }} />
            <div>
              <p className="text-[11px] font-medium" style={{ color: '#2dd4a8' }}>Your data is secure</p>
              <p className="text-[10px] text-gray-500">256-bit encryption</p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-2 mt-2">
            <span className="w-2 h-2 rounded-full" style={{ background: '#2dd4a8' }} />
            <p className="text-[10px] text-gray-400">Encrypted backup active</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-gray-200/60 px-6 py-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            {/* Date Selector */}
            <div className="relative" ref={datePickerRef}>
              <button
                onClick={togglePicker}
                className="flex items-center gap-2 bg-white rounded-lg px-3 py-1.5 border border-gray-200 hover:bg-gray-50 transition-colors"
              >
                <span className="text-sm text-gray-400">📅</span>
                <span className="text-sm font-semibold text-gray-800 min-w-[100px] text-center">
                  {monthNames[month - 1]} {year}
                </span>
                <ChevronDown size={14} className={`text-gray-400 transition-transform ${datePickerOpen ? 'rotate-180' : ''}`} />
              </button>

              {datePickerOpen && (
                <div className="absolute top-full left-0 mt-1 bg-white rounded-xl shadow-lg border border-gray-200 p-3 z-50 w-[260px]">
                  {/* Year selector */}
                  <div className="flex items-center justify-between mb-3">
                    <button onClick={() => setPickerYear(y => y - 1)} className="p-1 hover:bg-gray-100 rounded-md">
                      <ChevronLeft size={16} className="text-gray-500" />
                    </button>
                    <span className="text-sm font-semibold text-gray-800">{pickerYear}</span>
                    <button onClick={() => setPickerYear(y => y + 1)} className="p-1 hover:bg-gray-100 rounded-md">
                      <ChevronRight size={16} className="text-gray-500" />
                    </button>
                  </div>
                  {/* Month grid */}
                  <div className="grid grid-cols-3 gap-1">
                    {monthNames.map((name, i) => {
                      const m = i + 1;
                      const isSelected = pickerYear === year && m === month;
                      return (
                        <button
                          key={name}
                          onClick={() => selectMonth(m)}
                          className={`px-2 py-1.5 text-xs rounded-lg transition-colors ${
                            isSelected
                              ? 'text-white font-medium'
                              : 'text-gray-600 hover:bg-gray-100'
                          }`}
                          style={isSelected ? { background: '#1a7a5e' } : undefined}
                        >
                          {name.slice(0, 3)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button onClick={prevMonth} className="p-1 hover:bg-gray-100 rounded-md border border-gray-200"><ChevronLeft size={14} className="text-gray-500" /></button>
              <button onClick={nextMonth} className="p-1 hover:bg-gray-100 rounded-md border border-gray-200"><ChevronRight size={14} className="text-gray-500" /></button>
            </div>

            {/* Sync Status */}
            <div className="flex items-center gap-2 text-xs text-gray-500 ml-6 bg-gray-50 px-3 py-1.5 rounded-full">
              <RefreshCw size={13} className="text-gray-400" />
              <span>Synced just now</span>
              <span className="w-2 h-2 rounded-full bg-green-400" />
            </div>

            {/* Available devices */}
            <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 px-3 py-1.5 rounded-full">
              <Monitor size={13} className="text-gray-400" />
              <span>Available on 3 devices</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full overflow-hidden bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-xs font-bold shadow-sm">
              {initials}
            </div>
            <span className="text-sm font-medium text-gray-700">Hello, {user?.firstName || 'User'}</span>
            <button onClick={logout} className="p-1.5 hover:bg-gray-100 rounded-md text-gray-400 hover:text-gray-600 ml-1" title="Sign out">
              <LogOut size={16} />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">{pageTitles[activePage]}</h1>
          {children}
        </main>

        {/* Footer */}
        <footer className="bg-white border-t border-gray-200/60 px-6 py-2.5 flex items-center justify-between text-[11px] text-gray-400 shrink-0">
          <div className="flex items-center gap-1.5">
            <Lock size={11} className="text-gray-400" />
            <span>All data is encrypted end-to-end. Your financial information is private and secure.</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span>Last backup: Today, 08:42</span>
            <span className="w-2 h-2 rounded-full bg-green-400" />
          </div>
        </footer>
      </div>
    </div>
  );
}
