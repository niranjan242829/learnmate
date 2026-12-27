# 13 - Avatar Studio Architecture (Phase 2)

## Purpose
**LearnMate AI — Avatar Studio** is a modular, local-first educational video generator designed to run on a standard Windows laptop (Intel 11th-gen i5, 16 GB RAM) with **zero paid APIs** (no HeyGen, D-ID, or Synthesia).

## Modular Backend Interfaces (`backend/app/avatar_studio/interfaces.py`)
Each part of the pipeline is separated behind a clean Python interface so any engine can be swapped without breaking the rest of the app:

1. **`AvatarEngine`** (`avatar_engine.py` → `DefaultAvatarEngine`):
   - Manages teacher characters (`maya`, `arjun`) and converts animation states (`idle`, `blinking`, `speaking`, `listening`, `explaining`, `pointing`, `celebration`) into deterministic `AvatarPose` objects.
   - **Independent of TTS**: Does not depend on any voice library.
2. **`TTSProvider`** *(implementation in Phase 4)*:
   - Generates local `.wav` speech files from teacher scripts with configurable voice and speed, plus caching.
3. **`LipSyncEngine`** *(implementation in Phase 5)*:
   - Reads `.wav` audio amplitude (V1) and produces timed `LipSyncFrame` mouth shapes (`closed`, `slightly_open`, `open`, `wide`, `smile`).
4. **`SceneRenderer`** *(implementation in Phase 6–7)*:
   - Combines the teacher's `AvatarPose`, classroom background, blackboard notes, and animated diagrams into 720p frames.
5. **`VideoRenderer`** *(implementation in Phase 8)*:
   - Uses FFmpeg to stitch scene frames and audio into a downloadable `.mp4` video with progress updates.

## Original Layered Avatar (`frontend/src/components/AvatarStudio/LayeredTeacherAvatar.tsx`)
Built from scratch using lightweight SVG layers (`layer-back-hair`, `layer-body`, `layer-arms`, `layer-head`, `layer-eyes`, `layer-glasses`, `layer-mouth`, `layer-effects`) so expressions and gestures are strictly state-based and smooth on CPU.
