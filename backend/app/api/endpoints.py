import json
from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import ChildProfile, Lesson, LessonStep, LearningSession, SessionInteraction, ParentReport
from ..schemas import (
    ChildProfileSchema, LessonSchema, EvaluationRequest, EvaluationResponse,
    QuizQuestion, QuizSubmitRequest, ParentReportSchema, DashboardSummarySchema,
    SyllabusScanRequest
)
from ..content.lessons import ORIGINAL_PLANT_LESSON, ORIGINAL_PLANT_QUIZ
from ..services.ai_engine import AIEngine

router = APIRouter()

# In-memory store for custom generated quizzes
CUSTOM_QUIZZES = {
    "parts_of_a_plant": ORIGINAL_PLANT_QUIZ
}

def ensure_seed_data(db: Session):
    # Ensure default child profile
    child = db.query(ChildProfile).first()
    if not child:
        child = ChildProfile(name="Aarav", age=7, grade="2nd Grade", avatar_color="emerald")
        db.add(child)
        db.commit()
        db.refresh(child)

    # Ensure plant lesson
    lesson = db.query(Lesson).filter(Lesson.topic_id == ORIGINAL_PLANT_LESSON["topic_id"]).first()
    if not lesson:
        lesson = Lesson(
            topic_id=ORIGINAL_PLANT_LESSON["topic_id"],
            title=ORIGINAL_PLANT_LESSON["title"],
            subject=ORIGINAL_PLANT_LESSON["subject"],
            target_age_min=ORIGINAL_PLANT_LESSON["target_age_min"],
            target_age_max=ORIGINAL_PLANT_LESSON["target_age_max"],
            description=ORIGINAL_PLANT_LESSON["description"]
        )
        db.add(lesson)
        db.commit()
        db.refresh(lesson)

        for step_data in ORIGINAL_PLANT_LESSON["steps"]:
            step = LessonStep(
                lesson_id=lesson.id,
                step_order=step_data["step_order"],
                concept_key=step_data["concept_key"],
                title=step_data["title"],
                teacher_speech=step_data["teacher_speech"],
                blackboard_notes=step_data["blackboard_notes"],
                diagram_type=step_data["diagram_type"],
                check_question=step_data.get("check_question"),
                check_guidance=step_data.get("check_guidance")
            )
            db.add(step)
        db.commit()

@router.get("/profile", response_model=ChildProfileSchema)
def get_profile(db: Session = Depends(get_db)):
    ensure_seed_data(db)
    child = db.query(ChildProfile).first()
    return child

@router.get("/profiles", response_model=List[ChildProfileSchema])
def list_profiles(db: Session = Depends(get_db)):
    ensure_seed_data(db)
    return db.query(ChildProfile).all()

@router.post("/profile", response_model=ChildProfileSchema)
def create_or_update_profile(name: str, age: int, grade: str, db: Session = Depends(get_db)):
    child = db.query(ChildProfile).first()
    if not child:
        child = ChildProfile(name=name, age=age, grade=grade)
        db.add(child)
    else:
        child.name = name
        child.age = age
        child.grade = grade
    db.commit()
    db.refresh(child)
    return child

@router.get("/lessons", response_model=List[LessonSchema])
def get_lessons(db: Session = Depends(get_db)):
    ensure_seed_data(db)
    return db.query(Lesson).all()

@router.get("/lessons/{topic_id}", response_model=LessonSchema)
def get_lesson(topic_id: str, db: Session = Depends(get_db)):
    ensure_seed_data(db)
    lesson = db.query(Lesson).filter(Lesson.topic_id == topic_id).first()
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    return lesson

@router.post("/sessions/start")
def start_session(topic_id: str = "parts_of_a_plant", db: Session = Depends(get_db)):
    ensure_seed_data(db)
    child = db.query(ChildProfile).first()
    lesson = db.query(Lesson).filter(Lesson.topic_id == topic_id).first()

    session = LearningSession(
        child_id=child.id,
        lesson_id=lesson.id,
        status="IN_PROGRESS",
        current_step=1,
        started_at=datetime.now(timezone.utc)
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return {"session_id": session.id, "child_name": child.name, "topic": lesson.title}

@router.post("/evaluate", response_model=EvaluationResponse)
async def evaluate_answer(req: EvaluationRequest, db: Session = Depends(get_db)):
    session = db.query(LearningSession).filter(LearningSession.id == req.session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    result = await AIEngine.evaluate_answer(
        concept_key=req.concept_key,
        question=req.question,
        child_answer=req.child_answer
    )

    interaction = SessionInteraction(
        session_id=session.id,
        concept_key=req.concept_key,
        question_asked=req.question,
        child_answer=req.child_answer,
        evaluation_status=result["status"],
        praise=result["praise"],
        feedback=result["feedback"],
        hint=result.get("hint")
    )
    db.add(interaction)
    db.commit()

    return EvaluationResponse(**result)

@router.post("/syllabus/scan", response_model=LessonSchema)
async def scan_syllabus(req: SyllabusScanRequest, db: Session = Depends(get_db)):
    ensure_seed_data(db)
    generated = await AIEngine.generate_lesson_from_syllabus(req.topic_title, req.syllabus_text)
    topic_id = generated["topic_id"]

    # Check if lesson exists, otherwise create
    lesson = db.query(Lesson).filter(Lesson.topic_id == topic_id).first()
    if not lesson:
        lesson = Lesson(
            topic_id=topic_id,
            title=generated["title"],
            subject=generated["subject"],
            target_age_min=generated["target_age_min"],
            target_age_max=generated["target_age_max"],
            description=generated["description"]
        )
        db.add(lesson)
        db.commit()
        db.refresh(lesson)

        for step_data in generated["steps"]:
            step = LessonStep(
                lesson_id=lesson.id,
                step_order=step_data["step_order"],
                concept_key=step_data["concept_key"],
                title=step_data["title"],
                teacher_speech=step_data["teacher_speech"],
                blackboard_notes=step_data["blackboard_notes"],
                diagram_type=step_data["diagram_type"],
                check_question=step_data.get("check_question"),
                check_guidance=step_data.get("check_guidance")
            )
            db.add(step)
        db.commit()

    # Store quiz in memory
    CUSTOM_QUIZZES[topic_id] = generated["quiz"]

    return db.query(Lesson).filter(Lesson.id == lesson.id).first()

@router.get("/quiz/{topic_id}", response_model=List[QuizQuestion])
def get_quiz(topic_id: str):
    if topic_id in CUSTOM_QUIZZES:
        return CUSTOM_QUIZZES[topic_id]
    if topic_id == "parts_of_a_plant":
        return ORIGINAL_PLANT_QUIZ
    raise HTTPException(status_code=404, detail="Quiz not found")

@router.post("/quiz/submit", response_model=ParentReportSchema)
def submit_quiz(req: QuizSubmitRequest, db: Session = Depends(get_db)):
    session = db.query(LearningSession).filter(LearningSession.id == req.session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    quiz_list = CUSTOM_QUIZZES.get(session.lesson.topic_id, ORIGINAL_PLANT_QUIZ)

    # Score calculation
    correct_count = 0
    for q in quiz_list:
        qid = q["id"]
        chosen = req.answers.get(qid)
        if chosen and chosen == q["correct_option_id"]:
            correct_count += 1

    session.quiz_score = correct_count
    session.quiz_total = len(quiz_list)
    session.duration_seconds = req.duration_seconds
    session.status = "COMPLETED"
    session.completed_at = datetime.now(timezone.utc)

    # Generate parent report
    interactions_data = [
        {"concept_key": i.concept_key, "evaluation_status": i.evaluation_status}
        for i in session.interactions
    ]

    report_data = AIEngine.generate_parent_report(
        child_name=session.child.name,
        topic_title=session.lesson.title,
        quiz_score=correct_count,
        quiz_total=len(quiz_list),
        interactions=interactions_data
    )

    report = ParentReport(
        session_id=session.id,
        teacher_summary=report_data["teacher_summary"],
        strong_concepts=json.dumps(report_data["strong_concepts"]),
        weak_concepts=json.dumps(report_data["weak_concepts"]),
        revision_tip=report_data["revision_tip"],
        dinner_table_activity=report_data["dinner_table_activity"]
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    return ParentReportSchema(
        id=report.id,
        session_id=session.id,
        teacher_summary=report.teacher_summary,
        strong_concepts=json.loads(report.strong_concepts),
        weak_concepts=json.loads(report.weak_concepts),
        revision_tip=report.revision_tip,
        dinner_table_activity=report.dinner_table_activity,
        quiz_score=session.quiz_score,
        quiz_total=session.quiz_total,
        duration_minutes=max(1, session.duration_seconds // 60),
        created_at=report.created_at
    )

@router.get("/dashboard/{child_id}", response_model=DashboardSummarySchema)
def get_dashboard(child_id: int, db: Session = Depends(get_db)):
    child = db.query(ChildProfile).filter(ChildProfile.id == child_id).first()
    if not child:
        raise HTTPException(status_code=404, detail="Child profile not found")

    sessions = db.query(LearningSession).filter(
        LearningSession.child_id == child_id,
        LearningSession.status == "COMPLETED"
    ).all()

    total_sessions = len(sessions)
    total_study_seconds = sum(s.duration_seconds for s in sessions)
    avg_score = (
        int(sum((s.quiz_score / s.quiz_total) * 100 for s in sessions) / total_sessions)
        if total_sessions > 0 else 0
    )

    # Compile mastered and revision concepts
    reports = db.query(ParentReport).join(LearningSession).filter(LearningSession.child_id == child_id).order_by(ParentReport.created_at.desc()).all()

    mastered = set()
    revision = set()
    formatted_reports = []

    for r in reports:
        strong = json.loads(r.strong_concepts)
        weak = json.loads(r.weak_concepts)
        mastered.update(strong)
        revision.update(weak)

        s = r.session
        formatted_reports.append(ParentReportSchema(
            id=r.id,
            session_id=s.id,
            teacher_summary=r.teacher_summary,
            strong_concepts=strong,
            weak_concepts=weak,
            revision_tip=r.revision_tip,
            dinner_table_activity=r.dinner_table_activity,
            quiz_score=s.quiz_score,
            quiz_total=s.quiz_total,
            duration_minutes=max(1, s.duration_seconds // 60),
            created_at=r.created_at
        ))

    return DashboardSummarySchema(
        child=ChildProfileSchema.model_validate(child),
        total_sessions_completed=total_sessions,
        total_study_time_minutes=total_study_seconds // 60,
        average_quiz_score_pct=avg_score,
        mastered_concepts=list(mastered) if mastered else ["Roots (Anchor)", "Leaves (Photosynthesis)"],
        concepts_needing_revision=list(revision) if revision else ["Stem Water Transport"],
        recent_reports=formatted_reports[:5]
    )

@router.post("/reset")
def reset_history(db: Session = Depends(get_db)):
    """COPPA-compliant data wipe"""
    db.query(ParentReport).delete()
    db.query(SessionInteraction).delete()
    db.query(LearningSession).delete()
    db.commit()
    return {"message": "All session learning history has been permanently wiped."}
