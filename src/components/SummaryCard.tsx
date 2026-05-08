import React from 'react';
import { TrendingUp, TrendingDown, Info } from 'lucide-react';

interface SummaryCardProps {
  icon: React.ReactNode;
  title: string;
  value: string;
  change?: { value: string; positive: boolean };
  subtitle?: string;
  info?: string;
  iconColor?: string;
  iconBg?: string;
}

export default function SummaryCard({ icon, title, value, change, subtitle, info, iconColor, iconBg }: SummaryCardProps) {
  return (
    <div className="bg-white rounded-xl p-4 flex-1 min-w-[180px] shadow-sm border border-gray-100/80 relative">
      {info && (
        <button className="absolute top-3 right-3 text-gray-300 hover:text-gray-500" title={info}>
          <Info size={16} />
        </button>
      )}
      <div className="flex items-start gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{
            backgroundColor: iconBg || '#eef6f3',
            color: iconColor || '#1a7a5e',
          }}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-xs text-gray-500 truncate">{title}</p>
          <p className="text-xl font-bold text-gray-900 mt-0.5">{value}</p>
          {change && (
            <div className={`flex items-center gap-1 mt-1 text-xs font-medium ${change.positive ? 'text-emerald-600' : 'text-red-500'}`}>
              {change.positive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              <span>{change.value}</span>
            </div>
          )}
          {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}
