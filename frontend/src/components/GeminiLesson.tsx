import { useEffect, useRef, useState } from 'react';
import { BASE_URL } from '../services/api';

type Plan = {title:string; kind:'condensation'|'word-door'|'counter'|'unsupported'; narration:string; prompt:string; options:string[]; answer:number; hint:string; success:string; start:number; change:number};
const button = 'rounded-xl bg-indigo-800 px-4 py-3 font-bold text-white disabled:opacity-50';

export function GeminiLesson({onExit}:{onExit:()=>void}) {
  const [question, setQuestion] = useState('');
  const [file, setFile] = useState<File>();
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState<Plan>();
  const [ready, setReady] = useState(false);
  const [done, setDone] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [status, setStatus] = useState('');
  const [voiceStatus, setVoiceStatus] = useState('');
  const [configured, setConfigured] = useState<boolean>();
  const speakRequest = useRef<AbortController>();
  const lessonRequest = useRef<AbortController>();
  const audio = useRef<HTMLAudioElement>();
  const soundUrl = useRef('');
  function stopAudio(){
    speakRequest.current?.abort();
    audio.current?.pause();
    if(soundUrl.current) URL.revokeObjectURL(soundUrl.current);
    soundUrl.current='';
  }
  useEffect(()=>{
    const controller = new AbortController();
    fetch(BASE_URL+'/gemini-lesson/status',{signal:controller.signal}).then(r=>r.json()).then(r=>setConfigured(r.configured)).catch(()=>{});
    const hide=()=>{if(document.hidden) stopAudio();};
    document.addEventListener('visibilitychange',hide);
    return ()=>{controller.abort();lessonRequest.current?.abort();stopAudio();document.removeEventListener('visibilitychange',hide);};
  },[]);
  async function speak(text:string) {
    stopAudio();
    setVoiceStatus('');
    if(document.hidden) return;
    const controller=new AbortController();speakRequest.current=controller;
    try {
      const r=await fetch(BASE_URL+'/pappu/speech',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text}),signal:controller.signal});
      if(!r.ok) throw new Error();
      const blob=await r.blob();
      if(controller.signal.aborted || document.hidden) return;
      soundUrl.current=URL.createObjectURL(blob);audio.current=new Audio(soundUrl.current);await audio.current.play();
    } catch {if(!controller.signal.aborted) setVoiceStatus('Tap Listen to try Pappu’s voice again.');}
  }
  async function create(){
    if(busy) return;
    if(file && file.size > 4*1024*1024){setStatus('Select a sample under 4 MB.');return;}
    const controller=new AbortController();lessonRequest.current=controller;
    const timer=setTimeout(()=>controller.abort(),43000);
    stopAudio();setVoiceStatus('');setBusy(true);setStatus('');setPlan(undefined);setReady(false);setDone(false);setFeedback('');
    try {
      const data=file ? await new Promise<string>((resolve,reject)=>{
        const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=reject;reader.readAsDataURL(file);
      }):undefined;
      const r=await fetch(BASE_URL+'/gemini-lesson',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question,mime:file?.type,data,consent}),signal:controller.signal});
      const result=await r.json();
      if(!r.ok) throw new Error(typeof result.detail==='string'?result.detail:'Check your sample and try again.');
      setPlan(result);
      if(result.kind!=='unsupported') void speak(result.narration);
    }catch(e){setStatus(controller.signal.aborted?'The lesson took too long. Try a shorter sample.':e instanceof Error?e.message:'Could not read the sample.');}
    finally{clearTimeout(timer);setBusy(false);}
  }
  return <div className="mx-auto max-w-3xl space-y-4 p-5">
    <button onClick={onExit}>← Back to local lessons</button>
    <h1 className="text-3xl font-black">Gemini Visual Lesson Lab</h1>
    <p>Try one sample question or page. This preview supports condensation, the Hindi word for door, and small additions or subtractions.</p>
    {configured===false && <p role="status" className="font-semibold">Gemini isn’t connected. Set a Gemini API key on the local LearnMate server first.</p>}
    <label className="block">Educational question <textarea value={question} maxLength={800} onChange={e=>setQuestion(e.target.value)} className="block w-full rounded border p-2" placeholder="Why do drops form on the outside of a cold glass?"/></label>
    <label className="block">Sample page <input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" onChange={e=>setFile(e.target.files?.[0])}/></label>
    <label className="block"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> I checked this sample for names or personal details. I understand it will be sent to Google Gemini.</label>
    <button className={button} disabled={busy||configured===false||!consent||(!question.trim()&&!file)} onClick={()=>void create()}>{busy?'Preparing the first scene…':'Create visual lesson'}</button>
    <p role="status">{status}</p>
    {plan && <section className="space-y-4 rounded-3xl bg-gradient-to-b from-indigo-100 to-sky-50 p-5 text-center">
      <h2 className="text-2xl font-black">{plan.title}</h2><p>{plan.narration}</p>
      {plan.kind!=='unsupported' && <>
      <button className="underline" onClick={()=>void speak(feedback||plan.narration)}>Listen to Pappu</button><p role="status">{voiceStatus}</p>
      <div className="flex min-h-36 items-center justify-center gap-5">
      {plan.kind==='condensation' && ['Room temperature','Cold glass'].map((label,i)=><div key={label}>
        <div className="relative mx-auto h-24 w-16 rounded-b-2xl border-4 border-sky-700 bg-gradient-to-t from-blue-300 to-white" aria-hidden="true">
          {i===1 && ready && <span className="absolute -right-6 top-4 text-3xl text-blue-600 motion-safe:animate-bounce">💧</span>}
        </div><p>{label}</p>
      </div>)}
      {plan.kind==='word-door' && <div className="flex flex-col gap-2"><span aria-hidden="true" className="text-7xl">{ready?'🚪 ✨':'🚪'}</span>{ready&&<strong lang="hi" className="text-3xl">दरवाज़ा</strong>}</div>}
      {plan.kind==='counter' && <div className="grid grid-cols-5 gap-2" aria-label="Counters">{Array.from({length:ready?plan.start+plan.change:plan.start},(_,i)=><span key={i} className="h-8 w-8 rounded-full border-2 border-orange-800 bg-orange-300"/>)}</div>}
      </div>
      {!ready?<button className={button} onClick={()=>{setReady(true);void speak(plan.prompt);}}>{plan.kind==='condensation'?'Watch the glasses':plan.kind==='word-door'?'Show the Hindi word':plan.change<0?'Take some away':'Add more'}</button>:
        <><p className="text-lg font-bold">{plan.prompt}</p><div className="flex flex-wrap justify-center gap-2">
          {plan.options.map((option,i)=><button key={i} className={button} disabled={done} onClick={()=>{const correct=i===plan.answer;const line=correct?plan.success:plan.hint;setDone(correct);setFeedback(line);void speak(line);}}>{option}</button>)}
        </div><p role="status">{feedback}</p></>}
      </>}
    </section>}
  </div>;
}
