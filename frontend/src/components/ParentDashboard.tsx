import React, { useState, useEffect } from 'react';
import { Award, Clock, BookOpen, AlertCircle, Sparkles, Utensils, RotateCcw, CheckCircle, UserCheck } from 'lucide-react';
import { DashboardSummary, ChildProfile } from '../types';
import { api } from '../services/api';

interface Props {
  profile: ChildProfile;
  onProfileUpdated: () => void;
  onLaunchChildSession: () => void;
}

export const ParentDashboard: React.FC<Props> = ({ profile, onProfileUpdated, onLaunchChildSession }) => {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [childName, setChildName] = useState(profile.name);
  const [childAge, setChildAge] = useState(profile.age);
  const [childGrade, setChildGrade] = useState(profile.grade);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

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
    <div className="max-w-5xl mx-auto py-8 px-4 space-y-8">
      {/* Executive Welcome Card */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center space-x-1.5 bg-indigo-500/30 text-indigo-200 text-xs font-bold px-3 py-1 rounded-full border border-indigo-400/30">
            <UserCheck className="w-3.5 h-3.5" />
            <span>Parent Executive Portal</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Learning Overview for {profile.name}
          </h2>
          <p className="text-indigo-200 text-sm leading-relaxed">
            LearnMate AI handles the repetitive teaching and homework drill so your evening time is focused on warm family connection.
          </p>
        </div>

        <button
          onClick={onLaunchChildSession}
          className="bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold px-6 py-3.5 rounded-2xl shadow-lg shadow-emerald-900/40 transition-all flex items-center justify-center space-x-2 flex-shrink-0"
        >
          <Sparkles className="w-4 h-4 fill-current" />
          <span>Launch Child Lesson</span>
        </button>
      </div>

      {statusMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-2xl text-sm font-bold flex items-center space-x-2">
          <CheckCircle className="w-5 h-5 text-emerald-600" />
          <span>{statusMsg}</span>
        </div>
      )}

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
                Parts of a Plant Mastery Report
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

          {/* Concept Mastery Tags */}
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
            Once your child explores "Parts of a Plant", a detailed learning diagnosis and dinner-table conversation tips will appear here!
          </p>
        </div>
      )}

      {/* Settings & Child Profile Management */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <h3 className="text-lg font-bold text-slate-800">
          Demo Child Profile Settings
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
    </div>
  );
};
