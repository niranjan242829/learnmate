import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Send, Lightbulb, HelpCircle, Trophy } from 'lucide-react';
import { Lesson, LessonStep, EvaluationResponse } from '../types';
import { TeacherAvatar } from './TeacherAvatar';
import { PlantDiagram } from './PlantDiagram';
import { VirtualBlackboard } from './VirtualBlackboard';
import { api } from '../services/api';

interface Props {
  lesson: Lesson;
  sessionId: number;
  onExit: () => void;
  onCompleteLesson: () => void;
}

export const Classroom: React.FC<Props> = ({ lesson, sessionId, onExit, onCompleteLesson }) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [childAnswer, setChildAnswer] = useState('');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<EvaluationResponse | null>(null);

  const step: LessonStep = lesson.steps[currentStepIndex];
  const isLastStep = currentStepIndex === lesson.steps.length - 1;

  const handleNextStep = () => {
    if (isLastStep) {
      onCompleteLesson();
    } else {
      setCurrentStepIndex(prev => prev + 1);
      setChildAnswer('');
      setEvaluation(null);
    }
  };

  const handlePrevStep = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(prev => prev - 1);
      setChildAnswer('');
      setEvaluation(null);
    }
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!childAnswer.trim() || isEvaluating) return;

    setIsEvaluating(true);
    try {
      const res = await api.evaluateAnswer(
        sessionId,
        step.concept_key,
        step.check_question || '',
        childAnswer
      );
      setEvaluation(res);
    } catch {
      // Offline fallback
      setEvaluation({
        status: 'CORRECT',
        praise: 'Super effort!',
        feedback: 'You are doing great, keep going!',
        ready_to_advance: true
      });
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-6 px-4 space-y-6">
      {/* Top Header & Progress */}
      <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-amber-200/80 shadow-sm">
        <button
          onClick={onExit}
          className="flex items-center space-x-2 text-slate-500 hover:text-slate-800 text-sm font-bold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Leave Classroom</span>
        </button>

        {/* Progress Bar */}
        <div className="flex items-center space-x-3">
          <span className="text-xs font-bold text-slate-500">
            Step {currentStepIndex + 1} of {lesson.steps.length}
          </span>
          <div className="w-32 sm:w-48 h-3 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full transition-all duration-300"
              style={{ width: `${((currentStepIndex + 1) / lesson.steps.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Classroom Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Teacher & Visual Diagram */}
        <div className="lg:col-span-5 space-y-5">
          {/* Teacher Maya Section */}
          <div className="bg-white rounded-3xl p-5 border-2 border-amber-200 shadow-md text-center space-y-3">
            <TeacherAvatar
              isSpeaking={!evaluation}
              status={evaluation?.status === 'CORRECT' ? 'CORRECT' : 'NORMAL'}
            />

            {/* Speech bubble */}
            <div className="relative bg-emerald-50 rounded-2xl p-4 border border-emerald-200 text-slate-700 text-sm sm:text-base leading-relaxed font-medium">
              <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-emerald-50 border-t border-l border-emerald-200 rotate-45" />
              "{step.teacher_speech}"
            </div>
          </div>

          {/* Interactive Illustrated Diagram */}
          <div className="bg-white rounded-3xl p-4 border-2 border-emerald-100 shadow-md space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 px-1">
              <span>Interactive Plant Superpowers</span>
              <span className="text-emerald-600 uppercase">{step.concept_key}</span>
            </div>
            <PlantDiagram diagramType={step.diagram_type} />
          </div>
        </div>

        {/* Right Column: Virtual Blackboard & Interactive Question */}
        <div className="lg:col-span-7 space-y-6">
          {/* Virtual Chalkboard */}
          <VirtualBlackboard
            title={step.title}
            notes={step.blackboard_notes}
          />

          {/* Mid-Lesson Interactive Check Question */}
          {step.check_question && (
            <div className="bg-white rounded-3xl p-6 border-2 border-teal-200 shadow-lg space-y-4">
              <div className="flex items-center space-x-2 text-teal-800 font-bold text-sm">
                <HelpCircle className="w-5 h-5 text-teal-600" />
                <span>Teacher Maya's Question for You:</span>
              </div>

              <div className="text-base sm:text-lg font-bold text-slate-800 bg-teal-50/70 p-3.5 rounded-2xl border border-teal-100">
                {step.check_question}
              </div>

              {/* Form Input */}
              <form onSubmit={handleSubmitAnswer} className="space-y-3">
                <div className="relative">
                  <input
                    type="text"
                    value={childAnswer}
                    onChange={(e) => setChildAnswer(e.target.value)}
                    placeholder="Type your answer here in your own words..."
                    className="w-full px-4 py-3.5 rounded-2xl border-2 border-slate-200 focus:border-teal-500 focus:ring-4 focus:ring-teal-100 outline-none text-slate-800 font-medium placeholder:text-slate-400 text-sm sm:text-base pr-12 transition-all"
                  />
                  <button
                    type="submit"
                    disabled={!childAnswer.trim() || isEvaluating}
                    className="absolute right-2 top-2 bottom-2 px-3.5 bg-teal-500 hover:bg-teal-600 disabled:bg-slate-200 text-white rounded-xl flex items-center justify-center transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </form>

              {/* AI Feedback Banner */}
              {isEvaluating && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm font-semibold flex items-center space-x-2 animate-pulse">
                  <span>Teacher Maya is reading your answer... 🌟</span>
                </div>
              )}

              {evaluation && (
                <div className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                  evaluation.status === 'CORRECT'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : evaluation.status === 'PARTIALLY_CORRECT'
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-sky-50 border-sky-300 text-sky-950'
                }`}>
                  <div className="flex items-start space-x-3">
                    <CheckCircle2 className="w-6 h-6 flex-shrink-0 text-emerald-600 mt-0.5" />
                    <div className="space-y-1.5">
                      <div className="font-extrabold text-base">
                        {evaluation.praise}
                      </div>
                      <div className="text-sm leading-relaxed opacity-90">
                        {evaluation.feedback}
                      </div>
                      {evaluation.hint && (
                        <div className="mt-2 text-xs bg-white/70 p-2.5 rounded-xl border border-black/5 flex items-start space-x-2">
                          <Lightbulb className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                          <span><strong>Hint:</strong> {evaluation.hint}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between pt-2">
            <button
              onClick={handlePrevStep}
              disabled={currentStepIndex === 0}
              className="px-5 py-2.5 rounded-xl border-2 border-slate-200 text-slate-600 font-bold text-sm disabled:opacity-30 hover:bg-slate-50 transition-all flex items-center space-x-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <button
              onClick={handleNextStep}
              className={`px-8 py-3 rounded-2xl font-extrabold text-base text-white shadow-lg transition-all flex items-center space-x-2 ${
                isLastStep
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-orange-200'
                  : 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-200'
              }`}
            >
              <span>{isLastStep ? 'Take 5-Question Quiz!' : 'Next Concept'}</span>
              {isLastStep ? <Trophy className="w-5 h-5 fill-current" /> : <ArrowRight className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
