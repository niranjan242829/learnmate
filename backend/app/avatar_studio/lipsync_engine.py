import wave
from typing import List
import numpy as np
from .interfaces import LipSyncEngine, LipSyncFrame, MouthShape


class AmplitudeLipSyncEngine(LipSyncEngine):
    """
    V1 Lip-Sync Engine: analyzes WAV audio amplitude per frame (default 24 fps)
    and maps volume levels to MouthShape states (closed, slightly_open, open, wide).
    """

    def analyze_audio(self, audio_path: str, fps: int = 24) -> List[LipSyncFrame]:
        with wave.open(audio_path, "rb") as wf:
            n_channels = wf.getnchannels()
            sampwidth = wf.getsampwidth()
            sr = wf.getframerate() or 22050
            raw = wf.readframes(wf.getnframes())

        if not raw or sampwidth != 2:
            return [LipSyncFrame(timestamp_ms=0, mouth_shape=MouthShape.CLOSED, amplitude=0.0)]

        samples = np.frombuffer(raw, dtype=np.int16).astype(np.float32)
        if n_channels > 1:
            samples = samples.reshape(-1, n_channels).mean(axis=1)

        samples = np.abs(samples) / 32768.0
        peak = float(np.max(samples)) if len(samples) else 0.0
        norm = peak if peak > 0.01 else 1.0

        samples_per_frame = max(1, int(sr / fps))
        timeline: List[LipSyncFrame] = []

        for idx, start in enumerate(range(0, len(samples), samples_per_frame)):
            chunk = samples[start : start + samples_per_frame]
            rms = float(np.sqrt(np.mean(chunk ** 2))) / norm
            amp = min(1.0, round(rms, 3))

            if amp < 0.08:
                shape = MouthShape.CLOSED
            elif amp < 0.25:
                shape = MouthShape.SLIGHTLY_OPEN
            elif amp < 0.55:
                shape = MouthShape.OPEN
            else:
                shape = MouthShape.WIDE

            timeline.append(
                LipSyncFrame(
                    timestamp_ms=int((idx / fps) * 1000),
                    mouth_shape=shape,
                    amplitude=amp,
                )
            )

        return timeline
