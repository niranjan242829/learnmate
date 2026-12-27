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

def test_multi_page_syllabus_scan():
    import base64
    p1 = base64.b64encode(b"Evaporation turns water into vapor").decode("utf-8")
    p2 = base64.b64encode(b"Condensation forms clouds in the sky").decode("utf-8")
    res = client.post("/api/syllabus/scan-pages", json={
        "topic_title": "Clouds and Sky",
        "pages": [
            {"filename": "page2.txt", "order": 2, "mime_type": "text/plain", "content_base64": p2},
            {"filename": "page1.txt", "order": 1, "mime_type": "text/plain", "content_base64": p1},
        ]
    })
    assert res.status_code == 200
    data = res.json()
    assert data["topic_title"] == "Clouds and Sky"
    assert data["pages_processed"] == 2
    assert len(data["extracted_concepts"]) >= 1
    assert len(data["learning_objectives"]) >= 1

def test_image_ocr_extraction_and_avatar_speak():
    import base64
    import io
    from PIL import Image, ImageDraw

    # Create a real PNG image with readable text
    img = Image.new("RGB", (480, 140), color=(255, 255, 255))
    draw = ImageDraw.Draw(img)
    draw.text((20, 40), "Water Cycle: Sun heats ocean water", fill=(0, 0, 0))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    img_b64 = base64.b64encode(buf.getvalue()).decode("utf-8")

    scan_res = client.post("/api/syllabus/scan-pages", json={
        "topic_title": "",
        "pages": [
            {"filename": "chapter_page.png", "order": 1, "mime_type": "image/png", "content_base64": img_b64}
        ]
    })
    assert scan_res.status_code == 200
    scan_data = scan_res.json()
    assert "water" in scan_data["extracted_text"].lower() or "sun" in scan_data["extracted_text"].lower()

    # Test HeyGen-style TTS + Lip-Sync endpoint
    speak_res = client.post("/api/avatar-studio/speak", json={
        "text": "Hello explorer! Today we learn about the water cycle.",
        "voice_id": "female_clear",
        "speed": 0.95,
        "character_id": "maya"
    })
    assert speak_res.status_code == 200
    speak_data = speak_res.json()
    assert speak_data["audio_url"].startswith("/api/avatar-studio/audio/")
    assert len(speak_data["frames"]) > 0

def test_render_720p_mp4_video():
    res = client.post("/api/avatar-studio/render-video", json={
        "title": "Parts of a Plant",
        "text": "Roots absorb water from soil.",
        "notes": "Roots act like tiny straws.",
        "voice_id": "maya_natural",
        "speed": 0.95,
        "character_id": "maya"
    })
    assert res.status_code == 200
    data = res.json()
    assert data["resolution"] == "1280x720"
    assert data["video_url"].startswith("/api/avatar-studio/video/")

    dl_res = client.get(data["download_url"])
    assert dl_res.status_code == 200
    assert len(dl_res.content) > 1024

def test_save_and_reuse_personal_avatar():
    import base64
    dummy_png = base64.b64encode(b"\x89PNG\r\n\x1a\n").decode("utf-8")
    save_res = client.post("/api/avatar-studio/avatars", json={
        "name": "Mommy Avatar",
        "photo_base64": f"data:image/png;base64,{dummy_png}",
        "voice_id": "maya_natural",
        "mouth_x": 50.0,
        "mouth_y": 58.0
    })
    assert save_res.status_code == 200
    saved = save_res.json()
    assert saved["name"] == "Mommy Avatar"
    assert saved["photo_url"] is not None

    list_res = client.get("/api/avatar-studio/avatars")
    assert list_res.status_code == 200
    assert any(a["id"] == saved["id"] for a in list_res.json())

    del_res = client.delete(f"/api/avatar-studio/avatars/{saved['id']}")
    assert del_res.status_code == 200
