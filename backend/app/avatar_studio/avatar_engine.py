import math
from typing import Dict, List, Optional
from .interfaces import AvatarEngine, AvatarPose, AvatarState, GestureType, MouthShape


class DefaultAvatarEngine(AvatarEngine):
    """
    Lightweight, state-based 2D layered avatar engine.
    Deterministic and completely independent of any TTS or video library.
    """

    CHARACTERS: List[Dict[str, str]] = [
        {
            "id": "maya",
            "name": "Teacher Maya",
            "description": "Warm, friendly elementary teacher with red glasses and teal coat.",
            "status": "active",
        },
        {
            "id": "arjun",
            "name": "Teacher Arjun",
            "description": "Energetic science mentor (preview character option).",
            "status": "preview",
        },
    ]

    def list_characters(self) -> List[Dict[str, str]]:
        return self.CHARACTERS

    def get_pose_for_state(
        self,
        character_id: str,
        state: AvatarState,
        mouth_shape: Optional[MouthShape] = None,
        frame_index: int = 0,
    ) -> AvatarPose:
        valid_ids = {c["id"] for c in self.CHARACTERS}
        char_id = character_id if character_id in valid_ids else "maya"

        # Gentle deterministic breathing cycle (0 to 2.5px)
        breathing = round(math.sin(frame_index * 0.15) * 2.0, 2)

        if state == AvatarState.BLINKING:
            return AvatarPose(
                character_id=char_id,
                state=state,
                mouth_shape=mouth_shape or MouthShape.SMILE,
                eyes_closed=True,
                head_tilt_deg=0.0,
                breathing_offset_px=breathing,
                gesture=GestureType.NONE,
            )

        if state == AvatarState.SPEAKING:
            return AvatarPose(
                character_id=char_id,
                state=state,
                mouth_shape=mouth_shape or MouthShape.OPEN,
                eyes_closed=False,
                head_tilt_deg=round(math.sin(frame_index * 0.1) * 1.5, 2),
                breathing_offset_px=breathing,
                gesture=GestureType.ONE_HAND,
            )

        if state == AvatarState.EXPLAINING:
            return AvatarPose(
                character_id=char_id,
                state=state,
                mouth_shape=mouth_shape or MouthShape.SLIGHTLY_OPEN,
                eyes_closed=False,
                head_tilt_deg=2.0,
                breathing_offset_px=breathing,
                gesture=GestureType.BOTH_HANDS,
            )

        if state == AvatarState.POINTING:
            return AvatarPose(
                character_id=char_id,
                state=state,
                mouth_shape=mouth_shape or MouthShape.SLIGHTLY_OPEN,
                eyes_closed=False,
                head_tilt_deg=4.0,
                breathing_offset_px=breathing,
                gesture=GestureType.POINT_RIGHT,
            )

        if state == AvatarState.LISTENING:
            return AvatarPose(
                character_id=char_id,
                state=state,
                mouth_shape=MouthShape.CLOSED,
                eyes_closed=False,
                head_tilt_deg=-5.0,
                breathing_offset_px=breathing,
                gesture=GestureType.NONE,
            )

        if state == AvatarState.CELEBRATION:
            return AvatarPose(
                character_id=char_id,
                state=state,
                mouth_shape=MouthShape.WIDE,
                eyes_closed=False,
                head_tilt_deg=0.0,
                breathing_offset_px=breathing,
                gesture=GestureType.CELEBRATE,
            )

        # Default: IDLE
        return AvatarPose(
            character_id=char_id,
            state=AvatarState.IDLE,
            mouth_shape=mouth_shape or MouthShape.SMILE,
            eyes_closed=False,
            head_tilt_deg=0.0,
            breathing_offset_px=breathing,
            gesture=GestureType.NONE,
        )
