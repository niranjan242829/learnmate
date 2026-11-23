# LearnMate AI

> **"Your child's personal AI learning companion."**

LearnMate AI is an educational web application designed to reduce the daily teaching and homework supervision workload of working parents while providing children aged 6–10 with a patient, interactive AI learning companion.

---

## 🌟 Key Features
- **Illustrated AI Teacher (Teacher Maya)**: Patient, encouraging teacher who explains concepts one step at a time.
- **Interactive Virtual Blackboard**: Clean chalk-style summaries and responsive plant anatomy diagrams.
- **Semantic Answer Evaluation**: Evaluates a child's understanding based on meaning, accepting kid-friendly phrasing and synonyms.
- **Gentle Remedial Guidance**: Never shames or scolds; offers helpful hints and real-world analogies.
- **5-Question Review Quiz**: Immediate positive feedback per question.
- **Executive Parent Dashboard**: Summary of study time saved, mastery breakdown, and quick 2-minute dinner table conversation starters.
- **100% Original Curriculum**: Custom-crafted *"Parts of a Plant"* science module.
- **COPPA-Compliant Local Privacy**: Local SQLite storage with zero child tracking and single-click history wipe.

---

## 🚀 Quick Start

### 1. Start Backend Server
```bash
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```
- API Docs: [http://localhost:8000/docs](http://localhost:8000/docs)

### 2. Start Frontend App
```bash
cd frontend
npm install
npm run dev
```
- Web Application: [http://localhost:5173](http://localhost:5173)

---

## 🧪 Running Tests
```bash
python -m pytest backend/tests
```
