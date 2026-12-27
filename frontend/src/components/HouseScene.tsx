import React from 'react';

export const HOUSE_SCENES: Record<string, { name: string; hint: string; choices: string[] }> = {
  "house_kutcha": {
    "name": "Kutcha house",
    "hint": "Think of a roof made from dried grass, not a roof made of tiles.",
    "choices": [
      "Igloo",
      "Kutcha house",
      "Caravan"
    ]
  },
  "house_pucca": {
    "name": "Pucca house",
    "hint": "Picture blocks stacked into a strong wall. Bricks can be stacked a little like those blocks.",
    "choices": [
      "Pucca house",
      "Tent",
      "Houseboat"
    ]
  },
  "house_igloo": {
    "name": "Igloo",
    "hint": "Imagine stacking big snow blocks in a circle, making the circle smaller as you build higher.",
    "choices": [
      "Tent",
      "Houseboat",
      "Igloo"
    ]
  },
  "house_houseboat": {
    "name": "Houseboat",
    "hint": "A caravan has wheels to roll down the road. A houseboat has a boat-shaped base that floats instead.",
    "choices": [
      "Caravan",
      "Houseboat",
      "Kutcha house"
    ]
  },
  "house_caravan": {
    "name": "Caravan",
    "hint": "Look for two round things under the home. They help it travel along a road.",
    "choices": [
      "Igloo",
      "Houseboat",
      "Caravan"
    ]
  },
  "house_tent": {
    "name": "Tent",
    "hint": "Think about what you would pack for camping: a shelter light enough to carry and unfold.",
    "choices": [
      "Tent",
      "Pucca house",
      "Igloo"
    ]
  }
};

function HousePicture({ name }: { name: string }) {
  const land = <><path d="M0 67 Q32 48 66 65 T150 61 V92 H0Z" fill="#bce38d"/><circle cx="119" cy="19" r="9" fill="#fbbf24"/></>;
  const water = <><path d="M0 59 Q20 55 40 59 T80 59 T120 59 T160 59 V95 H0Z" fill="#67c6ee"/><path d="M8 75h23m54 0h36m-75 10h25m56-2h16" stroke="#ddf7ff" strokeWidth="3" strokeLinecap="round"/></>;
  let art: React.ReactNode;
  switch (name) {
    case 'Kutcha house':
      art = <>{land}<path d="M34 43h76v37H34Z" fill="#c58c56"/><path d="M23 46 71 17l50 29Z" fill="#d6a329"/><path d="M42 40 71 22l29 18m-46 2 18-14 19 14" fill="none" stroke="#fae08a" strokeWidth="2"/><path d="M62 57h19v23H62Z" fill="#754326"/><path d="M40 53h13v11H40Z" fill="#fae08a"/></>;
      break;
    case 'Pucca house':
      art = <>{land}<path d="M33 40h81v41H33Z" fill="#c4614a"/><path d="M27 43 74 15l47 28Z" fill="#334b69"/><path d="M33 52h81M33 68h81M49 42v10m47 0v15M57 68v13" stroke="#ffd3a9" strokeWidth="2"/><path d="M65 59h18v22H65Z" fill="#694133"/><path d="M40 56h15v11H40Zm53 0h14v11H93Z" fill="#d6f2ff"/></>;
      break;
    case 'Igloo':
      art = <><path d="M0 61Q34 48 67 64t85-3v31H0Z" fill="#e7f6fc"/><path d="M27 79v-7a43 43 0 0 1 86 0v7Z" fill="#f5fdff" stroke="#71a7cd" strokeWidth="2"/><path d="M35 51h68M28 64h84M60 34v17m26 0v14m-39 0v14" stroke="#9cc7e0" strokeWidth="2"/><path d="M79 80V67a13 13 0 0 1 26 0v13Z" fill="#52819f"/></>;
      break;
    case 'Houseboat':
      art = <>{water}<path d="M23 62h107l-19 15H40Z" fill="#6b4734"/><path d="M41 37h71v26H41Z" fill="#e8b66d"/><path d="M35 40 49 26h52l17 14Z" fill="#9b603c"/><path d="M50 44h20v13H50Zm32 0h20v13H82Z" fill="#83c9eb"/></>;
      break;
    case 'Caravan':
      art = <>{land}<path d="M0 75h150v17H0Z" fill="#6f8395"/><path d="M38 73V37q0-8 9-8h53l18 15v29Z" fill="#faf1cb" stroke="#3b847a" strokeWidth="3"/><path d="M39 62h78M118 69h15" stroke="#3b847a" strokeWidth="4"/><path d="M48 37h24v17H48Zm34 0h18l9 8v9H82Z" fill="#94d3ed"/><circle cx="66" cy="75" r="9" fill="#334155"/><circle cx="66" cy="75" r="3" fill="#dbeafe"/></>;
      break;
    default:
      art = <>{land}<path d="M23 78 68 27h29l33 51Z" fill="#e5a421"/><path d="M23 78 68 27l38 51Z" fill="#fbc544"/><path d="m54 78 14-38 18 38Z" fill="#805430"/><path d="M23 78 13 86m116-8 11 8" stroke="#5b6651" strokeWidth="2"/></>;
  }
  return <svg viewBox="0 0 150 92" className="block w-full rounded-lg bg-sky-100" aria-hidden="true">{art}</svg>;
}

export function HouseScene({ scene, disabled, onAnswer }: {
  scene: (typeof HOUSE_SCENES)[string];
  disabled: boolean;
  onAnswer: (choice: string) => void;
}) {
  return (
    <section className="space-y-3 rounded-2xl bg-sky-50 p-3 text-slate-900" aria-label="Illustrated house activity">
      <div className="mx-auto max-w-xs"><HousePicture name={scene.name} /></div>
      <p className="text-center text-sm font-bold">Tap the picture that answers the question</p>
      <div className="grid grid-cols-3 gap-2">
        {scene.choices.map((name) => (
          <button key={name} type="button" onClick={() => onAnswer(name)}
            disabled={disabled}
            className="rounded-xl border border-sky-200 bg-white p-1 text-xs font-bold shadow-sm hover:border-sky-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-700 disabled:opacity-60">
            <HousePicture name={name} />
            <span className="block p-1">{name}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
