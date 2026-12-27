import pytest
from backend.app.avatar_studio.interfaces import (
    AvatarEngine,
    AvatarState,
    GestureType,
    LipSyncEngine,
    MouthShape,
    SceneRenderer,
    TTSProvider,
    VideoRenderer,
)
from backend.app.avatar_studio.avatar_engine import DefaultAvatarEngine


@pytest.mark.parametrize(
    "abstract_cls",
    [AvatarEngine, TTSProvider, LipSyncEngine, SceneRenderer, VideoRenderer],
)
def test_interfaces_cannot_be_instantiated_directly(abstract_cls):
    with pytest.raises(TypeError):
        abstract_cls()


def test_default_avatar_engine_lists_characters():
    engine = DefaultAvatarEngine()
    chars = engine.list_characters()
    ids = [c["id"] for c in chars]
    assert "maya" in ids
    assert "arjun" in ids


def test_default_avatar_engine_all_states():
    engine = DefaultAvatarEngine()

    idle = engine.get_pose_for_state("maya", AvatarState.IDLE)
    assert idle.eyes_closed is False
    assert idle.mouth_shape == MouthShape.SMILE
    assert idle.gesture == GestureType.NONE

    blinking = engine.get_pose_for_state("maya", AvatarState.BLINKING)
    assert blinking.eyes_closed is True

    speaking = engine.get_pose_for_state("maya", AvatarState.SPEAKING, mouth_shape=MouthShape.WIDE)
    assert speaking.mouth_shape == MouthShape.WIDE
    assert speaking.gesture == GestureType.ONE_HAND

    listening = engine.get_pose_for_state("maya", AvatarState.LISTENING, mouth_shape=MouthShape.WIDE)
    # Listening always keeps mouth closed and tilts head slightly
    assert listening.mouth_shape == MouthShape.CLOSED
    assert listening.head_tilt_deg == -5.0

    explaining = engine.get_pose_for_state("maya", AvatarState.EXPLAINING)
    assert explaining.gesture == GestureType.BOTH_HANDS

    pointing = engine.get_pose_for_state("maya", AvatarState.POINTING)
    assert pointing.gesture == GestureType.POINT_RIGHT

    celebration = engine.get_pose_for_state("maya", AvatarState.CELEBRATION)
    assert celebration.gesture == GestureType.CELEBRATE
    assert celebration.mouth_shape == MouthShape.WIDE


def test_default_avatar_engine_unknown_character_falls_back_to_maya():
    engine = DefaultAvatarEngine()
    pose = engine.get_pose_for_state("unknown_bot", AvatarState.IDLE)
    assert pose.character_id == "maya"
