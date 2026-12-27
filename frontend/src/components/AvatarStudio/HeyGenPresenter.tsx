import React, { useEffect, useRef, useState } from 'react';
import { Play, Square, Volume2, Sparkles } from 'lucide-react';
import {
  LayeredTeacherAvatar,
  AvatarStateType,
  MouthShapeType,
  TeacherCharacterId,
} from './LayeredTeacherAvatar';
import { api } from '../../services/api';
import { LipSyncFrame } from '../../types';

interface HeyGenPresenterProps {
  text: string;
  character?: TeacherCharacterId;
  autoPlay?: boolean;
  celebrating?: boolean;
  listening?: boolean;
  pointing?: boolean;
  onSpeakingChange?: (speaking: boolean) => void;
}

/**
 * HeyGen-style Studio Presenter:
 * Synthesizes local WAV audio via FastAPI + analyzes amplitude lip-sync frames,
 * then drives LayeredTeacherAvatar's mouth & natural blinking in real-time sync.
 */
export const HeyGenPresenter: React.FC<HeyGenPresenterProps> = ({
  text,
  character = 'maya',
  autoPlay = false,
  celebrating = false,
  listening = false,
  pointing = false,
  onSpeakingChange,
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBlinking, setIsBlinking] = useState(false);
  const [mouthShape, setMouthShape] = useState<MouthShapeType>('smile');
  const [frames, setFrames] = useState<LipSyncFrame[]>([]);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);

  // Natural automatic blinking every ~3.4s
  useEffect(() => {
    const timer = setInterval(() => {
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 150);
    }, 3400);
    return () => clearInterval(timer);
  }, []);

  // Sync mouth shape to audio playback timestamp
  useEffect(() => {
    if (!isPlaying || frames.length === 0) return;

    const tick = () => {
      const audio = audioRef.current;
      if (!audio || audio.paused || audio.ended) return;

      const ms = audio.currentTime * 1000;
      // Binary/linear scan for current frame
      let current: MouthShapeType = 'closed';
      for (let i = 0; i < frames.length; i++) {
        if (frames[i].timestamp_ms <= ms) {
          current = frames[i].mouth_shape;
        } else {
          break;
        }
      }
      setMouthShape(current);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, frames]);

  const stopPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setMouthShape('smile');
    onSpeakingChange?.(false);
  };

  const playAvatarSpeech = async (scriptText: string) => {
    if (!scriptText.trim()) return;
    stopPlayback();
    setIsGenerating(true);
    try {
      const res = await api.speakWithLipSync(scriptText, character, 0.95);
      setFrames(res.frames);

      const audio = new Audio(`http://localhost:8000${res.audio_url}`);
      audioRef.current = audio;

      audio.onplay = () => {
        setIsPlaying(true);
        onSpeakingChange?.(true);
      };
      audio.onended = () => {
        setIsPlaying(false);
        setMouthShape('smile');
        onSpeakingChange?.(false);
      };
      audio.onerror = () => {
        setIsPlaying(false);
        onSpeakingChange?.(false);
      };

      await audio.play();
    } catch {
      setIsPlaying(false);
      onSpeakingChange?.(false);
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    if (autoPlay && text.trim()) {
      playAvatarSpeech(text);
    }
    return () => {
      stopPlayback();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, character, autoPlay]);

  const effectiveState: AvatarStateType = celebrating
    ? 'celebration'
    : listening
    ? 'listening'
    : isBlinking
    ? 'blinking'
    : isPlaying
    ? 'speaking'
    : pointing
    ? 'pointing'
    : 'idle';

  return (
    <div className="rounded-3xl bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-900 p-4 border border-indigo-500/30 shadow-xl text-white space-y-3 relative overflow-hidden">
      {/* Studio Top Bar */}
      <div className="flex items-center justify-between text-[11px] font-bold">
        <span className="inline-flex items-center gap-1.5 bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-400/30">
          <span className={`w-2 h-2 rounded-full ${isPlaying ? 'bg-emerald-400 animate-ping' : 'bg-emerald-400'}`} />
          {isPlaying ? 'SPEAKING • LIP-SYNC' : isGenerating ? 'SYNTHESIZING VOICE...' : 'STUDIO READY'}
        </span>
        <span className="text-indigo-200 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-amber-300" />
          Local AI Avatar
        </span>
      </div>

      {/* Presenter Stage */}
      <div className="flex justify-center py-2 bg-gradient-to-t from-black/30 to-transparent rounded-2xl">
        <LayeredTeacherAvatar
          state={effectiveState}
          mouthShape={isPlaying ? mouthShape : 'smile'}
          character={character}
          size="md"
        />
      </div>

      {/* Playback Controls */}
      <div className="flex items-center justify-center gap-2">
        {!isPlaying ? (
          <button
            type="button"
            onClick={() => playAvatarSpeech(text)}
            disabled={isGenerating}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow transition-all"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isGenerating ? 'Preparing Voice...' : 'Speak with Lip-Sync'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={stopPlayback}
            className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-extrabold flex items-center gap-1.5 shadow transition-all"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>Stop</span>
          </button>
        )}
        <Volume2 className="w-4 h-4 text-indigo-300" />
      </div>
    </div>
  );
};
