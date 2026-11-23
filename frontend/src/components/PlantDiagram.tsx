import React from 'react';

interface Props {
  diagramType: string;
}

export const PlantDiagram: React.FC<Props> = ({ diagramType }) => {
  const isRoots = diagramType === 'roots';
  const isStem = diagramType === 'stem';
  const isLeaves = diagramType === 'leaves';
  const isFlowers = diagramType === 'flowers';

  return (
    <div className="w-full h-52 sm:h-64 flex items-center justify-center p-2 bg-gradient-to-b from-sky-100 via-sky-50 to-amber-100 rounded-2xl border-2 border-sky-200 shadow-inner relative overflow-hidden">
      {/* Sun in the corner */}
      <div className="absolute top-2 right-2 flex items-center justify-center">
        <div className="w-8 h-8 rounded-full bg-amber-400 animate-spin" style={{ animationDuration: '20s' }}>
          <div className="w-full h-full rounded-full bg-yellow-300 ring-4 ring-yellow-200/50" />
        </div>
      </div>

      <svg viewBox="0 0 300 240" className="w-full h-full max-w-[280px]">
        {/* Soil Level line */}
        <rect x="0" y="170" width="300" height="70" fill="#78350f" opacity="0.85" />
        <line x1="0" y1="170" x2="300" y2="170" stroke="#451a03" strokeWidth="3" />
        <text x="12" y="190" fill="#fde68a" fontSize="10" fontWeight="bold">Soil / Underground</text>

        {/* ROOTS */}
        <g className={`transition-all duration-500 ${isRoots ? 'stroke-yellow-300 stroke-[5] filter drop-shadow' : 'stroke-amber-200 stroke-2'}`}>
          <path d="M 150 170 Q 150 200 130 225" fill="none" />
          <path d="M 150 170 Q 155 195 170 220" fill="none" />
          <path d="M 150 175 Q 140 190 115 205" fill="none" />
          <path d="M 150 180 Q 165 200 185 210" fill="none" />
          <path d="M 150 170 L 150 230" fill="none" />
        </g>
        {isRoots && (
          <g>
            <rect x="190" y="190" width="95" height="26" rx="6" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" />
            <text x="198" y="207" fill="#854d0e" fontSize="11" fontWeight="bold">Roots (Drinking!)</text>
          </g>
        )}

        {/* STEM */}
        <g className={`transition-all duration-500 ${isStem ? 'filter drop-shadow-lg' : ''}`}>
          <rect
            x="144"
            y="70"
            width="12"
            height="100"
            rx="4"
            fill={isStem ? '#22c55e' : '#15803d'}
            stroke={isStem ? '#fef08a' : '#14532d'}
            strokeWidth={isStem ? 3 : 1}
          />
        </g>
        {isStem && (
          <g>
            <rect x="180" y="115" width="105" height="26" rx="6" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" />
            <text x="188" y="132" fill="#854d0e" fontSize="11" fontWeight="bold">Stem (Highway!)</text>
          </g>
        )}

        {/* LEAVES */}
        {/* Left leaf */}
        <g className={`transition-all duration-500 ${isLeaves ? 'filter drop-shadow-lg' : ''}`}>
          <path
            d="M 144 125 C 100 120 90 95 95 90 C 115 90 135 110 144 125 Z"
            fill={isLeaves ? '#4ade80' : '#16a34a'}
            stroke={isLeaves ? '#fef08a' : '#14532d'}
            strokeWidth={isLeaves ? 3 : 1}
          />
          {/* Right leaf */}
          <path
            d="M 156 105 C 200 100 210 75 205 70 C 185 70 165 90 156 105 Z"
            fill={isLeaves ? '#4ade80' : '#16a34a'}
            stroke={isLeaves ? '#fef08a' : '#14532d'}
            strokeWidth={isLeaves ? 3 : 1}
          />
        </g>
        {isLeaves && (
          <g>
            <rect x="15" y="75" width="100" height="26" rx="6" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" />
            <text x="23" y="92" fill="#854d0e" fontSize="11" fontWeight="bold">Leaf (Kitchen!)</text>
          </g>
        )}

        {/* FLOWER */}
        <g className={`transition-all duration-500 ${isFlowers ? 'filter drop-shadow-xl' : ''}`}>
          {/* Petals */}
          <circle cx="150" cy="50" r="14" fill={isFlowers ? '#f43f5e' : '#e11d48'} />
          <circle cx="134" cy="62" r="14" fill={isFlowers ? '#f43f5e' : '#e11d48'} />
          <circle cx="166" cy="62" r="14" fill={isFlowers ? '#f43f5e' : '#e11d48'} />
          <circle cx="140" cy="80" r="14" fill={isFlowers ? '#f43f5e' : '#e11d48'} />
          <circle cx="160" cy="80" r="14" fill={isFlowers ? '#f43f5e' : '#e11d48'} />
          {/* Flower Center */}
          <circle cx="150" cy="67" r="12" fill="#fbbf24" stroke={isFlowers ? '#ffffff' : '#b45309'} strokeWidth={2} />
        </g>
        {isFlowers && (
          <g>
            <rect x="180" y="45" width="110" height="26" rx="6" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" />
            <text x="188" y="62" fill="#854d0e" fontSize="11" fontWeight="bold">Flower (Seeds!)</text>
          </g>
        )}
      </svg>
    </div>
  );
};
