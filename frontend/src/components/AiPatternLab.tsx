import { useEffect, useRef, useState } from 'react';
import { BASE_URL } from '../services/api';
import { firstExamples, learn, newExample, testCard } from './aiPatternModel';
import type { Card, Team } from './aiPatternModel';

const lines = [
  'Look at our examples. Circles go to Moon. Triangles go to Star. Where should this gold triangle go?',
  'The little model guessed Moon. It used color, not shape. Give it a gold triangle labeled Star.',
  'Now the model uses shape. The gold triangle goes to Star. Let us try a new card.',
  'Here is a blue circle the model has never seen. Where should it go?',
  'The blue circle goes to Moon. Examples helped the model learn. A model can still guess wrong, so check its answers.',
];
const badge = (team: Team) => team === 'Moon' ? '☾ Moon' : '★ Star';
const button = 'rounded-2xl bg-indigo-700 px-5 py-3 font-bold text-white hover:bg-indigo-600 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-indigo-500';
function Shape({card}: {card: Card}) {
  return <svg viewBox="0 0 100 100" className="mx-auto h-20 w-20" role="img" aria-label={card.color + ' ' + card.shape}>
    <defs/><g fill={card.color === 'gold' ? '#fbbf24' : '#38bdf8'} stroke="#172554" strokeWidth="4" strokeLinejoin="round">
    {card.shape === 'circle' ? <circle cx="50" cy="50" r="36"/> : <path d="M50 12 L90 83 H10 Z"/>}</g>
  </svg>;
}
export function AiPatternLab({onExit}: {onExit: () => void}) {
  const [step, setStep] = useState(0);
  const [hint, setHint] = useState('');
  const [audioStatus, setAudioStatus] = useState('');
  const [independent, setIndependent] = useState(true);
  const audio = useRef<HTMLAudioElement>();
  const pending = useRef<AbortController>();
  const soundUrl = useRef('');
  function stop() {
    pending.current?.abort();
    audio.current?.pause();
    if (soundUrl.current) URL.revokeObjectURL(soundUrl.current);
    soundUrl.current = '';
  }
  useEffect(() => {
    const hide = () => { if (document.hidden) stop(); };
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); stop(); };
  }, []);
  async function speak(text: string) {
    stop();
    const controller = new AbortController();
    pending.current = controller;
    setAudioStatus('');
    try {
      const r = await fetch(BASE_URL + '/pappu/speech', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({text}), signal:controller.signal});
      if (!r.ok) throw new Error();
      const blob = await r.blob();
      if (controller.signal.aborted) return;
      soundUrl.current = URL.createObjectURL(blob);
      audio.current = new Audio(soundUrl.current);
      await audio.current.play();
    } catch { if (!controller.signal.aborted) setAudioStatus('Voice unavailable. Tap Listen to try again.'); }
  }
  function go(next: number) { setHint(''); setStep(next); void speak(lines[next]); }
  const examples = step >= 2 ? [...firstExamples, newExample] : firstExamples;
  const card = step >= 3 ? testCard : newExample;
  const prediction = learn(examples).predict(card);
  function choose(team: Team) {
    const correct = step === 0 ? 'Star' : 'Moon';
    if (team === correct) { go(step === 0 ? 1 : 4); return; }
    if (step === 3) setIndependent(false);
    const message = step === 0 ? 'Look at the edges. Which team already has a triangle?' : 'Look at the shape, not the color. Which team has a circle?';
    setHint(message);
    void speak(message);
  }
  return <section className="mx-auto max-w-4xl p-4 sm:p-8">
    <div className="rounded-3xl bg-indigo-950 p-5 text-white sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3"><button className="rounded-xl bg-white/15 px-4 py-2" onClick={onExit}>Back to Child Home</button><span>Learn About AI · 1</span></div>
      <h1 className="mt-4 text-3xl font-black">Teach the Shape Robot</h1>
      <p className="mt-2 text-indigo-100">Watch a tiny model learn from examples.</p>
      <button className="mt-4 rounded-xl bg-white px-4 py-2 font-bold text-indigo-950" onClick={() => void speak(hint || lines[step])}>Listen to Pappu</button>
      {audioStatus && <p role="status" className="mt-2">{audioStatus}</p>}
      <div className="mt-5 grid grid-cols-2 gap-3">
        {(['Moon', 'Star'] as const).map(team => <div key={team} className="rounded-2xl bg-indigo-900 p-2 text-center sm:p-4">
          <h2 className="font-bold">{badge(team)}</h2>
          <div className="flex flex-wrap justify-center gap-2">{examples.filter(e => e.team === team).map(e => <Shape key={e.color + e.shape} card={e}/>)}</div>
        </div>)}
      </div>
      <div className="mt-4 rounded-2xl bg-indigo-50 p-5 text-center text-indigo-950">
        <Shape card={card}/><p className="mx-auto mt-3 max-w-lg text-lg font-semibold" aria-live="polite">{lines[step]}</p>
        {(step === 1 || step === 2 || step === 4) && <p className="mt-2 font-black">Robot’s guess: {badge(prediction)}</p>}
        {hint && <p role="status" className="mt-2 font-semibold">{hint}</p>}
        <div className="mt-4 flex flex-wrap justify-center gap-3">
        {(step === 0 || step === 3) && (['Moon','Star'] as const).map(team => <button key={team} className={button} onClick={() => choose(team)}>{badge(team)}</button>)}
        {step === 1 && <button className={button} onClick={() => go(2)}>Add this triangle to Star</button>}
        {step === 2 && <button className={button} onClick={() => go(3)}>Try a new card</button>}
        {step === 4 && <><p className="w-full">{independent ? 'New card: solved on the first try!' : 'New card: solved after a hint!'}</p><button className={button} onClick={() => { setIndependent(true); go(0); }}>Play again</button></>}
        </div>
      </div>
    </div>
  </section>;
}
