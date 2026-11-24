import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface Props {
  isSpeaking: boolean;
  status?: 'NORMAL' | 'CORRECT' | 'THINKING' | 'ENCOURAGING';
  onToggleVoice?: () => void;
  isVoiceActive?: boolean;
}

export const TeacherAvatar3D: React.FC<Props> = ({
  isSpeaking,
  status = 'NORMAL',
  onToggleVoice,
  isVoiceActive = true
}) => {
  return (
    <div className="relative flex flex-col items-center select-none">
      {/* 3D Depth Card Container */}
      <div className="relative w-40 h-40 sm:w-48 sm:h-48 rounded-full p-2 bg-gradient-to-tr from-emerald-400 via-teal-300 to-amber-200 shadow-[0_15px_30px_-5px_rgba(13,148,136,0.3),inset_0_2px_4px_rgba(255,255,255,0.8)] border-4 border-white/90">
        
        {/* Glow ambient pulse when speaking */}
        {isSpeaking && (
          <div className="absolute inset-0 rounded-full bg-emerald-400/30 animate-ping pointer-events-none" style={{ animationDuration: '2s' }} />
        )}

        {/* 3D SVG Illustrated Teacher Maya */}
        <div className={`w-full h-full rounded-full overflow-hidden bg-gradient-to-b from-sky-100 via-amber-50 to-emerald-100 relative shadow-inner transition-transform duration-300 ${
          status === 'CORRECT' ? 'scale-105' : 'hover:scale-102'
        }`}>
          <svg viewBox="0 0 200 200" className="w-full h-full">
            <defs>
              <radialGradient id="faceShade" cx="50%" cy="45%" r="50%">
                <stop offset="0%" stopColor="#fff1d6" />
                <stop offset="85%" stopColor="#fcd39a" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.4" />
              </radialGradient>
              <linearGradient id="hairGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#633716" />
                <stop offset="50%" stopColor="#3d1e08" />
                <stop offset="100%" stopColor="#241002" />
              </linearGradient>
              <linearGradient id="coatGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#0d9488" />
                <stop offset="100%" stopColor="#064e3b" />
              </linearGradient>
              <filter id="shadow3d" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="4" stdDeviation="3" floodColor="#000" floodOpacity="0.2" />
              </filter>
            </defs>

            {/* Hair Back 3D */}
            <path
              d="M 45 105 Q 40 35 100 35 Q 160 35 155 105 Q 170 150 145 185 L 55 185 Q 30 150 45 105 Z"
              fill="url(#hairGrad)"
              filter="url(#shadow3d)"
            />

            {/* Cheerful waving arms on CORRECT */}
            {status === 'CORRECT' ? (
              <g className="animate-bounce" style={{ animationDuration: '0.8s' }}>
                <path d="M 35 170 Q 20 140 25 125 Q 32 120 40 135 L 55 165 Z" fill="#0d9488" />
                <circle cx="23" cy="122" r="7" fill="#fcd39a" />
                <path d="M 165 170 Q 180 140 175 125 Q 168 120 160 135 L 145 165 Z" fill="#0d9488" />
                <circle cx="177" cy="122" r="7" fill="#fcd39a" />
              </g>
            ) : null}

            {/* Torso & Teacher Coat */}
            <path d="M 35 195 Q 100 160 165 195 L 180 220 L 20 220 Z" fill="url(#coatGrad)" />
            {/* White/Yellow Inner Blouse */}
            <polygon points="100,165 82,195 118,195" fill="#fef9c3" />
            <polygon points="100,168 94,195 106,195" fill="#fef08a" />
            <circle cx="100" cy="180" r="2.5" fill="#0d9488" />

            {/* Neck 3D */}
            <rect x="89" y="138" width="22" height="28" fill="#fcd39a" rx="4" />
            <path d="M 89 148 Q 100 155 111 148 L 111 155 Q 100 162 89 155 Z" fill="#f59e0b" opacity="0.3" />

            {/* Head/Face with 3D Radial Glow */}
            <circle cx="100" cy="104" r="46" fill="url(#faceShade)" filter="url(#shadow3d)" />

            {/* Soft Cheeks Blush */}
            <circle cx="68" cy="116" r="8" fill="#fb7185" opacity="0.4" />
            <circle cx="132" cy="116" r="8" fill="#fb7185" opacity="0.4" />

            {/* Hair Front Bangs */}
            <path d="M 54 90 Q 100 62 146 90 Q 146 60 100 55 Q 54 60 54 90 Z" fill="url(#hairGrad)" />
            <path d="M 54 90 Q 75 110 88 92 Z" fill="#3d1e08" />

            {/* Teacher Glasses - Modern 3D Red Frames */}
            <g filter="url(#shadow3d)">
              <rect x="70" y="92" width="24" height="18" rx="6" fill="#ffffff" fillOpacity="0.25" stroke="#e11d48" strokeWidth="3" />
              <rect x="106" y="92" width="24" height="18" rx="6" fill="#ffffff" fillOpacity="0.25" stroke="#e11d48" strokeWidth="3" />
              <line x1="94" y1="100" x2="106" y2="100" stroke="#e11d48" strokeWidth="3" />
            </g>

            {/* Eyes */}
            <circle cx="82" cy="101" r="4" fill="#1e293b" />
            <circle cx="118" cy="101" r="4" fill="#1e293b" />
            {/* Eye Highlights */}
            <circle cx="83.5" cy="99.5" r="1.5" fill="#ffffff" />
            <circle cx="119.5" cy="99.5" r="1.5" fill="#ffffff" />

            {/* Animated Mouth */}
            {status === 'CORRECT' ? (
              // Big Celebrating Grin
              <path d="M 86 122 Q 100 142 114 122 Z" fill="#e11d48" />
            ) : isSpeaking ? (
              // Animated Speaking Mouth
              <ellipse cx="100" cy="126" rx="8" ry="6" fill="#be123c">
                <animate attributeName="ry" values="2;7;2" dur="0.28s" repeatCount="indefinite" />
              </ellipse>
            ) : (
              // Gentle Warm Smile
              <path d="M 88 124 Q 100 134 112 124" fill="none" stroke="#be123c" strokeWidth="3" strokeLinecap="round" />
            )}
          </svg>
        </div>

        {/* Voice Audio Speaker Toggle Button */}
        {onToggleVoice && (
          <button
            onClick={onToggleVoice}
            title={isVoiceActive ? "Mute Teacher Voice" : "Enable Teacher Voice"}
            className={`absolute -top-1 -right-1 p-2 rounded-full shadow-lg border-2 border-white transition-all transform hover:scale-110 active:scale-95 ${
              isVoiceActive ? 'bg-emerald-500 text-white' : 'bg-slate-400 text-white'
            }`}
          >
            {isVoiceActive ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Teacher Maya Tagline */}
      <div className="mt-2 flex items-center space-x-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-black px-3.5 py-1 rounded-full shadow-md">
        <span>✨ Teacher Maya</span>
      </div>
    </div>
  );
};
