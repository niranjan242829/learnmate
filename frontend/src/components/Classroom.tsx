import React, { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Send, Lightbulb, HelpCircle, Trophy, Mic, MicOff, Volume2, Sparkles, Heart } from 'lucide-react';
import { Lesson, LessonStep, EvaluationResponse } from '../types';
import { TeacherAvatar3D } from './TeacherAvatar3D';
import { Plant3DExplorer } from './Plant3DExplorer';
import { VirtualBlackboard } from './VirtualBlackboard';
import { api } from '../services/api';
import { voiceService } from '../services/voice';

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
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isVoiceActive, setIsVoiceActive] = useState(true);
  const [isListeningMic, setIsListeningMic] = useState(false);
  const [playedParentVoice, setPlayedParentVoice] = useState(false);

  const step: LessonStep = lesson.steps[currentStepIndex];
  const isLastStep = currentStepIndex === lesson.steps.length - 1;

  // Has the child answered this step's question?
  const hasAnswered = evaluation !== null && (evaluation.status === 'CORRECT' || evaluation.ready_to_advance);

  // Auto-speak Teacher's lesson speech when step changes
  useEffect(() => {
    if (isVoiceActive) {
      voiceService.speakText(
        `${step.title}. ${step.teacher_speech}. ${step.check_question || ''}`,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false)
      );
    }
    return () => {
      voiceService.stopSpeaking();
    };
  }, [currentStepIndex, isVoiceActive, step.title, step.teacher_speech, step.check_question]);

  const handleToggleVoice = () => {
    if (isVoiceActive) {
      voiceService.stopSpeaking();
      setIsSpeaking(false);
      setIsVoiceActive(false);
    } else {
      setIsVoiceActive(true);
      voiceService.speakText(step.teacher_speech, () => setIsSpeaking(true), () => setIsSpeaking(false));
    }
  };

  const handleReplaySpeech = () => {
    voiceService.speakText(
      `${step.teacher_speech} ${step.check_question || ''}`,
      () => setIsSpeaking(true),
      () => setIsSpeaking(false)
    );
  };

  const handleStartMic = () => {
    if (isListeningMic) return;
    voiceService.startListening(
      (transcript) => {
        setChildAnswer(transcript);
      },
      (listening) => {
        setIsListeningMic(listening);
      }
    );
  };

  const handleNextStep = () => {
    // Prevent advancing without answering (Fixes founder's bug note)
    if (step.check_question && !hasAnswered) {
      voiceService.speakText("Let's try answering Teacher Maya's question before moving forward!");
      return;
    }

    voiceService.stopSpeaking();

    if (isLastStep) {
      onCompleteLesson();
    } else {
      setCurrentStepIndex(prev => prev + 1);
      setChildAnswer('');
      setEvaluation(null);
      setPlayedParentVoice(false);
    }
  };

  const handlePrevStep = () => {
    if (currentStepIndex > 0) {
      voiceService.stopSpeaking();
      setCurrentStepIndex(prev => prev - 1);
      setChildAnswer('');
      setEvaluation(null);
      setPlayedParentVoice(false);
    }
  };

  const handleSubmitAnswer = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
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

      // Voice response to child
      if (isVoiceActive) {
        voiceService.speakText(
          `${res.praise}. ${res.feedback} ${res.hint ? `Here is a hint: ${res.hint}` : ''}`,
          () => setIsSpeaking(true),
          () => {
            setIsSpeaking(false);
            // Play Parent's personal recorded cheer if correct
            if (res.status === 'CORRECT' && !playedParentVoice) {
              const played = voiceService.playParentVoice("praise_cheer");
              if (played) setPlayedParentVoice(true);
            }
          }
        );
      }
    } catch {
      const fallback: EvaluationResponse = {
        status: 'CORRECT',
        praise: 'Super effort!',
        feedback: 'You are doing great, keep going!',
        ready_to_advance: true
      };
      setEvaluation(fallback);
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-6 px-4 space-y-6">
      {/* Top Header & Navigation */}
      <div className="flex items-center justify-between bg-white/90 backdrop-blur-md p-4 rounded-3xl border-2 border-emerald-100 shadow-sm">
        <button
          onClick={() => {
            voiceService.stopSpeaking();
            onExit();
          }}
          className="flex items-center space-x-2 text-slate-500 hover:text-slate-800 text-sm font-bold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Exit Lesson</span>
        </button>

        {/* Progress Tracker */}
        <div className="flex items-center space-x-3">
          <span className="text-xs font-black text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
            Step {currentStepIndex + 1} of {lesson.steps.length}
          </span>
          <div className="w-28 sm:w-44 h-3.5 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full transition-all duration-300"
              style={{ width: `${((currentStepIndex + 1) / lesson.steps.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Classroom Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: 3D Teacher & Interactive 3D Plant Model */}
        <div className="lg:col-span-5 space-y-5">
          {/* 3D Teacher Maya */}
          <div className="bg-white rounded-3xl p-5 border-2 border-emerald-200 shadow-md text-center space-y-3">
            <TeacherAvatar3D
              isSpeaking={isSpeaking}
              status={evaluation?.status === 'CORRECT' ? 'CORRECT' : 'NORMAL'}
              onToggleVoice={handleToggleVoice}
              isVoiceActive={isVoiceActive}
            />

            {/* Teacher Speech Bubble with Read-Aloud Button */}
            <div className="relative bg-emerald-50 rounded-2xl p-4 border border-emerald-200 text-slate-700 text-sm sm:text-base leading-relaxed font-semibold text-left">
              <div className="flex items-start justify-between gap-2 mb-1">
                <span className="text-xs font-bold text-emerald-800 uppercase flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> Teacher Maya Says:
                </span>
                <button
                  onClick={handleReplaySpeech}
                  title="Listen to Teacher's Voice"
                  className="p-1.5 bg-white text-emerald-600 rounded-lg hover:bg-emerald-100 shadow-xs transition-colors flex items-center gap-1 text-[11px] font-bold"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Listen</span>
                </button>
              </div>
              "{step.teacher_speech}"
            </div>
          </div>

          {/* Interactive 3D Plant Concept Explorer */}
          <Plant3DExplorer activeConcept={step.concept_key} />
        </div>

        {/* Right Column: Virtual Blackboard & Interactive Check Question */}
        <div className="lg:col-span-7 space-y-6">
          {/* Virtual Blackboard */}
          <VirtualBlackboard
            title={step.title}
            notes={step.blackboard_notes}
          />

          {/* Mid-Lesson Interactive Question & Child Voice Input */}
          {step.check_question && (
            <div className={`bg-white rounded-3xl p-6 border-3 shadow-lg space-y-4 transition-all ${
              hasAnswered ? 'border-emerald-300 ring-2 ring-emerald-100' : 'border-teal-300'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-teal-800 font-extrabold text-sm sm:text-base">
                  <HelpCircle className="w-5 h-5 text-teal-600" />
                  <span>Teacher Maya Asks You:</span>
                </div>
                {!hasAnswered && (
                  <span className="text-[11px] font-black bg-amber-100 text-amber-900 px-2.5 py-1 rounded-full animate-pulse">
                    ⚠️ Answer to unlock next step!
                  </span>
                )}
              </div>

              {/* Question Text */}
              <div className="text-base sm:text-lg font-bold text-slate-800 bg-teal-50/80 p-4 rounded-2xl border border-teal-100 flex items-center justify-between">
                <span>{step.check_question}</span>
                <button
                  onClick={() => voiceService.speakText(step.check_question!)}
                  className="p-2 text-teal-700 hover:text-teal-900 transition-colors ml-2 flex-shrink-0"
                  title="Read question aloud"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              {/* Form Input: Text or Voice Mic */}
              <form onSubmit={handleSubmitAnswer} className="space-y-3">
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={childAnswer}
                    onChange={(e) => setChildAnswer(e.target.value)}
                    placeholder="Type or click the microphone to speak your answer..."
                    className="w-full px-4 py-3.5 rounded-2xl border-2 border-slate-200 focus:border-teal-500 focus:ring-4 focus:ring-teal-100 outline-none text-slate-800 font-semibold placeholder:text-slate-400 text-sm sm:text-base pr-24 transition-all"
                  />

                  {/* Child Voice Microphone Button */}
                  <button
                    type="button"
                    onClick={handleStartMic}
                    title="Click and speak your answer!"
                    className={`absolute right-12 p-2 rounded-xl transition-all ${
                      isListeningMic ? 'bg-rose-500 text-white animate-bounce' : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                    }`}
                  >
                    {isListeningMic ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={!childAnswer.trim() || isEvaluating}
                    className="absolute right-2 px-3 py-2 bg-teal-500 hover:bg-teal-600 disabled:bg-slate-200 text-white rounded-xl flex items-center justify-center transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>

                {isListeningMic && (
                  <div className="text-xs font-bold text-rose-600 flex items-center gap-1.5 animate-pulse pl-1">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    Listening to you! Speak your answer now...
                  </div>
                )}
              </form>

              {/* AI Evaluation Feedback Banner */}
              {isEvaluating && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm font-bold flex items-center space-x-2 animate-pulse">
                  <span>Teacher Maya is evaluating your thought... 🌟</span>
                </div>
              )}

              {evaluation && (
                <div className={`p-5 rounded-2xl border-2 transition-all ${
                  evaluation.status === 'CORRECT'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : evaluation.status === 'PARTIALLY_CORRECT'
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-sky-50 border-sky-300 text-sky-950'
                }`}>
                  <div className="flex items-start space-x-3">
                    <CheckCircle2 className="w-6 h-6 flex-shrink-0 text-emerald-600 mt-0.5" />
                    <div className="space-y-1.5 flex-1">
                      <div className="font-extrabold text-base flex items-center justify-between">
                        <span>{evaluation.praise}</span>
                        {evaluation.status === 'CORRECT' && (
                          <span className="text-xs font-black bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <Heart className="w-3 h-3 fill-emerald-600 text-emerald-600" />
                            Next Step Unlocked!
                          </span>
                        )}
                      </div>
                      <div className="text-sm leading-relaxed opacity-90 font-medium">
                        {evaluation.feedback}
                      </div>
                      {evaluation.hint && (
                        <div className="mt-2 text-xs bg-white/80 p-3 rounded-xl border border-black/5 flex items-start space-x-2 font-medium">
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

          {/* Navigation Buttons: Locked until answered! */}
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
              disabled={step.check_question ? !hasAnswered : false}
              className={`px-8 py-3.5 rounded-2xl font-extrabold text-base text-white shadow-lg transition-all flex items-center space-x-2 ${
                step.check_question && !hasAnswered
                  ? 'bg-slate-300 cursor-not-allowed shadow-none'
                  : isLastStep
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
