from abc import ABC, abstractmethod
from enum import Enum
from typing import Callable, Dict, List, Optional
from pydantic import BaseModel, Field


class AvatarState(str, Enum):
    IDLE = "idle"
    BLINKING = "blinking"
    SPEAKING = "speaking"
    LISTENING = "listening"
    EXPLAINING = "explaining"
    POINTING = "pointing"
    CELEBRATION = "celebration"


class MouthShape(str, Enum):
    CLOSED = "closed"
    SLIGHTLY_OPEN = "slightly_open"
    OPEN = "open"
    WIDE = "wide"
    SMILE = "smile"


class GestureType(str, Enum):
    NONE = "none"
    ONE_HAND = "one_hand"
    BOTH_HANDS = "both_hands"
    POINT_RIGHT = "point_right"
    CELEBRATE = "celebrate"


class AvatarPose(BaseModel):
    character_id: str = "maya"
    state: AvatarState = AvatarState.IDLE
    mouth_shape: MouthShape = MouthShape.CLOSED
    eyes_closed: bool = False
    head_tilt_deg: float = 0.0
    breathing_offset_px: float = 0.0
    gesture: GestureType = GestureType.NONE


class AudioArtifact(BaseModel):
    audio_path: str
    duration_seconds: float
    sample_rate: int = 22050
    provider_name: str
    voice_id: str
    cached: bool = False


class LipSyncFrame(BaseModel):
    timestamp_ms: int
    mouth_shape: MouthShape
    amplitude: float = Field(ge=0.0, le=1.0)


class SceneConfig(BaseModel):
    scene_id: str
    title: str
    narration_text: str
    blackboard_notes: str
    diagram_type: str = "plant_overview"
    background_id: str = "sunny_classroom"
    avatar_id: str = "maya"
    duration_seconds: float = 10.0


class RenderProgress(BaseModel):
    job_id: str
    status: str  # queued | processing | completed | failed
    progress_pct: int = Field(ge=0, le=100)
    current_step: str
    error: Optional[str] = None


class RenderResult(BaseModel):
    job_id: str
    video_path: str
    duration_seconds: float
    resolution: str = "1280x720"
    cached: bool = False


class AvatarEngine(ABC):
    """Generates deterministic character poses independent of any TTS or video engine."""

    @abstractmethod
    def list_characters(self) -> List[Dict[str, str]]:
        """Return available teacher character definitions."""
        raise NotImplementedError

    @abstractmethod
    def get_pose_for_state(
        self,
        character_id: str,
        state: AvatarState,
        mouth_shape: Optional[MouthShape] = None,
        frame_index: int = 0,
    ) -> AvatarPose:
        """Compute a lightweight pose for a given state and optional mouth shape."""
        raise NotImplementedError


class TTSProvider(ABC):
    """Local text-to-speech provider interface (e.g. Piper, Windows SAPI)."""

    @abstractmethod
    def is_available(self) -> bool:
        """Check whether the local TTS engine is ready to run."""
        raise NotImplementedError

    @abstractmethod
    def list_voices(self) -> List[Dict[str, str]]:
        """Return verified local voices with license metadata."""
        raise NotImplementedError

    @abstractmethod
    async def synthesize(
        self,
        text: str,
        voice_id: str,
        speed: float,
        output_path: str,
    ) -> AudioArtifact:
        """Generate a local audio file from teacher script text."""
        raise NotImplementedError


class LipSyncEngine(ABC):
    """Converts an audio artifact into timed mouth-shape frames."""

    @abstractmethod
    def analyze_audio(self, audio_path: str, fps: int = 24) -> List[LipSyncFrame]:
        """Analyze audio amplitude (V1) or phonemes (V2) into mouth-shape frames."""
        raise NotImplementedError


class SceneRenderer(ABC):
    """Composites teacher avatar pose, blackboard, and educational diagrams into a frame."""

    @abstractmethod
    def render_scene_frame(
        self,
        scene: SceneConfig,
        pose: AvatarPose,
        frame_index: int,
        total_frames: int,
        resolution: str = "1280x720",
    ) -> bytes:
        """Render a single video frame (e.g. PNG/RGB bytes) for the scene."""
        raise NotImplementedError


class VideoRenderer(ABC):
    """Combines rendered scene frames and audio into a downloadable MP4."""

    @abstractmethod
    def render_video(
        self,
        job_id: str,
        scenes: List[SceneConfig],
        audio_artifacts: List[AudioArtifact],
        lip_sync_timelines: List[List[LipSyncFrame]],
        output_path: str,
        resolution: str = "1280x720",
        progress_callback: Optional[Callable[[RenderProgress], None]] = None,
    ) -> RenderResult:
        """Export final MP4 video locally."""
        raise NotImplementedError
