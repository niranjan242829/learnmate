# 11 - Open-Source License Register

All software dependencies, fonts, voice engines, and assets used in LearnMate AI must be tracked and verified before commercial use.

## Core Application Dependencies

| Component / Library | Type | License | Commercial Use | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **FastAPI** | Backend Framework | MIT | Permitted | REST API backend |
| **Uvicorn** | ASGI Server | BSD 3-Clause | Permitted | Python server execution |
| **SQLAlchemy** | Database ORM | MIT | Permitted | SQLite database operations |
| **Pydantic** | Data Validation | MIT | Permitted | Schema validation |
| **React** | Frontend Library | MIT | Permitted | User interface |
| **TypeScript** | Language Tooling | Apache 2.0 | Permitted | Static typing |
| **Tailwind CSS** | CSS Framework | MIT | Permitted | Utility-first styling |
| **Lucide Icons** | Iconography | ISC / MIT | Permitted | Child & parent UI icons |
| **Ollama** | Local LLM Runner | MIT | Permitted | Local inference engine |
| **Nunito** | Web Font | SIL OFL 1.1 | Permitted | Clean, child-friendly typography |

## Avatar Studio Dependencies (Planned / Evaluated — Not Bundled Yet)

> [!IMPORTANT]
> **Piper Engine vs. Piper Voice Models:** The Piper software engine and individual `.onnx` voice models are licensed **separately**. Never assume a Piper voice model is MIT or CC0 without inspecting its specific `MODEL_CARD` and underlying training dataset license.

| Component / Tool | Type | Actual License | Commercial-Use Notes & Restrictions | Status in Phase 2 |
| :--- | :--- | :--- | :--- | :--- |
| **Original Teacher Maya / Arjun SVGs** | Custom Visual Assets | Original Work (LearnMate AI) | 100% original; no Disney/Pixar or third-party assets | Created (Phase 2) |
| **Piper TTS Engine (`OHF-Voice/piper1-gpl`)** | Local TTS Engine | **GPL-3.0-or-later** (uses `espeak-ng`, GPL-3.0) | Copyleft: running as an external CLI/subprocess avoids linking GPL code directly into FastAPI; review GPL obligations before distribution | Evaluated (Not installed yet) |
| **Piper Voice Models (`.onnx`)** | TTS Voice Checkpoints | **Varies per `MODEL_CARD`** (Public Domain, MIT, CC BY, or **CC BY-NC-SA** / research-only) | Must inspect each voice's `MODEL_CARD` individually; reject any `-NC` (Non-Commercial) or research-only voices before bundling | Not bundled yet |
| **pyttsx3** *(optional fallback)* | Local OS TTS Wrapper | MPL-2.0 | Uses built-in Windows SAPI voices; commercial rights depend on OS voice terms | Evaluated (Not installed yet) |
| **NumPy** | Audio Amplitude Math | BSD 3-Clause | Permitted | Planned (Phase 5) |
| **Pillow (PIL)** | 2D Frame Rendering | HPND (MIT-CMU style) | Permitted | Planned (Phase 6–7) |
| **FFmpeg** | Video/Audio Composition | **LGPL v2.1+** (or **GPL v2+** if built with `--enable-gpl` codecs like `libx264`) | Verify build configuration; prefer LGPL build or external CLI invocation and keep attribution | Planned (Phase 8 — Not installed yet) |
