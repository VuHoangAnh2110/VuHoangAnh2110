"""Generate hybrid Cyberpunk HUD portrait data (holographic ASCII schematic +
feathered studio-composited HD portrait JPEG) for whoami.sh animated SVG cards.

Usage:
    python scripts/build-portrait-hybrid.py <path-to-image> [output-json]
"""

import base64
import io
import json
import math
import sys
from collections import deque
from pathlib import Path
from PIL import Image, ImageChops, ImageEnhance, ImageFilter


def clamp(v: float, lo: int = 0, hi: int = 255) -> int:
    return max(lo, min(hi, int(round(v))))


def segment_main_subject(img: Image.Image) -> list[list[bool]]:
    """Segment the main portrait subject via border BFS + largest connected component."""
    w, h = img.size
    px = img.load()

    samples = [px[4, 4], px[w - 5, 4], px[4, h // 3], px[w - 5, h // 3]]
    bg_r = sum(s[0] for s in samples) / len(samples)
    bg_g = sum(s[1] for s in samples) / len(samples)
    bg_b = sum(s[2] for s in samples) / len(samples)

    is_bg = [[False] * w for _ in range(h)]
    q: deque[tuple[int, int]] = deque()

    def matches_backdrop(r: int, g: int, b: int) -> bool:
        chroma = max(r, g, b) - min(r, g, b)
        luma = 0.299 * r + 0.587 * g + 0.114 * b
        dist = math.sqrt((r - bg_r) ** 2 + (g - bg_g) ** 2 + (b - bg_b) ** 2)
        return chroma < 25 and luma > 138 and dist < 56

    for x in range(w):
        if matches_backdrop(*px[x, 0]):
            is_bg[0][x] = True
            q.append((x, 0))
    for y in range(h):
        if matches_backdrop(*px[0, y]) and not is_bg[y][0]:
            is_bg[y][0] = True
            q.append((0, y))
        if matches_backdrop(*px[w - 1, y]) and not is_bg[y][w - 1]:
            is_bg[y][w - 1] = True
            q.append((w - 1, y))

    while q:
        x, y = q.popleft()
        pr, pg, pb = px[x, y]
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h and not is_bg[ny][nx]:
                nr, ng, nb = px[nx, ny]
                step_dist = abs(nr - pr) + abs(ng - pg) + abs(nb - pb)
                if step_dist < 44 and matches_backdrop(nr, ng, nb):
                    is_bg[ny][nx] = True
                    q.append((nx, ny))

    visited = [[False] * w for _ in range(h)]
    best_comp: list[tuple[int, int]] = []
    for y in range(h):
        for x in range(w):
            if not is_bg[y][x] and not visited[y][x]:
                comp = []
                cq = deque([(x, y)])
                visited[y][x] = True
                while cq:
                    cx, cy = cq.popleft()
                    comp.append((cx, cy))
                    for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                        if 0 <= nx < w and 0 <= ny < h and not is_bg[ny][nx] and not visited[ny][nx]:
                            visited[ny][nx] = True
                            cq.append((nx, ny))
                if len(comp) > len(best_comp):
                    best_comp = comp

    is_fg = [[False] * w for _ in range(h)]
    for x, y in best_comp:
        is_fg[y][x] = True
    return is_fg


def make_cyber_backdrop(size: int) -> Image.Image:
    """Create a dark cyber-teal studio backdrop with a soft rim spotlight behind the head
    so dark hair and navy blazer separate cleanly."""
    bg = Image.new("RGB", (size, size))
    px = bg.load()
    cx = size * 0.50
    cy = size * 0.42
    max_d = size * 0.72

    for y in range(size):
        for x in range(size):
            d = math.sqrt((x - cx) ** 2 + (y - cy) ** 2) / max_d
            t = max(0.0, 1.0 - min(1.0, d)) ** 1.75
            # Deep obsidian-teal outer (#091018) -> luminous slate-teal studio halo (#1C3D4A)
            r = 9 + t * 20
            g = 16 + t * 48
            b = 24 + t * 54
            # Faint subtle horizontal CRT texture
            if y % 3 == 0:
                r *= 0.94
                g *= 0.94
                b *= 0.94
            px[x, y] = (clamp(r), clamp(g), clamp(b))
    return bg


def build_hybrid_portrait(
    img_path: str,
    hd_size: int = 320,
    ascii_cols: int = 52,
    ascii_rows: int = 36,
) -> dict:
    src = Image.open(img_path).convert("RGB")
    sw, sh = src.size

    work_w = 384
    work_h = max(1, int(round(sh * work_w / sw)))
    work = src.resize((work_w, work_h), Image.Resampling.LANCZOS)
    fg_mask = segment_main_subject(work)

    # Find subject vertical bounds and head horizontal center
    min_y, max_y = work_h, 0
    min_x, max_x = work_w, 0
    head_xs = []
    for y in range(work_h):
        for x in range(work_w):
            if fg_mask[y][x]:
                min_x = min(min_x, x)
                max_x = max(max_x, x)
                min_y = min(min_y, y)
                max_y = max(max_y, y)

    subj_h = max(1, max_y - min_y)
    for y in range(min_y, min(work_h, min_y + int(subj_h * 0.38))):
        for x in range(work_w):
            if fg_mask[y][x]:
                head_xs.append(x)
    cx = (min(head_xs) + max(head_xs)) / 2.0 if head_xs else (min_x + max_x) / 2.0

    # Square executive headshot crop (head + collar + upper navy pinstripe blazer)
    crop_h = subj_h * 0.62
    crop_w = crop_h  # 1:1 square matching 218x218 HUD viewport

    scale_x = sw / work_w
    scale_y = sh / work_h

    x0 = max(0, int(round((cx - crop_w / 2.0) * scale_x)))
    x1 = min(sw, int(round((cx + crop_w / 2.0) * scale_x)))
    y0 = max(0, int(round((min_y - subj_h * 0.04) * scale_y)))
    y1 = min(sh, y0 + (x1 - x0))
    if y1 > sh:
        y1 = sh
        y0 = max(0, y1 - (x1 - x0))

    # Build smooth feathered alpha mask (erode slightly + soften to eliminate gray studio fringe)
    mask_work = Image.new("L", (work_w, work_h), 0)
    mpx = mask_work.load()
    for y in range(work_h):
        for x in range(work_w):
            if fg_mask[y][x]:
                mpx[x, y] = 255
    mask_eroded = mask_work.filter(ImageFilter.MinFilter(3))
    mask_full = mask_eroded.resize((sw, sh), Image.Resampling.LANCZOS)
    mask_crop = mask_full.crop((x0, y0, x1, y1)).resize((hd_size, hd_size), Image.Resampling.LANCZOS)
    mask_soft = mask_crop.filter(ImageFilter.GaussianBlur(radius=1.1))

    # Subtle outer cyan halo glow derived from silhouette mask
    halo_mask = mask_crop.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(radius=7.0))
    halo_only = ImageChops.subtract(halo_mask, mask_soft)

    # Prepare crisp HD subject portrait
    subj_hd = src.crop((x0, y0, x1, y1)).resize((hd_size, hd_size), Image.Resampling.LANCZOS)
    subj_hd = ImageEnhance.Contrast(subj_hd).enhance(1.06)
    subj_hd = ImageEnhance.Color(subj_hd).enhance(1.06)
    subj_hd = subj_hd.filter(ImageFilter.UnsharpMask(radius=1.0, percent=115, threshold=2))

    # Composite onto dark cyber-teal studio backdrop + subtle cyan rim light
    backdrop = make_cyber_backdrop(hd_size)
    cyan_layer = Image.new("RGB", (hd_size, hd_size), (0, 245, 212))
    halo_alpha = halo_only.point(lambda v: int(v * 0.22))
    backdrop = Image.composite(cyan_layer, backdrop, halo_alpha)
    hd_final = Image.composite(subj_hd, backdrop, mask_soft)

    buf = io.BytesIO()
    hd_final.save(buf, format="JPEG", quality=88, optimize=True, progressive=False)
    hd_b64 = base64.b64encode(buf.getvalue()).decode("ascii")

    # Build crisp Cyberpunk Holographic Cyan/Emerald ASCII wireframe (52x36) for Stage 1 live draw
    gray_crop = subj_hd.convert("L")
    edge_crop = gray_crop.filter(ImageFilter.FIND_EDGES)

    g_grid = gray_crop.resize((ascii_cols, ascii_rows), Image.Resampling.LANCZOS).load()
    e_grid = edge_crop.resize((ascii_cols, ascii_rows), Image.Resampling.LANCZOS).load()
    m_grid = mask_crop.resize((ascii_cols, ascii_rows), Image.Resampling.LANCZOS).load()

    ramp = ".:-=+*#%W@"
    ascii_rows_encoded = []
    for y in range(ascii_rows):
        spans: list[list[str]] = []
        for x in range(ascii_cols):
            alpha = m_grid[x, y]
            if alpha < 120:
                ch = " "
                col = ""
            else:
                luma = g_grid[x, y]
                edge = e_grid[x, y]
                # Blend luminance + structural edges into holographic cyan/emerald tiers
                signal = min(255, luma * 0.72 + edge * 0.95)
                idx = int(min(len(ramp) - 1, max(1, round((signal / 255.0) * (len(ramp) - 1)))))
                ch = ramp[idx]

                if edge > 58:
                    col = "#00F5D4"  # Bright neon cyan structural edge
                elif luma > 180:
                    col = "#7BFCE8"  # Bright luminous cyan-white (shirt/highlights)
                elif luma > 120:
                    col = "#4ADE80"  # Emerald mid-tones (face)
                elif luma > 60:
                    col = "#1CA89B"  # Mid cyber-teal
                else:
                    col = "#135D66"  # Deep holographic teal (hair/blazer)

            if spans and spans[-1][0] == col:
                spans[-1][1] += ch
            else:
                spans.append([col, ch])

        while spans and spans[-1][0] == "":
            spans.pop()
        ascii_rows_encoded.append(spans)

    return {
        "mode": "hybrid",
        "cols": ascii_cols,
        "rows": ascii_rows,
        "hdSize": hd_size,
        "sourceCrop": {"x0": x0, "y0": y0, "x1": x1, "y1": y1},
        "hdDataUri": f"data:image/jpeg;base64,{hd_b64}",
        "asciiHolo": ascii_rows_encoded,
    }


def main():
    if len(sys.argv) < 2:
        print("Usage: python scripts/build-portrait-hybrid.py <image-path> [output-json]")
        sys.exit(1)

    img_path = sys.argv[1]
    root = Path(__file__).resolve().parent.parent
    out_path = Path(sys.argv[2]) if len(sys.argv) > 2 else root / "data" / "portrait-hybrid.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)

    result = build_hybrid_portrait(img_path, hd_size=320, ascii_cols=52, ascii_rows=36)
    out_path.write_text(json.dumps(result, ensure_ascii=False), encoding="utf-8")
    jpeg_kb = round(len(result["hdDataUri"]) * 0.75 / 1024, 1)
    print(
        f"Generated Hybrid Portrait -> {out_path} ({out_path.stat().st_size} bytes, HD JPEG ~{jpeg_kb} KB, crop={result['sourceCrop']})"
    )


if __name__ == "__main__":
    main()
