import React, { useState, useEffect } from 'react';
import { Play, Sparkles, BookOpen, Award, Volume2, VolumeX, Sparkle } from 'lucide-react';
import { ChildProfile, Lesson } from '../types';
import { voiceService } from '../services/voice';

interface Props {
  profile: ChildProfile;
  lessons: Lesson[];
  onStartLesson: (topicId: string) => void;
}

export const ChildHome: React.FC<Props> = ({ profile, lessons, onStartLesson }) => {
  const [isVoiceActive, setIsVoiceActive] = useState(true);

  // Auto friendly greeting for the child on entrance
  useEffect(() => {
    if (isVoiceActive) {
      voiceService.speakText(
        `Welcome ${profile.name}! Teacher Maya is ready for a fun lesson today. Which exciting adventure should we explore?`
      );
    }
    return () => {
      voiceService.stopSpeaking();
    };
  }, [profile.name, isVoiceActive]);

  const handleReadLessonCard = (e: React.MouseEvent, title: string, desc: string) => {
    e.stopPropagation();
    voiceService.speakText(`${title}. ${desc}. Tap the green button to start!`);
  };

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 space-y-8 select-none">
      {/* Friendly Hero Banner */}
      <div className="bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 rounded-3xl p-6 sm:p-10 text-white shadow-2xl relative overflow-hidden">
        <div className="relative z-10 max-w-xl space-y-4">
          <div className="inline-flex items-center space-x-2 bg-white/20 backdrop-blur-md px-4 py-1.5 rounded-full text-xs sm:text-sm font-extrabold">
            <Sparkles className="w-4 h-4 text-yellow-300" />
            <span>Welcome, Explorer {profile.name}!</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            Ready to learn with Teacher Maya? 🌟
          </h2>

          <p className="text-emerald-100 text-base sm:text-lg leading-relaxed font-semibold">
            Listen to 3D visual stories, talk with the microphone, and test your superpowers!
          </p>

          {/* Voice Toggle & Replay */}
          <div className="flex items-center space-x-3 pt-2">
            <button
              onClick={() => {
                if (isVoiceActive) {
                  voiceService.stopSpeaking();
                  setIsVoiceActive(false);
                } else {
                  setIsVoiceActive(true);
                  voiceService.speakText(`Hello ${profile.name}! Let's pick a lesson!`);
                }
              }}
              className="flex items-center space-x-2 bg-white text-emerald-800 px-4 py-2 rounded-2xl font-black text-xs sm:text-sm shadow-md hover:bg-emerald-50 transition-all"
            >
              {isVoiceActive ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
              <span>{isVoiceActive ? 'Voice Reading: ON' : 'Voice Reading: OFF'}</span>
            </button>
          </div>
        </div>

        {/* 3D Visual Floating Sphere */}
        <div className="absolute -bottom-12 -right-12 w-64 h-64 bg-white/15 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* Available Lessons Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl sm:text-2xl font-black text-slate-800 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-emerald-600" />
            <span>Available Lessons ({lessons.length})</span>
          </h3>
          <span className="text-xs font-bold text-slate-500">Tap any lesson to start</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {lessons.map((lesson) => (
            <div
              key={lesson.id}
              className="bg-white rounded-3xl p-6 border-3 border-emerald-100 shadow-lg hover:shadow-2xl transition-all duration-300 flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="bg-emerald-100 text-emerald-800 text-xs font-black px-3 py-1 rounded-full uppercase">
                    {lesson.subject}
                  </span>
                  
                  {/* Read Aloud Button for Kids */}
                  <button
                    onClick={(e) => handleReadLessonCard(e, lesson.title, lesson.description)}
                    title="Read this lesson to me"
                    className="p-2 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-xl transition-all flex items-center gap-1 text-xs font-bold border border-amber-200"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Read to me</span>
                  </button>
                </div>

                <h4 className="text-xl font-black text-slate-800 group-hover:text-emerald-700 transition-colors">
                  {lesson.title}
                </h4>

                <p className="text-slate-600 text-sm leading-relaxed font-medium">
                  {lesson.description}
                </p>

                {/* Concept Chips */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {lesson.steps.slice(0, 4).map((s, idx) => (
                    <span key={idx} className="text-[11px] bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg font-bold">
                      {s.title}
                    </span>
                  ))}
                </div>
              </div>

              {/* Start Lesson CTA */}
              <button
                onClick={() => {
                  voiceService.stopSpeaking();
                  onStartLesson(lesson.topic_id);
                }}
                className="w-full flex items-center justify-center space-x-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-extrabold text-base py-3.5 rounded-2xl shadow-lg shadow-teal-200 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Start Lesson</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Encouragement Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
        <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200/80 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-700 flex items-center justify-center font-bold">
            <Volume2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-black text-amber-900">Voice Narration</div>
            <div className="text-xs text-amber-700 font-medium">Teacher Maya reads every word</div>
          </div>
        </div>

        <div className="bg-sky-50 rounded-2xl p-4 border border-sky-200/80 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-sky-400/20 text-sky-700 flex items-center justify-center font-bold">
            <Sparkle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-black text-sky-900">Interactive 3D Visuals</div>
            <div className="text-xs text-sky-700 font-medium">Touch and explore plant parts</div>
          </div>
        </div>

        <div className="bg-purple-50 rounded-2xl p-4 border border-purple-200/80 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-purple-400/20 text-purple-700 flex items-center justify-center font-bold">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-black text-purple-900">Child Voice Answers</div>
            <div className="text-xs text-purple-700 font-medium">Speak naturally with your mic</div>
          </div>
        </div>
      </div>
    </div>
  );
};
