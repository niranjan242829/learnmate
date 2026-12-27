import React, { useState, useEffect, useRef } from 'react';
import { Home, BarChart3, Sparkles, User } from 'lucide-react';
import { ChildProfile, Lesson, ParentReport } from './types';
import { api } from './services/api';
import { ChildHome } from './components/ChildHome';
import { Reading } from './components/Reading';
import { PracticeScan, type PracticeMode } from './components/PracticeScan';

import { ParentDashboard } from './components/ParentDashboard';
import { TalkPappu } from './components/TalkPappu';

export const App: React.FC = () => {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try { return localStorage.getItem('learnmate-theme') === 'dark' ? 'dark' : 'light'; }
    catch { return 'light'; }
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  useEffect(() => { try { localStorage.setItem('learnmate-theme', theme); } catch { /* storage unavailable */ } }, [theme]);
  const [profile, setProfile] = useState<ChildProfile | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [currentTab, setCurrentTab] = useState<'child' | 'parent'>('child');
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const pending = useRef(0);
  const [result, setResult] = useState<ParentReport | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [practiceScan, setPracticeScan] = useState<PracticeMode | null>(null);
  const [talkOpen, setTalkOpen] = useState(false);
  const [practiceMode, setPracticeMode] = useState<PracticeMode | null>(null);
  const [pappuOpen, setPappuOpen] = useState(false);

  const loadData = async () => {
    try {
      const p = await api.getProfile();
      setProfile(p);
      const l = await api.getLessons();
      setLessons(l);
    } catch (err) {
      console.error('Failed to load initial data', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStartLesson = async (topicId?: string) => {
    const request = ++pending.current;
    setResult(null);
    setError('');
    if (!topicId) { setCurrentTab('parent'); return; }
    const targetTopic = topicId;
    if (targetTopic === 'types_of_houses_demo') {
      setActiveLesson(null);
      setActiveSessionId(null);

      setCurrentTab('child');
      setPappuOpen(true);
      return;
    }
    setPappuOpen(false);
    setTalkOpen(false);
    try {
      const lesson = await api.getLesson(targetTopic);
      const session = await api.startSession(targetTopic);
      if (request !== pending.current) return;
      setActiveLesson(lesson);
      setActiveSessionId(session.session_id);
      setCurrentTab('child');
    } catch (err) {
      if (request === pending.current) setError('Could not open this lesson. Please try again.');
    }
  };

  const switchTab = (tab: 'child' | 'parent') => {
    pending.current++;
    setPracticeScan(null);
    setPracticeMode(null);
    setActiveLesson(null);
    setActiveSessionId(null);
    setPappuOpen(false);
    setTalkOpen(false);
    setResult(null);
    setError('');
    setCurrentTab(tab);
  };

  async function startPractice(lesson: Lesson, mode: PracticeMode) {
    const request = ++pending.current;
    const session = await api.startSession(lesson.topic_id);
    if (request !== pending.current) return;
    setResult(null);
    setPracticeMode(mode === 'lesson' ? null : mode);
    setPracticeScan(null);
    setActiveLesson(lesson);
    setActiveSessionId(session.session_id);
    void loadData();
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-extrabold text-slate-700">Opening LearnMate...</p>
        </div>
      </div>
    );
  }

  return (
    <div data-learnmate-theme={theme} className="min-h-screen flex flex-col md:flex-row bg-slate-100 text-slate-800">
      {/* Left Sidebar (Design Doc Images 2, 3, 9) */}
      <aside className="bg-slate-900 text-white md:w-60 flex-shrink-0 flex md:flex-col justify-between p-4 md:py-6">
        <div className="flex md:flex-col items-center md:items-stretch gap-4 md:gap-6 w-full">
          {/* Brand */}
          <div
            onClick={() => switchTab('child')}
            className="flex items-center gap-2.5 cursor-pointer px-1"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-400 flex items-center justify-center text-white shadow">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="font-black text-base tracking-tight leading-none">
                LearnMate <span className="text-emerald-400">AI</span>
              </div>
              <div className="text-[10px] text-slate-400 hidden md:block mt-0.5">
                Personal AI Companion
              </div>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="flex md:flex-col gap-1.5 ml-auto md:ml-0">
            <button
              onClick={() => switchTab('child')}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2.5 transition-all ${
                currentTab === 'child' && !activeLesson
                  ? 'bg-sky-500 text-white shadow-md'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Home className="w-4 h-4" />
              <span className="sr-only sm:not-sr-only">Child Home</span>
            </button>

            <button
              onClick={() => switchTab('parent')}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2.5 transition-all ${
                currentTab === 'parent'
                  ? 'bg-indigo-500 text-white shadow-md'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span className="sr-only sm:not-sr-only">Parent Hub</span>
            </button>
          </nav>
        </div>

        <div className="relative shrink-0 md:mt-auto md:pt-4">
          <button type="button" aria-expanded={settingsOpen} aria-controls="learnmate-display-settings" onClick={()=>setSettingsOpen(open=>!open)} className="rounded-xl px-3 py-2 text-sm font-bold text-slate-100 hover:bg-slate-800">Settings</button>
          {settingsOpen && <fieldset id="learnmate-display-settings" className="absolute right-0 top-full z-50 w-44 rounded-xl bg-slate-800 p-3 text-white shadow-lg md:bottom-full md:left-0 md:right-auto md:top-auto">
            <legend className="sr-only">Appearance</legend>
            <p className="pb-2 text-sm font-bold">Appearance</p>
            {(['light','dark'] as const).map(value=><label key={value} className="flex items-center gap-2 rounded p-1 capitalize"><input type="radio" name="learnmate-theme" checked={theme===value} onChange={()=>setTheme(value)}/> {value} mode</label>)}
          </fieldset>}
        </div>
        {/* Active Child Profile Footer */}
        {profile && (
          <div className="hidden md:flex items-center gap-2.5 bg-slate-800/80 p-3 rounded-2xl border border-slate-700/60">
            <div className="w-9 h-9 rounded-full bg-amber-400 text-slate-900 flex items-center justify-center font-black">
              <User className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold truncate">{profile.name}</div>
              <div className="text-[10px] text-slate-400">Age {profile.age} � {profile.grade}</div>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content Canvas */}
      <div className="flex-1 flex flex-col min-w-0 bg-slate-50">
        <main className="flex-1">
          {error && <p role='alert'>{error}</p>}
          {currentTab === 'child' ? (
            practiceScan ? <PracticeScan key={practiceScan} initialMode={practiceScan} onExit={() => switchTab('child')} onReady={startPractice}/> : talkOpen ? <TalkPappu lessons={lessons} onExit={() => switchTab('child')} onLesson={handleStartLesson}/> : pappuOpen ? (
              <section aria-label="Types of Houses with Pappu" className="p-3 sm:p-5">
                <button type="button" onClick={() => setPappuOpen(false)} className="mb-3 rounded-lg bg-emerald-800 px-4 py-2 font-bold text-white">
                  Back to lessons
                </button>
                <iframe
                  title="Pappu�s House Hunt"
                  src="/pappu-houses/index.html"
                  allow="autoplay"
                  className="h-[85vh] min-h-[680px] w-full rounded-xl border border-emerald-200 bg-white"
                />
              </section>
            ) : activeLesson && activeSessionId ? (
              <Reading key={activeSessionId} lesson={activeLesson} session={activeSessionId} practiceMode={practiceMode==='lesson' ? null : practiceMode} onExit={() => switchTab('child')} onFinish={r => {setResult(r); setActiveLesson(null);}} />
            ) : result ? (
              <section className="m-8 rounded-2xl bg-white p-8 space-y-4"><h1 className="text-3xl font-bold">Lesson report</h1><p>{result.teacher_summary}</p><p>Score: {result.quiz_score} / {result.quiz_total}</p><p>Review: {result.weak_concepts.join(', ') || 'All answers correct'}</p><button onClick={() => switchTab('child')}>Back to lessons</button></section>
            ) : (
              <ChildHome
                profile={profile!}
                onAction={action => {switchTab('child'); if(action==='talk') setTalkOpen(true); else setPracticeScan(action);}}
                lessons={lessons}
                refresh={loadData}
                onStartLesson={handleStartLesson}
              />
            )
          ) : (
            <ParentDashboard
              profile={profile!}
              onProfileUpdated={loadData}
              onLaunchChildSession={(topicId) => handleStartLesson(topicId)}
            />
          )}
        </main>

        <footer className="py-4 border-t border-slate-200 bg-white text-center text-xs text-slate-500">
          LearnMate AI � Local-First Educational Companion � Optional Gemini for approved samples
        </footer>
      </div>
    </div>
  );
};
