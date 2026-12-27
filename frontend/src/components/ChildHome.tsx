import { AlarmClock, AudioLines, BookOpen, GraduationCap, ChevronRight, ScanLine, Search } from 'lucide-react';
import { useState } from 'react';
import { AiPatternLab } from './AiPatternLab';
import { ChildProfile, Lesson } from '../types';
import { BASE_URL } from '../services/api';

export function ChildHome({profile, lessons, onStartLesson, refresh, onAction}:{profile:ChildProfile; lessons:Lesson[]; onStartLesson:(topic:string)=>void; refresh:()=>Promise<void>; onAction:(action:'mock'|'talk'|'lesson'|'practice')=>void}) {
  const [query, setQuery] = useState('');
  const visible = lessons.filter(l => (l.title + ' ' + l.subject).toLowerCase().includes(query.trim().toLowerCase()));
  const actions = [
    ['mock', 'Mock Exam', AlarmClock],
    ['talk', 'Talk to Pappu', AudioLines],
    ['lesson', 'Explain to Me', BookOpen],
    ['practice', 'Prepare for Exam', GraduationCap],
  ] as const;
  const [error,fail]=useState('');
  const [showAi,setShowAi]=useState(false);
  async function remove(lesson:Lesson){
    if(!window.confirm('Remove '+lesson.title+' from Available Lessons? Saved results will be kept.')) return;
    try {
      const r=await fetch(BASE_URL+'/lessons/'+encodeURIComponent(lesson.topic_id),{method:'DELETE'});
      if(!r.ok) throw new Error();
      await refresh();
    }catch{fail('Could not remove the lesson. Try again.');}
  }
  if(showAi) return <AiPatternLab onExit={()=>setShowAi(false)}/>;
  return <section className="study-home mx-auto max-w-4xl space-y-6 px-4 py-5 sm:p-8">
    <header className="study-banner">
      <div>
        <p className="font-semibold">Hi, {profile?.name || 'explorer'}!</p>
        <h1 className="my-3 text-3xl font-black tracking-tight sm:text-5xl">Learn with Pappu</h1>
        <button onClick={()=>onAction('lesson')}><ScanLine size={20}/> Scan a chapter</button>
      </div>
      <div className="study-pappu" role="img" aria-label="Pappu"/>
    </header>
    <section aria-label="Quick Actions">
      <h2 className="mb-3 text-xl font-black">Quick Actions</h2>
      <div className="study-actions">
        {actions.map(([mode, title, Icon]) => (
          <button key={mode} onClick={()=>onAction(mode)}>
            <Icon aria-hidden="true" size={44}/>{title}
          </button>
        ))}
      </div>
    </section>
    <section className="space-y-3">
      <h2 className="text-xl font-black">Available Lessons ({lessons.length})</h2>
      <label className="study-search">
        <Search size={20}/>
        <input type="search" aria-label="Search lessons" placeholder="Search by chapter or subject" value={query} onChange={e=>setQuery(e.target.value)}/>
      </label>
      {error && <p role="alert">{error}</p>}
      {!visible.length && <p>{query ? 'No matching chapters. Try another title.' : 'Scan a chapter to save your first lesson.'}</p>}
      {visible.map(l=><article className="study-card" key={l.id}>
        {l.topic_id==='types_of_houses_demo' && <div className="house-cover" />}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{l.subject}</p>
          <h3 className="text-xl font-black">{l.title}</h3>
          <p className="line-clamp-2 text-sm">{l.description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button className="study-start" onClick={()=>onStartLesson(l.topic_id)}>Start Lesson <ChevronRight size={18}/></button>
          {l.topic_id!=='types_of_houses_demo' && <button onClick={()=>remove(l)}>Remove</button>}
        </div>
      </article>)}
    </section>
    <article className="study-card">
      <div className="flex-1"><p className="text-sm font-semibold">Learn About AI</p><h2 className="font-black">Teach the Shape Robot</h2></div>
      <button className="study-start" onClick={()=>setShowAi(true)}>Play AI Activity</button>
    </article>
  </section>;
}
