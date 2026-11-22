# 04 - Database Design

## Database Technology
- **Engine**: SQLite 3 (single-file local database: `learnmate.db`).
- **ORM**: SQLAlchemy with simple synchronous/asynchronous models.

## Entity Relationship Schema

```mermaid
erDiagram
    CHILD_PROFILE ||--o{ LEARNING_SESSION : completes
    LESSON ||--o{ LEARNING_SESSION : has
    LESSON ||--o{ LESSON_STEP : contains
    LEARNING_SESSION ||--o{ SESSION_INTERACTION : records
    LEARNING_SESSION ||--|| PARENT_REPORT : produces

    CHILD_PROFILE {
        int id PK
        string name
        int age
        string grade
        string preferences_json
        datetime created_at
    }

    LESSON {
        int id PK
        string topic_id UK
        string title
        string subject
        int target_age_min
        int target_age_max
        string description
    }

    LESSON_STEP {
        int id PK
        int lesson_id FK
        int step_order
        string concept_key
        string title
        text explanation
        string visual_type
        string blackboard_content
        string check_question
        string expected_answer_guidance
    }

    LEARNING_SESSION {
        int id PK
        int child_id FK
        int lesson_id FK
        string status
        int quiz_score
        int total_questions
        int duration_seconds
        datetime started_at
        datetime completed_at
    }

    SESSION_INTERACTION {
        int id PK
        int session_id FK
        string concept_key
        text question_asked
        text child_answer
        string evaluation_status
        text feedback_given
        int attempt_number
        datetime timestamp
    }

    PARENT_REPORT {
        int id PK
        int session_id FK
        text strong_concepts_json
        text weak_concepts_json
        text revision_recommendations
        text teacher_summary
        datetime generated_at
    }
```
