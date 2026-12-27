from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Float
from sqlalchemy.orm import relationship
from .database import Base

def utc_now():
    return datetime.now(timezone.utc)

class ChildProfile(Base):
    __tablename__ = "child_profiles"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), nullable=False)
    age = Column(Integer, nullable=False)
    grade = Column(String(20), nullable=False)
    avatar_color = Column(String(20), default="emerald")
    created_at = Column(DateTime, default=utc_now)

    sessions = relationship("LearningSession", back_populates="child")

class Lesson(Base):
    __tablename__ = "lessons"
    id = Column(Integer, primary_key=True, index=True)
    topic_id = Column(String(50), unique=True, index=True, nullable=False)
    title = Column(String(100), nullable=False)
    subject = Column(String(50), default="Science")
    target_age_min = Column(Integer, default=6)
    target_age_max = Column(Integer, default=10)
    description = Column(Text, nullable=False)

    steps = relationship("LessonStep", back_populates="lesson", order_by="LessonStep.step_order")

class LessonStep(Base):
    __tablename__ = "lesson_steps"
    id = Column(Integer, primary_key=True, index=True)
    lesson_id = Column(Integer, ForeignKey("lessons.id"), nullable=False)
    step_order = Column(Integer, nullable=False)
    concept_key = Column(String(50), nullable=False)
    title = Column(String(100), nullable=False)
    teacher_speech = Column(Text, nullable=False)
    blackboard_notes = Column(Text, nullable=False)
    diagram_type = Column(String(50), default="plant_overview")
    check_question = Column(Text, nullable=True)
    check_guidance = Column(Text, nullable=True)

    lesson = relationship("Lesson", back_populates="steps")

class LearningSession(Base):
    __tablename__ = "learning_sessions"
    id = Column(Integer, primary_key=True, index=True)
    child_id = Column(Integer, ForeignKey("child_profiles.id"), nullable=False)
    lesson_id = Column(Integer, ForeignKey("lessons.id"), nullable=False)
    status = Column(String(20), default="IN_PROGRESS") # IN_PROGRESS, COMPLETED
    current_step = Column(Integer, default=1)
    quiz_score = Column(Integer, default=0)
    quiz_total = Column(Integer, default=5)
    duration_seconds = Column(Integer, default=0)
    started_at = Column(DateTime, default=utc_now)
    completed_at = Column(DateTime, nullable=True)

    child = relationship("ChildProfile", back_populates="sessions")
    lesson = relationship("Lesson")
    interactions = relationship("SessionInteraction", back_populates="session")
    report = relationship("ParentReport", back_populates="session", uselist=False)

class SessionInteraction(Base):
    __tablename__ = "session_interactions"
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("learning_sessions.id"), nullable=False)
    concept_key = Column(String(50), nullable=False)
    question_asked = Column(Text, nullable=False)
    child_answer = Column(Text, nullable=False)
    evaluation_status = Column(String(20), nullable=False) # CORRECT, PARTIALLY_CORRECT, NEEDS_HELP
    praise = Column(Text, nullable=False)
    feedback = Column(Text, nullable=False)
    hint = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utc_now)

    session = relationship("LearningSession", back_populates="interactions")

class ParentReport(Base):
    __tablename__ = "parent_reports"
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("learning_sessions.id"), unique=True, nullable=False)
    teacher_summary = Column(Text, nullable=False)
    strong_concepts = Column(Text, nullable=False) # JSON string
    weak_concepts = Column(Text, nullable=False) # JSON string
    revision_tip = Column(Text, nullable=False)
    dinner_table_activity = Column(Text, nullable=False)
    created_at = Column(DateTime, default=utc_now)

    session = relationship("LearningSession", back_populates="report")


class SavedAvatar(Base):
    __tablename__ = "saved_avatars"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(80), nullable=False)
    photo_filename = Column(String(200), nullable=True)
    motion_video_filename = Column(String(200), nullable=True)
    voice_audio_filename = Column(String(200), nullable=True)
    voice_id = Column(String(50), default="maya_natural")
    mouth_x = Column(Float, default=50.0)
    mouth_y = Column(Float, default=58.0)
    created_at = Column(DateTime, default=utc_now)


class LessonMaterial(Base):
    __tablename__ = "lesson_materials"
    topic_id = Column(String, ForeignKey("lessons.topic_id"), primary_key=True)
    quiz_json = Column(Text, nullable=False)
    source_images = Column(Text, nullable=False, default="[]")


class ArchivedLesson(Base):
    __tablename__ = "archived_lessons"
    topic_id = Column(String, primary_key=True)
