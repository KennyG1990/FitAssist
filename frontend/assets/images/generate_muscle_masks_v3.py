"""
Crisp muscle mask generator v3.
Generates two PNGs per muscle:
  - {muscle}_fill.png   : solid white filled region, NO blur
  - {muscle}_outline.png: 3px border-only ring, NO blur

Used in CSS as mask-image:
  Fill layer   → very light transparent color (subtle tint)
  Outline layer → solid bright color (the crisp defined line)
"""

from PIL import Image, ImageFilter, ImageDraw
import numpy as np
from scipy.ndimage import binary_erosion
import os

W, H = 1024, 1536
OUT_DIR = os.path.join(os.path.dirname(__file__), 'muscles')
os.makedirs(OUT_DIR, exist_ok=True)

front_img = Image.open(os.path.join(os.path.dirname(__file__), 'body_female_front.png')).convert('RGBA')
back_img  = Image.open(os.path.join(os.path.dirname(__file__), 'body_female_back.png')).convert('RGBA')
front_alpha = np.array(front_img)[:, :, 3]
back_alpha  = np.array(back_img)[:, :, 3]


def get_row_bounds(alpha, y, x_min=0, x_max=W, threshold=10, segment='any'):
    row = alpha[y, x_min:x_max]
    nz = np.where(row > threshold)[0] + x_min
    if len(nz) == 0:
        return None, None
    diffs = np.diff(nz)
    gap_indices = np.where(diffs > 12)[0]
    segments = []
    prev = 0
    for g in gap_indices:
        segments.append((int(nz[prev]), int(nz[g])))
        prev = g + 1
    segments.append((int(nz[prev]), int(nz[-1])))
    if segment == 'any':
        return int(nz[0]), int(nz[-1])
    if segment == 'seg0':
        return segments[0] if segments else (None, None)
    if segment == 'seg1':
        return segments[1] if len(segments) > 1 else (None, None)
    return int(nz[0]), int(nz[-1])


def trace_outline(alpha, y_range, x_min=None, x_max=None, step=1, segment='any'):
    xmin_c = x_min or 0; xmax_c = x_max or W
    left_pts = []; right_pts = []
    for y in range(y_range[0], y_range[1] + 1, step):
        if y >= H: break
        lx, rx = get_row_bounds(alpha, y, xmin_c, xmax_c, segment=segment)
        if lx is None: continue
        left_pts.append((lx, y)); right_pts.append((rx, y))
    if not left_pts: return []
    return left_pts + list(reversed(right_pts))


def poly_to_mask(points):
    """Convert polygon points to boolean numpy mask (no blur)."""
    if len(points) < 3:
        return np.zeros((H, W), dtype=bool)
    img = Image.new('L', (W, H), 0)
    draw = ImageDraw.Draw(img)
    draw.polygon(points, fill=255)
    return np.array(img) > 0


def row_fill_to_mask(fill_fn):
    """Call fill_fn(draw) on an image and return boolean mask."""
    img = Image.new('L', (W, H), 0)
    draw = ImageDraw.Draw(img)
    fill_fn(draw)
    return np.array(img) > 0


def save_mask_pair(bool_mask, stem, outline_px=4, min_anti=1.0):
    """
    Save {stem}_fill.png and {stem}_outline.png from a boolean mask.
    fill:    tiny 1px blur only (crisp edge, just anti-aliased)
    outline: eroded border pixels, 1px blur
    """
    # --- FILL ---
    fill_img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    arr = np.array(fill_img)
    arr[bool_mask] = [255, 255, 255, 230]
    fill_result = Image.fromarray(arr.astype(np.uint8), 'RGBA')
    # 1px anti-alias blur
    fill_result = fill_result.filter(ImageFilter.GaussianBlur(min_anti))
    fill_result.save(os.path.join(OUT_DIR, f'{stem}_fill.png'))

    # --- OUTLINE ---
    # Erode inward, then subtract to get just the border ring
    eroded = binary_erosion(bool_mask, iterations=outline_px)
    outline_mask = bool_mask & ~eroded
    out_img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    out_arr = np.array(out_img)
    out_arr[outline_mask] = [255, 255, 255, 255]
    outline_result = Image.fromarray(out_arr.astype(np.uint8), 'RGBA')
    # Tiny anti-alias
    outline_result = outline_result.filter(ImageFilter.GaussianBlur(min_anti))
    outline_result.save(os.path.join(OUT_DIR, f'{stem}_outline.png'))

    print(f'  {stem}: fill={bool_mask.sum():,} px, outline={outline_mask.sum():,} px')


print('=== Generating FRONT masks ===')

# ---- CHEST ----
pts = trace_outline(front_alpha, (437, 532), x_min=388, x_max=640)
save_mask_pair(poly_to_mask(pts), 'front_chest')

# ---- SHOULDERS (both arms, shoulder cap region) ----
pts_l = trace_outline(front_alpha, (445, 512), x_min=44, x_max=385)
pts_r = trace_outline(front_alpha, (445, 512), x_min=635, x_max=978)
m = poly_to_mask(pts_l) | poly_to_mask(pts_r)
save_mask_pair(m, 'front_shoulders')

# ---- BICEPS ----
pts_l = trace_outline(front_alpha, (460, 512), x_min=44, x_max=340)
pts_r = trace_outline(front_alpha, (460, 512), x_min=680, x_max=978)
save_mask_pair(poly_to_mask(pts_l) | poly_to_mask(pts_r), 'front_biceps')

# ---- TRICEPS ----
pts_l = trace_outline(front_alpha, (460, 510), x_min=44, x_max=215)
pts_r = trace_outline(front_alpha, (460, 510), x_min=810, x_max=978)
save_mask_pair(poly_to_mask(pts_l) | poly_to_mask(pts_r), 'front_triceps')

# ---- FOREARMS ----
def draw_forearms(draw):
    from PIL.ImageDraw import ImageDraw as ID
    draw.ellipse([90,  460, 220, 510], fill=255)
    draw.ellipse([800, 460, 930, 510], fill=255)
save_mask_pair(row_fill_to_mask(draw_forearms), 'front_forearms')

# ---- ABS ----
pts = trace_outline(front_alpha, (530, 715), x_min=433, x_max=601)
save_mask_pair(poly_to_mask(pts), 'front_abs')

# ---- OBLIQUES ----
def make_obliques(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(530, 730):
        if y >= H: break
        lx, rx = get_row_bounds(alpha, y)
        if lx is None: continue
        end_l = min(lx + 55, 472)
        if end_l > lx: m[y, lx:end_l] = True
        start_r = max(rx - 55, 553)
        if rx > start_r: m[y, start_r:rx] = True
    return m
save_mask_pair(make_obliques(front_alpha), 'front_obliques')

# ---- LOWER BACK (front view) ----
pts = trace_outline(front_alpha, (718, 820), x_min=415, x_max=625)
save_mask_pair(poly_to_mask(pts), 'front_lower_back')

# ---- HIP FLEXORS ----
pts = trace_outline(front_alpha, (715, 840), x_min=392, x_max=650)
save_mask_pair(poly_to_mask(pts), 'front_hip_flexors')

# ---- QUADS (pixel-accurate leg traces) ----
def make_quads(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(815, 1068):
        if y >= H: break
        s0 = get_row_bounds(alpha, y, segment='seg0')
        s1 = get_row_bounds(alpha, y, segment='seg1')
        if s0[0] is not None: m[y, s0[0]:s0[1]+1] = True
        if s1[0] is not None: m[y, s1[0]:s1[1]+1] = True
    return m
save_mask_pair(make_quads(front_alpha), 'front_quads')

# ---- ADDUCTORS ----
def make_adductors(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(820, 1000):
        if y >= H: break
        s0 = get_row_bounds(alpha, y, segment='seg0')
        s1 = get_row_bounds(alpha, y, segment='seg1')
        if s0[0] is None or s1[0] is None: continue
        strip = 28
        m[y, max(0, s0[1]-strip):s0[1]+1] = True
        m[y, s1[0]:min(W, s1[0]+strip+1)] = True
    return m
save_mask_pair(make_adductors(front_alpha), 'front_adductors')

# ---- CALVES (front) ----
def make_calves_front(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(1068, 1196):
        if y >= H: break
        s0 = get_row_bounds(alpha, y, segment='seg0')
        s1 = get_row_bounds(alpha, y, segment='seg1')
        if s0[0] is not None: m[y, s0[0]:s0[1]+1] = True
        if s1[0] is not None: m[y, s1[0]:s1[1]+1] = True
    return m
save_mask_pair(make_calves_front(front_alpha), 'front_calves')

# ---- GLUTES (front) ----
pts = trace_outline(front_alpha, (722, 820), x_min=394, x_max=650)
save_mask_pair(poly_to_mask(pts), 'front_glutes')

# ---- HAMSTRINGS (front, outer edge hint) ----
def make_ham_front(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(870, 1060):
        if y >= H: break
        s0 = get_row_bounds(alpha, y, segment='seg0')
        s1 = get_row_bounds(alpha, y, segment='seg1')
        if s0[0] is not None: m[y, s0[0]:min(W,s0[0]+22)] = True
        if s1 and s1[0] is not None: m[y, max(0,s1[1]-22):s1[1]+1] = True
    return m
save_mask_pair(make_ham_front(front_alpha), 'front_hamstrings')

# ---- TRANSVERSE ABDOMINIS ----
pts = trace_outline(front_alpha, (580, 730), x_min=440, x_max=590)
save_mask_pair(poly_to_mask(pts), 'front_transverse_abdominis')


print()
print('=== Generating BACK masks ===')

# ---- UPPER BACK / TRAPS ----
pts = trace_outline(back_alpha, (445, 580), x_min=408, x_max=618)
save_mask_pair(poly_to_mask(pts), 'back_upper_back')

# ---- REAR DELTS ----
pts_l = trace_outline(back_alpha, (448, 510), x_min=44, x_max=408)
pts_r = trace_outline(back_alpha, (448, 510), x_min=616, x_max=976)
m = poly_to_mask(pts_l) | poly_to_mask(pts_r)
save_mask_pair(m, 'back_rear_delts')
save_mask_pair(m, 'back_shoulders')

# ---- TRICEPS (back) ----
pts_l = trace_outline(back_alpha, (450, 510), x_min=44, x_max=400)
pts_r = trace_outline(back_alpha, (450, 510), x_min=622, x_max=976)
save_mask_pair(poly_to_mask(pts_l) | poly_to_mask(pts_r), 'back_triceps')

# ---- LATS ----
def make_lats(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(510, 710):
        if y >= H: break
        lx, rx = get_row_bounds(alpha, y)
        if lx is None: continue
        end_l = min(lx + 60, 478)
        if end_l > lx: m[y, lx:end_l] = True
        start_r = max(rx - 60, 548)
        if rx > start_r: m[y, start_r:rx+1] = True
    return m
save_mask_pair(make_lats(back_alpha), 'back_lats')

# ---- LOWER BACK ----
pts = trace_outline(back_alpha, (630, 800), x_min=430, x_max=595)
save_mask_pair(poly_to_mask(pts), 'back_lower_back')

# ---- GLUTES ----
def make_glutes(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(805, 962):
        if y >= H: break
        s0 = get_row_bounds(alpha, y, segment='seg0')
        s1 = get_row_bounds(alpha, y, segment='seg1')
        if s0[0] is not None: m[y, s0[0]:s0[1]+1] = True
        if s1[0] is not None: m[y, s1[0]:s1[1]+1] = True
    return m
save_mask_pair(make_glutes(back_alpha), 'back_glutes')

# ---- HAMSTRINGS ----
def make_hamstrings(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(960, 1063):
        if y >= H: break
        s0 = get_row_bounds(alpha, y, segment='seg0')
        s1 = get_row_bounds(alpha, y, segment='seg1')
        if s0[0] is not None: m[y, s0[0]:s0[1]+1] = True
        if s1[0] is not None: m[y, s1[0]:s1[1]+1] = True
    return m
save_mask_pair(make_hamstrings(back_alpha), 'back_hamstrings')

# ---- CALVES (back) ----
def make_calves_back(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(1062, 1182):
        if y >= H: break
        s0 = get_row_bounds(alpha, y, segment='seg0')
        s1 = get_row_bounds(alpha, y, segment='seg1')
        lx, rx = get_row_bounds(alpha, y)
        if s0[0] is not None: m[y, s0[0]:s0[1]+1] = True
        elif lx: mid = (lx+rx)//2; m[y, lx:mid] = True
        if s1[0] is not None: m[y, s1[0]:s1[1]+1] = True
        elif lx: mid = (lx+rx)//2; m[y, mid:rx+1] = True
    return m
save_mask_pair(make_calves_back(back_alpha), 'back_calves')

# ---- FOREARMS (back) ----
def draw_fore_back(draw):
    draw.ellipse([55,  460, 185, 510], fill=255)
    draw.ellipse([820, 460, 950, 510], fill=255)
save_mask_pair(row_fill_to_mask(draw_fore_back), 'back_forearms')

# ---- QUADS (back — dimmer) ----
def make_quads_back(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(808, 965):
        if y >= H: break
        s0 = get_row_bounds(alpha, y, segment='seg0')
        s1 = get_row_bounds(alpha, y, segment='seg1')
        if s0[0] is not None: m[y, s0[0]:s0[1]+1] = True
        if s1[0] is not None: m[y, s1[0]:s1[1]+1] = True
    return m
save_mask_pair(make_quads_back(back_alpha), 'back_quads')

# ---- HIP FLEXORS (back) ----
pts = trace_outline(back_alpha, (730, 820), x_min=405, x_max=640)
save_mask_pair(poly_to_mask(pts), 'back_hip_flexors')

# Empty back_abs
save_mask_pair(np.zeros((H, W), dtype=bool), 'back_abs')

print()
print(f'Done. Files in {OUT_DIR}:')
files = sorted(os.listdir(OUT_DIR))
print(f'  Total: {len(files)} files')
for f in files:
    print(f'  {f}')
