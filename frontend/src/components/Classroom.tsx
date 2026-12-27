import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Send,
  Lightbulb,
  HelpCircle,
  Trophy,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  BookOpen,
  Sparkles,
  Heart,
  Globe,
  PlayCircle,
  Layers,
} from 'lucide-react';
import { Lesson, LessonStep, EvaluationResponse } from '../types';
import { LayeredTeacherAvatar } from './AvatarStudio/LayeredTeacherAvatar';
import { HeyGenPresenter } from './AvatarStudio/HeyGenPresenter';
import { Plant3DExplorer } from './Plant3DExplorer';
import { HouseScene, HOUSE_SCENES } from './HouseScene';
import { api } from '../services/api';
import { voiceService } from '../services/voice';

interface Props {
  lesson: Lesson;
  sessionId: number;
  onExit: () => void;
  onCompleteLesson: () => void;
}

type TeachingMethod = 'diagram' | 'story' | 'animation' | 'real_life';

const METHOD_TABS: { id: TeachingMethod; label: string; icon: React.ReactNode }[] = [
  { id: 'diagram', label: 'Diagram', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'story', label: 'Story', icon: <BookOpen className="w-3.5 h-3.5" /> },
  { id: 'animation', label: 'Animation', icon: <PlayCircle className="w-3.5 h-3.5" /> },
  { id: 'real_life', label: 'Real-Life', icon: <Globe className="w-3.5 h-3.5" /> },
];

function getMethodContent(step: LessonStep, method: TeachingMethod, isPlantLesson: boolean): string {
  const house = HOUSE_SCENES[step.concept_key];
  if (house) return method === 'story' || method === 'real_life' ? house.hint : step.teacher_speech;
  if (!isPlantLesson) return step.teacher_speech;
  const key = step.concept_key;
  if (method === 'story') {
    const stories: Record<string, string> = {
      introduction: 'Once upon a time in a sunny garden, a tiny seed woke up and built a team of helpers—roots, stem, leaves, and flowers!',
      roots: 'Deep under the cozy soil, the Roots stretched out like thirsty explorers using tiny straws to sip cool rainwater.',
      stem: 'Stem stood tall like a friendly bridge, lifting water droplets up an elevator all the way to the top!',
      leaves: 'Chef Leaf put on a green apron, caught warm sunbeams, and cooked sweet energy snacks for the whole plant family.',
      flowers: 'Princess Flower wore bright petals and invited busy bees to a garden party so new baby seeds could grow!',
    };
    return stories[key] || `Story time for ${step.title}: ${step.teacher_speech}`;
  }
  if (method === 'real_life') {
    const examples: Record<string, string> = {
      introduction: 'Look at any potted plant on your balcony or a tall mango tree in the park—every part works together just like your body!',
      roots: 'When you drink mango juice through a straw, your straw works just like plant roots sipping water from wet soil.',
      stem: 'Put a white celery stalk in colored water at home and watch the colored water climb right up the stem pipes!',
      leaves: 'Just like solar panels on a roof turn sunlight into electricity, green leaves turn sunlight into plant food.',
      flowers: 'Next time you see a bright hibiscus or marigold with a bee visiting it, you are watching flower pollination in action!',
    };
    return examples[key] || `In everyday life, you can spot ${step.title} in parks, gardens, and kitchen plants!`;
  }
  if (method === 'animation') {
    return `Watch the animated ${step.concept_key} in action! Water droplets travel upward while golden sunlight powers the green leaves.`;
  }
  return step.teacher_speech;
}

function getQuickChoices(step: LessonStep): string[] {
  const choices: Record<string, string[]> = {
    introduction: ['Leaves and flowers', 'Roots and stem', 'All plant parts'],
    roots: ['Drink water from soil', 'Hold the plant firmly', 'Both water and anchor'],
    stem: ['Carries water upward', 'Holds the plant tall', 'Acts like a highway'],
    leaves: ['Cooks food using sunlight', 'Breathes in air', 'Plant kitchen'],
    flowers: ['Attracts bees & butterflies', 'Makes seeds and fruits', 'Both!'],
  };
  return choices[step.concept_key] || ['It helps the plant grow', 'Works as a team'];
}

export const Classroom: React.FC<Props> = ({ lesson, sessionId, onExit, onCompleteLesson }) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [teachingMethod, setTeachingMethod] = useState<TeachingMethod>('diagram');
  const [childAnswer, setChildAnswer] = useState('');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<EvaluationResponse | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isVoiceActive, setIsVoiceActive] = useState(true);
  const [isListeningMic, setIsListeningMic] = useState(false);
  const [playedParentVoice, setPlayedParentVoice] = useState(false);

  const step: LessonStep = lesson.steps[currentStepIndex];
  const isPlantLesson = lesson.topic_id === 'parts_of_a_plant';
  const houseScene = lesson.topic_id === 'types_of_houses_demo' ? HOUSE_SCENES[step.concept_key] : undefined;
  const isLastStep = currentStepIndex === lesson.steps.length - 1;
  const hasAnswered = evaluation !== null && (evaluation.status === 'CORRECT' || evaluation.ready_to_advance);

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

  const handleMethodChange = (method: TeachingMethod) => {
    setTeachingMethod(method);
    if (isVoiceActive) {
      voiceService.speakText(
        getMethodContent(step, method, isPlantLesson),
        () => setIsSpeaking(true),
        () => setIsSpeaking(false)
      );
    }
  };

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

  const handleStartMic = () => {
    if (isListeningMic) return;
    voiceService.startListening(
      (transcript) => setChildAnswer(transcript),
      (listening) => setIsListeningMic(listening)
    );
  };

  const submitAnswerText = async (answerText: string) => {
    if (!answerText.trim() || isEvaluating) return;
    setChildAnswer(answerText);
    setIsEvaluating(true);
    try {
      const res = await api.evaluateAnswer(
        sessionId,
        step.concept_key,
        step.check_question || '',
        answerText
      );
      setEvaluation(res);
      // After a missed tap, return to the picture while the hint is spoken.
      if (houseScene && res.status !== 'CORRECT') setTeachingMethod('diagram');

      if (isVoiceActive) {
        voiceService.speakText(
          `${res.praise}. ${res.feedback} ${res.hint ? `Hint: ${res.hint}` : ''}`,
          () => setIsSpeaking(true),
          () => {
            setIsSpeaking(false);
            if (res.status === 'CORRECT' && !playedParentVoice) {
              if (voiceService.playParentVoice('praise_cheer')) {
                setPlayedParentVoice(true);
              }
            }
          }
        );
      }
    } catch {
      setEvaluation({
        status: 'NEEDS_HELP',
        praise: 'I couldn’t check that answer.',
        feedback: 'Please try again.',
        ready_to_advance: false,
      });
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleNextStep = () => {
    if (step.check_question && !hasAnswered) {
      voiceService.speakText("Let's answer Teacher Maya's question first!");
      return;
    }
    voiceService.stopSpeaking();
    if (isLastStep) {
      onCompleteLesson();
    } else {
      setCurrentStepIndex((prev) => prev + 1);
      setTeachingMethod('diagram');
      setChildAnswer('');
      setEvaluation(null);
      setPlayedParentVoice(false);
    }
  };

  const avatarState =
    evaluation?.status === 'CORRECT'
      ? 'celebration'
      : isListeningMic
      ? 'listening'
      : isSpeaking
      ? 'speaking'
      : teachingMethod === 'diagram'
      ? 'pointing'
      : 'explaining';

  const notesList = step.blackboard_notes
    .split('\n')
    .map((l) => l.replace(/^[•\-]\s*/, '').trim())
    .filter(Boolean);

  return (
    <div className="max-w-6xl mx-auto py-5 px-4 space-y-5">
      {/* EaseLearn-style Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900">{step.title}</h2>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs font-bold text-slate-500">
              Progress: {currentStepIndex + 1} of {lesson.steps.length}
            </span>
            <span className="text-[10px] font-black bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-200">
              ⚡ SYNCED
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleToggleVoice}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border flex items-center gap-1.5 transition-all ${
              isVoiceActive
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isVoiceActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
            {isVoiceActive ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{isVoiceActive ? 'TUTOR ONLINE' : 'TUTOR MUTED'}</span>
          </button>

          <button
            onClick={() => {
              voiceService.stopSpeaking();
              onExit();
            }}
            className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Exit Lesson
          </button>
        </div>
      </div>

      {/* Main Split Classroom Card (Slide + Teacher Left | Explanation + Voice Q&A Right) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT PANEL: Visual Slide + Multiple Teaching Methods + AI Teacher */}
        <div className="lg:col-span-6 bg-gradient-to-br from-emerald-900/90 via-teal-900 to-slate-900 p-5 sm:p-6 text-white flex flex-col justify-between space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="bg-black/40 text-emerald-200 text-[11px] font-black px-3 py-1 rounded-full border border-white/10">
              SLIDE {currentStepIndex + 1}
            </span>

            {/* Multiple Teaching Methods Switcher */}
            <div className="flex flex-wrap gap-1 bg-black/25 p-1 rounded-xl border border-white/10">
              {METHOD_TABS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => handleMethodChange(m.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all ${
                    teachingMethod === m.id
                      ? 'bg-emerald-500 text-white shadow'
                      : 'text-emerald-100/80 hover:bg-white/10'
                  }`}
                >
                  {m.icon}
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Visual Content Area */}
          {houseScene && (teachingMethod === 'diagram' || teachingMethod === 'animation') ? (
            <HouseScene scene={houseScene} disabled={isEvaluating || hasAnswered} onAnswer={submitAnswerText} />
          ) : isPlantLesson && (teachingMethod === 'diagram' || teachingMethod === 'animation') ? (
            <Plant3DExplorer activeConcept={step.concept_key} />
          ) : (
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/20 space-y-3 min-h-[250px] flex flex-col justify-center">
              <div className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                <span>{teachingMethod === 'story' ? 'Story Mode' : 'Real-Life Example'}</span>
              </div>
              <p className="text-base sm:text-lg font-bold leading-relaxed text-white">
                {getMethodContent(step, teachingMethod, isPlantLesson)}
              </p>
            </div>
          )}

          {/* Teacher Maya HeyGen-Style Presenter */}
          <HeyGenPresenter
            text={`${getMethodContent(step, teachingMethod, isPlantLesson)}`}
            character="maya"
            autoPlay={false}
            celebrating={evaluation?.status === 'CORRECT'}
            listening={isListeningMic}
            pointing={teachingMethod === 'diagram'}
            onSpeakingChange={(speaking) => setIsSpeaking(speaking)}
          />
          <div className="hidden">
            <LayeredTeacherAvatar state={avatarState} />
          </div>
        </div>

        {/* RIGHT PANEL: Key Concepts + Tutor Focus + Voice-Led Question */}
        <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-5 bg-white">
          <div className="space-y-4">
            <h3 className="text-xl font-black text-slate-900">{step.title}</h3>

            {/* Clean Bullet Notes */}
            <ul className="space-y-2">
              {notesList.map((note, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm font-semibold text-slate-700">
                  <span className="w-2 h-2 rounded-full bg-indigo-500 mt-2 flex-shrink-0" />
                  <span>{note}</span>
                </li>
              ))}
            </ul>

            {/* TUTOR FOCUS Box (Image 8 style) */}
            <div className="bg-indigo-50/70 rounded-2xl p-4 border border-indigo-100 space-y-1">
              <div className="text-[11px] font-black text-indigo-700 uppercase tracking-wider">
                Tutor Focus
              </div>
              <p className="text-xs sm:text-sm italic text-slate-700 leading-relaxed">
                "{step.teacher_speech}"
              </p>
            </div>

            {/* Voice-Led Interactive Question */}
            {step.check_question && (
              <div className="bg-slate-50 rounded-2xl p-4 border-2 border-teal-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-teal-800 flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-teal-600" />
                    Voice-Led Check Question
                  </span>
                  {!hasAnswered && (
                    <span className="text-[10px] font-black bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
                      Answer to continue
                    </span>
                  )}
                </div>

                <div className="text-sm sm:text-base font-extrabold text-slate-800 flex items-center justify-between gap-2">
                  <span>{step.check_question}</span>
                  <button
                    onClick={() => voiceService.speakText(step.check_question!)}
                    className="p-1.5 bg-white rounded-lg border border-slate-200 text-teal-700 hover:bg-teal-50"
                    title="Hear Question"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Quick Select Choices (for kids who prefer tapping) */}
                <div className="flex flex-wrap gap-2">
                  {(houseScene ? houseScene.choices : isPlantLesson ? getQuickChoices(step) : []).map((choice) => (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => submitAnswerText(choice)}
                      disabled={isEvaluating}
                      className="px-3 py-1.5 rounded-xl bg-white border border-teal-200 hover:border-teal-500 hover:bg-teal-50 text-xs font-bold text-slate-700 transition-all shadow-xs"
                    >
                      {choice}
                    </button>
                  ))}
                </div>

                {/* Speak or Type Input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitAnswerText(childAnswer);
                  }}
                  className="relative flex items-center"
                >
                  <input
                    type="text"
                    value={childAnswer}
                    onChange={(e) => setChildAnswer(e.target.value)}
                    placeholder="Or tap mic to speak / type your answer..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-teal-500 outline-none text-sm font-semibold pr-20"
                  />
                  <button
                    type="button"
                    onClick={handleStartMic}
                    className={`absolute right-11 p-1.5 rounded-lg ${
                      isListeningMic ? 'bg-rose-500 text-white animate-pulse' : 'bg-amber-100 text-amber-800'
                    }`}
                    title="Speak Answer"
                  >
                    {isListeningMic ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>
                  <button
                    type="submit"
                    disabled={!childAnswer.trim() || isEvaluating}
                    className="absolute right-1.5 p-1.5 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white rounded-lg"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>

                {evaluation && (
                  <div
                    className={`p-3 rounded-xl border text-xs sm:text-sm ${
                      evaluation.status === 'CORRECT'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                        : 'bg-amber-50 border-amber-300 text-amber-950'
                    }`}
                  >
                    <div className="font-black flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>{evaluation.praise}</span>
                      {evaluation.status === 'CORRECT' && (
                        <Heart className="w-3.5 h-3.5 fill-emerald-600 text-emerald-600 ml-auto" />
                      )}
                    </div>
                    <p className="mt-1">{evaluation.feedback}</p>
                    {evaluation.hint && (
                      <div className="mt-1.5 flex items-start gap-1 text-xs bg-white/70 p-2 rounded-lg">
                        <Lightbulb className="w-3.5 h-3.5 text-amber-600 flex-shrink-0 mt-0.5" />
                        <span>{evaluation.hint}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Bottom Step Navigation */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <button
              onClick={() => {
                if (currentStepIndex > 0) {
                  voiceService.stopSpeaking();
                  setCurrentStepIndex((p) => p - 1);
                  setChildAnswer('');
                  setEvaluation(null);
                }
              }}
              disabled={currentStepIndex === 0}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs sm:text-sm disabled:opacity-30 flex items-center gap-1"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <button
              onClick={handleNextStep}
              disabled={step.check_question ? !hasAnswered : false}
              className={`px-6 py-2.5 rounded-xl font-extrabold text-sm text-white flex items-center gap-1.5 transition-all ${
                step.check_question && !hasAnswered
                  ? 'bg-slate-300 cursor-not-allowed'
                  : isLastStep
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 shadow-md'
                  : 'bg-emerald-600 hover:bg-emerald-700 shadow-md'
              }`}
            >
              <span>{isLastStep ? 'Start 5-Question Quiz' : 'Next Concept'}</span>
              {isLastStep ? <Trophy className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
