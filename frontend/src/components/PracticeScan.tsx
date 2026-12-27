import { useEffect, useRef, useState } from 'react';
import { Camera, FileText, ImagePlus, X } from 'lucide-react';
import type { Lesson } from '../types';
import { api } from '../services/api';

type Page = { id: number; file: File; src: string; mime: string };
const SUPPORTED = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_PAGES = 6;
const MAX_BYTES = 8 * 1024 * 1024;

export type PracticeMode = 'practice' | 'mock' | 'lesson';
export function PracticeScan({ onExit, onReady, initialMode }: { initialMode: PracticeMode; onExit: () => void; onReady: (lesson: Lesson, mode: PracticeMode) => Promise<void> }) {
  const [pages, setPages] = useState<Page[]>([]);
  const [mode, setMode] = useState<PracticeMode>(initialMode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const entries = useRef<Page[]>([]);
  const sequence = useRef(0);
  const active = useRef(true);
  const lock = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; entries.current.forEach(p => URL.revokeObjectURL(p.src)); };
  }, []);
  function add(files: FileList | null) {
    const next = entries.current.slice();
    const errors = new Set<string>();
    for (const file of Array.from(files || [])) {
      if (next.length >= MAX_PAGES) { errors.add('Add up to six pages at a time.'); break; }
      const mime = file.type || (/\.pdf$/i.test(file.name) ? 'application/pdf' : /\.png$/i.test(file.name) ? 'image/png' : /\.webp$/i.test(file.name) ? 'image/webp' : /\.jpe?g$/i.test(file.name) ? 'image/jpeg' : '');
      if (!SUPPORTED.includes(mime)) { errors.add('Choose a JPG, PNG, WebP, or PDF.'); continue; }
      if (file.size > MAX_BYTES) { errors.add('Each file should be under 8 MB.'); continue; }
      next.push({ id: ++sequence.current, file, mime, src: mime.startsWith('image/') ? URL.createObjectURL(file) : '' });
    }
    entries.current = next; setPages(next); setError([...errors].join(' '));
  }
  function remove(id: number) {
    const page = entries.current.find(p => p.id === id);
    if (page?.src) URL.revokeObjectURL(page.src);
    entries.current = entries.current.filter(p => p.id !== id); setPages(entries.current); setError('');
  }
  async function create() {
    if (lock.current || !pages.length) return;
    lock.current = true; setBusy(true); setError('');
    try {
      const payload = await Promise.all(pages.map((p, order) => new Promise<{ filename: string; mime_type: string; order: number; content_base64: string }>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve({filename:p.file.name,mime_type:p.mime,order,content_base64:String(reader.result)});
        reader.onerror = () => reject(new Error('Could not open ' + p.file.name));
        reader.readAsDataURL(p.file);
      })));
      const scan = await api.scanPages('', payload);
      if (active.current) await onReady(scan.lesson, mode);
    } catch (e) { if (active.current) setError(e instanceof Error ? e.message : 'Could not build practice. Try a clearer page.'); }
    finally { lock.current = false; if (active.current) setBusy(false); }
  }
  const option = 'flex min-h-20 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-sky-200 bg-white px-3 py-4 text-center font-bold text-sky-950 focus-within:ring-2 focus-within:ring-sky-600';
  return <section className="study-flow mx-auto max-w-xl space-y-5 px-4 py-5 sm:px-8">
    <button className="min-h-11 rounded-lg px-2 font-bold" onClick={onExit} disabled={busy}>Back to Child Home</button>
    <header className="space-y-2"><p className="text-sm font-bold uppercase tracking-wide">{mode==='lesson' ? 'Explain with Pappu' : mode==='mock' ? 'Mock exam with Pappu' : 'Practice with Pappu'}</p><h1 className="text-3xl font-black">Add your pages</h1><p>Take a clear photo or choose files. Add the pages in the order you want Pappu to use them.</p></header>
    {busy ? <div className="rounded-3xl bg-sky-100 p-6 text-center text-sky-950" role="status"><div role="img" aria-label="Pappu" className="mx-auto h-32 w-32 motion-safe:animate-pulse" style={{backgroundImage:'url(/pappu-houses/pappu-sprites.webp)',backgroundSize:'300% 200%',backgroundPosition:'50% 0%'}}/><p className="mt-3 text-xl font-black">Pappu is preparing your {mode==='lesson' ? 'lesson' : 'quiz'}</p><p>Reading {pages.length} {pages.length === 1 ? 'page' : 'pages'} on this device.</p></div> :
    <>
            {mode !== 'lesson' && <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="mb-2 font-bold">Choose a mode</legend>
        <label className="flex min-h-12 items-center gap-3 rounded-xl border border-slate-300 bg-white p-3 text-slate-950"><input type="radio" name="practice-mode" checked={mode==='practice'} onChange={()=>setMode('practice')}/><span><strong className="block">Practice</strong><span className="text-sm">Help and feedback after each answer</span></span></label>
        <label className="flex min-h-12 items-center gap-3 rounded-xl border border-slate-300 bg-white p-3 text-slate-950"><input type="radio" name="practice-mode" checked={mode==='mock'} onChange={()=>setMode('mock')}/><span><strong className="block">Mock exam</strong><span className="text-sm">No hints. See your score at the end.</span></span></label>
      </fieldset>}
      <div className="grid grid-cols-2 gap-3">
        <label className={option}><Camera aria-hidden="true" size={20}/> Camera<input aria-label="Take a photo" className="sr-only" type="file" accept="image/*" capture="environment" onChange={e=>{add(e.currentTarget.files);e.currentTarget.value='';}}/></label>
        <label className={option}><ImagePlus aria-hidden="true" size={20}/> Gallery / files<input aria-label="Choose files" className="sr-only" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" multiple onChange={e=>{add(e.currentTarget.files);e.currentTarget.value='';}}/></label>
      </div>
      <div className="space-y-2"><h2 className="font-bold">Selected pages ({pages.length}/{MAX_PAGES})</h2>
      {!pages.length && <p className="rounded-xl border border-dashed border-slate-400 p-4">Your pages will appear here.</p>}
      <ol className="space-y-2">{pages.map((p,i)=><li key={p.id} className="flex min-h-20 items-center gap-3 rounded-xl border border-slate-200 bg-white p-2 text-slate-950">
        {p.src ? <img className="h-14 w-14 flex-none rounded-md border border-slate-200 object-cover" src={p.src} alt="" /> : <div className="grid h-14 w-14 flex-none place-items-center rounded-md bg-sky-50"><FileText aria-hidden="true"/></div>}
        <span className="min-w-0 flex-1"><strong className="block text-sm">Page {i+1}</strong><span className="block truncate text-sm">{p.file.name}</span></span>
        <button type="button" className="grid min-h-11 min-w-11 place-items-center rounded-lg border border-slate-300" onClick={()=>remove(p.id)} aria-label={'Remove page ' + (i+1)}><X aria-hidden="true" size={18}/></button>
      </li>)}</ol></div>
    </>}
    {error && <p role="alert" className="rounded-xl bg-rose-100 p-3 font-semibold text-rose-950">{error}</p>}
    <footer className="sticky bottom-0 rounded-t-xl border-t border-slate-200 bg-white p-3 text-slate-950"><p className="pb-2 text-xs">Pages stay in this LearnMate installation. Nothing is sent to a cloud service.</p><button className="min-h-12 w-full rounded-xl bg-emerald-800 px-4 py-2 font-bold text-white disabled:opacity-45" disabled={busy || !pages.length} onClick={create}>Continue</button></footer>
  </section>;
}
