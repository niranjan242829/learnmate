import React, { useState } from 'react';
import { Sparkles, Info } from 'lucide-react';
import { voiceService } from '../services/voice';

interface Props {
  activeConcept: string; // 'introduction' | 'roots' | 'stem' | 'leaves' | 'flowers'
  onSelectConcept?: (conceptKey: string) => void;
}

export const Plant3DExplorer: React.FC<Props> = ({ activeConcept, onSelectConcept }) => {
  const [hoveredPart, setHoveredPart] = useState<string | null>(null);

  const conceptDetails: Record<string, { title: string; sound: string; color: string }> = {
    roots: {
      title: "Underground Roots",
      sound: "Roots anchor the plant into the soil and drink up refreshing water and nutrients like drinking straws!",
      color: "#d97706"
    },
    stem: {
      title: "The Strong Stem",
      sound: "The stem is the plant's strong backbone! Inside it are elevator pipes carrying water up to every leaf.",
      color: "#16a34a"
    },
    leaves: {
      title: "Green Kitchen Leaves",
      sound: "Leaves catch golden sunlight, air, and water to cook yummy energy food through photosynthesis!",
      color: "#22c55e"
    },
    flowers: {
      title: "The Flower Bloom",
      sound: "Flowers have bright petals and sweet scents to attract friendly bees and butterflies, making seeds for new plants!",
      color: "#e11d48"
    }
  };

  const handlePartClick = (key: string) => {
    if (conceptDetails[key]) {
      voiceService.speakText(conceptDetails[key].sound);
    }
    if (onSelectConcept) {
      onSelectConcept(key);
    }
  };

  const isHighlighted = (key: string) => activeConcept === key || hoveredPart === key;

  return (
    <div className="w-full rounded-3xl bg-gradient-to-b from-sky-200 via-sky-100 to-amber-100 p-3 sm:p-5 border-4 border-white shadow-xl relative overflow-hidden select-none">
      
      {/* 3D Atmosphere details: Sun & Clouds */}
      <div className="absolute top-3 left-4 flex items-center space-x-2 text-xs font-black text-sky-800 bg-white/70 backdrop-blur-sm px-3 py-1 rounded-full shadow-sm">
        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
        <span>Interactive 3D Plant Model (Tap parts to explore!)</span>
      </div>

      <div className="absolute top-3 right-4 flex items-center justify-center">
        {/* Animated 3D Glowing Sun */}
        <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-200 shadow-[0_0_25px_rgba(251,191,36,0.8)] animate-pulse" />
      </div>

      {/* Main SVG Scene with 3D Depth Styling */}
      <div className="w-full h-64 sm:h-72 flex items-center justify-center mt-6">
        <svg viewBox="0 0 400 320" className="w-full h-full max-w-[380px] filter drop-shadow-md">
          <defs>
            <linearGradient id="stem3d" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#15803d" />
              <stop offset="50%" stopColor="#4ade80" />
              <stop offset="100%" stopColor="#14532d" />
            </linearGradient>
            <linearGradient id="soil3d" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#854d0e" />
              <stop offset="100%" stopColor="#451a03" />
            </linearGradient>
            <linearGradient id="leaf3d" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#86efac" />
              <stop offset="60%" stopColor="#22c55e" />
              <stop offset="100%" stopColor="#15803d" />
            </linearGradient>
          </defs>

          {/* Soil Layer */}
          <rect x="0" y="220" width="400" height="100" fill="url(#soil3d)" rx="8" />
          <line x1="0" y1="220" x2="400" y2="220" stroke="#713f12" strokeWidth="4" />
          <text x="15" y="242" fill="#fef08a" fontSize="11" fontWeight="bold">Soil / Underground Zone</text>

          {/* ROOTS (Clickable Hotspot) */}
          <g
            className="cursor-pointer transition-transform duration-300"
            onClick={() => handlePartClick('roots')}
            onMouseEnter={() => setHoveredPart('roots')}
            onMouseLeave={() => setHoveredPart(null)}
          >
            {/* Root Strands */}
            <g stroke={isHighlighted('roots') ? '#fef08a' : '#d97706'} strokeWidth={isHighlighted('roots') ? 5 : 3.5} strokeLinecap="round" fill="none">
              <path d="M 200 220 Q 195 260 170 295" />
              <path d="M 200 220 Q 205 255 225 290" />
              <path d="M 200 230 Q 180 250 150 270" />
              <path d="M 200 235 Q 220 260 250 280" />
              <path d="M 200 220 L 200 305" />
            </g>

            {/* Tap Badge */}
            <g transform="translate(240, 240)">
              <rect width="120" height="28" rx="8" fill={isHighlighted('roots') ? '#f59e0b' : '#78350f'} stroke="#ffffff" strokeWidth="1.5" />
              <text x="10" y="18" fill="#ffffff" fontSize="11" fontWeight="bold">🌱 Tap: Roots</text>
            </g>
          </g>

          {/* STEM (Clickable Hotspot) */}
          <g
            className="cursor-pointer"
            onClick={() => handlePartClick('stem')}
            onMouseEnter={() => setHoveredPart('stem')}
            onMouseLeave={() => setHoveredPart(null)}
          >
            <rect
              x="192"
              y="90"
              width="16"
              height="132"
              rx="6"
              fill="url(#stem3d)"
              stroke={isHighlighted('stem') ? '#fef08a' : '#14532d'}
              strokeWidth={isHighlighted('stem') ? 4 : 1.5}
            />

            {/* Animated Water Droplets traveling up the stem */}
            <circle cx="200" cy="190" r="3" fill="#38bdf8">
              <animate attributeName="cy" values="215;95" dur="2s" repeatCount="indefinite" />
            </circle>
            <circle cx="200" cy="150" r="2.5" fill="#bae6fd">
              <animate attributeName="cy" values="215;95" dur="2s" begin="0.8s" repeatCount="indefinite" />
            </circle>

            {/* Tap Badge */}
            <g transform="translate(230, 140)">
              <rect width="115" height="28" rx="8" fill={isHighlighted('stem') ? '#16a34a' : '#14532d'} stroke="#ffffff" strokeWidth="1.5" />
              <text x="10" y="18" fill="#ffffff" fontSize="11" fontWeight="bold">🌿 Tap: Stem</text>
            </g>
          </g>

          {/* LEAVES (Clickable Hotspot) */}
          <g
            className="cursor-pointer"
            onClick={() => handlePartClick('leaves')}
            onMouseEnter={() => setHoveredPart('leaves')}
            onMouseLeave={() => setHoveredPart(null)}
          >
            {/* Left Leaf */}
            <path
              d="M 192 165 C 130 160 115 120 125 110 C 155 110 180 140 192 165 Z"
              fill="url(#leaf3d)"
              stroke={isHighlighted('leaves') ? '#fef08a' : '#15803d'}
              strokeWidth={isHighlighted('leaves') ? 4 : 2}
            />
            {/* Right Leaf */}
            <path
              d="M 208 135 C 270 130 285 90 275 80 C 245 80 220 110 208 135 Z"
              fill="url(#leaf3d)"
              stroke={isHighlighted('leaves') ? '#fef08a' : '#15803d'}
              strokeWidth={isHighlighted('leaves') ? 4 : 2}
            />

            {/* Sunlight rays hit leaves */}
            <line x1="330" y1="35" x2="270" y2="85" stroke="#fcd34d" strokeWidth="2" strokeDasharray="4 4" opacity="0.7">
              <animate attributeName="stroke-dashoffset" values="0;16" dur="1s" repeatCount="indefinite" />
            </line>

            {/* Tap Badge */}
            <g transform="translate(25, 120)">
              <rect width="115" height="28" rx="8" fill={isHighlighted('leaves') ? '#22c55e' : '#15803d'} stroke="#ffffff" strokeWidth="1.5" />
              <text x="10" y="18" fill="#ffffff" fontSize="11" fontWeight="bold">🍃 Tap: Leaves</text>
            </g>
          </g>

          {/* FLOWER (Clickable Hotspot) */}
          <g
            className="cursor-pointer transition-transform duration-300"
            onClick={() => handlePartClick('flowers')}
            onMouseEnter={() => setHoveredPart('flowers')}
            onMouseLeave={() => setHoveredPart(null)}
          >
            {/* Vibrant Petals */}
            <circle cx="200" cy="55" r="18" fill="#f43f5e" />
            <circle cx="178" cy="70" r="18" fill="#e11d48" />
            <circle cx="222" cy="70" r="18" fill="#e11d48" />
            <circle cx="186" cy="95" r="18" fill="#f43f5e" />
            <circle cx="214" cy="95" r="18" fill="#f43f5e" />

            {/* 3D Glowing Flower Center */}
            <circle
              cx="200"
              cy="78"
              r="16"
              fill="#fbbf24"
              stroke={isHighlighted('flowers') ? '#ffffff' : '#b45309'}
              strokeWidth={isHighlighted('flowers') ? 4 : 2}
            />

            {/* Tap Badge */}
            <g transform="translate(245, 55)">
              <rect width="120" height="28" rx="8" fill={isHighlighted('flowers') ? '#e11d48' : '#9f1239'} stroke="#ffffff" strokeWidth="1.5" />
              <text x="10" y="18" fill="#ffffff" fontSize="11" fontWeight="bold">🌸 Tap: Flower</text>
            </g>
          </g>
        </svg>
      </div>

      {/* Helpful Hint footer */}
      <div className="mt-2 bg-white/80 backdrop-blur-sm rounded-xl p-2.5 text-slate-700 text-xs flex items-center justify-between border border-white">
        <span className="flex items-center gap-1.5 font-semibold">
          <Info className="w-4 h-4 text-emerald-600" />
          Click any plant badge to hear its voice superpower!
        </span>
        <span className="font-bold text-emerald-700 uppercase">
          Active: {activeConcept}
        </span>
      </div>
    </div>
  );
};
