import React, { useState, useEffect } from 'react';
import { ChildProfile, Lesson, ParentReport } from './types';
import { api } from './services/api';
import { Navbar } from './components/Navbar';
import { ChildHome } from './components/ChildHome';
import { Classroom } from './components/Classroom';
import { QuizModal } from './components/QuizModal';
import { ParentDashboard } from './components/ParentDashboard';

export const App: React.FC = () => {
  const [profile, setProfile] = useState<ChildProfile | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [currentTab, setCurrentTab] = useState<'child' | 'parent'>('child');
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [isInQuiz, setIsInQuiz] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    try {
      const p = await api.getProfile();
      setProfile(p);
      const l = await api.getLessons();
      setLessons(l);
    } catch (err) {
      console.error("Failed to load initial data", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStartLesson = async (topicId?: string) => {
    const targetTopic = topicId || (lessons[0] ? lessons[0].topic_id : 'parts_of_a_plant');
    try {
      const lesson = await api.getLesson(targetTopic);
      const session = await api.startSession(targetTopic);
      setActiveLesson(lesson);
      setActiveSessionId(session.session_id);
      setCurrentTab('child');
    } catch (err) {
      console.error("Failed to start session", err);
    }
  };

  const handleCompleteLessonSteps = () => {
    setIsInQuiz(true);
  };

  const handleFinishQuiz = (_report: ParentReport) => {
    setIsInQuiz(false);
    setActiveLesson(null);
    setActiveSessionId(null);
    setCurrentTab('parent'); // Direct the parent/supervisor to view the newly minted report!
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-amber-50">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-extrabold text-slate-700">Waking up Teacher Maya & Blackboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-amber-50/40 text-slate-800">
      <Navbar
        currentTab={currentTab}
        onTabChange={(tab) => {
          if (activeLesson) {
            if (window.confirm("Leave current learning lesson?")) {
              setActiveLesson(null);
              setIsInQuiz(false);
              setCurrentTab(tab);
            }
          } else {
            setCurrentTab(tab);
          }
        }}
        profile={profile}
      />

      <main className="flex-1">
        {currentTab === 'child' ? (
          activeLesson && activeSessionId ? (
            <Classroom
              lesson={activeLesson}
              sessionId={activeSessionId}
              onExit={() => {
                setActiveLesson(null);
                setIsInQuiz(false);
              }}
              onCompleteLesson={handleCompleteLessonSteps}
            />
          ) : (
            <ChildHome
              profile={profile!}
              lessons={lessons}
              onStartLesson={handleStartLesson}
            />
          )
        ) : (
          <ParentDashboard
            profile={profile!}
            onProfileUpdated={loadData}
            onLaunchChildSession={() => {
              if (lessons[0]) {
                handleStartLesson(lessons[0].topic_id);
              }
            }}
          />
        )}
      </main>

      {/* Quiz Modal Overlay */}
      {isInQuiz && activeSessionId && activeLesson && (
        <QuizModal
          sessionId={activeSessionId}
          topicId={activeLesson.topic_id}
          onFinish={handleFinishQuiz}
        />
      )}

      {/* Footer */}
      <footer className="py-6 border-t border-amber-200/60 bg-white/60 text-center text-xs text-slate-500">
        <p>LearnMate AI • 100% Original Educational Content • COPPA-Compliant Local Processing</p>
      </footer>
    </div>
  );
};
