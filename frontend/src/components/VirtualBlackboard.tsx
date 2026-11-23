import React from 'react';

interface Props {
  title: string;
  notes: string;
}

export const VirtualBlackboard: React.FC<Props> = ({ title, notes }) => {
  return (
    <div className="w-full rounded-2xl bg-gradient-to-r from-amber-800 to-amber-900 p-3 shadow-2xl border-4 border-amber-950">
      {/* Blackboard inner surface */}
      <div className="rounded-xl bg-[#132c21] p-4 sm:p-6 text-white min-h-[170px] shadow-inner relative border border-emerald-950/60 overflow-hidden">
        {/* Subtle chalk dust effect */}
        <div className="absolute inset-0 bg-white/[0.02] pointer-events-none" />

        {/* Board Header */}
        <div className="flex items-center justify-between border-b border-emerald-800/80 pb-2 mb-3">
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <h3 className="text-base sm:text-lg font-bold text-amber-200 tracking-wide font-mono">
              📋 {title}
            </h3>
          </div>
          <div className="text-[11px] text-emerald-300 font-mono bg-emerald-900/60 px-2 py-0.5 rounded border border-emerald-700/50">
            Blackboard Notes
          </div>
        </div>

        {/* Board Body */}
        <div className="whitespace-pre-line text-sm sm:text-base leading-relaxed text-emerald-50/95 font-medium tracking-wide">
          {notes}
        </div>

        {/* Bottom chalk tray detail */}
        <div className="absolute bottom-1 right-3 flex items-center space-x-1.5 opacity-60">
          <div className="w-5 h-1.5 bg-white rounded-sm shadow" />
          <div className="w-4 h-1.5 bg-yellow-200 rounded-sm shadow" />
          <div className="w-3 h-1.5 bg-pink-300 rounded-sm shadow" />
        </div>
      </div>
    </div>
  );
};
