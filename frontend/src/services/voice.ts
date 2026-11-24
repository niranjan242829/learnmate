/**
 * Web Speech API service for LearnMate AI:
 * - Natural Text-To-Speech (TTS) for Teacher Maya
 * - Speech-To-Text (STT) for child voice answering
 * - Parent Voice Audio Recording & Playback
 */

export const voiceService = {
  isTtsSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  },

  isSttSupported(): boolean {
    return typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window);
  },

  speakText(text: string, onStart?: () => void, onEnd?: () => void) {
    if (!this.isTtsSupported()) return;

    window.speechSynthesis.cancel(); // Stop any pending speech

    // Clean text of emojis and blackboard formatting marks
    const clean = text
      .replace(/[🌱🌿🍃🌸🥕☀️💧💨•\*\#\_\~\[\]]/g, '')
      .replace(/\n+/g, '. ')
      .trim();

    if (!clean) return;

    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.rate = 0.92; // Slightly gentler rate for kids aged 6-10
    utterance.pitch = 1.15; // Friendly, warm teacher tone

    // Try finding an English female / friendly voice
    const voices = window.speechSynthesis.getVoices();
    const friendlyVoice = voices.find(v =>
      (v.lang.startsWith('en') && (v.name.includes('Female') || v.name.includes('Samantha') || v.name.includes('Victoria') || v.name.includes('Zira') || v.name.includes('Google US English')))
    ) || voices.find(v => v.lang.startsWith('en'));

    if (friendlyVoice) {
      utterance.voice = friendlyVoice;
    }

    if (onStart) utterance.onstart = onStart;
    if (onEnd) utterance.onend = onEnd;
    utterance.onerror = () => {
      if (onEnd) onEnd();
    };

    window.speechSynthesis.speak(utterance);
  },

  stopSpeaking() {
    if (this.isTtsSupported()) {
      window.speechSynthesis.cancel();
    }
  },

  startListening(onResult: (text: string) => void, onStatusChange?: (listening: boolean) => void) {
    if (!this.isSttSupported()) {
      alert("Microphone recognition is supported in Chrome, Edge, and Safari.");
      return;
    }

    // @ts-expect-error browser SpeechRecognition prefix
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    if (onStatusChange) onStatusChange(true);

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      onResult(transcript);
    };

    recognition.onerror = () => {
      if (onStatusChange) onStatusChange(false);
    };

    recognition.onend = () => {
      if (onStatusChange) onStatusChange(false);
    };

    try {
      recognition.start();
    } catch {
      if (onStatusChange) onStatusChange(false);
    }
  },

  // Parent Voice Recording storage
  saveParentVoice(title: string, dataUrl: string) {
    localStorage.setItem(`parent_voice_${title}`, dataUrl);
  },

  getParentVoice(title: string): string | null {
    return localStorage.getItem(`parent_voice_${title}`);
  },

  playParentVoice(title: string): boolean {
    const audioData = this.getParentVoice(title);
    if (audioData) {
      const audio = new Audio(audioData);
      audio.play().catch(() => {});
      return true;
    }
    return false;
  }
};
