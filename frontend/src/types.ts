export interface ChildProfile {
  id: number;
  name: string;
  age: number;
  grade: string;
  avatar_color: string;
}

export interface LessonStep {
  id: number;
  step_order: number;
  concept_key: string;
  title: string;
  teacher_speech: string;
  blackboard_notes: string;
  diagram_type: string;
  check_question?: string;
}

export interface Lesson {
  id: number;
  topic_id: string;
  title: string;
  subject: string;
  target_age_min: number;
  target_age_max: number;
  description: string;
  steps: LessonStep[];
}

export interface EvaluationResponse {
  status: 'CORRECT' | 'PARTIALLY_CORRECT' | 'NEEDS_HELP';
  praise: string;
  feedback: string;
  hint?: string | null;
  ready_to_advance: boolean;
}

export interface QuizOption {
  id: string;
  text: string;
}

export interface QuizQuestion {
  id: number;
  concept_key: string;
  question: string;
  options: QuizOption[];
  correct_option_id: string;
  explanation: string;
}

export interface ParentReport {
  id: number;
  session_id: number;
  teacher_summary: string;
  strong_concepts: string[];
  weak_concepts: string[];
  revision_tip: string;
  dinner_table_activity: string;
  quiz_score: number;
  quiz_total: number;
  duration_minutes: number;
  created_at: string;
}

export interface DashboardSummary {
  child: ChildProfile;
  total_sessions_completed: number;
  total_study_time_minutes: number;
  average_quiz_score_pct: number;
  mastered_concepts: string[];
  concepts_needing_revision: string[];
  recent_reports: ParentReport[];
}

export interface ScannedPageInput {
  filename: string;
  order: number;
  mime_type: string;
  content_base64?: string;
  notes?: string;
}

export interface ScanPlanResponse {
  topic_title: string;
  extracted_text?: string;
  extracted_concepts: string[];
  learning_objectives: string[];
  pages_processed: number;
  lesson: Lesson;
}

export interface LipSyncFrame {
  timestamp_ms: number;
  mouth_shape: 'closed' | 'slightly_open' | 'open' | 'wide' | 'smile';
  amplitude: number;
}

export interface AvatarSpeakResponse {
  audio_url: string;
  duration_seconds: number;
  provider: string;
  cached: boolean;
  frames: LipSyncFrame[];
}

export interface RenderVideoResponse {
  video_url: string;
  download_url: string;
  audio_url: string;
  duration_seconds: number;
  resolution: string;
  provider: string;
  cached: boolean;
}

export interface SavedAvatar {
  id: number;
  name: string;
  photo_url?: string | null;
  motion_video_url?: string | null;
  voice_audio_url?: string | null;
  voice_id: string;
  mouth_x: number;
  mouth_y: number;
}
