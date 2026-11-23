import React from 'react';
import { Sparkles, User, ShieldCheck } from 'lucide-react';
import { ChildProfile } from '../types';

interface Props {
  currentTab: 'child' | 'parent';
  onTabChange: (tab: 'child' | 'parent') => void;
  profile: ChildProfile | null;
}

export const Navbar: React.FC<Props> = ({ currentTab, onTabChange, profile }) => {
  return (
    <header className="bg-white/90 backdrop-blur-md border-b border-amber-200/70 sticky top-0 z-30 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center space-x-2.5 cursor-pointer" onClick={() => onTabChange('child')}>
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-white shadow-md shadow-emerald-200">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-1.5">
              LearnMate <span className="text-emerald-600">AI</span>
            </h1>
            <p className="text-[11px] font-semibold text-slate-500 hidden sm:block">
              Your child's personal AI learning companion
            </p>
          </div>
        </div>

        {/* Center / Right controls */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Active Child Pill */}
          {profile && (
            <div className="flex items-center space-x-1.5 bg-amber-100 text-amber-900 px-3 py-1.5 rounded-full text-xs font-bold border border-amber-200">
              <User className="w-3.5 h-3.5 text-amber-700" />
              <span>{profile.name} (Age {profile.age})</span>
            </div>
          )}

          {/* Mode Switch Buttons */}
          <div className="bg-slate-100 p-1 rounded-xl flex items-center space-x-1 border border-slate-200">
            <button
              onClick={() => onTabChange('child')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                currentTab === 'child'
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              🎓 Child Classroom
            </button>
            <button
              onClick={() => onTabChange('parent')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                currentTab === 'parent'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Parent Hub
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
