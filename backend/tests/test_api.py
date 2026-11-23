import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)

def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

def test_get_profile_and_seed():
    res = client.get("/api/profile")
    assert res.status_code == 200
    data = res.json()
    assert data["name"] == "Aarav"
    assert data["age"] == 7

def test_get_lessons():
    res = client.get("/api/lessons")
    assert res.status_code == 200
    lessons = res.json()
    assert len(lessons) >= 1
    plant_lesson = lessons[0]
    assert plant_lesson["topic_id"] == "parts_of_a_plant"
    assert len(plant_lesson["steps"]) == 5

def test_ai_evaluation_semantic():
    # Start a session
    sess_res = client.post("/api/sessions/start?topic_id=parts_of_a_plant")
    assert sess_res.status_code == 200
    session_id = sess_res.json()["session_id"]

    # 1. Correct answer with kid phrasing
    eval_res = client.post("/api/evaluate", json={
        "session_id": session_id,
        "concept_key": "roots",
        "question": "What is one important job roots do?",
        "child_answer": "it drinks water from the mud"
    })
    assert eval_res.status_code == 200
    data = eval_res.json()
    assert data["status"] == "CORRECT"
    assert data["ready_to_advance"] is True

    # 2. Empty answer
    eval_empty = client.post("/api/evaluate", json={
        "session_id": session_id,
        "concept_key": "leaves",
        "question": "Why are leaves kitchens?",
        "child_answer": ""
    })
    assert eval_empty.status_code == 200
    assert eval_empty.json()["status"] == "NEEDS_HELP"
    assert eval_empty.json()["ready_to_advance"] is False

def test_quiz_and_parent_report():
    sess_res = client.post("/api/sessions/start?topic_id=parts_of_a_plant")
    session_id = sess_res.json()["session_id"]

    quiz_res = client.get("/api/quiz/parts_of_a_plant")
    assert quiz_res.status_code == 200
    questions = quiz_res.json()
    assert len(questions) == 5

    # Submit answers
    submit_res = client.post("/api/quiz/submit", json={
        "session_id": session_id,
        "answers": {1: "b", 2: "a", 3: "b", 4: "c", 5: "b"},
        "duration_seconds": 180
    })
    assert submit_res.status_code == 200
    report = submit_res.json()
    assert report["quiz_score"] == 5
    assert len(report["strong_concepts"]) >= 1
    assert "dinner_table_activity" in report

def test_dashboard():
    res = client.get("/api/dashboard/1")
    assert res.status_code == 200
    dash = res.json()
    assert "total_sessions_completed" in dash
    assert dash["child"]["name"] == "Aarav"
