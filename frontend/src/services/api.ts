import { ChildProfile, Lesson, EvaluationResponse, QuizQuestion, ParentReport, DashboardSummary } from '../types';

const BASE_URL = 'http://localhost:8000/api';

export const api = {
  async getProfile(): Promise<ChildProfile> {
    const res = await fetch(`${BASE_URL}/profile`);
    return res.json();
  },

  async updateProfile(name: string, age: number, grade: string): Promise<ChildProfile> {
    const res = await fetch(`${BASE_URL}/profile?name=${encodeURIComponent(name)}&age=${age}&grade=${encodeURIComponent(grade)}`, {
      method: 'POST'
    });
    return res.json();
  },

  async getLessons(): Promise<Lesson[]> {
    const res = await fetch(`${BASE_URL}/lessons`);
    return res.json();
  },

  async getLesson(topicId: string): Promise<Lesson> {
    const res = await fetch(`${BASE_URL}/lessons/${topicId}`);
    return res.json();
  },

  async startSession(topicId: string): Promise<{ session_id: number; child_name: string; topic: string }> {
    const res = await fetch(`${BASE_URL}/sessions/start?topic_id=${topicId}`, {
      method: 'POST'
    });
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
    return res.json();
  },

  async getQuiz(topicId: string): Promise<QuizQuestion[]> {
    const res = await fetch(`${BASE_URL}/quiz/${topicId}`);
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
    return res.json();
  },

  async getDashboard(childId: number): Promise<DashboardSummary> {
    const res = await fetch(`${BASE_URL}/dashboard/${childId}`);
    return res.json();
  },

  async resetData(): Promise<{ message: string }> {
    const res = await fetch(`${BASE_URL}/reset`, {
      method: 'POST'
    });
    return res.json();
  }
};
