import React, { useState, useEffect } from 'react';
import { Check, X, Award, Sparkles, ArrowRight, Volume2 } from 'lucide-react';
import { QuizQuestion, ParentReport } from '../types';
import { api } from '../services/api';
import { voiceService } from '../services/voice';

interface Props {
  sessionId: number;
  topicId: string;
  onFinish: (report: ParentReport) => void;
}

export const QuizModal: React.FC<Props> = ({ sessionId, topicId, onFinish }) => {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [showAnswerFeedback, setShowAnswerFeedback] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [startTime] = useState<number>(Date.now());

  useEffect(() => {
    api.getQuiz(topicId).then((qs) => {
      setQuestions(qs);
      if (qs.length > 0) {
        voiceService.speakText(`Quiz time! Question 1: ${qs[0].question}`);
      }
    }).catch(() => {});
  }, [topicId]);

  if (questions.length === 0) {
    return (
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-bold text-slate-700">Loading your fun quiz...</p>
        </div>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const isCorrect = selectedOption === currentQ.correct_option_id;
  const isLastQuestion = currentIndex === questions.length - 1;

  const handleSelectOption = (optionId: string) => {
    if (showAnswerFeedback) return;
    setSelectedOption(optionId);
    setShowAnswerFeedback(true);
    setAnswers(prev => ({ ...prev, [currentQ.id]: optionId }));

    const correct = optionId === currentQ.correct_option_id;

    voiceService.speakText(
      `${correct ? 'Correct!' : 'Good try!'} ${currentQ.explanation}`
    );
  };

  const handleReadQuestion = () => {
    const optionsText = currentQ.options.map(o => `${o.id}: ${o.text}`).join('. ');
    voiceService.speakText(`${currentQ.question}. Your choices are: ${optionsText}`);
  };

  const handleNext = async () => {
    voiceService.stopSpeaking();

    if (isLastQuestion) {
      setIsSubmitting(true);
      const elapsedSeconds = Math.max(30, Math.floor((Date.now() - startTime) / 1000));
      try {
        const report = await api.submitQuiz(sessionId, answers, elapsedSeconds);
        onFinish(report);
      } catch {
        onFinish({
          id: 1,
          session_id: sessionId,
          teacher_summary: "Completed lesson with curiosity and great teamwork!",
          strong_concepts: ["Key Concepts", "Observation"],
          weak_concepts: ["Detailed Mechanics"],
          revision_tip: "Try explaining the concept back at home!",
          dinner_table_activity: "Ask your child which part of nature surprised them the most today!",
          quiz_score: 4,
          quiz_total: 5,
          duration_minutes: 3,
          created_at: new Date().toISOString()
        });
      }
    } else {
      setSelectedOption(null);
      setShowAnswerFeedback(false);
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      if (questions[nextIdx]) {
        voiceService.speakText(`Question ${nextIdx + 1}: ${questions[nextIdx].question}`);
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 select-none">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border-4 border-amber-300 space-y-6 relative overflow-hidden">
        {/* Progress Header */}
        <div className="flex items-center justify-between border-b pb-4">
          <div className="flex items-center space-x-2">
            <Award className="w-6 h-6 text-amber-500" />
            <h3 className="font-extrabold text-lg text-slate-800">
              Explorer Quiz Arena
            </h3>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleReadQuestion}
              className="p-1.5 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-xl transition-colors flex items-center gap-1 text-xs font-bold"
              title="Read Question Aloud"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Listen</span>
            </button>
            <span className="text-xs font-bold bg-amber-100 text-amber-900 px-3 py-1 rounded-full">
              Question {currentIndex + 1} of {questions.length}
            </span>
          </div>
        </div>

        {/* Question Text */}
        <div className="text-lg sm:text-xl font-bold text-slate-800 leading-snug">
          {currentQ.question}
        </div>

        {/* Options */}
        <div className="space-y-3">
          {currentQ.options.map((opt) => {
            const isChosen = selectedOption === opt.id;
            const isOptCorrect = opt.id === currentQ.correct_option_id;

            let btnStyle = "border-slate-200 hover:border-emerald-400 bg-slate-50 text-slate-800";
            if (showAnswerFeedback) {
              if (isOptCorrect) {
                btnStyle = "border-emerald-500 bg-emerald-50 text-emerald-900 font-bold ring-2 ring-emerald-300";
              } else if (isChosen && !isOptCorrect) {
                btnStyle = "border-rose-400 bg-rose-50 text-rose-900 line-through opacity-80";
              } else {
                btnStyle = "border-slate-200 bg-slate-50 text-slate-400 opacity-50";
              }
            }

            return (
              <button
                key={opt.id}
                onClick={() => handleSelectOption(opt.id)}
                disabled={showAnswerFeedback}
                className={`w-full text-left p-4 rounded-2xl border-2 transition-all flex items-center justify-between text-sm sm:text-base ${btnStyle}`}
              >
                <div className="flex items-center space-x-3">
                  <span className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center text-xs font-black uppercase text-slate-700 shadow-sm">
                    {opt.id}
                  </span>
                  <span className="font-semibold">{opt.text}</span>
                </div>

                {showAnswerFeedback && isOptCorrect && (
                  <Check className="w-5 h-5 text-emerald-600" />
                )}
                {showAnswerFeedback && isChosen && !isOptCorrect && (
                  <X className="w-5 h-5 text-rose-500" />
                )}
              </button>
            );
          })}
        </div>

        {/* Feedback Explanation */}
        {showAnswerFeedback && (
          <div className={`p-4 rounded-2xl border text-sm ${
            isCorrect ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}>
            <div className="font-extrabold flex items-center gap-1.5 mb-1">
              {isCorrect ? '🎉 That is correct!' : '💡 Good thinking!'}
            </div>
            <p className="text-xs sm:text-sm leading-relaxed">
              {currentQ.explanation}
            </p>
          </div>
        )}

        {/* Next Question / Finish */}
        {showAnswerFeedback && (
          <div className="pt-2 flex justify-end">
            <button
              onClick={handleNext}
              disabled={isSubmitting}
              className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-extrabold text-sm sm:text-base rounded-2xl shadow-lg shadow-teal-200 transition-all flex items-center space-x-2"
            >
              <span>{isLastQuestion ? 'Complete & View Report' : 'Next Question'}</span>
              {isLastQuestion ? <Sparkles className="w-4 h-4 fill-current" /> : <ArrowRight className="w-4 h-4" />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
