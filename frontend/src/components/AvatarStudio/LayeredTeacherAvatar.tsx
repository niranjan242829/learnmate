import React from 'react';

export type AvatarStateType =
  | 'idle'
  | 'blinking'
  | 'speaking'
  | 'listening'
  | 'explaining'
  | 'pointing'
  | 'celebration';

export type MouthShapeType =
  | 'closed'
  | 'slightly_open'
  | 'open'
  | 'wide'
  | 'smile';

export type TeacherCharacterId = 'maya' | 'arjun';

interface LayeredTeacherAvatarProps {
  state?: AvatarStateType;
  mouthShape?: MouthShapeType;
  character?: TeacherCharacterId;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-32 h-36',
  md: 'w-48 h-56',
  lg: 'w-64 h-72',
};

/**
 * Original layered SVG Teacher Avatar (Phase 2).
 * Built from scratch with independent layers (body, arms, head, eyes, mouth, effects)
 * so it can be driven by any state or lip-sync timeline without depending on a specific TTS engine.
 */
export const LayeredTeacherAvatar: React.FC<LayeredTeacherAvatarProps> = ({
  state = 'idle',
  mouthShape,
  character = 'maya',
  size = 'md',
  className = '',
}) => {
  const isMaya = character === 'maya';

  // Character palette
  const palette = isMaya
    ? {
        skin: '#fde0b6',
        skinShadow: '#f3c186',
        hair: '#3f2414',
        coat: '#0d9488',
        coatDark: '#0f766e',
        shirt: '#fef3c7',
        glasses: '#e11d48',
        label: 'Teacher Maya',
      }
    : {
        skin: '#f6cca0',
        skinShadow: '#dfa875',
        hair: '#1e293b',
        coat: '#2563eb',
        coatDark: '#1d4ed8',
        shirt: '#f8fafc',
        glasses: '#334155',
        label: 'Teacher Arjun',
      };

  // Resolve effective mouth shape deterministically from state
  const activeMouth: MouthShapeType =
    state === 'listening'
      ? 'closed'
      : state === 'celebration'
      ? 'wide'
      : mouthShape || (state === 'speaking' ? 'open' : state === 'explaining' || state === 'pointing' ? 'slightly_open' : 'smile');

  const eyesClosed = state === 'blinking';
  const headTransform =
    state === 'listening'
      ? 'rotate(-5 110 105)'
      : state === 'pointing'
      ? 'rotate(3 110 105)'
      : state === 'explaining'
      ? 'rotate(1.5 110 105)'
      : 'rotate(0 110 105)';

  return (
    <div className={`relative inline-flex flex-col items-center select-none ${className}`}>
      <div className={`${SIZE_CLASSES[size]} relative flex items-center justify-center`}>
        <svg viewBox="0 0 220 250" className="w-full h-full overflow-visible">
          {/* LAYER 1: Ambient Backdrop */}
          <ellipse cx="110" cy="238" rx="68" ry="8" fill="#0f172a" opacity="0.08" />

          {/* LAYER 2: Back Hair (Maya) */}
          {isMaya && (
            <g id="layer-back-hair" transform={headTransform} className="transition-transform duration-300">
              <path
                d="M 62 92 Q 55 34 110 34 Q 165 34 158 92 Q 172 138 152 162 L 68 162 Q 48 138 62 92 Z"
                fill={palette.hair}
              />
            </g>
          )}

          {/* LAYER 3: Torso & Professional Coat (Gentle breathing in idle) */}
          <g
            id="layer-body"
            className={state === 'idle' ? 'animate-pulse' : ''}
            style={state === 'idle' ? { animationDuration: '4s' } : undefined}
          >
            {/* Torso */}
            <path
              d="M 52 232 L 58 175 Q 62 152 110 152 Q 158 152 162 175 L 168 232 Z"
              fill={palette.coat}
            />
            {/* Inner Collar */}
            <polygon points="110,152 92,195 128,195" fill={palette.shirt} />
            {/* Lapels */}
            <polygon points="92,154 78,192 96,195" fill={palette.coatDark} />
            <polygon points="128,154 142,192 124,195" fill={palette.coatDark} />
            {/* Friendly Name Badge */}
            <rect x="128" y="188" width="22" height="10" rx="3" fill="#fde047" stroke="#ca8a04" strokeWidth="1" />
          </g>

          {/* LAYER 4: Arms & Gestures (State-based) */}
          <g id="layer-arms" className="transition-all duration-300">
            {state === 'pointing' ? (
              <>
                {/* Left arm resting */}
                <path d="M 58 175 Q 42 200 54 226" stroke={palette.coatDark} strokeWidth="16" strokeLinecap="round" fill="none" />
                <circle cx="55" cy="227" r="8" fill={palette.skin} />
                {/* Right arm pointing toward blackboard */}
                <path d="M 160 172 Q 186 156 208 134" stroke={palette.coat} strokeWidth="16" strokeLinecap="round" fill="none" />
                <circle cx="210" cy="132" r="8" fill={palette.skin} />
                <line x1="212" y1="130" x2="224" y2="122" stroke={palette.skin} strokeWidth="5" strokeLinecap="round" />
              </>
            ) : state === 'explaining' ? (
              <>
                {/* Both hands open explaining gesture */}
                <path d="M 58 175 Q 32 182 28 156" stroke={palette.coat} strokeWidth="15" strokeLinecap="round" fill="none" />
                <circle cx="27" cy="153" r="8" fill={palette.skin} />
                <path d="M 162 175 Q 188 182 192 156" stroke={palette.coat} strokeWidth="15" strokeLinecap="round" fill="none" />
                <circle cx="193" cy="153" r="8" fill={palette.skin} />
              </>
            ) : state === 'speaking' ? (
              <>
                {/* Left arm resting, right hand gentle speaking gesture */}
                <path d="M 58 175 Q 44 202 54 226" stroke={palette.coatDark} strokeWidth="15" strokeLinecap="round" fill="none" />
                <circle cx="55" cy="227" r="8" fill={palette.skin} />
                <path d="M 162 175 Q 186 184 190 162" stroke={palette.coat} strokeWidth="15" strokeLinecap="round" fill="none" />
                <circle cx="191" cy="159" r="8" fill={palette.skin} />
              </>
            ) : state === 'celebration' ? (
              <g className="animate-bounce" style={{ animationDuration: '0.8s' }}>
                {/* Both arms raised high */}
                <path d="M 58 172 Q 30 132 34 104" stroke={palette.coat} strokeWidth="15" strokeLinecap="round" fill="none" />
                <circle cx="34" cy="100" r="8.5" fill={palette.skin} />
                <path d="M 162 172 Q 190 132 186 104" stroke={palette.coat} strokeWidth="15" strokeLinecap="round" fill="none" />
                <circle cx="186" cy="100" r="8.5" fill={palette.skin} />
              </g>
            ) : (
              <>
                {/* Idle / Blinking / Listening: relaxed arms */}
                <path d="M 58 175 Q 44 202 54 226" stroke={palette.coatDark} strokeWidth="15" strokeLinecap="round" fill="none" />
                <circle cx="55" cy="227" r="8" fill={palette.skin} />
                <path d="M 162 175 Q 176 202 166 226" stroke={palette.coatDark} strokeWidth="15" strokeLinecap="round" fill="none" />
                <circle cx="165" cy="227" r="8" fill={palette.skin} />
              </>
            )}
          </g>

          {/* LAYER 5: Neck & Head */}
          <g id="layer-head" transform={headTransform} className="transition-transform duration-300">
            {/* Neck */}
            <rect x="99" y="132" width="22" height="26" rx="6" fill={palette.skinShadow} />
            {/* Ears */}
            <circle cx="67" cy="98" r="8" fill={palette.skinShadow} />
            <circle cx="153" cy="98" r="8" fill={palette.skinShadow} />

            {/* Face */}
            <ellipse cx="110" cy="94" rx="43" ry="46" fill={palette.skin} />

            {/* Cheeks */}
            <circle cx="80" cy="108" r="6.5" fill="#fb7185" opacity="0.32" />
            <circle cx="140" cy="108" r="6.5" fill="#fb7185" opacity="0.32" />

            {/* Front Hair */}
            {isMaya ? (
              <path
                d="M 67 84 Q 88 56 110 66 Q 134 56 153 84 Q 152 44 110 42 Q 68 44 67 84 Z"
                fill={palette.hair}
              />
            ) : (
              <path
                d="M 67 80 Q 82 52 110 54 Q 138 52 153 80 Q 150 42 110 40 Q 70 42 67 80 Z"
                fill={palette.hair}
              />
            )}

            {/* Eyebrows */}
            <path d="M 80 79 Q 90 74 100 79" stroke={palette.hair} strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M 120 79 Q 130 74 140 79" stroke={palette.hair} strokeWidth="3" strokeLinecap="round" fill="none" />

            {/* LAYER 6: Eyes (Open vs Blinking) */}
            <g id="layer-eyes">
              {eyesClosed ? (
                <>
                  <path d="M 81 94 Q 90 100 99 94" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" fill="none" />
                  <path d="M 121 94 Q 130 100 139 94" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" fill="none" />
                </>
              ) : (
                <>
                  <circle cx="90" cy="93" r="5" fill="#1e293b" />
                  <circle cx="130" cy="93" r="5" fill="#1e293b" />
                  <circle cx="92" cy="91" r="1.8" fill="#ffffff" />
                  <circle cx="132" cy="91" r="1.8" fill="#ffffff" />
                </>
              )}
            </g>

            {/* Glasses (Maya signature) */}
            {isMaya && (
              <g id="layer-glasses">
                <rect x="76" y="83" width="27" height="20" rx="6" fill="#ffffff" fillOpacity="0.18" stroke={palette.glasses} strokeWidth="2.8" />
                <rect x="117" y="83" width="27" height="20" rx="6" fill="#ffffff" fillOpacity="0.18" stroke={palette.glasses} strokeWidth="2.8" />
                <line x1="103" y1="92" x2="117" y2="92" stroke={palette.glasses} strokeWidth="2.8" />
              </g>
            )}

            {/* Nose */}
            <path d="M 110 96 Q 114 104 108 106" stroke={palette.skinShadow} strokeWidth="2.5" strokeLinecap="round" fill="none" />

            {/* LAYER 7: Mouth Shapes */}
            <g id="layer-mouth">
              {activeMouth === 'closed' && (
                <path d="M 98 118 Q 110 122 122 118" stroke="#9f1239" strokeWidth="3" strokeLinecap="round" fill="none" />
              )}
              {activeMouth === 'smile' && (
                <path d="M 96 116 Q 110 128 124 116" stroke="#9f1239" strokeWidth="3.2" strokeLinecap="round" fill="none" />
              )}
              {activeMouth === 'slightly_open' && (
                <ellipse cx="110" cy="119" rx="8" ry="4" fill="#9f1239" />
              )}
              {activeMouth === 'open' && (
                <>
                  <ellipse cx="110" cy="120" rx="10" ry="7" fill="#881337" />
                  <ellipse cx="110" cy="124" rx="6" ry="2.5" fill="#fb7185" />
                </>
              )}
              {activeMouth === 'wide' && (
                <>
                  <path d="M 95 115 Q 110 135 125 115 Z" fill="#881337" />
                  <path d="M 98 115 Q 110 119 122 115 Z" fill="#ffffff" />
                </>
              )}
            </g>
          </g>

          {/* LAYER 8: Celebration Sparkles */}
          {state === 'celebration' && (
            <g id="layer-effects">
              <text x="16" y="75" fontSize="18">⭐</text>
              <text x="184" y="75" fontSize="18">🎉</text>
            </g>
          )}
        </svg>
      </div>

      {/* Character Name Pill */}
      <span className="mt-1 px-3 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-xs font-extrabold border border-emerald-200">
        {palette.label}
      </span>
    </div>
  );
};
