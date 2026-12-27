import { useState } from 'react';

type Tile = { text: string; correct: boolean };
export type Scene = { label: string; prompt: string; hint: string; success: string; tiles: Tile[]; picture?: string; effect?: "condensation" | "word-door"; preview?: string; counters?: {start: number; change: number}; narration: string };
export function readScene(notes: string): Scene | null {
  try {
    const s = JSON.parse(notes);
    if (s?.version !== 1 || !Array.isArray(s.tiles) || !s.tiles.length || !s.tiles.some((t: Tile) => t.correct) || typeof s.narration !== 'string') return null;
    return s as Scene;
  } catch { return null; }
}

function Picture({name}: {name: string}) {
  return <svg viewBox="0 0 160 100" aria-hidden="true" className="mx-auto h-24 w-40 drop-shadow-md">
    {name === 'mat' && <><rect x="20" y="27" width="120" height="50" rx="9" fill="#fb923c"/><path d="M45 27v50m20-50v50m30-50v50m20-50v50" stroke="#fff7ed" strokeWidth="5"/><path d="M16 34h9m-9 12h9m-9 12h9m-9 12h9m110-36h9m-9 12h9m-9 12h9m-9 12h9" stroke="#9a3412" strokeWidth="3"/></>}
    {name === 'cup' && <><path d="M112 37h13a13 13 0 0 1 0 26h-15" fill="none" stroke="#075985" strokeWidth="7"/><path d="M40 31h76l-8 39q-2 14-14 14H62Q50 84 48 70Z" fill="#38bdf8"/><ellipse cx="78" cy="31" rx="38" ry="8" fill="#075985"/><path d="M76 20Q68 14 77 7M91 19Q84 13 91 6" fill="none" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round"/></>}
    {name === 'frog' && <><ellipse cx="80" cy="74" rx="61" ry="15" fill="#99f6e4"/><ellipse cx="80" cy="62" rx="42" ry="25" fill="#65a30d"/><circle cx="60" cy="41" r="15" fill="#84cc16"/><circle cx="100" cy="41" r="15" fill="#84cc16"/><circle cx="60" cy="40" r="8" fill="white"/><circle cx="100" cy="40" r="8" fill="white"/><circle cx="61" cy="40" r="4" fill="#172554"/><circle cx="99" cy="40" r="4" fill="#172554"/><path d="M61 62q19 17 38 0" fill="none" stroke="#365314" strokeWidth="4" strokeLinecap="round"/></>}
    {name === 'orange' && <><circle cx="80" cy="57" r="31" fill="#f97316"/><path d="M80 29q0-15 23-19-1 20-23 19" fill="#15803d"/><path d="M59 50q4-12 14-14" fill="none" stroke="#fed7aa" strokeWidth="5" strokeLinecap="round"/></>}
    {name === 'egg' && <><ellipse cx="80" cy="83" rx="44" ry="8" fill="#fde68a"/><path d="M80 13c-17 0-32 29-32 47 0 17 14 28 32 28s32-11 32-28c0-18-15-47-32-47Z" fill="#fffbeb" stroke="#d97706" strokeWidth="3"/><path d="M63 48q5-16 13-20" fill="none" stroke="#fcd34d" strokeWidth="4" strokeLinecap="round"/></>}
    {name === 'kite' && <><path d="M81 69q22 8 7 24" fill="none" stroke="#1e3a8a" strokeWidth="3"/><path d="m80 9 31 24-31 37-31-37Z" fill="#f43f5e"/><path d="m80 9 31 24-31 37Z" fill="#fb923c"/><path d="M80 9v61M49 33h62" stroke="#fff7ed" strokeWidth="2"/></>}
    {name === 'ruler' && <g transform="rotate(-19 80 50)"><rect x="18" y="34" width="124" height="32" rx="5" fill="#facc15" stroke="#a16207" strokeWidth="3"/><path d="M30 35v13m12-13v8m12-8v13m12-13v8m12-8v13m12-13v8m12-8v13m12-13v8m12-8v13" stroke="#713f12" strokeWidth="2"/></g>}
  </svg>;
}

export function ConceptScene({scene, onFeedback, onComplete}: {scene: Scene; onFeedback: (text: string) => void; onComplete: (done: boolean) => void}) {
  const [modelled, setModelled] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [mistake, setMistake] = useState(false);
  const complete = selected.length === scene.tiles.filter(t => t.correct).length;
  const counterTotal = scene.counters ? scene.counters.start + (modelled ? scene.counters.change : 0) : 0;
  const answer = selected.map(i => scene.tiles[i].text).join(' ');
  return <section aria-label={scene.label} className="overflow-hidden rounded-3xl border border-sky-200 bg-gradient-to-b from-sky-100 to-emerald-50 px-4 py-6 text-center shadow-sm sm:px-7">
    <div className="text-sm font-bold uppercase tracking-wide text-sky-900">{scene.label}</div>
    {scene.picture && <div aria-hidden="true" className={'my-3 text-6xl transition-transform motion-reduce:transition-none '+(complete ? 'scale-110' : '')}><Picture name={scene.picture} /></div>}
    {scene.effect && <div className="my-4"><div className="flex min-h-28 items-center justify-center gap-8">
      {scene.effect === 'condensation' ? ['Room temperature','Cold glass'].map((label,i)=><div key={label}>
        <div className="relative mx-auto h-20 w-14 rounded-b-2xl border-4 border-sky-700 bg-gradient-to-t from-sky-300 to-white" aria-hidden="true">
          {i===1 && modelled && <span className="absolute -right-4 top-4 text-xl motion-safe:animate-bounce">💧</span>}
        </div><p>{label}</p>
      </div>) : <div className="flex flex-col gap-2"><span aria-hidden="true" className="text-6xl">🚪</span>{modelled && <strong className="text-3xl" lang="hi">दरवाज़ा</strong>}</div>}
    </div><button type="button" className="mt-2 rounded-xl bg-sky-800 px-4 py-2 font-bold text-white disabled:opacity-60" disabled={modelled} onClick={()=>{setModelled(true);onFeedback(scene.effect==='condensation'?'Tiny drops form on the outside of the cold glass. Now tap where they came from.':'Darwaaza means door. Now tap the Hindi word.');}}>{scene.effect==='condensation'?'Watch the glasses':'Reveal the Hindi word'}</button></div>}
    {scene.counters && <div className="my-4">
      <div aria-label={counterTotal + ' counters'} className="mx-auto grid max-w-xs grid-cols-5 gap-2 rounded-xl bg-white p-3">
        {Array.from({length: 10}, (_, i) => <span key={i} aria-hidden="true" className={'mx-auto h-7 w-7 rounded-full border-2 transition-colors '+(i < counterTotal ? (modelled && i >= scene.counters!.start ? 'border-emerald-800 bg-emerald-400' : 'border-sky-800 bg-sky-400') : 'border-slate-200 bg-slate-50')}/>)}
      </div>
      <button type="button" className="mt-3 rounded-xl bg-sky-800 px-4 py-2 font-bold text-white" disabled={modelled} onClick={() => {setModelled(true); onFeedback(scene.counters!.change < 0 ? 'Now count the counters that are left.' : 'Now count all the counters.');}}>{modelled ? 'Count the counters' : scene.counters.change < 0 ? 'Take some away' : 'Add more'}</button>
    </div>}
    {scene.preview && <p className="mt-3 text-3xl font-black text-slate-900" aria-live="polite">{complete ? scene.preview.replace('___',answer) : scene.preview}</p>}
    <p className="mt-3 text-lg font-bold text-slate-800">{scene.prompt}</p>
    <div className="mt-4 flex flex-wrap justify-center gap-3">
      {scene.tiles.map((tile, i) => {
        const picked = selected.includes(i);
        return <button type="button" key={i} aria-pressed={picked} disabled={picked || complete || (!!(scene.counters || scene.effect) && !modelled)}
          onClick={() => {
            if (!tile.correct) { setMistake(true); onFeedback(scene.hint); return; }
            setMistake(false); setSelected(prev => prev.includes(i) ? prev : [...prev,i]);
            const done = selected.length + 1 === scene.tiles.filter(t => t.correct).length;
            if (done) { onComplete(true); onFeedback(scene.success); } else { onFeedback('You found one. Keep going!'); }
          }}
          className={'min-h-14 min-w-14 rounded-2xl border-2 px-4 py-2 text-2xl font-black shadow-sm focus-visible:outline focus-visible:outline-4 focus-visible:outline-sky-700 '+(picked ? 'border-emerald-600 bg-emerald-200 text-emerald-950' : 'border-sky-300 bg-white text-slate-900 enabled:hover:bg-sky-100')}>
          {tile.text}{picked && <span aria-hidden="true" className="ml-1 text-sm">✓</span>}
        </button>;
      })}
    </div>
    <p role="status" className="mt-4 min-h-8 text-base font-semibold text-slate-800">{complete ? scene.success : mistake ? scene.hint : selected.length > 0 ? 'You found one. Keep going!' : 'Tap a tile to try it.'}</p>
    {(complete || selected.length > 0 || mistake) && <button type="button" className="mt-1 rounded-md px-2 py-1 text-sm font-semibold text-sky-900 underline" onClick={() => {setSelected([]);setMistake(false);setModelled(false);onComplete(false);}}>Try again</button>}
  </section>;
}
