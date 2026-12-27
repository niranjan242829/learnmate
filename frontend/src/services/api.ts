/// <reference types="vite/client" />
import { ChildProfile, Lesson, EvaluationResponse, QuizQuestion, ParentReport, DashboardSummary, ScannedPageInput, ScanPlanResponse, AvatarSpeakResponse, RenderVideoResponse, SavedAvatar } from '../types';

export const BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

export const api = {
  async getProfile(): Promise<ChildProfile> {
    const res = await fetch(`${BASE_URL}/profile`);
    if (!res.ok) throw new Error((await res.json()).detail || "LearnMate request failed");
    return res.json();
  },

  async updateProfile(name: string, age: number, grade: string): Promise<ChildProfile> {
    const res = await fetch(`${BASE_URL}/profile?name=${encodeURIComponent(name)}&age=${age}&grade=${encodeURIComponent(grade)}`, {
      method: 'POST'
    });
    if (!res.ok) throw new Error((await res.json()).detail || "LearnMate request failed");
    return res.json();
  },

  async getLessons(): Promise<Lesson[]> {
    const res = await fetch(`${BASE_URL}/lessons`);
    if (!res.ok) throw new Error((await res.json()).detail || "LearnMate request failed");
    return res.json();
  },

  async getLesson(topicId: string): Promise<Lesson> {
    const res = await fetch(`${BASE_URL}/lessons/${topicId}`);
    if (!res.ok) throw new Error((await res.json()).detail || "LearnMate request failed");
    return res.json();
  },

  async startSession(topicId: string): Promise<{ session_id: number; child_name: string; topic: string }> {
    const res = await fetch(`${BASE_URL}/sessions/start?topic_id=${topicId}`, {
      method: 'POST'
    });
    if (!res.ok) throw new Error((await res.json()).detail || "LearnMate request failed");
    return res.json();
  },

  async evaluateAnswer(sessionId: number, conceptKey: string, question: string, answer: string): Promise<EvaluationResponse> {
    const res = await fetch(`${BASE_URL}/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: sessionId,
        concept_key: conceptKey,
        question: question,
        child_answer: answer
      })
    });
    if (!res.ok) throw new Error((await res.json()).detail || "LearnMate request failed");
    return res.json();
  },

  async getQuiz(topicId: string): Promise<QuizQuestion[]> {
    const res = await fetch(`${BASE_URL}/quiz/${topicId}`);
    if (!res.ok) throw new Error((await res.json()).detail || "LearnMate request failed");
    return res.json();
  },

  async scanSyllabus(topicTitle: string, syllabusText: string): Promise<Lesson> {
    const res = await fetch(`${BASE_URL}/syllabus/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic_title: topicTitle,
        syllabus_text: syllabusText
      })
    });
    if (!res.ok) throw new Error((await res.json()).detail || "LearnMate request failed");
    return res.json();
  },

  async scanPages(topicTitle: string, pages: ScannedPageInput[], question = "", gemini = false): Promise<ScanPlanResponse> {
    const res = await fetch(`${BASE_URL}/syllabus/scan-pages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic_title: topicTitle || null,
        pages, question, gemini_consent: gemini
      })
    });
    if (!res.ok) throw new Error((await res.json()).detail || "LearnMate request failed");
    return res.json();
  },

  async submitQuiz(sessionId: number, answers: Record<number, string>, durationSeconds: number): Promise<ParentReport> {
    const res = await fetch(`${BASE_URL}/quiz/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: sessionId,
        answers: answers,
        duration_seconds: durationSeconds
      })
    });
    if (!res.ok) throw new Error((await res.json()).detail || "LearnMate request failed");
    return res.json();
  },

  async getDashboard(childId: number): Promise<DashboardSummary> {
    const res = await fetch(`${BASE_URL}/dashboard/${childId}`);
    if (!res.ok) throw new Error((await res.json()).detail || "LearnMate request failed");
    return res.json();
  },

  async resetData(): Promise<{ message: string }> {
    const res = await fetch(`${BASE_URL}/reset`, {
      method: 'POST'
    });
    if (!res.ok) throw new Error((await res.json()).detail || "LearnMate request failed");
    return res.json();
  },

  async speakWithLipSync(text: string, characterId: 'maya' | 'arjun' = 'maya', speed = 0.95, voiceId?: string): Promise<AvatarSpeakResponse> {
    const resolvedVoice = voiceId || (characterId === 'arjun' ? 'arjun_natural' : 'maya_natural');
    const res = await fetch(`${BASE_URL}/avatar-studio/speak`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        voice_id: resolvedVoice,
        speed,
        character_id: characterId
      })
    });
    if (!res.ok) throw new Error((await res.json()).detail || "LearnMate request failed");
    return res.json();
  },

  async renderAvatarVideo(payload: {
    title: string;
    text: string;
    notes?: string;
    voice_id: string;
    speed?: number;
    character_id: 'maya' | 'arjun';
    photo_base64?: string | null;
    mouth_x?: number;
    mouth_y?: number;
  }): Promise<RenderVideoResponse> {
    const res = await fetch(`${BASE_URL}/avatar-studio/render-video`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error((await res.json()).detail || "LearnMate request failed");
    return res.json();
  },

  async listSavedAvatars(): Promise<SavedAvatar[]> {
    const res = await fetch(`${BASE_URL}/avatar-studio/avatars`);
    if (!res.ok) throw new Error((await res.json()).detail || "LearnMate request failed");
    return res.json();
  },

  async saveAvatar(payload: {
    name: string;
    photo_base64?: string | null;
    motion_video_base64?: string | null;
    voice_audio_base64?: string | null;
    voice_id: string;
    mouth_x: number;
    mouth_y: number;
  }): Promise<SavedAvatar> {
    const res = await fetch(`${BASE_URL}/avatar-studio/avatars`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error((await res.json()).detail || "LearnMate request failed");
    return res.json();
  },

  async deleteSavedAvatar(id: number): Promise<void> {
    await fetch(`${BASE_URL}/avatar-studio/avatars/${id}`, { method: 'DELETE' });
  }
};
