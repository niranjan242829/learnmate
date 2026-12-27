import os
import subprocess
from typing import Callable, List, Optional
from .avatar_engine import DefaultAvatarEngine
from .interfaces import (
    AudioArtifact,
    AvatarState,
    LipSyncFrame,
    MouthShape,
    RenderProgress,
    RenderResult,
    SceneConfig,
    SceneRenderer,
    VideoRenderer,
)

VIDEO_CACHE_DIR = os.path.join(os.path.dirname(__file__), "cache", "video")


class FFmpegVideoRenderer(VideoRenderer):
    """
    Pipes 720p RGB frames from SceneRenderer into FFmpeg to create a downloadable MP4.
    Zero temporary PNG frame files on disk; runs smoothly on Intel i5 CPU.
    """

    def __init__(self, scene_renderer: SceneRenderer, fps: int = 24):
        self.scene_renderer = scene_renderer
        self.fps = fps
        self.avatar_engine = DefaultAvatarEngine()
        os.makedirs(VIDEO_CACHE_DIR, exist_ok=True)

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
        if os.path.exists(output_path) and os.path.getsize(output_path) > 1024:
            total_dur = sum(a.duration_seconds for a in audio_artifacts)
            return RenderResult(
                job_id=job_id,
                video_path=output_path,
                duration_seconds=round(total_dur, 2),
                resolution=resolution,
                cached=True,
            )

        import imageio_ffmpeg

        ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
        scene = scenes[0]
        audio = audio_artifacts[0]
        timeline = lip_sync_timelines[0] if lip_sync_timelines else []
        total_frames = max(self.fps, int(round(audio.duration_seconds * self.fps)))

        if progress_callback:
            progress_callback(
                RenderProgress(
                    job_id=job_id,
                    status="processing",
                    progress_pct=10,
                    current_step="Starting FFmpeg 720p pipeline",
                )
            )

        cmd = [
            ffmpeg_exe,
            "-y",
            "-f",
            "rawvideo",
            "-vcodec",
            "rawvideo",
            "-pix_fmt",
            "rgb24",
            "-s",
            resolution,
            "-r",
            str(self.fps),
            "-i",
            "-",
            "-i",
            audio.audio_path,
            "-c:v",
            "libx264",
            "-preset",
            "ultrafast",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-shortest",
            output_path,
        ]

        proc = subprocess.Popen(
            cmd,
            stdin=subprocess.PIPE,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.PIPE,
        )

        try:
            for f_idx in range(total_frames):
                ms = int((f_idx / self.fps) * 1000)
                mouth = self._lookup_mouth(timeline, ms)
                is_blink = (f_idx % (self.fps * 3)) in (0, 1, 2)
                state = AvatarState.BLINKING if is_blink else AvatarState.SPEAKING

                pose = self.avatar_engine.get_pose_for_state(
                    character_id=scene.avatar_id,
                    state=state,
                    mouth_shape=mouth,
                    frame_index=f_idx,
                )
                frame_bytes = self.scene_renderer.render_scene_frame(
                    scene=scene,
                    pose=pose,
                    frame_index=f_idx,
                    total_frames=total_frames,
                    resolution=resolution,
                )
                if proc.stdin:
                    proc.stdin.write(frame_bytes)

            if proc.stdin:
                proc.stdin.close()
            ret = proc.wait()
            if ret != 0:
                err = proc.stderr.read().decode("utf-8", errors="ignore") if proc.stderr else ""
                raise RuntimeError(f"FFmpeg failed (code {ret}): {err[:300]}")
        except Exception:
            proc.kill()
            raise

        if progress_callback:
            progress_callback(
                RenderProgress(
                    job_id=job_id,
                    status="completed",
                    progress_pct=100,
                    current_step="MP4 video ready",
                )
            )

        return RenderResult(
            job_id=job_id,
            video_path=output_path,
            duration_seconds=round(audio.duration_seconds, 2),
            resolution=resolution,
            cached=False,
        )

    @staticmethod
    def _lookup_mouth(timeline: List[LipSyncFrame], ms: int) -> MouthShape:
        shape = MouthShape.CLOSED
        for item in timeline:
            if item.timestamp_ms <= ms:
                shape = item.mouth_shape
            else:
                break
        return shape
