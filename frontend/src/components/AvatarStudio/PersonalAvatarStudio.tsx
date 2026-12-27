import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Video,
  Mic,
  Sparkles,
  Volume2,
  VolumeX,
  Upload,
  ArrowLeft,
  CheckCircle2,
  Play,
  Square,
  Film,
  Download,
  Trash2,
  Save,
} from 'lucide-react';
import { api } from '../../services/api';
import { LipSyncFrame, RenderVideoResponse, SavedAvatar } from '../../types';
import {
  LayeredTeacherAvatar,
  MouthShapeType,
  TeacherCharacterId,
} from './LayeredTeacherAvatar';

type WizardStep = 'who' | 'formula' | 'photo' | 'motion' | 'voice' | 'studio';
type AvatarMode = 'myself' | 'character';

export const PersonalAvatarStudio: React.FC = () => {
  const [step, setStep] = useState<WizardStep>('studio');
  const [mode, setMode] = useState<AvatarMode>('character');
  const [character, setCharacter] = useState<TeacherCharacterId>('maya');

  // Captured / uploaded assets (base64 for saving, URL for display)
  const [avatarName, setAvatarName] = useState<string>('My Personal Avatar');
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [motionBase64, setMotionBase64] = useState<string | null>(null);
  const [motionUrl, setMotionUrl] = useState<string | null>(null);
  const [voiceBase64, setVoiceBase64] = useState<string | null>(null);
  const [voiceUrl, setVoiceUrl] = useState<string | null>(null);

  const [mouthY, setMouthY] = useState<number>(58);
  const [mouthX, setMouthX] = useState<number>(50);
  const [showGuidelines, setShowGuidelines] = useState(false);

  // Camera & Recording refs
  const videoCamRef = useRef<HTMLVideoElement | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isRecordingMotion, setIsRecordingMotion] = useState(false);
  const motionRecorderRef = useRef<MediaRecorder | null>(null);
  const motionChunksRef = useRef<Blob[]>([]);

  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const voiceRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceChunksRef = useRef<Blob[]>([]);

  // Saved avatars from backend SQLite
  const [savedAvatars, setSavedAvatars] = useState<SavedAvatar[]>([]);
  const [activeSavedId, setActiveSavedId] = useState<number | null>(null);
  const [isSavingAvatar, setIsSavingAvatar] = useState(false);

  // Studio playback & render state
  const [voiceId, setVoiceId] = useState<string>('maya_natural');
  const [speed, setSpeed] = useState<number>(0.95);
  const [lessonTitle, setLessonTitle] = useState<string>('Parts of a Plant');
  const [script, setScript] = useState(
    'Hi everyone! This is my new LearnMate avatar, saying the words I just typed. I made it from one photo and a short clip. No camera, no studio, no retakes. Pretty wild, right?'
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isBlinking, setIsBlinking] = useState(false);
  const [mouthShape, setMouthShape] = useState<MouthShapeType>('smile');
  const [amplitude, setAmplitude] = useState(0);
  const [frames, setFrames] = useState<LipSyncFrame[]>([]);
  const [isRenderingMp4, setIsRenderingMp4] = useState(false);
  const [renderedVideo, setRenderedVideo] = useState<RenderVideoResponse | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const refreshSavedAvatars = async () => {
    try {
      const list = await api.listSavedAvatars();
      setSavedAvatars(list);
    } catch {
      // Ignore if backend unavailable
    }
  };

  useEffect(() => {
    refreshSavedAvatars();
    return () => stopCameraStream();
  }, []);

  // Natural blinking
  useEffect(() => {
    const id = setInterval(() => {
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 140);
    }, 3500);
    return () => clearInterval(id);
  }, []);

  // Lip-sync loop
  useEffect(() => {
    if (!isPlaying || frames.length === 0) return;
    const tick = () => {
      const audio = audioRef.current;
      if (!audio || audio.paused || audio.ended) return;
      const ms = audio.currentTime * 1000;
      let shape: MouthShapeType = 'closed';
      let amp = 0;
      for (let i = 0; i < frames.length; i++) {
        if (frames[i].timestamp_ms <= ms) {
          shape = frames[i].mouth_shape;
          amp = frames[i].amplitude;
        } else {
          break;
        }
      }
      setMouthShape(shape);
      setAmplitude(amp);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, frames]);

  const stopCameraStream = () => {
    if (camStreamRef.current) {
      camStreamRef.current.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
    }
    setIsCameraOpen(false);
  };

  const openCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      camStreamRef.current = stream;
      setIsCameraOpen(true);
      setTimeout(() => {
        if (videoCamRef.current) {
          videoCamRef.current.srcObject = stream;
          videoCamRef.current.play().catch(() => {});
        }
      }, 50);
    } catch {
      alert('Camera access is required to capture photo or motion.');
    }
  };

  const capturePhotoFromCamera = () => {
    const vid = videoCamRef.current;
    if (!vid) return;
    const canvas = document.createElement('canvas');
    canvas.width = vid.videoWidth || 640;
    canvas.height = vid.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/png');
      setPhotoBase64(dataUrl);
      setPhotoUrl(dataUrl);
      setMode('myself');
      stopCameraStream();
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setPhotoBase64(dataUrl);
      setPhotoUrl(dataUrl);
      setMode('myself');
    };
    reader.readAsDataURL(file);
  };

  // Motion video recording + upload
  const startMotionRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      camStreamRef.current = stream;
      setIsCameraOpen(true);
      setTimeout(() => {
        if (videoCamRef.current) {
          videoCamRef.current.srcObject = stream;
          videoCamRef.current.play().catch(() => {});
        }
      }, 50);

      const recorder = new MediaRecorder(stream);
      motionRecorderRef.current = recorder;
      motionChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) motionChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(motionChunksRef.current, { type: 'video/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const b64 = reader.result as string;
          setMotionBase64(b64);
          setMotionUrl(b64);
        };
        reader.readAsDataURL(blob);
        stopCameraStream();
      };
      recorder.start();
      setIsRecordingMotion(true);
    } catch {
      alert('Camera access is required to record motion video.');
    }
  };

  const stopMotionRecording = () => {
    if (motionRecorderRef.current && isRecordingMotion) {
      motionRecorderRef.current.stop();
      setIsRecordingMotion(false);
    }
  };

  const handleMotionVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const b64 = reader.result as string;
      setMotionBase64(b64);
      setMotionUrl(b64);
    };
    reader.readAsDataURL(file);
  };

  // Voice capture via microphone
  const startVoiceCapture = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      voiceRecorderRef.current = recorder;
      voiceChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) voiceChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(voiceChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const b64 = reader.result as string;
          setVoiceBase64(b64);
          setVoiceUrl(b64);
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      setIsRecordingVoice(true);
    } catch {
      alert('Microphone permission is required to capture voice.');
    }
  };

  const stopVoiceCapture = () => {
    if (voiceRecorderRef.current && isRecordingVoice) {
      voiceRecorderRef.current.stop();
      setIsRecordingVoice(false);
    }
  };

  const handleSaveAndFinishWizard = async () => {
    setIsSavingAvatar(true);
    try {
      const saved = await api.saveAvatar({
        name: avatarName || 'My Personal Avatar',
        photo_base64: photoBase64,
        motion_video_base64: motionBase64,
        voice_audio_base64: voiceBase64,
        voice_id: voiceId,
        mouth_x: mouthX,
        mouth_y: mouthY,
      });
      await refreshSavedAvatars();
      selectSavedAvatar(saved);
      setStep('studio');
    } catch {
      alert('Could not save avatar to backend.');
    } finally {
      setIsSavingAvatar(false);
    }
  };

  const selectSavedAvatar = (av: SavedAvatar) => {
    setActiveSavedId(av.id);
    setAvatarName(av.name);
    setMode('myself');
    setPhotoUrl(av.photo_url ? `http://localhost:8000${av.photo_url}` : null);
    setPhotoBase64(null);
    setMotionUrl(av.motion_video_url ? `http://localhost:8000${av.motion_video_url}` : null);
    setMotionBase64(null);
    setVoiceUrl(av.voice_audio_url ? `http://localhost:8000${av.voice_audio_url}` : null);
    setVoiceBase64(null);
    setVoiceId(av.voice_id);
    setMouthX(av.mouth_x);
    setMouthY(av.mouth_y);
  };

  const handleDeleteSavedAvatar = async (id: number) => {
    await api.deleteSavedAvatar(id);
    if (activeSavedId === id) {
      setActiveSavedId(null);
      setMode('character');
      setPhotoUrl(null);
      setMotionUrl(null);
      setVoiceUrl(null);
    }
    await refreshSavedAvatars();
  };

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setMouthShape('smile');
    setAmplitude(0);
  };

  const handleCreateAndSpeak = async () => {
    if (!script.trim()) return;
    stopAudio();
    setIsGenerating(true);
    try {
      const res = await api.speakWithLipSync(script.slice(0, 500), character, speed, voiceId);
      setFrames(res.frames);

      const audio = new Audio(`http://localhost:8000${res.audio_url}`);
      audio.muted = isMuted;
      audioRef.current = audio;

      audio.onplay = () => setIsPlaying(true);
      audio.onended = () => {
        setIsPlaying(false);
        setMouthShape('smile');
        setAmplitude(0);
      };
      audio.onerror = () => setIsPlaying(false);

      await audio.play();
    } catch {
      setIsPlaying(false);
    } finally {
      setIsGenerating(false);
    }
  };

  const playCapturedVoice = () => {
    if (!voiceUrl) return;
    stopAudio();
    const audio = new Audio(voiceUrl);
    audio.muted = isMuted;
    audioRef.current = audio;
    audio.onplay = () => setIsPlaying(true);
    audio.onended = () => setIsPlaying(false);
    audio.play().catch(() => {});
  };

  const handleRenderMp4 = async () => {
    if (!script.trim()) return;
    stopAudio();
    setIsRenderingMp4(true);
    try {
      const res = await api.renderAvatarVideo({
        title: lessonTitle || 'LearnMate AI Lesson',
        text: script.slice(0, 500),
        notes: script.slice(0, 500),
        voice_id: voiceId,
        speed,
        character_id: character,
        photo_base64: mode === 'myself' ? photoBase64 : null,
        mouth_x: mouthX,
        mouth_y: mouthY,
      });
      setRenderedVideo(res);
    } catch {
      alert('Video rendering failed. Please check that the backend is running.');
    } finally {
      setIsRenderingMp4(false);
    }
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    if (audioRef.current) audioRef.current.muted = next;
  };

  const renderStepper = (activeIdx: number) => {
    const items = [
      { label: 'Appearance', icon: <Camera className="w-4 h-4" /> },
      { label: 'Motion', icon: <Video className="w-4 h-4" /> },
      { label: 'Voice', icon: <Mic className="w-4 h-4" /> },
      { label: 'Avatar', icon: <Sparkles className="w-4 h-4" /> },
    ];
    return (
      <div className="flex items-center justify-center gap-3 py-2">
        {items.map((it, idx) => (
          <React.Fragment key={it.label}>
            <div className="flex flex-col items-center gap-1">
              <div
                className={`w-9 h-9 rounded-xl border-2 border-dashed flex items-center justify-center transition-all ${
                  idx <= activeIdx
                    ? 'border-sky-500 bg-sky-50 text-sky-600'
                    : 'border-slate-300 text-slate-400'
                }`}
              >
                {it.icon}
              </div>
              <span className={`text-[11px] font-bold ${idx <= activeIdx ? 'text-slate-900' : 'text-slate-400'}`}>
                {it.label}
              </span>
            </div>
            {idx < items.length - 1 && (
              <span className="text-slate-300 font-bold mb-4">{idx === 2 ? '=' : '+'}</span>
            )}
          </React.Fragment>
        ))}
      </div>
    );
  };

  // STEP: WHO
  if (step === 'who') {
    return (
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-8 text-center">
        <h2 className="text-3xl font-black text-slate-900">Who is this avatar of?</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto text-left">
          <button
            onClick={() => {
              setMode('myself');
              setStep('formula');
            }}
            className="rounded-3xl p-5 border-2 border-slate-200 hover:border-sky-500 transition-all bg-white space-y-4 group"
          >
            <div className="h-44 rounded-2xl bg-sky-50 flex items-center justify-center">
              <div className="w-24 h-24 rounded-2xl border-2 border-sky-400 flex items-center justify-center bg-white shadow">
                <Camera className="w-10 h-10 text-sky-600" />
              </div>
            </div>
            <div>
              <div className="text-lg font-black text-slate-900 group-hover:text-sky-700">Myself</div>
              <p className="text-xs text-slate-500 mt-1">
                Capture your photo, motion video, and voice to save and reuse your personal avatar.
              </p>
            </div>
          </button>

          <button
            onClick={() => {
              setMode('character');
              setActiveSavedId(null);
              setStep('studio');
            }}
            className="rounded-3xl p-5 border-2 border-slate-200 hover:border-emerald-500 transition-all bg-white space-y-4 group"
          >
            <div className="h-44 rounded-2xl bg-emerald-50 flex items-center justify-center">
              <LayeredTeacherAvatar state="idle" character="maya" size="sm" />
            </div>
            <div>
              <div className="text-lg font-black text-slate-900 group-hover:text-emerald-700">A new character</div>
              <p className="text-xs text-slate-500 mt-1">
                Use Teacher Maya or Teacher Arjun with natural voices and 720p MP4 export.
              </p>
            </div>
          </button>
        </div>
      </div>
    );
  }

  // STEP: FORMULA
  if (step === 'formula') {
    return (
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-8 text-center">
        <button
          onClick={() => setStep('who')}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back
        </button>

        <div className="space-y-2">
          <h2 className="text-3xl font-black text-slate-900">Let's create your avatar</h2>
          <p className="text-sm text-slate-500">
            Capture or upload your photo, motion video, and voice — then save it to reuse anytime
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <div className="w-32 h-40 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col items-center justify-end p-3">
            <Camera className="w-10 h-10 text-rose-500 mb-4" />
            <span className="px-3 py-1 rounded-full bg-slate-900 text-white text-[11px] font-bold">Appearance</span>
          </div>
          <span className="text-xl font-bold text-slate-400">+</span>
          <div className="w-32 h-40 rounded-2xl bg-teal-50 border border-teal-200 flex flex-col items-center justify-end p-3">
            <Video className="w-10 h-10 text-teal-600 mb-4" />
            <span className="px-3 py-1 rounded-full bg-slate-900 text-white text-[11px] font-bold">Motion</span>
          </div>
          <span className="text-xl font-bold text-slate-400">+</span>
          <div className="w-32 h-40 rounded-2xl bg-sky-50 border border-sky-200 flex flex-col items-center justify-end p-3">
            <Mic className="w-10 h-10 text-sky-600 mb-4" />
            <span className="px-3 py-1 rounded-full bg-slate-900 text-white text-[11px] font-bold">Voice</span>
          </div>
          <span className="text-xl font-bold text-slate-400">=</span>
          <div className="w-36 h-44 rounded-2xl bg-indigo-50 border-2 border-sky-400 flex flex-col items-center justify-center p-3 shadow-md">
            <Sparkles className="w-10 h-10 text-indigo-600 mb-2" />
            <span className="text-xs font-black text-indigo-900">Saved Avatar</span>
          </div>
        </div>

        <button
          onClick={() => setStep('photo')}
          className="px-8 py-3 rounded-full bg-slate-900 hover:bg-black text-white font-bold text-sm shadow-lg"
        >
          Get started
        </button>
      </div>
    );
  }

  // STEP 1: APPEARANCE (Camera Capture + Upload Photo)
  if (step === 'photo') {
    return (
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-6 text-center">
        {renderStepper(0)}

        <div className="space-y-1">
          <div className="text-[11px] font-black tracking-widest text-sky-600 uppercase">
            Photo Guidelines
          </div>
          <h2 className="text-3xl font-black text-slate-900">First, we need a photo from you</h2>
          <p className="text-sm text-slate-500">
            Open your camera to capture a live photo or upload a front-facing picture.
          </p>
        </div>

        <div className="max-w-lg mx-auto space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={isCameraOpen ? stopCameraStream : openCamera}
              className="border-2 border-sky-400 bg-sky-50 hover:bg-sky-100 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 transition-all"
            >
              <Camera className="w-7 h-7 text-sky-600" />
              <span className="text-xs font-extrabold text-slate-800">
                {isCameraOpen ? 'Close Camera' : 'Open Camera & Capture'}
              </span>
            </button>

            <label className="border-2 border-dashed border-sky-300 bg-white hover:bg-sky-50/40 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all">
              <Upload className="w-7 h-7 text-sky-600" />
              <span className="text-xs font-extrabold text-slate-800">
                {photoUrl ? 'Change Uploaded Photo' : 'Upload Front-Facing Photo'}
              </span>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
          </div>

          {/* Live Webcam Preview */}
          {isCameraOpen && (
            <div className="bg-slate-900 rounded-2xl p-3 space-y-3">
              <video ref={videoCamRef} muted playsInline className="w-full rounded-xl max-h-64 object-cover" />
              <button
                type="button"
                onClick={capturePhotoFromCamera}
                className="px-6 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold shadow"
              >
                📸 Capture Image
              </button>
            </div>
          )}

          {photoUrl && !isCameraOpen && (
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
              <div className="relative w-44 h-52 mx-auto rounded-2xl overflow-hidden shadow border border-slate-300">
                <img src={photoUrl} alt="Your avatar" className="w-full h-full object-cover" />
                <div
                  style={{ top: `${mouthY}%`, left: `${mouthX}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-8 h-4 rounded-full border-2 border-emerald-400 bg-emerald-400/20 pointer-events-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3 text-left text-xs">
                <label className="font-bold text-slate-600">
                  Mouth Vertical ({mouthY}%)
                  <input type="range" min={30} max={80} value={mouthY} onChange={(e) => setMouthY(Number(e.target.value))} className="w-full" />
                </label>
                <label className="font-bold text-slate-600">
                  Mouth Horizontal ({mouthX}%)
                  <input type="range" min={30} max={70} value={mouthX} onChange={(e) => setMouthX(Number(e.target.value))} className="w-full" />
                </label>
              </div>
            </div>
          )}

          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setShowGuidelines((v) => !v)}
              className="px-5 py-2.5 rounded-full border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              {showGuidelines ? 'Hide guidelines' : 'Show me guidelines'}
            </button>
            <button
              type="button"
              onClick={() => {
                stopCameraStream();
                setStep('motion');
              }}
              className="px-7 py-2.5 rounded-full bg-slate-900 hover:bg-black text-white text-xs font-bold shadow"
            >
              Continue to Motion →
            </button>
          </div>

          {showGuidelines && (
            <div className="text-left bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs space-y-1.5 text-slate-700">
              <div className="font-black text-slate-900">A great photo makes a great avatar:</div>
              <div className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Face looking straight at the camera</div>
              <div className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Even lighting with mouth relaxed</div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // STEP 2: MOTION (Record Video from Camera OR Upload Existing Video)
  if (step === 'motion') {
    return (
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-6 text-center">
        {renderStepper(1)}

        <div className="space-y-1">
          <h2 className="text-3xl font-black text-slate-900">Capture or upload motion video</h2>
          <p className="text-sm text-slate-500">
            Record a short motion clip with your camera or upload an already created video.
          </p>
        </div>

        <div className="max-w-lg mx-auto space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {!isRecordingMotion ? (
              <button
                type="button"
                onClick={startMotionRecording}
                className="border-2 border-teal-400 bg-teal-50 hover:bg-teal-100 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 transition-all"
              >
                <Video className="w-7 h-7 text-teal-600" />
                <span className="text-xs font-extrabold text-slate-800">Record Motion Video</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopMotionRecording}
                className="border-2 border-rose-500 bg-rose-50 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 animate-pulse"
              >
                <Square className="w-7 h-7 text-rose-600 fill-current" />
                <span className="text-xs font-extrabold text-rose-700">Stop Recording Clip</span>
              </button>
            )}

            <label className="border-2 border-dashed border-teal-300 bg-white hover:bg-teal-50/40 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all">
              <Upload className="w-7 h-7 text-teal-600" />
              <span className="text-xs font-extrabold text-slate-800">Upload Existing Video</span>
              <input type="file" accept="video/*" onChange={handleMotionVideoUpload} className="hidden" />
            </label>
          </div>

          {isCameraOpen && (
            <div className="bg-slate-900 rounded-2xl p-3">
              <video ref={videoCamRef} muted playsInline className="w-full rounded-xl max-h-60 object-cover" />
              <div className="text-xs font-bold text-rose-400 mt-2">● Recording motion...</div>
            </div>
          )}

          {motionUrl && !isCameraOpen && (
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-2">
              <div className="text-xs font-bold text-emerald-700">✓ Motion video ready</div>
              <video src={motionUrl} controls loop className="w-full rounded-xl max-h-56 bg-black" />
            </div>
          )}

          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                stopCameraStream();
                setStep('photo');
              }}
              className="px-5 py-2.5 rounded-full border border-slate-300 text-xs font-bold text-slate-700"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => {
                stopCameraStream();
                setStep('voice');
              }}
              className="px-7 py-2.5 rounded-full bg-slate-900 hover:bg-black text-white text-xs font-bold shadow"
            >
              Continue to Voice →
            </button>
          </div>
        </div>
      </div>
    );
  }

  // STEP 3: VOICE CAPTURE & SAVE AVATAR ON WEBSITE
  if (step === 'voice') {
    return (
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-6 text-center">
        {renderStepper(2)}

        <div className="space-y-1">
          <h2 className="text-3xl font-black text-slate-900">Capture voice & save avatar</h2>
          <p className="text-sm text-slate-500">
            Record the person's voice and save this avatar on LearnMate AI to reuse anytime.
          </p>
        </div>

        <div className="max-w-lg mx-auto space-y-4 text-left">
          <div>
            <label className="block text-xs font-black text-slate-700 mb-1">Avatar Name</label>
            <input
              type="text"
              value={avatarName}
              onChange={(e) => setAvatarName(e.target.value)}
              placeholder="e.g., Mommy, Daddy, Teacher Maya"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-bold"
            />
          </div>

          <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-4 text-center space-y-3">
            {!isRecordingVoice ? (
              <button
                type="button"
                onClick={startVoiceCapture}
                className="px-6 py-2.5 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-xs font-extrabold inline-flex items-center gap-2 shadow"
              >
                <Mic className="w-4 h-4" />
                <span>Capture Person's Voice</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopVoiceCapture}
                className="px-6 py-2.5 rounded-full bg-slate-900 text-white text-xs font-extrabold inline-flex items-center gap-2 animate-pulse"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>Stop & Save Voice Sample</span>
              </button>
            )}

            {voiceUrl && (
              <div className="space-y-1">
                <div className="text-xs font-bold text-emerald-700">✓ Voice sample captured</div>
                <audio src={voiceUrl} controls className="w-full h-9" />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-black text-slate-700 mb-1">Fallback Neural Voice (for typed scripts)</label>
            <select
              value={voiceId}
              onChange={(e) => setVoiceId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-bold bg-white"
            >
              <option value="maya_natural">Maya — Warm US (Neural)</option>
              <option value="maya_indian">Maya — Clear IN (Neural)</option>
              <option value="arjun_natural">Arjun — Friendly US (Neural)</option>
              <option value="arjun_indian">Arjun — Clear IN (Neural)</option>
            </select>
          </div>

          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep('motion')}
              className="px-5 py-2.5 rounded-full border border-slate-300 text-xs font-bold text-slate-700"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={handleSaveAndFinishWizard}
              disabled={isSavingAvatar}
              className="px-7 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow inline-flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              <span>{isSavingAvatar ? 'Saving Avatar...' : 'Save & Use Avatar'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // STUDIO SCREEN
  const mouthOpenPx =
    mouthShape === 'wide' ? 14 : mouthShape === 'open' ? 10 : mouthShape === 'slightly_open' ? 5 : 0;

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-6">
      {/* Top Wizard & Saved Avatars Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div className="text-xs font-bold text-slate-500">
          LearnMate AI • Personal Avatar Studio (100% Local, Reusable Avatars)
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setStep('photo')}
            className="px-3.5 py-1.5 rounded-full bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-xs"
          >
            + Capture Photo / Motion / Voice
          </button>
          <button
            onClick={() => {
              setMode('character');
              setActiveSavedId(null);
              setCharacter(character === 'maya' ? 'arjun' : 'maya');
            }}
            className="px-3.5 py-1.5 rounded-full bg-slate-100 text-xs font-bold text-slate-700 hover:bg-slate-200"
          >
            Built-in ({character === 'maya' ? 'Maya' : 'Arjun'})
          </button>
        </div>
      </div>

      {/* Saved Avatars Library (Persisted in SQLite) */}
      {savedAvatars.length > 0 && (
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200 space-y-2">
          <div className="text-[11px] font-black text-slate-600 uppercase tracking-wider">
            Saved Reusable Avatars ({savedAvatars.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {savedAvatars.map((av) => (
              <div
                key={av.id}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                  activeSavedId === av.id
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-400'
                }`}
                onClick={() => selectSavedAvatar(av)}
              >
                {av.photo_url && (
                  <img
                    src={`http://localhost:8000${av.photo_url}`}
                    alt={av.name}
                    className="w-5 h-5 rounded-full object-cover"
                  />
                )}
                <span>{av.name}</span>
                {av.motion_video_url && <span className="text-[10px] opacity-80">🎬</span>}
                {av.voice_audio_url && <span className="text-[10px] opacity-80">🎙️</span>}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteSavedAvatar(av.id);
                  }}
                  className="ml-1 opacity-70 hover:opacity-100"
                  title="Delete saved avatar"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* LEFT: Portrait Card (Motion Video OR Photo OR Character) */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="relative w-72 sm:w-80 h-[400px] rounded-3xl overflow-hidden shadow-2xl border border-slate-200 bg-gradient-to-b from-sky-100 via-slate-100 to-amber-50 flex items-center justify-center">
            {mode === 'myself' && motionUrl ? (
              <video
                src={motionUrl}
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
              />
            ) : mode === 'myself' && photoUrl ? (
              <div
                className="relative w-full h-full transition-transform duration-150"
                style={{
                  transform: isPlaying
                    ? `scale(${1 + amplitude * 0.015}) rotate(${Math.sin(amplitude * 6) * 0.8}deg)`
                    : 'scale(1)',
                }}
              >
                <img src={photoUrl} alt="Personal Avatar" className="w-full h-full object-cover" />
                {isBlinking && <div className="absolute inset-0 bg-black/5 pointer-events-none" />}
                {isPlaying && mouthOpenPx > 0 && (
                  <div
                    style={{
                      top: `${mouthY}%`,
                      left: `${mouthX}%`,
                      height: `${mouthOpenPx}px`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-8 rounded-full bg-rose-950/75 border border-rose-300/40 transition-all duration-75 pointer-events-none"
                  />
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center p-4">
                <LayeredTeacherAvatar
                  state={isBlinking ? 'blinking' : isPlaying ? 'speaking' : 'idle'}
                  mouthShape={isPlaying ? mouthShape : 'smile'}
                  character={character}
                  size="lg"
                />
              </div>
            )}

            <button
              type="button"
              onClick={toggleMute}
              className="absolute bottom-3 right-3 w-9 h-9 rounded-full bg-slate-900/70 hover:bg-slate-900 text-white flex items-center justify-center backdrop-blur-sm transition-colors"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {isPlaying && (
              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-emerald-500 text-white text-[10px] font-black shadow">
                LIVE LIP-SYNC
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Script & Export Controls */}
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-1.5">
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 leading-tight">
              Create your <br />
              <span className="text-teal-700">Personal Avatar</span>
            </h2>
            <p className="text-sm text-slate-500">
              Write a script, preview your saved avatar, or export a 720p MP4 video.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3 bg-white">
            <div className="text-xs font-bold text-slate-400">Your script</div>
            <textarea
              rows={4}
              maxLength={500}
              value={script}
              onChange={(e) => setScript(e.target.value)}
              className="w-full text-slate-800 text-base font-semibold leading-relaxed outline-none resize-none"
            />
            <div className="flex justify-end text-xs font-bold text-slate-400">
              {script.length}/500
            </div>

            <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <div className="text-[10px] font-bold text-slate-400 mb-1">Lesson Title</div>
                <input
                  type="text"
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-700 outline-none"
                />
              </div>
              <div>
                <div className="text-[10px] font-bold text-slate-400 mb-1">Natural Voice</div>
                <select
                  value={voiceId}
                  onChange={(e) => setVoiceId(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-700 outline-none"
                >
                  <option value="maya_natural">Maya — Warm US (Neural)</option>
                  <option value="maya_indian">Maya — Clear IN (Neural)</option>
                  <option value="arjun_natural">Arjun — Friendly US (Neural)</option>
                  <option value="arjun_indian">Arjun — Clear IN (Neural)</option>
                </select>
              </div>
              <div>
                <div className="text-[10px] font-bold text-slate-400 mb-1">Speed</div>
                <select
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-sky-50 border border-sky-200 font-bold text-sky-800 outline-none"
                >
                  <option value={0.85}>Slow & Clear (0.85x)</option>
                  <option value={0.95}>Natural (0.95x)</option>
                  <option value={1.1}>Brisk (1.1x)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {!isPlaying ? (
              <button
                type="button"
                onClick={handleCreateAndSpeak}
                disabled={isGenerating || isRenderingMp4 || !script.trim()}
                className="w-full py-3.5 rounded-full bg-slate-900 hover:bg-black disabled:bg-slate-400 text-white font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isGenerating ? 'Synthesizing voice...' : 'Preview Talking Avatar'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopAudio}
                className="w-full py-3.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>Stop playback</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleRenderMp4}
              disabled={isRenderingMp4 || isGenerating || !script.trim()}
              className="w-full py-3.5 rounded-full bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2"
            >
              <Film className="w-4 h-4" />
              <span>{isRenderingMp4 ? 'Rendering 720p MP4...' : 'Export 720p MP4 Video'}</span>
            </button>
          </div>

          {voiceUrl && (
            <button
              type="button"
              onClick={playCapturedVoice}
              className="w-full py-2.5 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 font-bold text-xs flex items-center justify-center gap-2"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Play Saved Person's Recorded Voice</span>
            </button>
          )}

          {renderedVideo && (
            <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/60 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-black text-emerald-900">
                  ✅ 720p MP4 Ready ({renderedVideo.duration_seconds}s • {renderedVideo.provider})
                </span>
                <a
                  href={`http://localhost:8000${renderedVideo.download_url}`}
                  download
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download MP4</span>
                </a>
              </div>
              <video
                src={`http://localhost:8000${renderedVideo.video_url}`}
                controls
                className="w-full rounded-xl border border-slate-200 bg-black max-h-64"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
