from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)

def test_full_user_journey_e2e():
    # 1. Health check
    h = client.get("/health")
    assert h.status_code == 200

    # 2. Get active profile
    p = client.get("/api/profile")
    assert p.status_code == 200
    child_id = p.json()["id"]

    # 3. Get lessons
    lessons_res = client.get("/api/lessons")
    assert lessons_res.status_code == 200
    assert len(lessons_res.json()) >= 1
    topic_id = lessons_res.json()[0]["topic_id"]

    # 4. Start learning session
    session_res = client.post(f"/api/sessions/start?topic_id={topic_id}")
    assert session_res.status_code == 200
    session_id = session_res.json()["session_id"]

    # 5. Interactive Question Evaluations:
    # A) Correct child answer (semantic synonyms)
    res_correct = client.post("/api/evaluate", json={
        "session_id": session_id,
        "concept_key": "roots",
        "question": "What is one job roots do under ground?",
        "child_answer": "they suck water like straws and hold the soil"
    })
    assert res_correct.status_code == 200
    assert res_correct.json()["status"] == "CORRECT"
    assert res_correct.json()["ready_to_advance"] is True

    # B) Partially correct child answer (gives effort but misses specific role)
    res_partial = client.post("/api/evaluate", json={
        "session_id": session_id,
        "concept_key": "stem",
        "question": "How does stem help water?",
        "child_answer": "it is green and outside"
    })
    assert res_partial.status_code == 200
    assert res_partial.json()["status"] == "PARTIALLY_CORRECT"
    assert res_partial.json()["hint"] is not None

    # C) Needs help / minimal answer
    res_help = client.post("/api/evaluate", json={
        "session_id": session_id,
        "concept_key": "leaves",
        "question": "Why is leaf a kitchen?",
        "child_answer": "yummy"
    })
    assert res_help.status_code == 200
    assert res_help.json()["status"] == "NEEDS_HELP"

    # 6. Fetch 5-Question Quiz
    quiz_res = client.get(f"/api/quiz/{topic_id}")
    assert quiz_res.status_code == 200
    assert len(quiz_res.json()) == 5

    # 7. Submit Quiz and produce Parent Report
    submit_res = client.post("/api/quiz/submit", json={
        "session_id": session_id,
        "answers": {1: "b", 2: "a", 3: "b", 4: "c", 5: "b"},
        "duration_seconds": 240
    })
    assert submit_res.status_code == 200
    report = submit_res.json()
    assert report["quiz_score"] == 5
    assert "Roots" in report["strong_concepts"]
    assert len(report["dinner_table_activity"]) > 10

    # 8. Check Parent Dashboard persistence
    dash_res = client.get(f"/api/dashboard/{child_id}")
    assert dash_res.status_code == 200
    dash_data = dash_res.json()
    assert dash_data["total_sessions_completed"] >= 1
    assert len(dash_data["recent_reports"]) >= 1

    # 9. COPPA Compliance Data Wipe
    reset_res = client.post("/api/reset")
    assert reset_res.status_code == 200

    dash_after = client.get(f"/api/dashboard/{child_id}")
    assert dash_after.status_code == 200
    assert dash_after.json()["total_sessions_completed"] == 0
