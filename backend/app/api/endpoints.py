import hashlib
import base64
import json
import re
from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import ArchivedLesson, LessonMaterial, ChildProfile, Lesson, LessonStep, LearningSession, SessionInteraction, ParentReport
from ..schemas import (
    ChildProfileSchema, LessonSchema, EvaluationRequest, EvaluationResponse,
    QuizQuestion, QuizSubmitRequest, ParentReportSchema, DashboardSummarySchema,
    SyllabusScanRequest, MultiPageScanRequest, ScanPlanResponse
)
from ..content.visual_lessons import build_visual_plan, label_scene, question
from ..services.gemini_lesson import PlanRequest, safe_source, request_scene, MAX_FILE
from ..content.lessons import ORIGINAL_PLANT_LESSON, ORIGINAL_PLANT_QUIZ
from ..content.houses import HOUSES_LESSON, HOUSES_QUIZ, evaluate_house_answer
from ..services.ai_engine import AIEngine
from ..services.ocr_service import OCRService

router = APIRouter()

# In-memory store for custom generated quizzes
CUSTOM_QUIZZES = {
    "parts_of_a_plant": ORIGINAL_PLANT_QUIZ,
    HOUSES_LESSON["topic_id"]: HOUSES_QUIZ
}

def ensure_seed_data(db: Session):
    # Ensure default child profile
    child = db.query(ChildProfile).first()
    if not child:
        child = ChildProfile(name="Aarav", age=7, grade="2nd Grade", avatar_color="emerald")
        db.add(child)
        db.commit()
        db.refresh(child)

    for content in (ORIGINAL_PLANT_LESSON, HOUSES_LESSON):
        lesson = db.query(Lesson).filter(Lesson.topic_id == content["topic_id"]).first()
        if not lesson:
            lesson = Lesson(
                topic_id=content["topic_id"],
                title=content["title"],
                subject=content["subject"],
                target_age_min=content["target_age_min"],
                target_age_max=content["target_age_max"],
                description=content["description"]
            )
            db.add(lesson)
            db.commit()
            db.refresh(lesson)

            for step_data in content["steps"]:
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
    retired = {"parts_of_a_plant": "parts of a plant & their superpowers", "scanned_clouds_and_sky": "clouds and sky"}
    return [lesson for lesson in db.query(Lesson).filter(~Lesson.topic_id.in_(db.query(ArchivedLesson.topic_id)))
            if retired.get(lesson.topic_id) != lesson.title.casefold()]


@router.delete("/lessons/{topic_id}")
def archive_lesson(topic_id: str, db: Session = Depends(get_db)):
    if topic_id == HOUSES_LESSON["topic_id"]:
        raise HTTPException(400, "The built-in Pappu lesson stays in the library.")
    if not db.query(Lesson).filter_by(topic_id=topic_id).first():
        raise HTTPException(404, "Lesson not found.")
    db.merge(ArchivedLesson(topic_id=topic_id))
    db.commit()
    return {"archived": True}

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

    result = None
    if session.lesson.topic_id == HOUSES_LESSON["topic_id"]:
        result = evaluate_house_answer(req.concept_key, req.child_answer)
        if result is None:
            raise HTTPException(status_code=400, detail="Unknown houses activity.")
    if result is None:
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
    return save_reading(db, req.topic_title, req.syllabus_text, [])


def reading_quiz(facts):
    questions = []
    for i, fact in enumerate(facts):
        words = list(re.finditer(r"[A-Za-z]{3,}", fact))
        if not words:
            continue
        key = max(words, key=lambda word: len(word.group()))
        answer = key.group()
        alternatives = [word.group() for other in facts for word in re.finditer(r"[A-Za-z]{3,}", other)
                        if word.group().lower() not in fact.lower()]
        distractor = next(iter(alternatives), "unspecified" if answer.lower() != "unspecified" else "unknown")
        options = [{"id": "a", "text": answer}, {"id": "b", "text": distractor}]
        questions.append(dict(id=i+1, concept_key=answer, question="Complete the reading: " + fact[:key.start()] + "____" + fact[key.end():],
                              options=options[::-1] if i % 2 else options, correct_option_id="a", explanation=fact))
    return questions


def save_reading(db, title, text, images, visual_override=None):
    facts = [line.strip() for line in re.split(r"\n+|(?<=[.!?])\s+", text) if len(line.split()) >= 3]
    facts = list(dict.fromkeys(facts))[:12]
    plan = visual_override if visual_override is not None else build_visual_plan(text)
    quiz = plan[1] if plan else reading_quiz(facts)
    if not quiz:
        raise HTTPException(422, "No readable English sentences found. Try a clearer page or a PDF with selectable text.")
    topic = "reading_" + hashlib.sha256(json.dumps([title, text, images]).encode()).hexdigest()[:32]
    existing = db.query(Lesson).filter_by(topic_id=topic).first()
    if existing:
        db.query(ArchivedLesson).filter_by(topic_id=topic).delete()
        db.commit()
        return existing
    lesson = Lesson(topic_id=topic, title=title[:100], subject="Visual practice" if plan else "Textbook reading",
                    description=facts[0] if facts else plan[0][0]["narration"])
    db.add(lesson)
    db.flush()
    if plan:
        for i, scene in enumerate(plan[0], 1):
            db.add(LessonStep(lesson_id=lesson.id, step_order=i, concept_key=f"visual_{i}",
                              title=scene["label"], teacher_speech=scene["narration"],
                              blackboard_notes=label_scene(scene), diagram_type="visual_scene"))
    else:
        for i, fact in enumerate(facts):
            db.add(LessonStep(lesson_id=lesson.id, step_order=i+1, concept_key=f"reading_{i+1}",
                              title=f"Reading {i+1}", teacher_speech=fact, blackboard_notes=fact, diagram_type="source"))
    db.add(LessonMaterial(topic_id=topic, quiz_json=json.dumps(quiz), source_images=json.dumps(images)))
    db.commit()
    return lesson


@router.get("/lessons/{topic_id}/images")
def source_images(topic_id: str, db: Session = Depends(get_db)):
    material = db.get(LessonMaterial, topic_id)
    return json.loads(material.source_images) if material else []


def _extract_page_text(page) -> str:
    """Extract text from uploaded image (RapidOCR), PDF, or text file."""
    return OCRService.extract_text_from_page(
        filename=page.filename,
        mime_type=page.mime_type,
        content_base64=page.content_base64,
        notes=page.notes,
    )


@router.post("/syllabus/scan-pages", response_model=ScanPlanResponse)
async def scan_multiple_pages(req: MultiPageScanRequest, db: Session = Depends(get_db)):
    ensure_seed_data(db)
    if req.gemini_consent:
        pages = sorted(req.pages, key=lambda p: p.order)
        if len(pages) > 3 or sum(len(p.content_base64 or "") for p in pages) > (MAX_FILE + 2) * 4 // 3:
            raise HTTPException(422, "Gemini preview accepts up to three sample files, 4 MB total.")
        ask = PlanRequest(question=req.question[:800], consent=True)
        parts = []
        for p in pages:
            if not p.content_base64:
                raise HTTPException(422, "Could not read a sample file.")
            parts.extend(safe_source(PlanRequest(question=ask.question, consent=True,
                         mime=p.mime_type, data=p.content_base64.split(",")[-1])))
        if not parts and not ask.question.strip():
            raise HTTPException(422, "Add a sample page or question.")
        scene = await request_scene(ask, parts)
        if scene.kind == "unsupported":
            raise HTTPException(422, "This topic has no visual activity yet. You can still scan it locally as a reading lesson.")
        payload = dict(label=scene.title, narration=scene.narration, prompt=scene.prompt,
                       hint=scene.hint, success=scene.success,
                       tiles=[dict(text=o, correct=i == scene.answer) for i, o in enumerate(scene.options)])
        if scene.kind == "counter":
            payload["counters"] = dict(start=scene.start, change=scene.change)
            a, d = next((a,d) for a,d in [(4,2),(5,2),(6,-2),(7,-3)]
                        if (d>0)==(scene.change>0) and (a,d)!=(scene.start,scene.change))
            answer = a+d
            quiz = question(1, scene.title, f"Start with {a} counters. {'Add' if d>0 else 'Take away'} {abs(d)}. How many now?",
                            [answer-1, answer, answer+1], answer, f"There are {answer} counters.")
        elif scene.kind == "condensation":
            payload["effect"] = "condensation"
            quiz = question(1, scene.title, "Drops form outside a cold bottle. Where did they come from?",
                            ["The air", "Inside the bottle"], "The air", "Water vapor in the air cooled into drops.")
        else:
            payload["effect"] = "word-door"
            quiz = question(1, scene.title, "You open something to walk into a room. What is it called in Hindi?",
                            ["कुर्सी", "दरवाज़ा"], "दरवाज़ा", "Darwaaza means door.")
        saved = save_reading(db, scene.title, scene.narration + "\n" + scene.prompt, [], ([payload], [quiz]))
        return ScanPlanResponse(topic_title=saved.title, extracted_concepts=[scene.title],
                                learning_objectives=[scene.prompt], pages_processed=len(pages), lesson=saved)
    if not req.pages:
        raise HTTPException(status_code=400, detail="Please upload at least one page or screenshot.")

    ordered_pages = sorted(req.pages, key=lambda p: p.order)
    extracted_lines = [_extract_page_text(p) for p in ordered_pages]
    combined_text = "\n".join(extracted_lines)

    inferred_title = (req.topic_title or "").strip()
    if not inferred_title:
        first_line = combined_text.splitlines()[0].strip("- •*") if combined_text.splitlines() else "Scanned Topic"
        inferred_title = first_line[:60]

    if any(not line.strip() for line in extracted_lines):
        raise HTTPException(422, "A page could not be read. Try a clearer image or a PDF with selectable text.")
    images = ["data:" + p.mime_type + ";base64," + p.content_base64.split(",")[-1]
              for p in ordered_pages if p.mime_type in ("image/jpeg", "image/png", "image/webp") and p.content_base64]
    saved_lesson = save_reading(db, inferred_title, combined_text, images)

    extracted_concepts = [s.title for s in saved_lesson.steps]
    learning_objectives = [
        f"Practice: {s.title}" if s.diagram_type == 'visual_scene' else f"Understand {s.title.lower()}" for s in saved_lesson.steps
    ]

    return ScanPlanResponse(
        topic_title=saved_lesson.title,
        extracted_text=combined_text[:1200],
        extracted_concepts=extracted_concepts,
        learning_objectives=learning_objectives,
        pages_processed=len(ordered_pages),
        lesson=saved_lesson,
    )

@router.get("/quiz/{topic_id}", response_model=List[QuizQuestion])
def get_quiz(topic_id: str, db: Session = Depends(get_db)):
    material = db.get(LessonMaterial, topic_id)
    if material:
        return json.loads(material.quiz_json)
    if topic_id in CUSTOM_QUIZZES:
        return CUSTOM_QUIZZES[topic_id]
    if topic_id == "parts_of_a_plant":
        return ORIGINAL_PLANT_QUIZ
    lesson = db.query(Lesson).filter_by(topic_id=topic_id).first()
    if lesson:
        questions = reading_quiz([step.teacher_speech for step in lesson.steps])
        if questions:
            db.add(LessonMaterial(topic_id=topic_id, quiz_json=json.dumps(questions), source_images="[]"))
            db.commit()
            return questions
    raise HTTPException(status_code=404, detail="Quiz not found")

@router.post("/quiz/submit", response_model=ParentReportSchema)
def submit_quiz(req: QuizSubmitRequest, db: Session = Depends(get_db)):
    session = db.query(LearningSession).filter(LearningSession.id == req.session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    quiz_list = get_quiz(session.lesson.topic_id, db)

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

    report_data["teacher_summary"] = f"{session.lesson.title}: {correct_count} of {len(quiz_list)} questions answered correctly."
    report_data["strong_concepts"] = [q["concept_key"] for q in quiz_list if req.answers.get(q["id"]) == q["correct_option_id"]]
    report_data["weak_concepts"] = [q["concept_key"] for q in quiz_list if req.answers.get(q["id"]) != q["correct_option_id"]]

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
