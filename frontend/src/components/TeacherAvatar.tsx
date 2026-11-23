import React from 'react';

interface Props {
  isSpeaking?: boolean;
  status?: 'NORMAL' | 'CORRECT' | 'THINKING' | 'ENCOURAGING';
}

export const TeacherAvatar: React.FC<Props> = ({ isSpeaking = false, status = 'NORMAL' }) => {
  return (
    <div className="relative flex flex-col items-center">
      {/* Teacher Character Container */}
      <div className="w-36 h-36 md:w-44 md:h-44 rounded-full bg-gradient-to-b from-amber-100 to-amber-200 border-4 border-amber-300 shadow-xl overflow-hidden flex items-center justify-center relative animate-gentle-bounce">
        <svg
          viewBox="0 0 200 200"
          className="w-full h-full"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Hair back */}
          <path d="M 50 100 Q 50 40 100 40 Q 150 40 150 100 Q 165 140 145 180 L 55 180 Q 35 140 50 100 Z" fill="#4a2e18" />
          
          {/* Shoulders / Teacher Coat */}
          <path d="M 40 190 Q 100 160 160 190 L 175 220 L 25 220 Z" fill="#0d9488" />
          {/* Inner Shirt Collar */}
          <polygon points="100,165 85,190 115,190" fill="#fef08a" />
          <circle cx="100" cy="180" r="3" fill="#0f766e" />

          {/* Neck */}
          <rect x="90" y="140" width="20" height="25" fill="#fbcfe8" rx="4" />

          {/* Face */}
          <circle cx="100" cy="105" r="45" fill="#fde68a" />

          {/* Hair bangs */}
          <path d="M 60 90 Q 100 65 140 90 Q 140 65 100 60 Q 60 65 60 90 Z" fill="#3b2314" />
          <path d="M 60 90 Q 80 110 90 90 Z" fill="#3b2314" />

          {/* Teacher Glasses */}
          <rect x="72" y="93" width="22" height="16" rx="4" fill="none" stroke="#dc2626" strokeWidth="3" />
          <rect x="106" y="93" width="22" height="16" rx="4" fill="none" stroke="#dc2626" strokeWidth="3" />
          <line x1="94" y1="101" x2="106" y2="101" stroke="#dc2626" strokeWidth="3" />

          {/* Eyes */}
          <circle cx="83" cy="101" r="3.5" fill="#1f2937" />
          <circle cx="117" cy="101" r="3.5" fill="#1f2937" />
          <circle cx="84.5" cy="99.5" r="1.2" fill="#ffffff" />
          <circle cx="118.5" cy="99.5" r="1.2" fill="#ffffff" />

          {/* Cheeks Blush */}
          <circle cx="70" cy="116" r="6" fill="#f43f5e" opacity="0.3" />
          <circle cx="130" cy="116" r="6" fill="#f43f5e" opacity="0.3" />

          {/* Mouth */}
          {status === 'CORRECT' ? (
            // Big Happy Smile
            <path d="M 88 123 Q 100 138 112 123 Z" fill="#be123c" />
          ) : isSpeaking ? (
            // Animated Speaking Mouth
            <ellipse cx="100" cy="126" rx="7" ry="5" fill="#be123c">
              <animate attributeName="ry" values="3;7;3" dur="0.4s" repeatCount="indefinite" />
            </ellipse>
          ) : (
            // Gentle Teacher Smile
            <path d="M 90 124 Q 100 132 110 124" fill="none" stroke="#991b1b" strokeWidth="2.5" strokeLinecap="round" />
          )}
        </svg>

        {/* Small floating badge */}
        <div className="absolute bottom-1 right-2 bg-emerald-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow">
          Teacher Maya
        </div>
      </div>
      
      <p className="mt-2 text-xs font-bold text-amber-900 bg-amber-100/80 px-3 py-1 rounded-full border border-amber-200">
        {status === 'CORRECT' ? '🎉 "Proud of you!"' : isSpeaking ? '🗣️ Explaining...' : '👂 Listening with a smile'}
      </p>
    </div>
  );
};
