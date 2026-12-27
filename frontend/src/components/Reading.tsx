import { useEffect, useRef, useState } from 'react';
import { api, BASE_URL } from '../services/api';
import { Lesson, ParentReport, QuizQuestion } from '../types';
import { ConceptScene, readScene } from './ConceptScene';
import { GeminiLesson } from './GeminiLesson';

const button = 'rounded-xl bg-emerald-800 px-5 py-3 font-bold text-white disabled:opacity-50';
const message = (e: unknown) => e instanceof Error ? e.message : 'Please try again.';

export function Upload({onSaved}: {onSaved: (lesson: Lesson) => Promise<void>}) {
  const [gemini, openGemini] = useState(false);
  const [files, select] = useState<File[]>([]);
  const [busy, wait] = useState(false);
  const [error, fail] = useState('');
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  async function scan() {
    wait(true); fail('');
    try {
      const pages = await Promise.all(files.map(async (file, order) => {
        const data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Could not open ' + file.name));
          reader.readAsDataURL(file);
        });
        return {filename:file.name, order, mime_type:file.type, content_base64:data};
      }));
      const result = await api.scanPages('', pages);
      if (mounted.current) await onSaved(result.lesson);
    } catch(e) { fail(message(e)); } finally { wait(false); }
  }
  if(gemini) return <GeminiLesson onExit={()=>openGemini(false)}/>;
  return <section className="max-w-3xl mx-auto p-8 space-y-5"><h1 className="text-3xl font-black">Create a lesson</h1><button className={button} onClick={()=>openGemini(true)}>Try Gemini Visual Lesson Lab</button>
    <p>Select textbook pages in reading order. Pappu makes visual activities for supported topics and labels other uploads as reading lessons.</p>
    <input aria-label="Textbook pages" type="file" multiple accept="image/png,image/jpeg,image/webp,application/pdf" disabled={busy} onChange={e=>select(Array.from(e.target.files || []))}/>
    <ol>{files.map((f,i)=><li key={i}>{i+1}. {f.name}</li>)}</ol>
    <p>Image uploads are saved with the lesson on this laptop. For PDFs, the lesson keeps the reading text only.</p>
    <button className={button} disabled={busy || !files.length} onClick={scan}>{busy?'Reading pages…':'Save and open lesson'}</button><p role="alert">{error}</p></section>;
}

function practiceHelp(q: QuizQuestion) {
  if (/first sounds/i.test(q.concept_key)) return {
    clue: 'Say the word slowly. Listen to its first sound. Does it start with a vowel sound?',
    example: 'Listen to apple. It starts with a vowel sound, so we say an apple.',
  };
  if (/vowels in words/i.test(q.concept_key)) return {
    clue: 'Look for one of these five vowel letters: A, E, I, O and U.',
    example: 'In the word bed, E is the vowel.',
  };
  if (/counting after/i.test(q.concept_key)) return {
    clue: 'Imagine a counter for each starting number. Move counters in to add, or out to take away. Count what is left.',
    example: /take away/i.test(q.question) ? 'Start with four counters. Take one away. Three are left.' : 'Start with two counters. Add one. Now there are three.',
  };
  return {
    clue: 'Listen for the blank. Try each word in the blank and pick the one that matches your page.',
    example: 'For example, if your page says the sky is blue, blue fits in: the sky is blank.',
  };
}

export function Reading({lesson,session,onExit,onFinish,practiceMode}:{lesson:Lesson;session:number;onExit:()=>void;onFinish:(r:ParentReport)=>void;practiceMode?: 'practice' | 'mock' | null}) {
  const [step,advance] = useState(practiceMode ? lesson.steps.length : 0);
  const [questions,quiz] = useState<QuizQuestion[]>([]);
  const [images,showImages] = useState<string[]>([]);
  const [answers,answer] = useState<Record<number,string>>({});
  const [error,fail] = useState('');
  const [voice,voiceStatus] = useState('');
  const [talking,setTalking] = useState(false);
  const [busy,wait] = useState(false);
  const [replay,repeat] = useState(0);
  const [helpOpen,setHelpOpen] = useState(false);
  const [helpKind,setHelpKind] = useState<'simple' | 'example' | null>(null);
  const currentAudio = useRef<HTMLAudioElement>();
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef(Date.now());
  const alive = useRef(false);
  const fact = lesson.steps[step];
  const scene = fact?.diagram_type === 'visual_scene' ? readScene(fact.blackboard_notes) : null;
  const hasVisuals = lesson.steps.some(s => s.diagram_type === 'visual_scene');
  const questionIndex = step - lesson.steps.length;
  const q = questions[questionIndex];
  const selected = q ? answers[q.id] : undefined;
  const gotIt = q && selected === q.correct_option_id;
  const help = q ? practiceHelp(q) : null;
  const mock = practiceMode === 'mock';
  const [readyStep,markReady] = useState<number | null>(null);
  const [spokenFeedback,setFeedback] = useState('');
  const prompt = q?.question.replace(/_{2,}/g, 'blank');
  const interaction = q && (selected === undefined || mock) ? prompt + ' Choose an answer. ' + q.options.map((o,i) => 'Choice ' + (i + 1) + ': ' + o.text + '.').join(' ') : '';
  const helpSpeech = helpKind === 'simple' ? help?.clue : helpKind === 'example' ? help?.example : '';
  const speech = helpOpen ? (helpSpeech || 'Choose how I can help you.') : spokenFeedback || scene?.narration || fact?.teacher_speech || interaction;
  function nextStep() {
    setFeedback(''); setHelpOpen(false); setHelpKind(null); markReady(null); advance(x => x + 1);
  }
  function pick(value:string) {
    if (!q || (selected !== undefined && !mock)) return;
    answer(old=>({...old,[q.id]:value}));
    if (!mock) {
      setFeedback((value === q.correct_option_id ? 'You got it! ' : 'Good try. ') + q.explanation);
      repeat(n => n + 1);
    }
  }
  useEffect(()=>{
    alive.current=true;
    let active=true;
    api.getQuiz(lesson.topic_id).then(qs=>{
      if (!active) return;
      // A duplicate option, missing answer or duplicated question ID must never count toward the score.
      const ids = new Set<number>();
      const valid = qs.every(one => {
        if (ids.has(one.id)) return false;
        ids.add(one.id);
        return one.options.length > 1 && new Set(one.options.map(o => o.id)).size === one.options.length &&
          new Set(one.options.map(o => o.text.trim().toLocaleLowerCase('en'))).size === one.options.length &&
          one.options.filter(o => o.id === one.correct_option_id).length === 1;
      });
      if (!valid) { fail('These pages made an unclear quiz. Try another page.'); return; }
      quiz(qs);
      if (!qs.length) fail('No readable quiz questions were found in these pages.');
    }).catch(e=>{if(active) fail(message(e))});
    if (!practiceMode) fetch(BASE_URL+'/lessons/'+encodeURIComponent(lesson.topic_id)+'/images').then(r=>r.json()).then(data=>{if(active && Array.isArray(data)) showImages(data)}).catch(()=>{});
    return ()=>{active=false;alive.current=false};
  },[lesson.topic_id,practiceMode]);
  useEffect(()=>{
    if (helpOpen && dialog.current && !dialog.current.open) dialog.current.showModal();
    if (!helpOpen && dialog.current?.open) dialog.current.close();
  },[helpOpen]);
  useEffect(()=>{
    const request = new AbortController();
    let audio:HTMLAudioElement | undefined;
    let url='';
    function stop(){
      request.abort();
      if(currentAudio.current === audio) currentAudio.current = undefined;
      if(audio){audio.onplay=audio.onpause=audio.onended=null;audio.pause();audio.removeAttribute('src');audio.load();}
      if(url) URL.revokeObjectURL(url);
    }
    function hidden(){if(document.hidden) stop();}
    document.addEventListener('visibilitychange',hidden);
    window.addEventListener('pagehide',stop);
    async function speak(){
      setTalking(false);
      if(!speech || document.hidden) {voiceStatus(''); return;}
      voiceStatus("Preparing Pappu's voice.");
      try {
        const res=await fetch(BASE_URL+'/pappu/speech',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:speech}),signal:request.signal});
        if(!res.ok) throw new Error("Pappu's narration is unavailable. Tap Read aloud to retry.");
        const blob=await res.blob();
        if(request.signal.aborted) return;
        url=URL.createObjectURL(blob);
        audio=new Audio(url);
        currentAudio.current=audio;
        audio.onplay=()=>setTalking(true);
        audio.onpause=audio.onended=()=>setTalking(false);
        try {await audio.play();if(!request.signal.aborted) voiceStatus('');}
        catch {if(!request.signal.aborted) voiceStatus('Tap Read aloud to hear Pappu.');}
      } catch(e){if(!request.signal.aborted) voiceStatus(message(e));}
    }
    void speak();
    return ()=>{stop();document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',stop);};
  },[speech,replay,step]);
  function readAloud() {
    if (currentAudio.current) {
      currentAudio.current.currentTime = 0;
      void currentAudio.current.play().then(() => {setTalking(true);voiceStatus('');}).catch(() => voiceStatus('Playback was blocked. Tap Read aloud to try again.'));
      return;
    }
    if (voice !== "Preparing Pappu's voice.") repeat(n => n + 1);
  }
  async function finish(){
    wait(true);
    try {const report=await api.submitQuiz(session,answers,Math.round((Date.now()-start.current)/1000));if(alive.current) onFinish(report);}
    catch(e){fail(message(e));wait(false);}
  }
  const pill='min-h-11 rounded-xl border border-sky-700 px-4 py-2 font-bold';
  const last = q && questionIndex === questions.length - 1;
  return <section className="study-flow mx-auto max-w-2xl space-y-4 px-4 py-4 sm:p-6">
    <header className="flex items-center justify-between gap-2"><button className="min-h-11 px-2 font-bold" onClick={onExit}>Exit Lesson</button>{q && <span className="rounded-full bg-sky-100 px-3 py-1 font-bold text-sky-950">{mock ? 'Mock exam' : 'Practice'} · {questionIndex+1} of {questions.length}</span>}</header>
    <h1 className="text-2xl font-black">{lesson.title}</h1>
    {q && <progress className="block h-2 w-full accent-purple-700" aria-label="Quiz progress" value={questionIndex+1} max={questions.length}/>}
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-sky-100 to-emerald-100 py-3 text-center text-slate-900">
      <div role="img" aria-label="Pappu" className={'mx-auto h-28 w-28 transition-transform motion-reduce:transform-none sm:h-32 sm:w-32 ' + (talking ? '-translate-y-1' : '')}
        style={{backgroundImage:'url(/pappu-houses/pappu-sprites.webp)',backgroundSize:'300% 200%',backgroundPosition:talking ? '50% 100%' : gotIt && !mock ? '100% 0%' : '0% 0%'}}/>
      <p className="mt-1 text-sm font-bold">{talking ? 'Pappu is speaking' : q ? (mock ? 'Listen to Pappu' : 'Pappu is here to help you practice') : 'Learn with Pappu'}</p>
    </div>
    {practiceMode && !q && !error && <p role="status">Getting the questions ready…</p>}
    {!hasVisuals && fact && step === 0 && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">This upload is available as a reading lesson. LearnMate could not make a visual activity from this page yet.</p>}
    {scene && <ConceptScene key={step} scene={scene} onComplete={done => markReady(done ? step : null)} onFeedback={spoken => {setFeedback(spoken);repeat(n => n+1);}} />}
    {fact && !scene && <article className="rounded-xl bg-white p-5"><h2 className="font-bold">{fact.title}</h2><p>{fact.teacher_speech}</p></article>}
    {fact && images.length>0 && <details><summary>View source pages</summary>{images.map((src,i)=><img key={i} src={src} alt={'Uploaded page '+(i+1)}/>)}</details>}
    {step === 0 && questions.length > 0 && <button className={pill} onClick={() => {setFeedback('');markReady(null);advance(lesson.steps.length);}}>Go to spoken quiz</button>}
    {(fact || q) && <div className="flex flex-wrap gap-2">
      {speech && <button className={pill} onClick={readAloud}>Read aloud</button>}
      {q && !mock && selected === undefined && <button className={pill} onClick={()=>{setHelpKind(null);setHelpOpen(true);}}>Ask Pappu</button>}
    </div>}
    {q && <fieldset className="space-y-3">
      <legend className="mb-2 text-xl font-bold">{q.question}</legend>
      <p className="text-sm">Question {questionIndex+1} of {questions.length}. Listen, then tap a choice.</p>
      <div className="grid gap-2 sm:grid-cols-2">{q.options.map((o,i)=><button type="button" key={o.id} aria-pressed={selected===o.id}
        className={'flex min-h-16 items-center gap-3 rounded-2xl border-2 px-3 py-2 text-left font-bold text-slate-950 ' + (selected !== undefined && !mock && o.id === q.correct_option_id ? 'border-emerald-700 bg-emerald-100' : selected===o.id ? (mock ? 'border-sky-700 bg-sky-100' : 'border-amber-700 bg-amber-100') : 'border-slate-200 bg-white hover:border-sky-500')}
        disabled={selected !== undefined && !mock} onClick={()=>pick(o.id)}><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sky-100">{i+1}</span>{o.text}{selected !== undefined && !mock && o.id === q.correct_option_id && <span className="ml-auto text-sm font-bold text-emerald-900">Correct</span>}</button>)}</div>
    </fieldset>}
    {selected !== undefined && !mock && <div role="status" className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-sky-950"><strong>{gotIt ? 'You got it!' : 'Good try.'}</strong> {q?.explanation}</div>}
    {voice && <p role="status" className="text-sm">{voice}</p>}
    {(fact || q) && <footer className="sticky bottom-0 rounded-t-xl border-t border-slate-200 bg-white p-3">
      <button className={button+' min-h-12 w-full'} disabled={busy || !questions.length || (!!q && selected === undefined) || (!!scene && readyStep !== step)}
        onClick={last ? finish : nextStep}>{last ? 'Finish and see score' : step===lesson.steps.length-1 ? 'Start quiz' : 'Next'}</button>
    </footer>}
    {error && <p role="alert" className="rounded-xl bg-rose-100 p-3 text-rose-950">{error}</p>}
    <dialog ref={dialog} onClose={()=>setHelpOpen(false)} className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[80vh] w-full max-w-none overflow-auto rounded-t-3xl bg-white p-5 text-slate-950 backdrop:bg-slate-900/50 sm:mx-auto sm:max-w-xl" aria-labelledby="practice-help-title">
      <h2 id="practice-help-title" className="mb-2 text-xl font-black">Ask Pappu</h2>
      <p>Choose what you want help with. You can go right back to this question.</p>
      <div className="my-3 flex flex-wrap gap-2">
        <button className={pill} aria-pressed={helpKind==='simple'} onClick={()=>setHelpKind('simple')}>Explain like I am 5</button>
        <button className={pill} aria-pressed={helpKind==='example'} onClick={()=>setHelpKind('example')}>Show me another example</button>
      </div>
      {helpSpeech && <p role="status" className="my-3 rounded-xl bg-sky-50 p-3">{helpSpeech}</p>}
      <div className="flex flex-wrap gap-2"><button className={pill} onClick={readAloud}>Listen to help</button><button className={button} onClick={()=>setHelpOpen(false)}>Back to question</button></div>
    </dialog>
  </section>;
}
