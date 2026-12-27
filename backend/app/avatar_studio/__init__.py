"""
LearnMate AI — Avatar Studio Module
Modular, local-first avatar animation and video generation architecture.
"""

from .interfaces import (
    AvatarState,
    MouthShape,
    GestureType,
    AvatarPose,
    AudioArtifact,
    LipSyncFrame,
    SceneConfig,
    RenderProgress,
    RenderResult,
    AvatarEngine,
    TTSProvider,
    LipSyncEngine,
    SceneRenderer,
    VideoRenderer,
)
from .avatar_engine import DefaultAvatarEngine

__all__ = [
    "AvatarState",
    "MouthShape",
    "GestureType",
    "AvatarPose",
    "AudioArtifact",
    "LipSyncFrame",
    "SceneConfig",
    "RenderProgress",
    "RenderResult",
    "AvatarEngine",
    "TTSProvider",
    "LipSyncEngine",
    "SceneRenderer",
    "VideoRenderer",
    "DefaultAvatarEngine",
]
