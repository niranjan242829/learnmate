import base64
import io
import math
import textwrap
from typing import Optional, Tuple
from PIL import Image, ImageDraw, ImageFont
from .interfaces import AvatarPose, MouthShape, SceneConfig, SceneRenderer


def _load_font(size: int, bold: bool = False):
    candidates = (
        ["C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/arialbd.ttf"]
        if bold
        else ["C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf"]
    )
    for path in candidates:
        try:
            return ImageFont.truetype(path, size)
        except Exception:
            continue
    return ImageFont.load_default()


class PillowSceneRenderer(SceneRenderer):
    """
    Lightweight 720p (1280x720) 2D scene compositor using Pillow.
    Renders either an uploaded personal photo avatar or Teacher Maya/Arjun
    alongside a clean educational blackboard.
    """

    def __init__(
        self,
        photo_base64: Optional[str] = None,
        mouth_x_pct: float = 50.0,
        mouth_y_pct: float = 58.0,
    ):
        self.photo_img: Optional[Image.Image] = None
        self.mouth_x_pct = mouth_x_pct
        self.mouth_y_pct = mouth_y_pct
        self._font_title = _load_font(34, bold=True)
        self._font_body = _load_font(24, bold=False)
        self._font_small = _load_font(18, bold=True)

        if photo_base64:
            try:
                raw = base64.b64decode(photo_base64.split(",")[-1])
                img = Image.open(io.BytesIO(raw)).convert("RGB")
                self.photo_img = self._fit_portrait(img, (420, 560))
            except Exception:
                self.photo_img = None

    @staticmethod
    def _fit_portrait(img: Image.Image, target_size: Tuple[int, int]) -> Image.Image:
        tw, th = target_size
        iw, ih = img.size
        scale = max(tw / iw, th / ih)
        nw, nh = int(iw * scale), int(ih * scale)
        resized = img.resize((nw, nh), Image.Resampling.LANCZOS)
        left = (nw - tw) // 2
        top = (nh - th) // 2
        return resized.crop((left, top, left + tw, top + th))

    def render_scene_frame(
        self,
        scene: SceneConfig,
        pose: AvatarPose,
        frame_index: int,
        total_frames: int,
        resolution: str = "1280x720",
    ) -> bytes:
        w, h = 1280, 720
        canvas = Image.new("RGB", (w, h), (241, 245, 249))
        draw = ImageDraw.Draw(canvas)

        # Studio header bar
        draw.rectangle([0, 0, w, 64], fill=(15, 23, 42))
        draw.text((36, 16), f"LearnMate AI  •  {scene.title}", fill=(255, 255, 255), font=self._font_small)

        # Left Presenter Card (x: 40..480, y: 92..676)
        card_x, card_y, card_w, card_h = 40, 92, 440, 584
        draw.rounded_rectangle(
            [card_x, card_y, card_x + card_w, card_y + card_h],
            radius=28,
            fill=(224, 242, 254),
            outline=(203, 213, 225),
            width=3,
        )

        if self.photo_img is not None:
            # Paste photo with subtle breathing offset
            px = card_x + 10
            py = card_y + 12 + int(pose.breathing_offset_px)
            canvas.paste(self.photo_img, (px, py))

            # Animated mouth overlay aligned to user's mouth_x/y
            mx = px + int(420 * (self.mouth_x_pct / 100.0))
            my = py + int(560 * (self.mouth_y_pct / 100.0))
            open_h = {
                MouthShape.CLOSED: 0,
                MouthShape.SLIGHTLY_OPEN: 6,
                MouthShape.OPEN: 12,
                MouthShape.WIDE: 18,
                MouthShape.SMILE: 0,
            }.get(pose.mouth_shape, 0)
            if open_h > 0:
                draw.ellipse(
                    [mx - 18, my - open_h // 2, mx + 18, my + open_h // 2],
                    fill=(110, 20, 38),
                    outline=(244, 160, 175),
                    width=2,
                )
        else:
            self._draw_layered_teacher(draw, card_x + card_w // 2, card_y + 290, pose)

        # Right Blackboard / Teaching Card (x: 515..1240, y: 92..676)
        bx, by, bw, bh = 515, 92, 725, 584
        draw.rounded_rectangle(
            [bx, by, bx + bw, by + bh],
            radius=28,
            fill=(19, 44, 33),
            outline=(120, 53, 15),
            width=10,
        )

        draw.text((bx + 36, by + 32), scene.title, fill=(253, 230, 138), font=self._font_title)
        draw.line([bx + 36, by + 84, bx + bw - 36, by + 84], fill=(52, 211, 153), width=2)

        # Render blackboard bullet notes
        y_cursor = by + 108
        for raw_line in (scene.blackboard_notes or scene.narration_text).splitlines():
            clean = raw_line.strip()
            if not clean:
                continue
            for wrapped in textwrap.wrap(clean, width=44):
                if y_cursor > by + bh - 120:
                    break
                draw.text((bx + 38, y_cursor), wrapped, fill=(236, 253, 245), font=self._font_body)
                y_cursor += 36
            y_cursor += 8

        # Spoken caption strip at bottom of blackboard
        caption = textwrap.shorten(scene.narration_text, width=110, placeholder="...")
        draw.rounded_rectangle(
            [bx + 28, by + bh - 92, bx + bw - 28, by + bh - 24],
            radius=16,
            fill=(6, 78, 59),
        )
        cap_lines = textwrap.wrap(f'"{caption}"', width=56)[:2]
        for idx, cl in enumerate(cap_lines):
            draw.text((bx + 44, by + bh - 82 + idx * 26), cl, fill=(255, 255, 255), font=self._font_small)

        return canvas.tobytes()

    @staticmethod
    def _draw_layered_teacher(draw: ImageDraw.ImageDraw, cx: int, cy: int, pose: AvatarPose):
        is_maya = pose.character_id == "maya"
        skin = (253, 224, 182) if is_maya else (246, 204, 160)
        hair = (63, 36, 20) if is_maya else (30, 41, 59)
        coat = (13, 148, 136) if is_maya else (37, 99, 235)
        y_off = int(pose.breathing_offset_px)

        # Back hair (Maya)
        if is_maya:
            draw.ellipse([cx - 88, cy - 160 + y_off, cx + 88, cy + 10 + y_off], fill=hair)

        # Coat / Shoulders
        draw.rounded_rectangle([cx - 95, cy + 40 + y_off, cx + 95, cy + 230 + y_off], radius=45, fill=coat)
        draw.polygon([(cx, cy + 40 + y_off), (cx - 28, cy + 120 + y_off), (cx + 28, cy + 120 + y_off)], fill=(254, 243, 199))

        # Head
        draw.ellipse([cx - 68, cy - 135 + y_off, cx + 68, cy + 15 + y_off], fill=skin)
        # Front hair
        draw.chord([cx - 70, cy - 142 + y_off, cx + 70, cy - 45 + y_off], start=180, end=360, fill=hair)

        # Eyes (blink vs open)
        if pose.eyes_closed:
            draw.line([cx - 38, cy - 62 + y_off, cx - 16, cy - 62 + y_off], fill=(30, 41, 59), width=4)
            draw.line([cx + 16, cy - 62 + y_off, cx + 38, cy - 62 + y_off], fill=(30, 41, 59), width=4)
        else:
            draw.ellipse([cx - 34, cy - 70 + y_off, cx - 18, cy - 54 + y_off], fill=(30, 41, 59))
            draw.ellipse([cx + 18, cy - 70 + y_off, cx + 34, cy - 54 + y_off], fill=(30, 41, 59))

        # Glasses for Maya
        if is_maya:
            draw.rounded_rectangle([cx - 46, cy - 78 + y_off, cx - 8, cy - 46 + y_off], radius=8, outline=(225, 29, 72), width=4)
            draw.rounded_rectangle([cx + 8, cy - 78 + y_off, cx + 46, cy - 46 + y_off], radius=8, outline=(225, 29, 72), width=4)
            draw.line([cx - 8, cy - 62 + y_off, cx + 8, cy - 62 + y_off], fill=(225, 29, 72), width=4)

        # Mouth
        my = cy - 22 + y_off
        if pose.mouth_shape == MouthShape.WIDE:
            draw.ellipse([cx - 20, my - 12, cx + 20, my + 14], fill=(136, 19, 55))
        elif pose.mouth_shape == MouthShape.OPEN:
            draw.ellipse([cx - 16, my - 9, cx + 16, my + 10], fill=(136, 19, 55))
        elif pose.mouth_shape == MouthShape.SLIGHTLY_OPEN:
            draw.ellipse([cx - 12, my - 5, cx + 12, my + 5], fill=(159, 18, 57))
        elif pose.mouth_shape == MouthShape.SMILE:
            draw.arc([cx - 20, my - 12, cx + 20, my + 10], start=15, end=165, fill=(159, 18, 57), width=4)
        else:
            draw.line([cx - 16, my, cx + 16, my], fill=(159, 18, 57), width=4)

        # Pointing arm indicator when speaking/pointing
        if pose.state.value in ("pointing", "speaking", "explaining"):
            wave_y = int(math.sin(pose.breathing_offset_px) * 6)
            draw.line([cx + 85, cy + 95 + y_off, cx + 145, cy + 40 + wave_y], fill=coat, width=18)
            draw.ellipse([cx + 135, cy + 28 + wave_y, cx + 157, cy + 50 + wave_y], fill=skin)
