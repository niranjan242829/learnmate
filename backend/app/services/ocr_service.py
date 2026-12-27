import base64
import io
import logging
import re
from typing import Optional

logger = logging.getLogger(__name__)

_ocr_instance = None


def _get_ocr():
    global _ocr_instance
    if _ocr_instance is None:
        from rapidocr_onnxruntime import RapidOCR
        _ocr_instance = RapidOCR()
    return _ocr_instance


class OCRService:
    """Local, offline Image-to-Text (RapidOCR) and PDF text extraction service."""

    @classmethod
    def extract_text_from_page(
        cls,
        filename: str,
        mime_type: str,
        content_base64: Optional[str],
        notes: Optional[str] = None,
    ) -> str:
        parts = []
        if notes and notes.strip():
            parts.append(notes.strip())

        if content_base64:
            try:
                raw_b64 = content_base64.split(",")[-1]
                raw_bytes = base64.b64decode(raw_b64, validate=False)
                lower_name = filename.lower()

                if mime_type.startswith("text/") or lower_name.endswith((".txt", ".md")):
                    decoded = raw_bytes.decode("utf-8", errors="ignore").strip()
                    if decoded:
                        parts.append(decoded)

                elif mime_type == "application/pdf" or lower_name.endswith(".pdf"):
                    pdf_text = cls._extract_pdf_text(raw_bytes)
                    if pdf_text:
                        parts.append(pdf_text)

                elif mime_type.startswith("image/") or lower_name.endswith((".png", ".jpg", ".jpeg", ".webp", ".bmp")):
                    img_text = cls._extract_image_text(raw_bytes)
                    if img_text:
                        parts.append(img_text)
            except Exception as exc:
                logger.warning("Extraction failed for %s: %s", filename, exc)

        return "\n".join(parts)

    @classmethod
    def _extract_image_text(cls, raw_bytes: bytes) -> str:
        try:
            from PIL import Image
            import numpy as np

            img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
            img_np = np.array(img)
            ocr = _get_ocr()
            result, _ = ocr(img_np)
            if not result:
                return ""
            # result is list of [box, text, confidence]
            lines = [item[1].strip() for item in result if len(item) >= 2 and item[1].strip()]
            return "\n".join(lines)
        except Exception as exc:
            logger.warning("RapidOCR error: %s", exc)
            return ""

    @classmethod
    def _extract_pdf_text(cls, raw_bytes: bytes) -> str:
        try:
            from pypdf import PdfReader

            reader = PdfReader(io.BytesIO(raw_bytes))
            texts = []
            for page in reader.pages[:15]:
                t = page.extract_text() or ""
                if t.strip():
                    texts.append(t.strip())
            if texts:
                return "\n".join(texts)
        except Exception as exc:
            logger.warning("pypdf extraction fallback: %s", exc)

        return ""
