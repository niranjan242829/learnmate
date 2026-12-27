import base64
import hashlib
import os
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import SavedAvatar
from .interfaces import LipSyncFrame, SceneConfig
from .tts_provider import NeuralEdgeTTSProvider, CACHE_DIR
from .lipsync_engine import AmplitudeLipSyncEngine
from .scene_renderer import PillowSceneRenderer
from .video_renderer import FFmpegVideoRenderer, VIDEO_CACHE_DIR

router = APIRouter(prefix="/avatar-studio", tags=["Avatar Studio"])

AVATAR_ASSETS_DIR = os.path.join(os.path.dirname(__file__), "cache", "avatars")
os.makedirs(AVATAR_ASSETS_DIR, exist_ok=True)

_tts = NeuralEdgeTTSProvider()
_lipsync = AmplitudeLipSyncEngine()


class SpeakRequest(BaseModel):
    text: str
    voice_id: str = "maya_natural"
    speed: float = 0.95
    character_id: str = "maya"


class SpeakResponse(BaseModel):
    audio_url: str
    duration_seconds: float
    provider: str
    cached: bool
    frames: List[LipSyncFrame]


class RenderVideoRequest(BaseModel):
    title: str = "LearnMate AI Lesson"
    text: str
    notes: str = ""
    voice_id: str = "maya_natural"
    speed: float = 0.95
    character_id: str = "maya"
    photo_base64: Optional[str] = None
    mouth_x: float = 50.0
    mouth_y: float = 58.0


class RenderVideoResponse(BaseModel):
    video_url: str
    download_url: str
    audio_url: str
    duration_seconds: float
    resolution: str
    provider: str
    cached: bool


class SaveAvatarRequest(BaseModel):
    name: str
    photo_base64: Optional[str] = None
    motion_video_base64: Optional[str] = None
    voice_audio_base64: Optional[str] = None
    voice_id: str = "maya_natural"
    mouth_x: float = 50.0
    mouth_y: float = 58.0


class SavedAvatarResponse(BaseModel):
    id: int
    name: str
    photo_url: Optional[str] = None
    motion_video_url: Optional[str] = None
    voice_audio_url: Optional[str] = None
    voice_id: str
    mouth_x: float
    mouth_y: float


def _save_base64_asset(data_url: Optional[str], default_ext: str) -> Optional[str]:
    if not data_url:
        return None
    ext = default_ext
    if data_url.startswith("data:") and ";" in data_url:
        mime = data_url.split(";")[0].split(":")[-1].lower()
        if "png" in mime:
            ext = "png"
        elif "jpeg" in mime or "jpg" in mime:
            ext = "jpg"
        elif "mp4" in mime:
            ext = "mp4"
        elif "webm" in mime:
            ext = "webm"
        elif "wav" in mime:
            ext = "wav"
        elif "mpeg" in mime or "mp3" in mime:
            ext = "mp3"
    raw_b64 = data_url.split(",")[-1]
    raw_bytes = base64.b64decode(raw_b64, validate=False)
    filename = f"{uuid.uuid4().hex[:12]}.{ext}"
    with open(os.path.join(AVATAR_ASSETS_DIR, filename), "wb") as f:
        f.write(raw_bytes)
    return filename


def _to_saved_avatar_response(row: SavedAvatar) -> SavedAvatarResponse:
    return SavedAvatarResponse(
        id=row.id,
        name=row.name,
        photo_url=f"/api/avatar-studio/assets/{row.photo_filename}" if row.photo_filename else None,
        motion_video_url=f"/api/avatar-studio/assets/{row.motion_video_filename}" if row.motion_video_filename else None,
        voice_audio_url=f"/api/avatar-studio/assets/{row.voice_audio_filename}" if row.voice_audio_filename else None,
        voice_id=row.voice_id,
        mouth_x=row.mouth_x,
        mouth_y=row.mouth_y,
    )


@router.get("/avatars", response_model=List[SavedAvatarResponse])
def list_saved_avatars(db: Session = Depends(get_db)):
    rows = db.query(SavedAvatar).order_by(SavedAvatar.created_at.desc()).all()
    return [_to_saved_avatar_response(r) for r in rows]


@router.post("/avatars", response_model=SavedAvatarResponse)
def save_avatar(req: SaveAvatarRequest, db: Session = Depends(get_db)):
    photo_fn = _save_base64_asset(req.photo_base64, "png")
    motion_fn = _save_base64_asset(req.motion_video_base64, "webm")
    voice_fn = _save_base64_asset(req.voice_audio_base64, "webm")

    row = SavedAvatar(
        name=req.name.strip() or "My Personal Avatar",
        photo_filename=photo_fn,
        motion_video_filename=motion_fn,
        voice_audio_filename=voice_fn,
        voice_id=req.voice_id,
        mouth_x=req.mouth_x,
        mouth_y=req.mouth_y,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _to_saved_avatar_response(row)


@router.delete("/avatars/{avatar_id}")
def delete_saved_avatar(avatar_id: int, db: Session = Depends(get_db)):
    row = db.query(SavedAvatar).filter(SavedAvatar.id == avatar_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Avatar not found")
    for fn in (row.photo_filename, row.motion_video_filename, row.voice_audio_filename):
        if fn:
            p = os.path.join(AVATAR_ASSETS_DIR, fn)
            if os.path.exists(p):
                os.remove(p)
    db.delete(row)
    db.commit()
    return {"deleted": avatar_id}


@router.get("/assets/{filename}")
def get_avatar_asset(filename: str):
    safe_name = os.path.basename(filename)
    path = os.path.join(AVATAR_ASSETS_DIR, safe_name)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Asset not found")
    return FileResponse(path)


@router.get("/voices")
def list_voices():
    return {"voices": _tts.list_voices(), "tts_available": _tts.is_available()}


@router.post("/speak", response_model=SpeakResponse)
async def synthesize_and_lipsync(req: SpeakRequest):
    artifact = await _tts.synthesize(
        text=req.text,
        voice_id=req.voice_id,
        speed=req.speed,
    )
    frames = _lipsync.analyze_audio(artifact.audio_path, fps=24)
    filename = os.path.basename(artifact.audio_path)
    return SpeakResponse(
        audio_url=f"/api/avatar-studio/audio/{filename}",
        duration_seconds=artifact.duration_seconds,
        provider=artifact.provider_name,
        cached=artifact.cached,
        frames=frames,
    )


@router.post("/render-video", response_model=RenderVideoResponse)
async def render_avatar_video(req: RenderVideoRequest):
    artifact = await _tts.synthesize(
        text=req.text,
        voice_id=req.voice_id,
        speed=req.speed,
    )
    frames = _lipsync.analyze_audio(artifact.audio_path, fps=24)

    photo_sig = hashlib.sha256((req.photo_base64 or "").encode("utf-8")).hexdigest()[:8]
    vid_key = hashlib.sha256(
        f"{req.title}|{req.text}|{req.notes}|{req.voice_id}|{req.speed}|{req.character_id}|{photo_sig}|{req.mouth_x}|{req.mouth_y}".encode("utf-8")
    ).hexdigest()[:16]

    os.makedirs(VIDEO_CACHE_DIR, exist_ok=True)
    mp4_name = f"avatar_{vid_key}.mp4"
    mp4_path = os.path.join(VIDEO_CACHE_DIR, mp4_name)

    scene = SceneConfig(
        scene_id=vid_key,
        title=req.title or "LearnMate AI",
        narration_text=req.text,
        blackboard_notes=req.notes or req.text,
        avatar_id=req.character_id,
        duration_seconds=artifact.duration_seconds,
    )

    scene_renderer = PillowSceneRenderer(
        photo_base64=req.photo_base64,
        mouth_x_pct=req.mouth_x,
        mouth_y_pct=req.mouth_y,
    )
    video_renderer = FFmpegVideoRenderer(scene_renderer=scene_renderer, fps=24)
    result = video_renderer.render_video(
        job_id=vid_key,
        scenes=[scene],
        audio_artifacts=[artifact],
        lip_sync_timelines=[frames],
        output_path=mp4_path,
        resolution="1280x720",
    )

    audio_name = os.path.basename(artifact.audio_path)
    return RenderVideoResponse(
        video_url=f"/api/avatar-studio/video/{mp4_name}",
        download_url=f"/api/avatar-studio/video/{mp4_name}?download=true",
        audio_url=f"/api/avatar-studio/audio/{audio_name}",
        duration_seconds=result.duration_seconds,
        resolution=result.resolution,
        provider=artifact.provider_name,
        cached=result.cached,
    )


@router.get("/audio/{filename}")
def get_audio_file(filename: str):
    safe_name = os.path.basename(filename)
    path = os.path.join(CACHE_DIR, safe_name)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Audio file not found")
    return FileResponse(path, media_type="audio/wav", filename=safe_name)


@router.get("/video/{filename}")
def get_video_file(filename: str, download: bool = Query(default=False)):
    safe_name = os.path.basename(filename)
    path = os.path.join(VIDEO_CACHE_DIR, safe_name)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Video file not found")
    if download:
        return FileResponse(path, media_type="video/mp4", filename=safe_name)
    return FileResponse(path, media_type="video/mp4")
