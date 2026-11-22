# 09 - Testing Plan

## Test Strategy Overview
To guarantee reliability for children and parents, testing covers automated unit tests, semantic evaluation resilience, and full end-to-end user journeys.

## Key Test Categories
1. **Backend Unit & API Tests**:
   - Lesson loading and step serialization.
   - Semantic evaluation endpoint with Mock AI and Ollama.
   - Quiz scoring logic and state persistence.
   - Parent report generation endpoint.
2. **AI Teaching Evaluation Tests**:
   - *Exact match answer*: Should classify as `CORRECT`.
   - *Synonym/Child phrasing* (e.g. "drinks water from mud"): Should classify as `CORRECT`.
   - *Partial answer* (e.g. "holds it up" for stem without mentioning food transport): Should classify as `PARTIALLY_CORRECT` with supportive hint.
   - *Irrelevant/Nonsense answer* (e.g. "chocolate"): Should gently re-explain and ask again.
3. **Frontend Component & Integration Tests**:
   - Navigation between Parent Dashboard, Child Classroom, Quiz, and Report.
   - Blackboard state updates when teacher transitions concepts.
   - Responsive UI behavior on desktop and tablet/mobile viewports.
4. **Fallback & Error Handling Tests**:
   - Ollama offline: System seamlessly uses Deterministic Mock Engine with zero crashes.
   - Empty input handling: Teacher gently prompts child to type a word.
