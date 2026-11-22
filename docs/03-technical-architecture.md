# 03 - Technical Architecture

## Architectural Overview
LearnMate AI uses a decoupled client-server architecture designed for simple local execution, high reliability, and zero cloud lock-in for MVP.

```mermaid
flowchart LR
    subgraph Frontend["Frontend (React + TS + Tailwind)"]
        UI_Parent[Parent Dashboard]
        UI_Child[Child Classroom & Blackboard]
        UI_Quiz[Interactive Quiz]
        State[Local / Session State]
    end

    subgraph Backend["Backend (FastAPI - Python)"]
        API[REST Endpoints]
        ContentSvc[Lesson Content Engine]
        EvalSvc[Semantic Evaluation Service]
        ReportSvc[Parent Report Generator]
        DB[(SQLite Database)]
    end

    subgraph AI_Layer["AI Layer (Modular)"]
        AIFallback{Ollama Available?}
        Ollama[Ollama Local LLM]
        MockAI[Deterministic Rule/Mock Engine]
    end

    Frontend <-->|HTTP / JSON| API
    API --> ContentSvc
    API --> EvalSvc
    API --> ReportSvc
    API --> DB
    EvalSvc --> AIFallback
    AIFallback -- Yes --> Ollama
    AIFallback -- No / Offline --> MockAI
```

## Layer Breakdown
1. **Frontend**: React (Vite), TypeScript, Tailwind CSS, Lucide icons, SVG teacher avatar with CSS keyframe animations.
2. **Backend**: FastAPI (Python 3.10+), Pydantic schemas, Uvicorn server.
3. **Storage**: SQLite via SQLAlchemy / aiosqlite for zero-configuration, single-file local persistence.
4. **AI Engine**: Modular adapter pattern. Connects to local Ollama (e.g. `llama3.2`, `phi3`, or `mistral`). If Ollama is offline or uninstalled, seamlessly falls back to the built-in deterministic Mock AI engine.
