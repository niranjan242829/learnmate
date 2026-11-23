import React from 'react';
import { Play, Sparkles, BookOpen, Award, Clock } from 'lucide-react';
import { ChildProfile, Lesson } from '../types';

interface Props {
  profile: ChildProfile;
  lessons: Lesson[];
  onStartLesson: (topicId: string) => void;
}

export const ChildHome: React.FC<Props> = ({ profile, lessons, onStartLesson }) => {
  const currentLesson = lessons[0];

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 space-y-6">
      {/* Friendly Hero Banner */}
      <div className="bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 max-w-lg space-y-3">
          <div className="inline-flex items-center space-x-1.5 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
            <span>Good Day, Explorer!</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Hi {profile.name}! Ready to explore nature today?
          </h2>
          <p className="text-emerald-100 text-sm sm:text-base leading-relaxed">
            Teacher Maya is waiting on the blackboard with an exciting green plant adventure!
          </p>
        </div>

        {/* Decorative background shape */}
        <div className="absolute -bottom-10 -right-10 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* Featured Lesson Card */}
      {currentLesson && (
        <div className="bg-white rounded-3xl p-6 border-2 border-emerald-100 shadow-lg hover:shadow-xl transition-all">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                  {currentLesson.subject}
                </span>
                <span className="text-slate-400 text-xs font-medium flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> ~10 mins
                </span>
              </div>
              <h3 className="text-2xl font-bold text-slate-800">
                {currentLesson.title}
              </h3>
              <p className="text-slate-600 text-sm max-w-xl leading-relaxed">
                {currentLesson.description}
              </p>
              
              <div className="flex flex-wrap gap-2 pt-2">
                <span className="text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg font-semibold">
                  🌱 Roots
                </span>
                <span className="text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg font-semibold">
                  🌿 Stems
                </span>
                <span className="text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg font-semibold">
                  🍃 Leaves
                </span>
                <span className="text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg font-semibold">
                  🌸 Flowers
                </span>
              </div>
            </div>

            <button
              onClick={() => onStartLesson(currentLesson.topic_id)}
              className="flex items-center justify-center space-x-3 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-base sm:text-lg px-8 py-4 rounded-2xl shadow-lg shadow-emerald-200 transition-all transform hover:-translate-y-0.5 active:translate-y-0 flex-shrink-0"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Start Learning!</span>
            </button>
          </div>
        </div>
      )}

      {/* Badges / Motivation row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200/80 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-600 flex items-center justify-center font-bold">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-amber-900">Patient AI Teacher</div>
            <div className="text-xs text-amber-700">Explains one idea at a time</div>
          </div>
        </div>

        <div className="bg-sky-50 rounded-2xl p-4 border border-sky-200/80 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-sky-400/20 text-sky-600 flex items-center justify-center font-bold">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-sky-900">100% Original Stories</div>
            <div className="text-xs text-sky-700">Safe, clean curriculum</div>
          </div>
        </div>

        <div className="bg-purple-50 rounded-2xl p-4 border border-purple-200/80 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-purple-400/20 text-purple-600 flex items-center justify-center font-bold">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-purple-900">Quiz & Parent Report</div>
            <div className="text-xs text-purple-700">No stress, encouraging checks</div>
          </div>
        </div>
      </div>
    </div>
  );
};
