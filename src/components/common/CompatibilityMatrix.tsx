import React, { useState } from 'react';
import { BloodGroup } from '../../types';
import { COMPATIBILITY_DATA } from '../../data/mockData';
import { BloodGroupBadge } from './BloodGroupBadge';
import { Check, ShieldAlert, ArrowRight, Info } from 'lucide-react';

const BLOOD_GROUPS: BloodGroup[] = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

export const CompatibilityMatrix: React.FC = () => {
  const [selectedGroup, setSelectedGroup] = useState<BloodGroup>('O-');
  const info = COMPATIBILITY_DATA[selectedGroup];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 shadow-xs w-full min-w-0" id="compatibility-matrix-container">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 sm:pb-6 border-b border-slate-100">
        <div className="min-w-0">
          <span className="text-xs font-bold uppercase tracking-wider text-[#B4232C]">Interactive Guide</span>
          <h3 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">Blood Compatibility Explorer</h3>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">Select any blood group to inspect transfusion giving & receiving pathways.</p>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-8 lg:flex lg:flex-wrap gap-1.5 p-1.5 bg-slate-50 border border-slate-200 rounded-xl w-full lg:w-auto shrink-0">
          {BLOOD_GROUPS.map((bg) => (
            <button
              key={bg}
              id={`select-compat-${bg.replace('+', 'pos').replace('-', 'neg')}`}
              onClick={() => setSelectedGroup(bg)}
              className={`px-2.5 sm:px-3 py-1.5 text-xs font-bold rounded-lg transition-all text-center cursor-pointer ${
                selectedGroup === bg
                  ? 'bg-[#B4232C] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              {bg}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 mt-5 sm:mt-6">
        {/* Selected group highlights */}
        <div className="lg:col-span-4 bg-gradient-to-br from-red-50 to-white p-4 sm:p-5 rounded-xl border border-red-100 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex items-center gap-3 min-w-0">
              <BloodGroupBadge group={selectedGroup} size="xl" />
              <div className="min-w-0">
                <span className="text-[11px] sm:text-xs uppercase font-semibold text-slate-500 block">Selected Type</span>
                <h4 className="text-base sm:text-lg font-bold text-slate-900 truncate">{selectedGroup} Blood Group</h4>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 mt-3.5 sm:mt-4 leading-relaxed">{info.description}</p>
            <div className="mt-4 pt-3 border-t border-red-100 text-xs font-medium text-slate-600 flex items-start sm:items-center gap-1.5">
              <Info className="w-4 h-4 text-[#B4232C] shrink-0 mt-0.5 sm:mt-0" />
              <span>{info.rarity}</span>
            </div>
          </div>

          <div className="mt-5 sm:mt-6 pt-3.5 sm:pt-4 border-t border-red-100/80 text-[11px] text-slate-500 leading-normal flex items-start gap-1.5">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>Blood compatibility must always be cross-matched by certified hospital blood bank staff before transfusion.</span>
          </div>
        </div>

        {/* Giving & Receiving breakdown */}
        <div className="lg:col-span-8 space-y-4 sm:space-y-5 min-w-0">
          {/* Can give to */}
          <div className="bg-slate-50/80 p-3.5 sm:p-5 rounded-xl border border-slate-200/80">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2 mb-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0" />
                <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                  Can Donate Red Blood Cells To ({info.canGiveTo.length} types)
                </h4>
              </div>
              <span className="text-[11px] sm:text-xs text-slate-500 font-mono shrink-0">GIVER → RECIPIENT</span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 sm:gap-2">
              {BLOOD_GROUPS.map((bg) => {
                const canGive = info.canGiveTo.includes(bg);
                return (
                  <div
                    key={`give-${bg}`}
                    className={`flex flex-col items-center justify-center p-2 sm:p-2.5 rounded-lg border text-center transition-all ${
                      canGive
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-bold shadow-xs'
                        : 'bg-white border-slate-200 text-slate-300 opacity-40'
                    }`}
                  >
                    <span className="text-xs">{bg}</span>
                    {canGive && <Check className="w-3.5 h-3.5 text-emerald-600 mt-1" />}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Can receive from */}
          <div className="bg-slate-50/80 p-3.5 sm:p-5 rounded-xl border border-slate-200/80">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2 mb-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-[#B4232C] shrink-0" />
                <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                  Can Safely Receive Red Blood Cells From ({info.canReceiveFrom.length} types)
                </h4>
              </div>
              <span className="text-[11px] sm:text-xs text-slate-500 font-mono shrink-0">DONOR → RECIPIENT</span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 sm:gap-2">
              {BLOOD_GROUPS.map((bg) => {
                const canReceive = info.canReceiveFrom.includes(bg);
                return (
                  <div
                    key={`recv-${bg}`}
                    className={`flex flex-col items-center justify-center p-2 sm:p-2.5 rounded-lg border text-center transition-all ${
                      canReceive
                        ? 'bg-red-50 border-red-300 text-red-950 font-bold shadow-xs'
                        : 'bg-white border-slate-200 text-slate-300 opacity-40'
                    }`}
                  >
                    <span className="text-xs">{bg}</span>
                    {canReceive && <Check className="w-3.5 h-3.5 text-[#B4232C] mt-1" />}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
