import json
import logging
import httpx
from typing import Dict, Any, List

logger = logging.getLogger(__name__)

OLLAMA_URL = "http://localhost:11434/api/generate"
DEFAULT_MODEL = "llama3.2"

class AIEngine:
    """
    Modular AI Engine supporting:
    1. Local Ollama LLM (if running)
    2. Deterministic Mock AI Engine (resilient, offline, zero-crash fallback)
    """

    @classmethod
    async def evaluate_answer(
        cls,
        concept_key: str,
        question: str,
        child_answer: str
    ) -> Dict[str, Any]:
        cleaned_answer = child_answer.strip().lower()

        if not cleaned_answer:
            return {
                "status": "NEEDS_HELP",
                "praise": "You're taking your time to think, and that's wonderful!",
                "feedback": "Would you like to give it a try? Speak or type even one word you remember!",
                "hint": "Think about what this plant part does.",
                "ready_to_advance": False
            }

        # Try Ollama if accessible with short timeout
        try:
            async with httpx.AsyncClient(timeout=3.0) as client:
                prompt = (
                    f"You are Teacher Maya, a warm elementary school teacher for kids aged 6-10.\n"
                    f"Evaluate this child's answer for concept '{concept_key}'.\n"
                    f"Question: {question}\n"
                    f"Child Answer: {child_answer}\n"
                    f"Return ONLY valid JSON in format:\n"
                    f'{{"status": "CORRECT"|"PARTIALLY_CORRECT"|"NEEDS_HELP", '
                    f'"praise": "string", "feedback": "string", "hint": "string", "ready_to_advance": true|false}}'
                )
                resp = await client.post(OLLAMA_URL, json={
                    "model": DEFAULT_MODEL,
                    "prompt": prompt,
                    "stream": False,
                    "format": "json"
                })
                if resp.status_code == 200:
                    data = resp.json().get("response")
                    if data:
                        parsed = json.loads(data)
                        return parsed
        except Exception:
            pass

        return cls._deterministic_evaluation(concept_key, cleaned_answer)

    @classmethod
    def _deterministic_evaluation(cls, concept_key: str, answer: str) -> Dict[str, Any]:
        rules = {
            "introduction": {
                "correct_keywords": ["leaf", "leaves", "flower", "stem", "root", "roots", "branch", "bark", "trunk", "fruit", "seed"],
                "praise": "Spot on, superstar!",
                "feedback": "Yes! That is a very important part of every plant you see in nature.",
                "hint": "Look closely at a tree or a potted flower. What green or colorful parts do you notice?"
            },
            "roots": {
                "correct_keywords": ["water", "drink", "straw", "hold", "anchor", "mud", "soil", "suck", "absorb", "nutrient", "ground"],
                "praise": "Super job! You thought like a real scientist!",
                "feedback": "Roots hold the plant firmly in the soil and drink up refreshing water just like a straw!",
                "hint": "Imagine you are drinking juice through a straw, and holding on tight during a big gust of wind."
            },
            "stem": {
                "correct_keywords": ["carry", "transport", "lift", "stand", "hold", "highway", "pipe", "tube", "up", "tall", "backbone"],
                "praise": "Fantastic thinking!",
                "feedback": "The stem works like a supportive backbone and an elevator highway, lifting water right up to the leaves!",
                "hint": "How does water travel from the ground all the way to the tippy-top flower?"
            },
            "leaves": {
                "correct_keywords": ["cook", "food", "kitchen", "sun", "sunlight", "make", "feed", "photosynthesis", "green"],
                "praise": "Brilliant observation!",
                "feedback": "Leaves use golden sunlight, air, and water to cook yummy green energy food for the plant!",
                "hint": "What does your kitchen at home make for you when you are hungry?"
            },
            "flowers": {
                "correct_keywords": ["bee", "butterfly", "insect", "attract", "seed", "fruit", "smell", "color", "bright", "baby"],
                "praise": "Spot on, little explorer!",
                "feedback": "Bright petals and sweet perfume invite friendly bees to visit and help make seeds for new plants!",
                "hint": "Think of colorful petals like a glowing welcome sign for busy little bees!"
            }
        }

        rule = rules.get(concept_key, {
            "correct_keywords": ["yes", "right", "good", "part", "work", "grow"],
            "praise": "Great effort!",
            "feedback": "You're learning how every part works together as a team.",
            "hint": "Think about how this helps the whole plant stay alive."
        })

        matched = any(kw in answer for kw in rule["correct_keywords"])
        word_count = len(answer.split())

        if matched:
            return {
                "status": "CORRECT",
                "praise": rule["praise"],
                "feedback": rule["feedback"],
                "hint": None,
                "ready_to_advance": True
            }
        elif word_count >= 2:
            return {
                "status": "PARTIALLY_CORRECT",
                "praise": "You're getting so close!",
                "feedback": f"You made a great effort. Remember: {rule['feedback']}",
                "hint": rule["hint"],
                "ready_to_advance": True
            }
        else:
            return {
                "status": "NEEDS_HELP",
                "praise": "Thank you for trying!",
                "feedback": f"Let's learn this together: {rule['feedback']}",
                "hint": rule["hint"],
                "ready_to_advance": False
            }

    @classmethod
    async def generate_lesson_from_syllabus(cls, topic_title: str, syllabus_text: str) -> Dict[str, Any]:
        """
        Transforms scanned/pasted syllabus notes into age-appropriate structured lesson steps & quiz.
        """
        # Try Ollama first
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                prompt = (
                    f"Create an elementary school lesson (age 6-10) for topic '{topic_title}' from this syllabus notes:\n"
                    f"{syllabus_text}\n\n"
                    f"Generate exactly 4 steps and 5 multiple choice quiz questions in strict JSON:\n"
                    f'{{"topic_id": "scanned_{topic_title.lower().replace(" ", "_")}", "title": "{topic_title}", '
                    f'"subject": "Science", "description": "Kid-friendly summary", '
                    f'"steps": [{{"step_order": 1, "concept_key": "step1", "title": "Step Title", '
                    f'"teacher_speech": "Warm explanation in spoken language", "blackboard_notes": "Bullet notes", '
                    f'"diagram_type": "plant_overview", "check_question": "Simple check question", "check_guidance": "Expected answer"}}], '
                    f'"quiz": [{{"id": 1, "concept_key": "step1", "question": "Question text", '
                    f'"options": [{{"id": "a", "text": "Option 1"}}, {{"id": "b", "text": "Option 2"}}], '
                    f'"correct_option_id": "a", "explanation": "Why correct"}}]}}'
                )
                resp = await client.post(OLLAMA_URL, json={
                    "model": DEFAULT_MODEL,
                    "prompt": prompt,
                    "stream": False,
                    "format": "json"
                })
                if resp.status_code == 200:
                    data = resp.json().get("response")
                    if data:
                        return json.loads(data)
        except Exception:
            pass

        # Deterministic generation fallback
        clean_topic = topic_title.strip() or "Custom Science Topic"
        slug = clean_topic.lower().replace(" ", "_")
        lines = [line.strip("- •* \t") for line in syllabus_text.splitlines() if line.strip()]
        point1 = lines[0] if len(lines) > 0 else f"Introduction to {clean_topic}"
        point2 = lines[1] if len(lines) > 1 else f"Main characteristics and behavior"
        point3 = lines[2] if len(lines) > 2 else f"Why it matters in daily life"
        point4 = lines[3] if len(lines) > 3 else f"Fun facts and summary"

        return {
            "topic_id": f"scanned_{slug}",
            "title": clean_topic,
            "subject": "General Science & EVS",
            "target_age_min": 6,
            "target_age_max": 10,
            "description": f"Explore {clean_topic} through fun stories, everyday examples, and interactive questions!",
            "steps": [
                {
                    "step_order": 1,
                    "concept_key": "basics",
                    "title": f"Discovery: {point1[:35]}",
                    "teacher_speech": f"Hello little scientist! Today we are learning about {clean_topic}. {point1}. Let's look at how it works in the real world!",
                    "blackboard_notes": f"🌟 {clean_topic} Basics:\n• {point1}\n• Working together like a team!",
                    "diagram_type": "plant_overview",
                    "check_question": f"In your own words, what is {clean_topic} about?",
                    "check_guidance": "Accept any answer mentioning the topic."
                },
                {
                    "step_order": 2,
                    "concept_key": "features",
                    "title": f"Superpowers: {point2[:35]}",
                    "teacher_speech": f"Here is something really cool: {point2}! Just like tools in a backpack, each part has a job.",
                    "blackboard_notes": f"🔍 Key Features:\n• {point2}\n• Helps everything function smoothly.",
                    "diagram_type": "roots",
                    "check_question": f"Can you tell me one interesting feature of {clean_topic}?",
                    "check_guidance": "Accept mention of parts or functions."
                },
                {
                    "step_order": 3,
                    "concept_key": "real_life",
                    "title": f"Real Life: {point3[:35]}",
                    "teacher_speech": f"Why does this matter to you and me? Because {point3}! We see it in nature and our surroundings every day.",
                    "blackboard_notes": f"🌍 Everyday Connection:\n• {point3}\n• Keeps our world healthy and balanced.",
                    "diagram_type": "leaves",
                    "check_question": f"Where can you spot or use this in real life?",
                    "check_guidance": "Accept any real-world connection."
                },
                {
                    "step_order": 4,
                    "concept_key": "summary",
                    "title": f"Wrap Up: {point4[:35]}",
                    "teacher_speech": f"You did a wonderful job! Remember: {point4}. Now you are ready to show your knowledge in our fun quiz!",
                    "blackboard_notes": f"🏆 Master Summary:\n• {point4}\n• Always stay curious and observant!",
                    "diagram_type": "flowers",
                    "check_question": f"What was your favorite thing you learned today?",
                    "check_guidance": "Accept any reflection."
                }
            ],
            "quiz": [
                {
                    "id": 1,
                    "concept_key": "basics",
                    "question": f"What is the main focus of {clean_topic}?",
                    "options": [
                        {"id": "a", "text": point1[:60]},
                        {"id": "b", "text": "Flying to the moon"},
                        {"id": "c", "text": "Sleeping all day"},
                        {"id": "d", "text": "Eating rocks"}
                    ],
                    "correct_option_id": "a",
                    "explanation": f"That's right! {clean_topic} teaches us about {point1[:45]}."
                },
                {
                    "id": 2,
                    "concept_key": "features",
                    "question": f"Which statement best describes {clean_topic}?",
                    "options": [
                        {"id": "a", "text": "It does not exist in nature"},
                        {"id": "b", "text": point2[:60]},
                        {"id": "c", "text": "It is made of purple ice cream"},
                        {"id": "d", "text": "It is completely useless"}
                    ],
                    "correct_option_id": "b",
                    "explanation": f"Spot on! {point2[:50]}."
                },
                {
                    "id": 3,
                    "concept_key": "real_life",
                    "question": "Why is learning this topic helpful?",
                    "options": [
                        {"id": "a", "text": "It helps us understand the living world around us"},
                        {"id": "b", "text": "To forget everything we saw"},
                        {"id": "c", "text": "To hide under blankets"},
                        {"id": "d", "text": "It is not helpful"}
                    ],
                    "correct_option_id": "a",
                    "explanation": "Understanding how nature works makes us better caretakers of our environment!"
                },
                {
                    "id": 4,
                    "concept_key": "summary",
                    "question": "What is the best way to study science?",
                    "options": [
                        {"id": "a", "text": "Never asking any questions"},
                        {"id": "b", "text": "Being curious, observing carefully, and practicing"},
                        {"id": "c", "text": "Ignoring the teacher"},
                        {"id": "d", "text": "Closing your eyes"}
                    ],
                    "correct_option_id": "b",
                    "explanation": "Great scientists are curious, observant, and love learning step by step!"
                },
                {
                    "id": 5,
                    "concept_key": "teamwork",
                    "question": "How do all parts of a living system work?",
                    "options": [
                        {"id": "a", "text": "Together as a team to support life"},
                        {"id": "b", "text": "By fighting each other"},
                        {"id": "c", "text": "By stopping all work"},
                        {"id": "d", "text": "They do nothing"}
                    ],
                    "correct_option_id": "a",
                    "explanation": "Every living system relies on teamwork across all its parts!"
                }
            ]
        }

    @classmethod
    def generate_parent_report(
        cls,
        child_name: str,
        topic_title: str,
        quiz_score: int,
        quiz_total: int,
        interactions: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        strong_concepts = []
        weak_concepts = []

        for item in interactions:
            status = item.get("evaluation_status", "")
            key = item.get("concept_key", "")
            if status == "CORRECT":
                if key not in strong_concepts:
                    strong_concepts.append(key)
            elif status in ("NEEDS_HELP", "PARTIALLY_CORRECT"):
                if key not in weak_concepts and key not in strong_concepts:
                    weak_concepts.append(key)

        if not strong_concepts:
            strong_concepts = ["Key Concepts", "Observation Skills"]
        if not weak_concepts:
            weak_concepts = ["Deep Mechanism Details"]

        score_pct = int((quiz_score / quiz_total) * 100) if quiz_total > 0 else 80

        summary = (
            f"{child_name} explored '{topic_title}' with curiosity. "
            f"Achieved {score_pct}% on the review quiz, demonstrating a strong grasp of the material."
        )

        revision_tip = (
            f"Review key real-life examples of '{topic_title}'. "
            f"Have {child_name} explain the most exciting part back to you in their own words."
        )

        dinner_activity = (
            f"At dinner, ask {child_name}: 'Can you teach me the most surprising thing you learned today about {topic_title}?'"
        )

        return {
            "teacher_summary": summary,
            "strong_concepts": [c.capitalize() for c in strong_concepts],
            "weak_concepts": [c.capitalize() for c in weak_concepts],
            "revision_tip": revision_tip,
            "dinner_table_activity": dinner_activity
        }
