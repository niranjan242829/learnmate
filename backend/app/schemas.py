from typing import List, Optional, Dict
from pydantic import BaseModel, ConfigDict
from datetime import datetime

class ChildProfileSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    age: int
    grade: str
    avatar_color: str

class LessonStepSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    step_order: int
    concept_key: str
    title: str
    teacher_speech: str
    blackboard_notes: str
    diagram_type: str
    check_question: Optional[str] = None

class LessonSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    topic_id: str
    title: str
    subject: str
    target_age_min: int
    target_age_max: int
    description: str
    steps: List[LessonStepSchema]

class EvaluationRequest(BaseModel):
    session_id: int
    concept_key: str
    question: str
    child_answer: str

class EvaluationResponse(BaseModel):
    status: str
    praise: str
    feedback: str
    hint: Optional[str] = None
    ready_to_advance: bool

class QuizOption(BaseModel):
    id: str
    text: str

class QuizQuestion(BaseModel):
    id: int
    concept_key: str
    question: str
    options: List[QuizOption]
    correct_option_id: str
    explanation: str

class SyllabusScanRequest(BaseModel):
    topic_title: str
    syllabus_text: str

class ScannedPageInput(BaseModel):
    filename: str
    order: int
    mime_type: str = "image/png"
    content_base64: Optional[str] = None
    notes: Optional[str] = None

class MultiPageScanRequest(BaseModel):
    gemini_consent: bool = False
    question: str = ''
    topic_title: Optional[str] = None
    pages: List[ScannedPageInput]

class ScanPlanResponse(BaseModel):
    topic_title: str
    extracted_text: str = ""
    extracted_concepts: List[str]
    learning_objectives: List[str]
    pages_processed: int
    lesson: LessonSchema

class QuizSubmitRequest(BaseModel):
    session_id: int
    answers: Dict[int, str]
    duration_seconds: int

class ParentReportSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    session_id: int
    teacher_summary: str
    strong_concepts: List[str]
    weak_concepts: List[str]
    revision_tip: str
    dinner_table_activity: str
    quiz_score: int
    quiz_total: int
    duration_minutes: int
    created_at: datetime

class DashboardSummarySchema(BaseModel):
    child: ChildProfileSchema
    total_sessions_completed: int
    total_study_time_minutes: int
    average_quiz_score_pct: int
    mastered_concepts: List[str]
    concepts_needing_revision: List[str]
    recent_reports: List[ParentReportSchema]
