# 02 - User Journey

## User Personas
- **Priya (Parent)**: Working mother with limited evening time to review science concepts with her 7-year-old child.
- **Aarav (Child, Age 7)**: 2nd grader who learns better with visuals, interactive questions, and encouraging feedback.

## Step-by-Step Flow

```mermaid
flowchart TD
    A[Parent opens LearnMate AI] --> B[Parent selects Child Profile]
    B --> C[Child enters Child Home]
    C --> D[Child selects 'Parts of a Plant' Lesson]
    D --> E[AI Teacher introduces topic on Virtual Blackboard]
    E --> F[Concept Explanation: Roots, Stems, Leaves, Flowers]
    F --> G[Interactive Check: AI asks check question]
    G --> H[Child types answer]
    H --> I{AI Semantic Evaluation}
    I -- Correct --> J[Praise & advance to next concept]
    I -- Partially Correct / Needs Help --> K[Gentle hint & everyday alternative analogy]
    K --> G
    J --> L[5-Question Topic Quiz]
    L --> M[Immediate constructive feedback per question]
    M --> N[Child completes session & earns badge]
    N --> O[AI generates Parent Learning Report]
    O --> P[Parent reviews strengths, weak areas & next steps]
```

## Key Journey Principles
1. **Low Friction**: One-click lesson start with no complex logins for the child.
2. **Encouraging Feedback Loop**: The child is never blocked or demoralized; hints assist understanding.
3. **Parental Visibility**: The parent gets an actionable 1-minute summary at the end of each session.
