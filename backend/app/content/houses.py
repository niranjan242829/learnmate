"""Original Types of Houses material for the live classroom."""

HOUSES_LESSON = {
    "topic_id": "types_of_houses_demo",
    "title": "Types of Houses",
    "subject": "Environmental Studies",
    "target_age_min": 6,
    "target_age_max": 10,
    "description": "Explore six homes and spot what makes each one special.",
    "steps": [
        {
            "step_order": 1,
            "concept_key": "house_kutcha",
            "title": "Kutcha house",
            "teacher_speech": "A kutcha house can be made from mud, bamboo, and straw. See the rough straw on the roof?",
            "blackboard_notes": "Kutcha house\nA kutcha house can be made from mud, bamboo, and straw.",
            "diagram_type": "house_kutcha",
            "check_question": "Which home can have a straw roof?",
            "check_guidance": "Think of a roof made from dried grass, not a roof made of tiles."
        },
        {
            "step_order": 2,
            "concept_key": "house_pucca",
            "title": "Pucca house",
            "teacher_speech": "A pucca house is built from durable materials like brick, stone, or concrete. Spot the rows of bricks!",
            "blackboard_notes": "Pucca house\nA pucca house is built from durable materials like brick, stone, or concrete.",
            "diagram_type": "house_pucca",
            "check_question": "Which home has brick walls in this picture?",
            "check_guidance": "Picture blocks stacked into a strong wall. Bricks can be stacked a little like those blocks."
        },
        {
            "step_order": 3,
            "concept_key": "house_igloo",
            "title": "Igloo",
            "teacher_speech": "An igloo is a shelter traditionally made from blocks of packed snow. Notice its round shape.",
            "blackboard_notes": "Igloo\nAn igloo is a shelter traditionally made from blocks of packed snow.",
            "diagram_type": "house_igloo",
            "check_question": "Which home is built with packed snow?",
            "check_guidance": "Imagine stacking big snow blocks in a circle, making the circle smaller as you build higher."
        },
        {
            "step_order": 4,
            "concept_key": "house_houseboat",
            "title": "Houseboat",
            "teacher_speech": "A houseboat is a home on a boat. Its wide base helps it float on water.",
            "blackboard_notes": "Houseboat\nA houseboat is a home on a boat.",
            "diagram_type": "house_houseboat",
            "check_question": "Which home floats on water?",
            "check_guidance": "A caravan has wheels to roll down the road. A houseboat has a boat-shaped base that floats instead."
        },
        {
            "step_order": 5,
            "concept_key": "house_caravan",
            "title": "Caravan",
            "teacher_speech": "A caravan is a small home on wheels. You can tow one from place to place.",
            "blackboard_notes": "Caravan\nA caravan is a small home on wheels.",
            "diagram_type": "house_caravan",
            "check_question": "Which home can roll along the road?",
            "check_guidance": "Look for two round things under the home. They help it travel along a road."
        },
        {
            "step_order": 6,
            "concept_key": "house_tent",
            "title": "Tent",
            "teacher_speech": "A tent is a temporary shelter. Fabric stretches over poles and can be folded up when you're done.",
            "blackboard_notes": "Tent\nA tent is a temporary shelter.",
            "diagram_type": "house_tent",
            "check_question": "Which shelter can you fold up and carry to camp?",
            "check_guidance": "Think about what you would pack for camping: a shelter light enough to carry and unfold."
        }
    ]
}

HOUSES_QUIZ = [
    {
        "id": 1,
        "concept_key": "house_pucca",
        "question": "Which home can have walls made from bricks?",
        "options": [
            {
                "id": "a",
                "text": "Tent"
            },
            {
                "id": "b",
                "text": "Pucca house"
            },
            {
                "id": "c",
                "text": "Igloo"
            }
        ],
        "correct_option_id": "b",
        "explanation": "A pucca house is built from durable materials like brick, stone, or concrete. Spot the rows of bricks!"
    },
    {
        "id": 2,
        "concept_key": "house_igloo",
        "question": "Which shelter is made with blocks of packed snow?",
        "options": [
            {
                "id": "a",
                "text": "Caravan"
            },
            {
                "id": "b",
                "text": "Houseboat"
            },
            {
                "id": "c",
                "text": "Igloo"
            }
        ],
        "correct_option_id": "c",
        "explanation": "An igloo is a shelter traditionally made from blocks of packed snow. Notice its round shape."
    },
    {
        "id": 3,
        "concept_key": "house_houseboat",
        "question": "You see a home floating on a lake. What kind is it?",
        "options": [
            {
                "id": "a",
                "text": "Houseboat"
            },
            {
                "id": "b",
                "text": "Kutcha house"
            },
            {
                "id": "c",
                "text": "Caravan"
            }
        ],
        "correct_option_id": "a",
        "explanation": "A houseboat is a home on a boat. Its wide base helps it float on water."
    },
    {
        "id": 4,
        "concept_key": "house_caravan",
        "question": "Which home travels along the road on wheels?",
        "options": [
            {
                "id": "a",
                "text": "Igloo"
            },
            {
                "id": "b",
                "text": "Caravan"
            },
            {
                "id": "c",
                "text": "Tent"
            }
        ],
        "correct_option_id": "b",
        "explanation": "A caravan is a small home on wheels. You can tow one from place to place."
    },
    {
        "id": 5,
        "concept_key": "house_tent",
        "question": "Which shelter can you fold up after camping?",
        "options": [
            {
                "id": "a",
                "text": "Houseboat"
            },
            {
                "id": "b",
                "text": "Pucca house"
            },
            {
                "id": "c",
                "text": "Tent"
            }
        ],
        "correct_option_id": "c",
        "explanation": "A tent is a temporary shelter. Fabric stretches over poles and can be folded up when you're done."
    }
]

HOUSE_ANSWERS = {
    "house_kutcha": {
        "accepted": [
            "kutcha house",
            "mud house",
            "kutcha",
            "kaccha house"
        ],
        "explanation": "A kutcha house can be made from mud, bamboo, and straw. See the rough straw on the roof?",
        "hint": "Think of a roof made from dried grass, not a roof made of tiles."
    },
    "house_pucca": {
        "accepted": [
            "pucca house",
            "brick house",
            "pucca",
            "pakka house"
        ],
        "explanation": "A pucca house is built from durable materials like brick, stone, or concrete. Spot the rows of bricks!",
        "hint": "Picture blocks stacked into a strong wall. Bricks can be stacked a little like those blocks."
    },
    "house_igloo": {
        "accepted": [
            "igloo",
            "snow house",
            "iglu"
        ],
        "explanation": "An igloo is a shelter traditionally made from blocks of packed snow. Notice its round shape.",
        "hint": "Imagine stacking big snow blocks in a circle, making the circle smaller as you build higher."
    },
    "house_houseboat": {
        "accepted": [
            "houseboat",
            "house boat",
            "boat house",
            "floating house"
        ],
        "explanation": "A houseboat is a home on a boat. Its wide base helps it float on water.",
        "hint": "A caravan has wheels to roll down the road. A houseboat has a boat-shaped base that floats instead."
    },
    "house_caravan": {
        "accepted": [
            "caravan",
            "trailer",
            "camper",
            "house on wheels"
        ],
        "explanation": "A caravan is a small home on wheels. You can tow one from place to place.",
        "hint": "Look for two round things under the home. They help it travel along a road."
    },
    "house_tent": {
        "accepted": [
            "tent",
            "camping tent"
        ],
        "explanation": "A tent is a temporary shelter. Fabric stretches over poles and can be folded up when you're done.",
        "hint": "Think about what you would pack for camping: a shelter light enough to carry and unfold."
    }
}


def evaluate_house_answer(concept_key: str, answer: str):
    import re

    rule = HOUSE_ANSWERS.get(concept_key)
    if rule is None:
        return None
    normalized = ' '.join(re.findall(r'[a-z]+', answer.casefold()))
    for prefix in ('it is a ', 'it is an ', 'it is the ', 'an ', 'a ', 'the '):
        if normalized.startswith(prefix):
            normalized = normalized[len(prefix):]
            break
    correct = normalized in rule['accepted']
    return {
        'status': 'CORRECT' if correct else 'NEEDS_HELP',
        'praise': 'You spotted it!' if correct else 'Good try!',
        'feedback': rule['explanation'] if correct else 'Let\'s look for one clue and try again.',
        'hint': None if correct else rule['hint'],
        'ready_to_advance': correct,
    }
