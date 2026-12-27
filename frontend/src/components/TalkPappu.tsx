import { useEffect, useRef, useState } from 'react';
import type { Lesson } from '../types';
import { BASE_URL } from '../services/api';

export function TalkPappu({ lessons, onExit, onLesson }: { lessons: Lesson[]; onExit: () => void; onLesson: (topic: string) => void }) {
  const local = lessons.filter(l => l.steps.some(s => s.diagram_type === 'source' || s.diagram_type === 'visual_scene'));
  const [id, setId] = useState(local[0]?.topic_id ?? '');
  const lesson = local.find(l=>l.topic_id===id);
  const [reply, setReply] = useState('');
  const [status, setStatus] = useState('');
  const recording = useRef<{ request: AbortController; audio?: HTMLAudioElement; url?: string }>();
  function stop() {
    const current = recording.current;
    if(!current) return;
    current.request.abort();
    current.audio?.pause();
    if(current.url) URL.revokeObjectURL(current.url);
    recording.current=undefined;
  }
  useEffect(()=>{
    const hidden=()=>{if(document.hidden) stop();};
    document.addEventListener('visibilitychange',hidden);
    return ()=>{stop();document.removeEventListener('visibilitychange',hidden);};
  },[]);
  async function say(text:string) {
    stop();
    setReply(text);setStatus("Preparing Pappu's voice.");
    const state: NonNullable<typeof recording.current> = {request:new AbortController()};
    recording.current=state;
    try {
      const res=await fetch(BASE_URL+'/pappu/speech',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text}),signal:state.request.signal});
      if(!res.ok) throw Error('Voice is not available right now.');
      const audioFile=await res.blob();
      if(state.request.signal.aborted) return;
      state.url=URL.createObjectURL(audioFile);
      state.audio=new Audio(state.url);
      await state.audio.play();
      setStatus('');
    } catch(e) {if(!state.request.signal.aborted) setStatus(e instanceof DOMException && e.name==='NotAllowedError' ? 'Tap Replay to hear Pappu.' : 'Voice is not available right now.');}
  }
  const button='min-h-12 rounded-xl border border-sky-700 px-4 py-2 text-left font-bold';
  return <section className="mx-auto max-w-xl space-y-4 p-4 sm:p-7">
    <button className="min-h-11 px-2 font-bold" onClick={onExit}>Back to Child Home</button>
    <h1 className="text-3xl font-black">Talk to Pappu</h1>
    <div className="rounded-3xl bg-sky-100 p-4 text-center text-sky-950">
      <div role="img" aria-label="Pappu" className="mx-auto h-32 w-32" style={{backgroundImage:'url(/pappu-houses/pappu-sprites.webp)',backgroundSize:'300% 200%'}} />
      <p>Tap a prompt to hear Pappu. No microphone needed.</p>
    </div>
    {local.length > 0 && <label className="block font-bold">Choose a saved page<select className="mt-1 block min-h-12 w-full rounded-xl border border-slate-400 bg-white px-3 text-slate-950" value={id} onChange={e=>{stop();setReply('');setStatus('');setId(e.target.value);}}>{local.map(l=><option key={l.topic_id} value={l.topic_id}>{l.title}</option>)}</select></label>}
    <div className="grid gap-2">
      <button className={button} onClick={()=>void say('Hi, I am Pappu! Pick a saved page and I can tell you one thing about it. Or go back and add a page to practice.')}>Say hello</button>
      {lesson && <><button className={button} onClick={()=>void say(lesson.steps[0].teacher_speech)}>Tell me one thing from my page</button>
      <button className={button} onClick={()=>onLesson(lesson.topic_id)}>Open this lesson</button></>}
      <button className={button} onClick={()=>void say('Look at the page first. Listen to the question and all the choices. Pick the one that matches what you learned.')}>How do I answer a quiz?</button>
    </div>
    {reply && <div className="rounded-xl bg-emerald-100 p-4 text-emerald-950"><p>{reply}</p><button className={'mt-2 '+button} onClick={()=>{const a=recording.current?.audio;if(a){a.currentTime=0;void a.play().then(()=>setStatus('')).catch(()=>setStatus('Tap Replay to try again.'));}else if(status!=="Preparing Pappu's voice.") void say(reply);}}>Replay</button></div>}
    {status && <p role="status">{status}</p>}
  </section>;
}
