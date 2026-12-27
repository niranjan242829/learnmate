import hashlib
import logging
import os
import subprocess
import wave
from typing import Dict, List
from .interfaces import AudioArtifact, TTSProvider

logger = logging.getLogger(__name__)

CACHE_DIR = os.path.join(os.path.dirname(__file__), "cache", "audio")


class LocalSapiTTSProvider(TTSProvider):
    """Offline fallback TTS using Windows SAPI5 via pyttsx3."""

    def __init__(self, cache_dir: str = CACHE_DIR):
        self.cache_dir = cache_dir
        os.makedirs(self.cache_dir, exist_ok=True)

    def is_available(self) -> bool:
        try:
            import pyttsx3  # noqa: F401
            return True
        except ImportError:
            return False

    def list_voices(self) -> List[Dict[str, str]]:
        return [
            {
                "id": "female_clear",
                "name": "Maya — Offline Windows Voice",
                "gender": "female",
                "license": "OS Built-in (Windows SAPI5)",
            },
            {
                "id": "male_clear",
                "name": "Arjun — Offline Windows Voice",
                "gender": "male",
                "license": "OS Built-in (Windows SAPI5)",
            },
        ]

    async def synthesize(
        self,
        text: str,
        voice_id: str = "female_clear",
        speed: float = 1.0,
        output_path: str = "",
    ) -> AudioArtifact:
        clean_text = text.strip() or "Hello explorer! Let's learn together."
        key = hashlib.sha256(f"sapi|{clean_text}|{voice_id}|{speed}".encode("utf-8")).hexdigest()[:16]
        target_path = output_path or os.path.join(self.cache_dir, f"tts_{key}.wav")

        if os.path.exists(target_path) and os.path.getsize(target_path) > 44:
            duration, sr = _read_wav_meta(target_path)
            return AudioArtifact(
                audio_path=target_path,
                duration_seconds=duration,
                sample_rate=sr,
                provider_name="local_sapi",
                voice_id=voice_id,
                cached=True,
            )

        if self.is_available():
            import pyttsx3

            engine = pyttsx3.init()
            rate = int(165 * max(0.6, min(1.4, speed)))
            engine.setProperty("rate", rate)

            sapi_voices = engine.getProperty("voices") or []
            if "female" in voice_id or "maya" in voice_id:
                for v in sapi_voices:
                    if "zira" in v.name.lower() or "female" in v.name.lower():
                        engine.setProperty("voice", v.id)
                        break
            else:
                for v in sapi_voices:
                    if "david" in v.name.lower() or "male" in v.name.lower():
                        engine.setProperty("voice", v.id)
                        break

            engine.save_to_file(clean_text, target_path)
            engine.runAndWait()
            engine.stop()

        if not os.path.exists(target_path) or os.path.getsize(target_path) <= 44:
            _write_silent_wav(target_path, duration_sec=max(2.0, len(clean_text.split()) * 0.45))

        duration, sr = _read_wav_meta(target_path)
        return AudioArtifact(
            audio_path=target_path,
            duration_seconds=duration,
            sample_rate=sr,
            provider_name="local_sapi",
            voice_id=voice_id,
            cached=False,
        )


class NeuralEdgeTTSProvider(TTSProvider):
    """
    Natural human-like neural voice provider via edge-tts,
    with automatic fallback to LocalSapiTTSProvider when offline.
    """

    VOICE_MAP: Dict[str, Dict[str, str]] = {
        "maya_natural": {
            "edge_voice": "en-US-JennyNeural",
            "name": "Maya — Natural Warm Teacher (US English)",
            "gender": "female",
            "license": "Microsoft Edge Neural TTS (Free Tier)",
        },
        "maya_indian": {
            "edge_voice": "en-IN-NeerjaNeural",
            "name": "Maya — Natural Clear Teacher (Indian English)",
            "gender": "female",
            "license": "Microsoft Edge Neural TTS (Free Tier)",
        },
        "arjun_natural": {
            "edge_voice": "en-US-GuyNeural",
            "name": "Arjun — Friendly Mentor (US English)",
            "gender": "male",
            "license": "Microsoft Edge Neural TTS (Free Tier)",
        },
        "arjun_indian": {
            "edge_voice": "en-IN-PrabhatNeural",
            "name": "Arjun — Friendly Mentor (Indian English)",
            "gender": "male",
            "license": "Microsoft Edge Neural TTS (Free Tier)",
        },
    }

    def __init__(self, cache_dir: str = CACHE_DIR):
        self.cache_dir = cache_dir
        os.makedirs(self.cache_dir, exist_ok=True)
        self._fallback = LocalSapiTTSProvider(cache_dir=cache_dir)

    def is_available(self) -> bool:
        try:
            import edge_tts  # noqa: F401
            return True
        except ImportError:
            return self._fallback.is_available()

    def list_voices(self) -> List[Dict[str, str]]:
        items = [
            {
                "id": vid,
                "name": meta["name"],
                "gender": meta["gender"],
                "license": meta["license"],
            }
            for vid, meta in self.VOICE_MAP.items()
        ]
        return items + self._fallback.list_voices()

    async def synthesize(
        self,
        text: str,
        voice_id: str = "maya_natural",
        speed: float = 0.95,
        output_path: str = "",
    ) -> AudioArtifact:
        clean_text = text.strip() or "Hello explorer! Let's learn together."
        # Map legacy IDs cleanly
        if voice_id == "female_clear":
            voice_id = "maya_natural"
        elif voice_id == "male_clear":
            voice_id = "arjun_natural"

        if voice_id not in self.VOICE_MAP:
            return await self._fallback.synthesize(clean_text, voice_id, speed, output_path)

        key = hashlib.sha256(f"edge|{clean_text}|{voice_id}|{speed}".encode("utf-8")).hexdigest()[:16]
        target_wav = output_path or os.path.join(self.cache_dir, f"tts_{key}.wav")

        if os.path.exists(target_wav) and os.path.getsize(target_wav) > 44:
            duration, sr = _read_wav_meta(target_wav)
            return AudioArtifact(
                audio_path=target_wav,
                duration_seconds=duration,
                sample_rate=sr,
                provider_name="edge_neural",
                voice_id=voice_id,
                cached=True,
            )

        try:
            import edge_tts
            import imageio_ffmpeg

            edge_voice = self.VOICE_MAP[voice_id]["edge_voice"]
            pct = int((max(0.6, min(1.4, speed)) - 1.0) * 100)
            rate_str = f"{pct:+d}%"

            temp_mp3 = os.path.join(self.cache_dir, f"tts_{key}.mp3")
            communicate = edge_tts.Communicate(clean_text, edge_voice, rate=rate_str)
            await communicate.save(temp_mp3)

            ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
            subprocess.run(
                [
                    ffmpeg_exe,
                    "-y",
                    "-i",
                    temp_mp3,
                    "-ac",
                    "1",
                    "-ar",
                    "22050",
                    target_wav,
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                check=True,
            )
            if os.path.exists(temp_mp3):
                os.remove(temp_mp3)

            duration, sr = _read_wav_meta(target_wav)
            return AudioArtifact(
                audio_path=target_wav,
                duration_seconds=duration,
                sample_rate=sr,
                provider_name="edge_neural",
                voice_id=voice_id,
                cached=False,
            )
        except Exception as exc:
            logger.warning("edge-tts failed (%s), falling back to LocalSapiTTSProvider", exc)
            return await self._fallback.synthesize(clean_text, voice_id, speed, output_path)


def _read_wav_meta(path: str):
    with wave.open(path, "rb") as wf:
        frames = wf.getnframes()
        sr = wf.getframerate() or 22050
        return round(frames / float(sr), 3), sr


def _write_silent_wav(path: str, duration_sec: float = 2.0, sr: int = 22050):
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(b"\x00\x00" * int(sr * duration_sec))
