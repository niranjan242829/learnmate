"""Serve cached Pappu narration from a dedicated local CPU worker."""
import atexit
import hashlib
import json
import logging
import os
import subprocess
import tempfile
import threading
from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

router = APIRouter()
_lock = threading.Lock()
_worker = None
_backend = Path(__file__).resolve().parents[2]


@atexit.register
def stop_worker():
    global _worker
    if _worker:
        if _worker.poll() is None:
            _worker.terminate()
        _worker.wait()
        _worker = None


def render(text, path):
    global _worker
    if _worker is None or _worker.poll() is not None:
        python = _backend / ".pappu-runtime/venv/Scripts/python.exe"
        _worker = subprocess.Popen(
            [str(python), "-I", "-u", str(Path(__file__).with_name("pappu_worker.py"))],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
    _worker.stdin.write(json.dumps([text, str(path)]) + "\n")
    _worker.stdin.flush()
    reply = _worker.stdout.readline().strip()
    if reply != "ok":
        raise RuntimeError("Local voice worker failed: " + reply)


class Speech(BaseModel):
    text: str = Field(min_length=1, max_length=10000)


@router.post("/pappu/speech")
def speak(request: Speech):
    text = request.text.strip()
    cache = Path(os.environ.get("PAPPU_AUDIO_CACHE", _backend / "pappu_audio"))
    key = hashlib.sha256(("kokoro-v1:af_heart:0.94:en-us:" + text).encode()).hexdigest()
    destination = cache / (key + ".wav")
    with _lock:
        if not destination.is_file():
            try:
                cache.mkdir(parents=True, exist_ok=True)
                with tempfile.NamedTemporaryFile(dir=cache, delete=False) as out:
                    temp = Path(out.name)
                try:
                    render(text, temp)
                    temp.replace(destination)
                finally:
                    temp.unlink(missing_ok=True)
            except Exception as exc:
                stop_worker()
                logging.getLogger(__name__).exception("Local Pappu renderer unavailable")
                raise HTTPException(503, "Pappu narration is not ready on this laptop.") from exc
    return FileResponse(destination, media_type="audio/wav")
