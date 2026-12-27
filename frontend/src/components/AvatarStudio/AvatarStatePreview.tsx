import React, { useState } from 'react';
import {
  LayeredTeacherAvatar,
  AvatarStateType,
  MouthShapeType,
  TeacherCharacterId,
} from './LayeredTeacherAvatar';
import { PersonalAvatarStudio } from './PersonalAvatarStudio';
import { TeacherAvatar3D } from '../TeacherAvatar3D';

const AVATAR_STATES: { id: AvatarStateType; label: string; desc: string }[] = [
  { id: 'idle', label: 'Idle', desc: 'Gentle breathing and friendly expression' },
  { id: 'blinking', label: 'Blinking', desc: 'Natural eye blink frame' },
  { id: 'speaking', label: 'Speaking', desc: 'Active mouth movement and slight head motion' },
  { id: 'listening', label: 'Listening', desc: 'Head tilted slightly, mouth closed' },
  { id: 'explaining', label: 'Explaining', desc: 'Both-hands open teaching gesture' },
  { id: 'pointing', label: 'Pointing', desc: 'Points toward the blackboard on the right' },
  { id: 'celebration', label: 'Celebration', desc: 'Big smile and raised celebratory hands' },
];

const MOUTH_SHAPES: MouthShapeType[] = [
  'closed',
  'slightly_open',
  'open',
  'wide',
  'smile',
];

export const AvatarStatePreview: React.FC = () => {
  const [selectedState, setSelectedState] = useState<AvatarStateType>('idle');
  const [selectedMouth, setSelectedMouth] = useState<MouthShapeType>('smile');
  const [character, setCharacter] = useState<TeacherCharacterId>('maya');
  const [showComparison, setShowComparison] = useState(true);

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-indigo-100 shadow-lg space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
            Phase 2 Deliverable • Original Layered Assets
          </span>
          <h3 className="text-xl font-black text-slate-800 mt-0.5">
            Avatar Studio — Character & State Preview
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Lightweight 2D layered SVG avatar (independent of TTS). Compare side-by-side with the existing TeacherAvatar3D.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setCharacter('maya')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
              character === 'maya'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            Teacher Maya
          </button>
          <button
            onClick={() => setCharacter('arjun')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
              character === 'arjun'
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            Teacher Arjun (Preview)
          </button>
        </div>
      </div>

      {/* HeyGen-Style Personal Avatar Studio (Photo + Script + Lip-Sync) */}
      <PersonalAvatarStudio />

      {/* Preview Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 bg-gradient-to-b from-sky-50 to-amber-50/70 rounded-3xl p-6 border-2 border-slate-200 flex flex-col items-center justify-center min-h-[300px] space-y-4">
          <div className="flex flex-wrap items-center justify-center gap-8">
            <div className="flex flex-col items-center">
              <span className="text-[11px] font-bold text-indigo-700 bg-indigo-100 px-2.5 py-0.5 rounded-full mb-2">
                New Layered Avatar (Phase 2)
              </span>
              <LayeredTeacherAvatar
                state={selectedState}
                mouthShape={selectedMouth}
                character={character}
                size="md"
              />
            </div>

            {showComparison && (
              <div className="flex flex-col items-center opacity-90">
                <span className="text-[11px] font-bold text-slate-600 bg-slate-200 px-2.5 py-0.5 rounded-full mb-2">
                  Existing TeacherAvatar3D
                </span>
                <TeacherAvatar3D
                  isSpeaking={selectedState === 'speaking'}
                  status={selectedState === 'celebration' ? 'CORRECT' : 'NORMAL'}
                />
              </div>
            )}
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer pt-2">
            <input
              type="checkbox"
              checked={showComparison}
              onChange={(e) => setShowComparison(e.target.checked)}
              className="rounded border-slate-300"
            />
            Show side-by-side comparison with existing TeacherAvatar3D
          </label>
        </div>

        {/* State & Mouth Controls */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider mb-2">
              1. Animation States (State-Based)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {AVATAR_STATES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedState(s.id)}
                  className={`p-2.5 rounded-xl text-left border text-xs transition-all ${
                    selectedState === s.id
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="font-extrabold">{s.label}</div>
                  <div className={`text-[10px] mt-0.5 ${selectedState === s.id ? 'text-indigo-100' : 'text-slate-500'}`}>
                    {s.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider mb-2">
              2. Mouth Shapes (For Lip-Sync Engine)
            </h4>
            <div className="flex flex-wrap gap-2">
              {MOUTH_SHAPES.map((m) => (
                <button
                  key={m}
                  onClick={() => setSelectedMouth(m)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                    selectedMouth === m
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {m.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
