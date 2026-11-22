# 10 - Development Roadmap

## Phase-by-Phase MVP Plan

```mermaid
flowchart TD
    P0[Phase 0: Architecture, Docs & Project Setup] --> P1[Phase 1: Backend API, SQLite & Original Lesson Engine]
    P1 --> P2[Phase 2: Hybrid AI Service - Ollama & Mock Engine]
    P2 --> P3[Phase 3: Frontend Foundation & Animated Teacher Blackboard]
    P3 --> P4[Phase 4: Interactive Lesson, Semantic Check & 5-Question Quiz]
    P4 --> P5[Phase 5: Parent Dashboard & Progress Reporting]
    P5 --> P6[Phase 6: End-to-End Verification, Edge Cases & Polish]
```

### Phase 0: Foundations & Documentation (Current)
- Establish project architecture, PRD, and documentation files.
- Establish clean directory layout.

### Phase 1: Backend Core & Content Engine
- FastAPI setup, SQLite database models, and CRUD operations.
- Original *"Parts of a Plant"* structured curriculum content (JSON).

### Phase 2: AI Teaching & Evaluation Engine
- Adapter interface: Ollama local LLM + Deterministic Mock AI fallback.
- Semantic evaluation logic and prompt management.

### Phase 3: Frontend Classroom & Virtual Blackboard
- React + Vite + Tailwind setup.
- Interactive animated SVG Teacher Maya and dynamic blackboard visuals.

### Phase 4: Quiz & Interactive Learning Loop
- Conversational question loop, answer input, gentle adaptive feedback.
- 5-question multi-choice plant quiz with real-time scoring.

### Phase 5: Parent Dashboard & Reporting
- Summary analytics: learning time, strong/weak concepts, parent tips.
- Settings & demo child profile toggle.

### Phase 6: Full Testing, Quality Assurance & Documentation Review
- Verification of full user journey and edge cases.
