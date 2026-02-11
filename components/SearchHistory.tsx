
import React from 'react';
import { History, ArrowRight } from 'lucide-react';

interface Props {
  items: string[];
  onSelect: (city: string) => void;
}

const SearchHistory: React.FC<Props> = ({ items, onSelect }) => {
  if (items.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl shadow-sm border p-5">
      <div className="flex items-center gap-2 mb-4 text-slate-400">
        <History className="w-4 h-4" />
        <span className="text-[10px] font-bold uppercase tracking-widest">Recent Queries</span>
      </div>
      <div className="space-y-2">
        {items.map((city, idx) => (
          <button
            key={idx}
            onClick={() => onSelect(city)}
            className="w-full flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition-all group text-xs font-bold text-slate-700 border border-transparent hover:border-slate-100"
          >
            {city}
            <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
          </button>
        ))}
      </div>
    </div>
  );
};

export default SearchHistory;
