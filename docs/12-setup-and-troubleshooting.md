# 12 - Setup and Troubleshooting

## Prerequisites
- Node.js (v18 or higher)
- Python (v3.10 or higher)
- *(Optional)* Ollama installed locally with `llama3.2` or `mistral` pulled.

## Quick Start Guide

### 1. Backend Setup
```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
API Documentation will be accessible at: `http://localhost:8000/docs`

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Application interface will be accessible at: `http://localhost:5173`

## Troubleshooting Common Issues
- **Ollama is not running / Port 11434 unreachable**:
  - The backend automatically switches to the built-in deterministic Mock AI engine. No app crash occurs.
- **SQLite Database locked**:
  - Ensure only one instance of the FastAPI server is running.
- **CORS error in browser**:
  - Verify that `http://localhost:5173` is listed in `CORSMiddleware` in `backend/app/main.py`.
