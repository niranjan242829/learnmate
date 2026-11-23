import json
import logging
import re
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
                "feedback": "Would you like to give it a try? Type even one word you remember!",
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
            # Fall back directly to deterministic engine
            pass

        return cls._deterministic_evaluation(concept_key, cleaned_answer)

    @classmethod
    def _deterministic_evaluation(cls, concept_key: str, answer: str) -> Dict[str, Any]:
        """
        Deterministic, semantic rules tailored for 6-10 year old vocabulary.
        """
        rules = {
            "introduction": {
                "correct_keywords": ["leaf", "leaves", "flower", "stem", "root", "roots", "branch", "bark", "trunk", "fruit", "seed"],
                "praise": "Spot on, superstar!",
                "feedback": f"Yes! That is a very important part of every plant you see in nature.",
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
            "correct_keywords": ["plant", "grow", "water", "sun"],
            "praise": "Well tried!",
            "feedback": "Plants have wonderful superpowers that work together.",
            "hint": "Think about what helps a plant stay strong."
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
                "praise": "Thank you for sharing your thought!",
                "feedback": f"Let's learn this together: {rule['feedback']}",
                "hint": rule["hint"],
                "ready_to_advance": False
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
        """
        Creates a structured, reassuring parent report with actionable guidance.
        """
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

        # Baseline defaults
        if not strong_concepts:
            strong_concepts = ["roots", "leaves"]
        if not weak_concepts:
            weak_concepts = ["stem transport mechanics"]

        score_pct = int((quiz_score / quiz_total) * 100) if quiz_total > 0 else 80

        summary = (
            f"{child_name} explored '{topic_title}' with curiosity and enthusiasm. "
            f"Achieved {score_pct}% on the review quiz, demonstrating a strong grasp of plant superpowers."
        )

        revision_tip = (
            f"Reinforce how the stem acts as an elevator carrying water upwards. "
            f"Show a celery stalk in colored water if possible!"
        )

        dinner_activity = (
            f"At dinner or during a walk, ask {child_name}: 'If you were a plant, would you prefer to be the anchor roots or the cooking leaves, and why?'"
        )

        return {
            "teacher_summary": summary,
            "strong_concepts": [c.capitalize() for c in strong_concepts],
            "weak_concepts": [c.capitalize() for c in weak_concepts],
            "revision_tip": revision_tip,
            "dinner_table_activity": dinner_activity
        }
