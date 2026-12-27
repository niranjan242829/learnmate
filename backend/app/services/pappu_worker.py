"""Private stdin/stdout worker launched by the local FastAPI process."""
import json
import sys
import wave
from pathlib import Path

import onnxruntime as ort
from kokoro_onnx import Kokoro

models = Path(__file__).resolve().parents[2] / ".pappu-runtime" / "models"
options = ort.SessionOptions()
options.intra_op_num_threads = 2
options.inter_op_num_threads = 1
options.add_session_config_entry("session.intra_op.allow_spinning", "0")
model = ort.InferenceSession(str(models / "kokoro-v1.0.onnx"), options, providers=["CPUExecutionProvider"])
engine = Kokoro.from_session(model, str(models / "voices-v1.0.bin"))

for line in sys.stdin:
    try:
        text, outfile = json.loads(line)
        samples, rate = engine.create(text, voice="af_heart", speed=0.94, lang="en-us")
        if not len(samples):
            raise ValueError("No speech samples")
        with wave.open(outfile, "wb") as wav:
            wav.setparams((1, 2, rate, 0, "NONE", "not compressed"))
            wav.writeframes((samples.clip(-1, 1) * 32767).astype("<i2").tobytes())
        print("ok", flush=True)
    except Exception as exc:
        print(type(exc).__name__, flush=True)
