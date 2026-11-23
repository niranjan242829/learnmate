"""
Original Educational Content for LearnMate AI.
Topic: Parts of a Plant (EVS / Science, Ages 6-10)
All texts, explanations, metaphors and questions are 100% original.
"""

ORIGINAL_PLANT_LESSON = {
    "topic_id": "parts_of_a_plant",
    "title": "Parts of a Plant & Their Superpowers",
    "subject": "Environmental Studies & Science",
    "target_age_min": 6,
    "target_age_max": 10,
    "description": "Discover how roots, stems, leaves, and flowers work together like a magical team to help plants grow big and strong!",
    "steps": [
        {
            "step_order": 1,
            "concept_key": "introduction",
            "title": "Welcome to the Plant Kingdom!",
            "teacher_speech": "Hello young botanist! I am Teacher Maya. Today, we are going on a green adventure to explore a wonderful living friend: the plant! Just like our body has hands, feet, and a heart, a plant has special parts that help it live, drink, and make food.",
            "blackboard_notes": "🌱 A plant is a living being!\n• Has special parts working as a team\n• Underground: Roots\n• Above ground: Stem, Leaves & Flowers",
            "diagram_type": "plant_overview",
            "check_question": "Can you name one part of a plant you often see in a garden or park?",
            "check_guidance": "Accept any plant part: leaf, flower, stem, root, branch, or tree trunk."
        },
        {
            "step_order": 2,
            "concept_key": "roots",
            "title": "The Underground Straws: Roots",
            "teacher_speech": "Let's dig down into the soft earth! Roots stay hidden underground. They have two big superpowers: First, they grip the soil tightly like anchor hooks so strong winds cannot blow the plant away. Second, they act like millions of tiny drinking straws, sipping water and mineral nutrients from the mud!",
            "blackboard_notes": "🥕 The Roots (Underground Superpower):\n1. Anchor: Grips soil tightly so the plant stays standing\n2. Drinking Straw: Sucks water and minerals up from the soil",
            "diagram_type": "roots",
            "check_question": "What is one important job that roots do under the ground?",
            "check_guidance": "Accept holding the plant firmly, drinking/absorbing water, or taking nutrients from the soil."
        },
        {
            "step_order": 3,
            "concept_key": "stem",
            "title": "The Strong Highway: The Stem",
            "teacher_speech": "Now look above the ground! The stem stands tall like the plant's backbone. It holds up branches, leaves, and pretty blossoms toward the sun. Inside the stem are tiny pipelines like elevator shafts, carrying water up from the roots and sending food to every part!",
            "blackboard_notes": "🌿 The Stem (The Highway & Backbone):\n1. Support: Keeps the plant standing upright towards sunlight\n2. Transport: Carries water up from roots and food across the plant",
            "diagram_type": "stem",
            "check_question": "How does the stem help water reach the high leaves and flowers?",
            "check_guidance": "Accept carrying, transporting, lifting water up through tubes/pipes/highways."
        },
        {
            "step_order": 4,
            "concept_key": "leaves",
            "title": "The Green Kitchens: Leaves",
            "teacher_speech": "Take a look at the green leaves fluttering in the breeze! Leaves are the plant's outdoor kitchen. They catch warm sunlight on their flat green surface. Using sunlight, air (carbon dioxide), and water from the stem, leaves cook delicious sugar food for the whole plant. This special cooking is called photosynthesis!",
            "blackboard_notes": "🍃 The Leaf (The Green Chef):\n1. Kitchen: Prepares food for the whole plant\n2. Ingredients: Sunlight ☀️ + Air 💨 + Water 💧\n3. Gives out clean oxygen for us to breathe!",
            "diagram_type": "leaves",
            "check_question": "Why do we call the green leaf the plant's 'kitchen'?",
            "check_guidance": "Accept making/cooking food, using sunlight to feed the plant."
        },
        {
            "step_order": 5,
            "concept_key": "flowers",
            "title": "The Colorful Bloom: Flowers & Seeds",
            "teacher_speech": "Finally, look at the bright, smiling flower! Flowers wear pretty colors and sweet scents to invite friendly bees and butterflies for a visit. Their special mission is making seeds and juicy fruits, so brand new baby plants can grow in the future!",
            "blackboard_notes": "🌸 The Flower (The Seed Maker):\n1. Attraction: Bright petals & sweet scent attract bees & butterflies\n2. Future Life: Creates seeds and fruits to grow new baby plants",
            "diagram_type": "flowers",
            "check_question": "Why do flowers have bright colors and nice sweet smells?",
            "check_guidance": "Accept attracting bees/butterflies/insects, or making seeds/fruits."
        }
    ]
}

ORIGINAL_PLANT_QUIZ = [
    {
        "id": 1,
        "concept_key": "roots",
        "question": "Which part of the plant grows under the soil and drinks water like a straw?",
        "options": [
            {"id": "a", "text": "Leaves"},
            {"id": "b", "text": "Roots"},
            {"id": "c", "text": "Flowers"},
            {"id": "d", "text": "Fruit"}
        ],
        "correct_option_id": "b",
        "explanation": "Roots stay underground and absorb water and minerals from the soil!"
    },
    {
        "id": 2,
        "concept_key": "stem",
        "question": "What is the main role of the stem?",
        "options": [
            {"id": "a", "text": "Holding the plant upright and transporting water"},
            {"id": "b", "text": "Sucking water directly from deep mud"},
            {"id": "c", "text": "Catching rain drops to make seeds"},
            {"id": "d", "text": "Sleeping in winter"}
        ],
        "correct_option_id": "a",
        "explanation": "The stem acts as a backbone to support the plant and a highway to carry water up."
    },
    {
        "id": 3,
        "concept_key": "leaves",
        "question": "Why are green leaves called the 'food factory' or 'kitchen' of a plant?",
        "options": [
            {"id": "a", "text": "Because they store pots and spoons"},
            {"id": "b", "text": "Because they cook food using sunlight, water, and air"},
            {"id": "c", "text": "Because insects eat dinner on them"},
            {"id": "d", "text": "Because they turn purple at night"}
        ],
        "correct_option_id": "b",
        "explanation": "Leaves catch sunlight and mix it with air and water to cook food for the plant."
    },
    {
        "id": 4,
        "concept_key": "flowers",
        "question": "What is the primary job of a flower?",
        "options": [
            {"id": "a", "text": "To dig deep holes into the dirt"},
            {"id": "b", "text": "To hide under the stones"},
            {"id": "c", "text": "To produce seeds and grow new plants"},
            {"id": "d", "text": "To drink water directly from clouds"}
        ],
        "correct_option_id": "c",
        "explanation": "Flowers attract pollinators like bees to produce seeds and fruits for new plants."
    },
    {
        "id": 5,
        "concept_key": "teamwork",
        "question": "If a plant's roots are damaged, what will happen to the rest of the plant?",
        "options": [
            {"id": "a", "text": "It will grow even faster"},
            {"id": "b", "text": "It cannot absorb water, so the leaves and stems will wither"},
            {"id": "c", "text": "The flowers will turn into butterflies"},
            {"id": "d", "text": "Nothing at all, roots are not needed"}
        ],
        "correct_option_id": "b",
        "explanation": "All plant parts work together as a team! Without roots, the plant cannot get water to live."
    }
]
