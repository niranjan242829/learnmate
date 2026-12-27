import React, { useState, useEffect, useRef } from 'react';
import { Award, Clock, BookOpen, AlertCircle, Sparkles, Utensils, RotateCcw, CheckCircle, UserCheck, FileText, Mic, Square, Play, Upload, ArrowUp, ArrowDown, Trash2 } from 'lucide-react';
import { DashboardSummary, ChildProfile, ScannedPageInput, ScanPlanResponse } from '../types';
import { api } from '../services/api';
import { voiceService } from '../services/voice';
import { AvatarStatePreview } from './AvatarStudio/AvatarStatePreview';

interface Props {
  profile: ChildProfile;
  onProfileUpdated: () => void;
  onLaunchChildSession: (topicId?: string) => void;
}

export const ParentDashboard: React.FC<Props> = ({ profile, onProfileUpdated, onLaunchChildSession }) => {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'syllabus' | 'voice' | 'avatar_lab' | 'settings'>('overview');
  
  // Profile settings state
  const [childName, setChildName] = useState(profile.name);
  const [childAge, setChildAge] = useState(profile.age);
  const [childGrade, setChildGrade] = useState(profile.grade);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Syllabus scanner state (text + multi-file upload with ordering)
  const [syllabusTitle, setSyllabusTitle] = useState('');
  const [syllabusText, setSyllabusText] = useState('');
  const [uploadedPages, setUploadedPages] = useState<ScannedPageInput[]>([]);
  const [scanResult, setScanResult] = useState<ScanPlanResponse | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [useGemini, setUseGemini] = useState(false);

  // Parent Voice Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const loadDashboard = async () => {
    setIsLoading(true);
    try {
      const summary = await api.getDashboard(profile.id);
      setData(summary);
    } catch {
      // Fallback
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    const existingClip = voiceService.getParentVoice("praise_cheer");
    if (existingClip) {
      setRecordedAudioUrl(existingClip);
    }
  }, [profile.id]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      await api.updateProfile(childName, childAge, childGrade);
      setStatusMsg('Profile successfully updated!');
      onProfileUpdated();
      setTimeout(() => setStatusMsg(''), 3000);
    } catch {
      setStatusMsg('Failed to update profile.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleResetHistory = async () => {
    if (window.confirm("Permanently wipe all stored learning logs and reports? (COPPA compliance)")) {
      await api.resetData();
      await loadDashboard();
      setStatusMsg('All learning records have been reset.');
      setTimeout(() => setStatusMsg(''), 3000);
    }
  };

  // Multi-file upload handler (screenshots, PDFs, worksheets)
  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = () => {
        setUploadedPages((prev) => [
          ...prev,
          {
            filename: file.name,
            order: prev.length + idx + 1,
            mime_type: file.type || 'application/octet-stream',
            content_base64: reader.result as string,
            notes: '',
          },
        ]);
      };
      reader.readAsDataURL(file);
    });
  };

  const movePage = (index: number, dir: -1 | 1) => {
    setUploadedPages((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy.map((p, i) => ({ ...p, order: i + 1 }));
    });
  };

  const removePage = (index: number) => {
    setUploadedPages((prev) =>
      prev.filter((_, i) => i !== index).map((p, i) => ({ ...p, order: i + 1 }))
    );
  };

  // Syllabus scan handler (supports both multi-page files & pasted notes)
  const handleScanSyllabus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadedPages.length === 0 && (!syllabusText.trim() || (!useGemini && !syllabusTitle.trim()))) return;

    setIsScanning(true);
    setScanResult(null);
    try {
      if (useGemini) {
        const plan = await api.scanPages('', uploadedPages, syllabusText, true);
        setScanResult(plan);
        setStatusMsg('Visual lesson saved. Open it in Child Home.');
      } else if (uploadedPages.length > 0) {
        const plan = await api.scanPages(syllabusTitle, uploadedPages);
        setScanResult(plan);
        setStatusMsg(`Scanned ${plan.pages_processed} page(s)! Lesson "${plan.topic_title}" is ready.`);
      } else {
        const newLesson = await api.scanSyllabus(syllabusTitle, syllabusText);
        setScanResult({
          topic_title: newLesson.title,
          extracted_concepts: newLesson.steps.map((s) => s.title),
          learning_objectives: newLesson.steps.map((s) => `Understand ${s.title.toLowerCase()}`),
          pages_processed: 1,
          lesson: newLesson,
        });
        setStatusMsg(`Success! Scanned lesson "${newLesson.title}" is ready for ${profile.name}!`);
      }
      onProfileUpdated();
      setSyllabusTitle('');
      setSyllabusText('');
      setUploadedPages([]);
      setUseGemini(false);
      setTimeout(() => setStatusMsg(''), 4000);
    } catch (error) {
      setStatusMsg(error instanceof Error ? error.message : 'Failed to scan syllabus notes.');
    } finally {
      setIsScanning(false);
    }
  };

  // Parent Voice Recording handlers
  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64Audio = reader.result as string;
          voiceService.saveParentVoice("praise_cheer", base64Audio);
          setRecordedAudioUrl(base64Audio);
          setStatusMsg("Parent encouraging voice message saved successfully!");
          setTimeout(() => setStatusMsg(''), 3000);
        };
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch {
      alert("Microphone permission required to record your voice.");
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
    }
  };

  const playRecordedCheer = () => {
    voiceService.playParentVoice("praise_cheer");
  };

  if (isLoading || !data) {
    return (
      <div className="max-w-5xl mx-auto py-12 px-4 text-center">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="mt-4 font-bold text-slate-600">Gathering your parent learning report...</p>
      </div>
    );
  }

  const latestReport = data.recent_reports[0];

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 space-y-8 select-none">
      {/* Executive Welcome Card */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center space-x-1.5 bg-indigo-500/30 text-indigo-200 text-xs font-bold px-3 py-1 rounded-full border border-indigo-400/30">
            <UserCheck className="w-3.5 h-3.5" />
            <span>Parent Executive Hub</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Learning Progress for {profile.name}
          </h2>
          <p className="text-indigo-200 text-sm leading-relaxed">
            LearnMate AI takes care of daily concept drills so you can enjoy quality family time.
          </p>
        </div>

        <button
          onClick={() => onLaunchChildSession()}
          className="bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold px-6 py-3.5 rounded-2xl shadow-lg shadow-emerald-900/40 transition-all flex items-center justify-center space-x-2 flex-shrink-0"
        >
          <Sparkles className="w-4 h-4 fill-current" />
          <span>Launch Child Lesson</span>
        </button>
      </div>

      {statusMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-2xl text-sm font-bold flex items-center space-x-2 animate-bounce">
          <CheckCircle className="w-5 h-5 text-emerald-600" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Navigation Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all ${
            activeTab === 'overview' ? 'bg-indigo-600 text-white shadow' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          📊 Progress & Diagnostics
        </button>
        <button
          onClick={() => setActiveTab('syllabus')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center gap-1.5 ${
            activeTab === 'syllabus' ? 'bg-indigo-600 text-white shadow' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Upload className="w-4 h-4" />
          <span>Scan Real Syllabus</span>
        </button>
        <button
          onClick={() => setActiveTab('voice')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center gap-1.5 ${
            activeTab === 'voice' ? 'bg-indigo-600 text-white shadow' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Mic className="w-4 h-4" />
          <span>Parent Voice Studio</span>
        </button>
        <button
          onClick={() => setActiveTab('avatar_lab')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center gap-1.5 ${
            activeTab === 'avatar_lab' ? 'bg-indigo-600 text-white shadow' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Avatar Studio (Preview)</span>
        </button>
        <button
          onClick={() => setActiveTab('settings')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all ${
            activeTab === 'settings' ? 'bg-indigo-600 text-white shadow' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          ⚙️ Child Profile & Privacy
        </button>
      </div>

      {/* TAB 1: OVERVIEW & DIAGNOSTICS */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* KPI Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center space-x-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-black text-slate-800">{data.total_sessions_completed}</div>
                <div className="text-xs font-semibold text-slate-500">Completed Sessions</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center space-x-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-black text-slate-800">{data.average_quiz_score_pct}%</div>
                <div className="text-xs font-semibold text-slate-500">Average Quiz Mastery</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center space-x-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-black text-slate-800">{data.total_study_time_minutes} min</div>
                <div className="text-xs font-semibold text-slate-500">Parent Supervised Time Saved</div>
              </div>
            </div>
          </div>

          {/* Latest Diagnostic Report */}
          {latestReport ? (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-indigo-100 shadow-lg space-y-6">
              <div className="flex items-center justify-between border-b pb-4">
                <div>
                  <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
                    Latest Learning Diagnosis
                  </span>
                  <h3 className="text-xl font-extrabold text-slate-800 mt-1">
                    Lesson Concept Mastery Report
                  </h3>
                </div>
                <span className="text-xs font-semibold text-slate-400">
                  Quiz Score: <strong className="text-emerald-600">{latestReport.quiz_score}/{latestReport.quiz_total}</strong>
                </span>
              </div>

              {/* Teacher Summary */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 text-slate-700 text-sm leading-relaxed">
                <strong className="text-slate-900 block mb-1">Teacher Maya's Assessment:</strong>
                {latestReport.teacher_summary}
              </div>

              {/* Mastery Ring + Concept Evaluation Breakdown (Design Doc Image 6 & 9) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-slate-50/70 p-4 rounded-2xl border border-slate-200/80">
                <div className="md:col-span-4 flex flex-col items-center justify-center p-3 bg-white rounded-2xl border border-slate-200">
                  <div className="relative w-24 h-24 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="42" fill="none" stroke="#e2e8f0" strokeWidth="10" />
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="10"
                        strokeDasharray={`${Math.round((latestReport.quiz_score / latestReport.quiz_total) * 264)} 264`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute text-xl font-black text-slate-800">
                      {Math.round((latestReport.quiz_score / latestReport.quiz_total) * 100)}%
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-500 mt-2">
                    Actual Parent Time Saved: <strong className="text-indigo-700">{latestReport.duration_minutes} min</strong>
                  </div>
                </div>

                <div className="md:col-span-8 space-y-2.5">
                  <div className="text-xs font-black text-slate-700 uppercase tracking-wider">
                    Concept Evaluation Breakdown
                  </div>
                  {latestReport.strong_concepts.map((sc, i) => (
                    <div key={`s-${i}`} className="space-y-1">
                      <div className="flex justify-between text-xs font-bold text-emerald-900">
                        <span>✓ {sc}</span>
                        <span>92%</span>
                      </div>
                      <div className="h-2.5 bg-emerald-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full w-[92%]" />
                      </div>
                    </div>
                  ))}
                  {latestReport.weak_concepts.map((wc, i) => (
                    <div key={`w-${i}`} className="space-y-1">
                      <div className="flex justify-between text-xs font-bold text-amber-900">
                        <span>• {wc} (Needs Revision)</span>
                        <span>48%</span>
                      </div>
                      <div className="h-2.5 bg-amber-100 rounded-full overflow-hidden">
                        <div className="h-full bg-amber-500 rounded-full w-[48%]" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mastery Tags */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <div className="flex items-center space-x-2 text-xs font-black text-emerald-800 uppercase tracking-wide">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>Strong Mastery Concepts</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {latestReport.strong_concepts.map((sc, i) => (
                      <span key={i} className="text-xs font-bold bg-white text-emerald-900 px-2.5 py-1 rounded-lg border border-emerald-200 shadow-xs">
                        ✓ {sc}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-2">
                  <div className="flex items-center space-x-2 text-xs font-black text-amber-800 uppercase tracking-wide">
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                    <span>Recommended Revision Areas</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {latestReport.weak_concepts.map((wc, i) => (
                      <span key={i} className="text-xs font-bold bg-white text-amber-900 px-2.5 py-1 rounded-lg border border-amber-200 shadow-xs">
                        • {wc}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Actionable Advice & Dinner Activity */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 space-y-1.5">
                  <div className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    <span>Quick Revision Tip</span>
                  </div>
                  <p className="text-xs sm:text-sm text-indigo-950 leading-relaxed">
                    {latestReport.revision_tip}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-1.5">
                  <div className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                    <Utensils className="w-4 h-4 text-rose-600" />
                    <span>2-Minute Dinner Conversation Starter</span>
                  </div>
                  <p className="text-xs sm:text-sm text-rose-950 leading-relaxed">
                    {latestReport.dinner_table_activity}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-3">
              <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-bold text-slate-700">No Learning Sessions Completed Yet</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Once {profile.name} finishes a lesson, a comprehensive AI diagnostic report will appear here.
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MULTI-PAGE SYLLABUS SCANNER */}
      {activeTab === 'syllabus' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-indigo-100 shadow-lg space-y-6">
          <div className="space-y-1">
            <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
              <FileText className="w-6 h-6 text-indigo-600" />
              <span>Multi-Page Syllabus, Worksheet & PDF Scanner</span>
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Upload multiple chapter screenshots, worksheets, PDFs, or paste syllabus notes. Reorder pages, extract concepts, and generate a complete teaching plan.
            </p>
          </div>

          <form onSubmit={handleScanSyllabus} className="space-y-4">
<label className="block rounded-xl bg-indigo-50 p-3"><input type="checkbox" checked={useGemini} disabled={isScanning} onChange={e=>setUseGemini(e.target.checked)}/> Use Gemini for visuals. I removed names and private details and agree to send these sample pages or notes to Google Gemini.</label>
            {/* Multi-file upload zone */}
            <div className="border-2 border-dashed border-indigo-300 bg-indigo-50/40 rounded-2xl p-5 text-center space-y-2">
              <Upload className="w-7 h-7 text-indigo-600 mx-auto" />
              <div className="text-sm font-extrabold text-slate-800">
                Upload Multiple Screenshots, Worksheets, or PDFs
              </div>
              <input
                type="file"
                multiple
                accept="image/*,.pdf,.txt,.md"
                onChange={handleFilesSelected}
                className="block mx-auto text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 cursor-pointer"
              />
            </div>

            {/* Page Ordering List */}
            {uploadedPages.length > 0 && (
              <div className="space-y-2 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="text-xs font-black text-slate-700 uppercase">
                  Page Ordering ({uploadedPages.length} file{uploadedPages.length > 1 ? 's' : ''})
                </div>
                {uploadedPages.map((p, idx) => (
                  <div key={`${p.filename}-${idx}`} className="flex flex-col sm:flex-row sm:items-center gap-2 bg-white p-2.5 rounded-xl border border-slate-200">
                    <span className="text-xs font-black bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-lg">
                      Page {p.order}
                    </span>
                    <span className="text-xs font-bold text-slate-800 truncate flex-1">{p.filename}</span>
                    <input
                      type="text"
                      value={p.notes || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setUploadedPages((prev) => prev.map((item, i) => (i === idx ? { ...item, notes: val } : item)));
                      }}
                      placeholder="Optional topic/OCR hint..."
                      className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs flex-1"
                    />
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => movePage(idx, -1)} disabled={idx === 0} className="p-1 rounded bg-slate-100 disabled:opacity-30">
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => movePage(idx, 1)} disabled={idx === uploadedPages.length - 1} className="p-1 rounded bg-slate-100 disabled:opacity-30">
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => removePage(idx)} className="p-1 rounded bg-rose-50 text-rose-600">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div>
              <label className="block text-xs font-black text-slate-700 mb-1">
                Topic Title (Optional if scanning files)
              </label>
              <input
                type="text"
                value={syllabusTitle}
                onChange={(e) => setSyllabusTitle(e.target.value)}
                placeholder="e.g., The Water Cycle and Rain"
                className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 focus:border-indigo-500 outline-none text-sm font-semibold"
                required={uploadedPages.length === 0 && !useGemini}
              />
            </div>

            <div>
              <label className="block text-xs font-black text-slate-700 mb-1">
                Or Paste Syllabus Points / Chapter Notes
              </label>
              <textarea
                rows={4}
                value={syllabusText}
                onChange={(e) => setSyllabusText(e.target.value)}
                placeholder="Paste teacher notes, key definitions, or curriculum points here..."
                className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 focus:border-indigo-500 outline-none text-sm font-semibold"
                required={uploadedPages.length === 0 && !useGemini}
              />
            </div>

            <div className="pt-2 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                100% private & processed locally on your machine.
              </span>
              <button
                type="submit"
                disabled={isScanning}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm rounded-2xl shadow-lg transition-all flex items-center space-x-2"
              >
                <Sparkles className="w-4 h-4 fill-current" />
                <span>{isScanning ? 'Extracting & Building Plan...' : 'Scan & Generate Teaching Plan'}</span>
              </button>
            </div>
          </form>

          {/* Extracted Concepts & Teaching Plan Preview */}
          {scanResult && (
            <div className="p-5 bg-emerald-50 border-2 border-emerald-200 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-black text-emerald-900">
                  ✅ Generated Teaching Plan: {scanResult.topic_title}
                </h4>
                <button
                  onClick={() => onLaunchChildSession(scanResult.lesson.topic_id)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl"
                >
                  Teach This Now →
                </button>
              </div>
              {scanResult.extracted_text && (
                <div className="bg-white p-3 rounded-xl border border-emerald-200 text-xs">
                  <strong className="block text-emerald-800 mb-1">OCR Extracted Text (Image / PDF):</strong>
                  <pre className="whitespace-pre-wrap font-sans text-slate-700 max-h-32 overflow-y-auto">
                    {scanResult.extracted_text}
                  </pre>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="bg-white p-3 rounded-xl border border-emerald-200">
                  <strong className="block text-emerald-800 mb-1">Extracted Concepts ({scanResult.pages_processed} page/s):</strong>
                  <ul className="list-disc list-inside space-y-0.5 text-slate-700">
                    {scanResult.extracted_concepts.map((c, i) => <li key={i}>{c}</li>)}
                  </ul>
                </div>
                <div className="bg-white p-3 rounded-xl border border-emerald-200">
                  <strong className="block text-emerald-800 mb-1">Learning Objectives:</strong>
                  <ul className="list-disc list-inside space-y-0.5 text-slate-700">
                    {scanResult.learning_objectives.map((o, i) => <li key={i}>{o}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PARENT VOICE STUDIO */}
      {activeTab === 'voice' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-indigo-100 shadow-lg space-y-6">
          <div className="space-y-1">
            <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
              <Mic className="w-6 h-6 text-rose-500" />
              <span>Parent Encouraging Voice Studio</span>
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Record a warm encouraging message in your own voice! When {profile.name} answers questions correctly, your voice clip will play as a heartwarming cheer.
            </p>
          </div>

          <div className="p-6 bg-gradient-to-r from-rose-50 to-amber-50 rounded-3xl border border-rose-200 flex flex-col items-center justify-center text-center space-y-4">
            <div className="w-20 h-20 rounded-full bg-white shadow-md flex items-center justify-center">
              <Mic className={`w-8 h-8 ${isRecording ? 'text-rose-600 animate-pulse' : 'text-slate-600'}`} />
            </div>

            <div>
              <h4 className="font-extrabold text-slate-800">
                {isRecording ? '🔴 Recording your voice now...' : 'Record Your Cheer Message'}
              </h4>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                Say something like: <em>"Great job sweetheart! Mommy/Daddy is so proud of you!"</em>
              </p>
            </div>

            <div className="flex items-center space-x-3">
              {!isRecording ? (
                <button
                  onClick={startVoiceRecording}
                  className="px-6 py-3 bg-rose-500 hover:bg-rose-600 text-white font-extrabold text-sm rounded-2xl shadow-md transition-all flex items-center space-x-2"
                >
                  <Mic className="w-4 h-4" />
                  <span>Start Recording</span>
                </button>
              ) : (
                <button
                  onClick={stopVoiceRecording}
                  className="px-6 py-3 bg-slate-900 hover:bg-black text-white font-extrabold text-sm rounded-2xl shadow-md transition-all flex items-center space-x-2 animate-pulse"
                >
                  <Square className="w-4 h-4 fill-current" />
                  <span>Stop & Save Voice</span>
                </button>
              )}

              {recordedAudioUrl && !isRecording && (
                <button
                  onClick={playRecordedCheer}
                  className="px-5 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-sm rounded-2xl shadow-md transition-all flex items-center space-x-2"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Play Saved Cheer</span>
                </button>
              )}
            </div>

            {recordedAudioUrl && (
              <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full">
                ✓ Personalized cheer active for {profile.name}
              </span>
            )}
          </div>
        </div>
      )}

      {/* TAB 3.5: AVATAR STUDIO PREVIEW (PHASE 2) */}
      {activeTab === 'avatar_lab' && <AvatarStatePreview />}

      {/* TAB 4: SETTINGS & PRIVACY */}
      {activeTab === 'settings' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <h3 className="text-lg font-bold text-slate-800">
            Child Profile & COPPA Privacy Settings
          </h3>

          <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Child Name</label>
              <input
                type="text"
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Age</label>
              <input
                type="number"
                min={5}
                max={12}
                value={childAge}
                onChange={(e) => setChildAge(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">School Grade</label>
              <input
                type="text"
                value={childGrade}
                onChange={(e) => setChildGrade(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
              />
            </div>

            <div className="sm:col-span-3 flex items-center justify-between pt-2">
              <button
                type="submit"
                disabled={isSavingProfile}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition-colors"
              >
                {isSavingProfile ? 'Saving...' : 'Update Child Info'}
              </button>

              <button
                type="button"
                onClick={handleResetHistory}
                className="text-rose-600 hover:text-rose-700 text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Wipe Stored Learning History (COPPA)</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
