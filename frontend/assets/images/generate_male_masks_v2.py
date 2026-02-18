"""
Male character pixel-perfect muscle mask generator v2.
Uses outline-tracing approach (v3 style) for reliable anatomical masks.
Generates two PNGs per muscle:
  - {muscle}_fill.png   : filled region
  - {muscle}_outline.png: crisp border ring

Output: assets/images/muscles/male/
"""

from PIL import Image, ImageFilter, ImageDraw
import numpy as np
from scipy.ndimage import binary_erosion
import os

W, H = 1024, 1536
IMG_DIR = os.path.dirname(__file__)
OUT_DIR = os.path.join(IMG_DIR, 'muscles', 'male')
os.makedirs(OUT_DIR, exist_ok=True)

front_img = Image.open(os.path.join(IMG_DIR, 'body_male_front.png')).convert('RGBA')
back_img  = Image.open(os.path.join(IMG_DIR, 'body_male_back.png')).convert('RGBA')
front_alpha = np.array(front_img)[:, :, 3]
back_alpha  = np.array(back_img)[:, :, 3]


# ── helpers ─────────────────────────────────────────────────────────────────

def get_row_bounds(alpha, y, x_min=0, x_max=W, threshold=20, segment='any'):
    """Return (left_x, right_x) of character at row y within x_min..x_max."""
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


def trace_outline(alpha, y_range, x_min=None, x_max=None, segment='any'):
    """Trace left/right character edges and return polygon points."""
    xmin_c = x_min or 0
    xmax_c = x_max or W
    left_pts = []
    right_pts = []
    for y in range(y_range[0], y_range[1] + 1):
        if y >= H:
            break
        lx, rx = get_row_bounds(alpha, y, xmin_c, xmax_c, segment=segment)
        if lx is None:
            continue
        left_pts.append((lx, y))
        right_pts.append((rx, y))
    if not left_pts:
        return []
    return left_pts + list(reversed(right_pts))


def poly_to_mask(points):
    """Convert polygon points to boolean numpy mask."""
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
    """Save {stem}_fill.png and {stem}_outline.png from a boolean mask."""
    # FILL
    fill_img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    arr = np.array(fill_img)
    arr[bool_mask] = [255, 255, 255, 230]
    fill_result = Image.fromarray(arr.astype(np.uint8), 'RGBA')
    fill_result = fill_result.filter(ImageFilter.GaussianBlur(min_anti))
    fill_result.save(os.path.join(OUT_DIR, f'{stem}_fill.png'))

    # OUTLINE (eroded border ring, crisp)
    if bool_mask.sum() > 0:
        eroded = binary_erosion(bool_mask, iterations=outline_px)
        outline_mask = bool_mask & ~eroded
    else:
        outline_mask = bool_mask
    out_img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    out_arr = np.array(out_img)
    out_arr[outline_mask] = [255, 255, 255, 255]
    outline_result = Image.fromarray(out_arr.astype(np.uint8), 'RGBA')
    outline_result = outline_result.filter(ImageFilter.GaussianBlur(min_anti))
    outline_result.save(os.path.join(OUT_DIR, f'{stem}_outline.png'))

    print(f'  {stem}: fill={bool_mask.sum():,} px  outline={outline_mask.sum():,} px')


# ════════════════════════════════════════════════════════════════════════════
# FRONT MASKS
# Male front: Arms spread at y=490-540 (full width ~44-977)
#             Torso at y=555+  (~404-616 width)
#             Legs split at y=860+  (left ~394-510, right ~526-634)
# ════════════════════════════════════════════════════════════════════════════
print('=== Generating FRONT masks ===')

# ── CHEST (pecs — upper torso between arms, above abs) ──────────────────────
# Use torso only rows (y=458-548), clipped to center x range
pts_chest = trace_outline(front_alpha, (458, 548), x_min=420, x_max=610)
chest_mask = poly_to_mask(pts_chest)
save_mask_pair(chest_mask, 'front_chest')

# ── SHOULDERS (front deltoids — arm level, inner/shoulder cap region) ────────
pts_l_sh = trace_outline(front_alpha, (490, 538), x_min=44, x_max=400)
pts_r_sh = trace_outline(front_alpha, (490, 538), x_min=620, x_max=977)
shoulders_mask = poly_to_mask(pts_l_sh) | poly_to_mask(pts_r_sh)
save_mask_pair(shoulders_mask, 'front_shoulders')

# ── BICEPS (inner upper arms, front-facing portion) ──────────────────────────
pts_l_bic = trace_outline(front_alpha, (490, 535), x_min=280, x_max=400)
pts_r_bic = trace_outline(front_alpha, (490, 535), x_min=620, x_max=740)
biceps_mask = poly_to_mask(pts_l_bic) | poly_to_mask(pts_r_bic)
save_mask_pair(biceps_mask, 'front_biceps')

# ── TRICEPS (outer edge of upper arms) ───────────────────────────────────────
pts_l_tri = trace_outline(front_alpha, (490, 535), x_min=100, x_max=280)
pts_r_tri = trace_outline(front_alpha, (490, 535), x_min=740, x_max=910)
triceps_mask = poly_to_mask(pts_l_tri) | poly_to_mask(pts_r_tri)
save_mask_pair(triceps_mask, 'front_triceps')

# ── FOREARMS (lower arms, y=490-538 far outer) ────────────────────────────────
def draw_forearms_front(draw):
    draw.ellipse([44, 490, 100, 538], fill=255)
    draw.ellipse([910, 490, 977, 538], fill=255)
save_mask_pair(row_fill_to_mask(draw_forearms_front), 'front_forearms')

# ── ABS (6-pack, center torso y=558-725) ──────────────────────────────────────
pts_abs = trace_outline(front_alpha, (558, 725), x_min=430, x_max=600)
abs_mask = poly_to_mask(pts_abs)
save_mask_pair(abs_mask, 'front_abs')

# ── OBLIQUES (side flanks y=558-760, outer edges) ────────────────────────────
def make_obliques_front(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(558, 760):
        if y >= H:
            break
        lx, rx = get_row_bounds(alpha, y)
        if lx is None:
            continue
        end_l = min(lx + 40, 440)
        if end_l > lx:
            m[y, lx:end_l] = True
        start_r = max(rx - 40, 590)
        if rx > start_r:
            m[y, start_r:rx] = True
    return m
save_mask_pair(make_obliques_front(front_alpha), 'front_obliques')

# ── LOWER BACK (front, y=725-850, center) ────────────────────────────────────
pts_lb = trace_outline(front_alpha, (725, 850), x_min=415, x_max=625)
save_mask_pair(poly_to_mask(pts_lb), 'front_lower_back')

# ── HIP FLEXORS (y=758-858) ───────────────────────────────────────────────────
pts_hf = trace_outline(front_alpha, (758, 858), x_min=420, x_max=612)
save_mask_pair(poly_to_mask(pts_hf), 'front_hip_flexors')

# ── GLUTES (front view — outer hip area just above legs, y=818-860) ───────────
def make_glutes_front(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(818, 860):
        if y >= H:
            break
        lx, rx = get_row_bounds(alpha, y)
        if lx is None:
            continue
        # outer edge of torso before it splits
        edge_w = 22
        m[y, lx:min(W, lx + edge_w)] = True
        m[y, max(0, rx - edge_w):rx + 1] = True
    return m
save_mask_pair(make_glutes_front(front_alpha), 'front_glutes')

# ── QUADS (front thighs, y=860-1060) ─────────────────────────────────────────
def make_quads_front(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(860, 1062):
        if y >= H:
            break
        s0 = get_row_bounds(alpha, y, segment='seg0')
        s1 = get_row_bounds(alpha, y, segment='seg1')
        if s0[0] is not None:
            m[y, s0[0]:s0[1] + 1] = True
        if s1[0] is not None:
            m[y, s1[0]:s1[1] + 1] = True
    return m
quads_mask = make_quads_front(front_alpha)
save_mask_pair(quads_mask, 'front_quads')

# ── ADDUCTORS (inner thigh strip, y=860-1000) ─────────────────────────────────
def make_adductors(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(860, 1000):
        if y >= H:
            break
        s0 = get_row_bounds(alpha, y, segment='seg0')
        s1 = get_row_bounds(alpha, y, segment='seg1')
        if s0[0] is None or s1[0] is None:
            continue
        strip = 25
        m[y, max(0, s0[1] - strip):s0[1] + 1] = True
        m[y, s1[0]:min(W, s1[0] + strip + 1)] = True
    return m
save_mask_pair(make_adductors(front_alpha), 'front_adductors')

# ── HAMSTRINGS (barely visible outer edge, y=870-1055) ───────────────────────
def make_ham_front(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(870, 1055):
        if y >= H:
            break
        s0 = get_row_bounds(alpha, y, segment='seg0')
        s1 = get_row_bounds(alpha, y, segment='seg1')
        strip = 18
        if s0[0] is not None:
            m[y, s0[0]:min(W, s0[0] + strip)] = True
        if s1[0] is not None:
            m[y, max(0, s1[1] - strip):s1[1] + 1] = True
    return m
save_mask_pair(make_ham_front(front_alpha), 'front_hamstrings')

# ── CALVES (y=1062-1162) ──────────────────────────────────────────────────────
def make_calves_front(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(1062, 1162):
        if y >= H:
            break
        s0 = get_row_bounds(alpha, y, segment='seg0')
        s1 = get_row_bounds(alpha, y, segment='seg1')
        if s0[0] is not None:
            m[y, s0[0]:s0[1] + 1] = True
        if s1[0] is not None:
            m[y, s1[0]:s1[1] + 1] = True
    return m
save_mask_pair(make_calves_front(front_alpha), 'front_calves')

# ── TRANSVERSE ABDOMINIS (deep core, y=685-725) ───────────────────────────────
pts_ta = trace_outline(front_alpha, (685, 725), x_min=430, x_max=600)
save_mask_pair(poly_to_mask(pts_ta), 'front_transverse_abdominis')


# ════════════════════════════════════════════════════════════════════════════
# BACK MASKS
# Male back: Arms spread at y=450-495  (~45-977)
#            Torso at y=510+  (~402-628)
#            Legs split at y=815+  (left ~390-511, right ~524-632)
# ════════════════════════════════════════════════════════════════════════════
print('\n=== Generating BACK masks ===')

# ── UPPER BACK / TRAPS (y=500-595, center) ────────────────────────────────────
pts_ub = trace_outline(back_alpha, (500, 595), x_min=402, x_max=628)
save_mask_pair(poly_to_mask(pts_ub), 'back_upper_back')

# ── REAR DELTS / SHOULDERS (arm level y=450-495, outer arms) ─────────────────
pts_l_rd = trace_outline(back_alpha, (450, 494), x_min=45, x_max=400)
pts_r_rd = trace_outline(back_alpha, (450, 494), x_min=620, x_max=977)
rear_delts_mask = poly_to_mask(pts_l_rd) | poly_to_mask(pts_r_rd)
save_mask_pair(rear_delts_mask, 'back_rear_delts')
save_mask_pair(rear_delts_mask, 'back_shoulders')

# ── TRICEPS (back, outer arms y=450-490) ──────────────────────────────────────
pts_l_tri_b = trace_outline(back_alpha, (450, 490), x_min=45, x_max=200)
pts_r_tri_b = trace_outline(back_alpha, (450, 490), x_min=820, x_max=977)
save_mask_pair(poly_to_mask(pts_l_tri_b) | poly_to_mask(pts_r_tri_b), 'back_triceps')

# ── FOREARMS (back, far outer arms) ───────────────────────────────────────────
def draw_forearms_back(draw):
    draw.ellipse([45, 450, 100, 490], fill=255)
    draw.ellipse([920, 450, 977, 490], fill=255)
save_mask_pair(row_fill_to_mask(draw_forearms_back), 'back_forearms')

# ── LATS (outer torso flanks y=510-700) ───────────────────────────────────────
def make_lats(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(510, 700):
        if y >= H:
            break
        lx, rx = get_row_bounds(alpha, y)
        if lx is None:
            continue
        end_l = min(lx + 50, 460)
        if end_l > lx:
            m[y, lx:end_l] = True
        start_r = max(rx - 50, 570)
        if rx > start_r:
            m[y, start_r:rx + 1] = True
    return m
save_mask_pair(make_lats(back_alpha), 'back_lats')

# ── LOWER BACK (y=640-800) ────────────────────────────────────────────────────
pts_lb_b = trace_outline(back_alpha, (640, 800), x_min=415, x_max=615)
save_mask_pair(poly_to_mask(pts_lb_b), 'back_lower_back')

# ── GLUTES (y=840-958, both leg segments) ────────────────────────────────────
def make_glutes(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(840, 958):
        if y >= H:
            break
        s0 = get_row_bounds(alpha, y, segment='seg0')
        s1 = get_row_bounds(alpha, y, segment='seg1')
        if s0[0] is not None:
            m[y, s0[0]:s0[1] + 1] = True
        if s1[0] is not None:
            m[y, s1[0]:s1[1] + 1] = True
        # Also cover middle area if no gap yet (upper glutes)
        if s1[0] is None:
            lx, rx = get_row_bounds(alpha, y)
            if lx is not None:
                m[y, lx:rx + 1] = True
    return m
save_mask_pair(make_glutes(back_alpha), 'back_glutes')

# ── HAMSTRINGS (y=960-1060) ───────────────────────────────────────────────────
def make_hamstrings(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(960, 1062):
        if y >= H:
            break
        s0 = get_row_bounds(alpha, y, segment='seg0')
        s1 = get_row_bounds(alpha, y, segment='seg1')
        if s0[0] is not None:
            m[y, s0[0]:s0[1] + 1] = True
        if s1[0] is not None:
            m[y, s1[0]:s1[1] + 1] = True
    return m
save_mask_pair(make_hamstrings(back_alpha), 'back_hamstrings')

# ── CALVES (back y=1062-1160) ─────────────────────────────────────────────────
def make_calves_back(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(1062, 1160):
        if y >= H:
            break
        s0 = get_row_bounds(alpha, y, segment='seg0')
        s1 = get_row_bounds(alpha, y, segment='seg1')
        if s0[0] is not None:
            m[y, s0[0]:s0[1] + 1] = True
        if s1[0] is not None:
            m[y, s1[0]:s1[1] + 1] = True
        # Handle merged segment
        if s1[0] is None:
            lx, rx = get_row_bounds(alpha, y)
            if lx is not None:
                mid = (lx + rx) // 2
                m[y, lx:mid] = True
                m[y, mid:rx + 1] = True
    return m
save_mask_pair(make_calves_back(back_alpha), 'back_calves')

# ── QUADS (back — small strip near top of legs, y=840-958) ───────────────────
def make_quads_back(alpha):
    m = np.zeros((H, W), dtype=bool)
    for y in range(840, 958):
        if y >= H:
            break
        s0 = get_row_bounds(alpha, y, segment='seg0')
        s1 = get_row_bounds(alpha, y, segment='seg1')
        if s0[0] is not None:
            m[y, s0[0]:s0[1] + 1] = True
        if s1[0] is not None:
            m[y, s1[0]:s1[1] + 1] = True
    return m
save_mask_pair(make_quads_back(back_alpha), 'back_quads')

# ── HIP FLEXORS (back y=770-820) ──────────────────────────────────────────────
pts_hfb = trace_outline(back_alpha, (770, 820), x_min=415, x_max=615)
save_mask_pair(poly_to_mask(pts_hfb), 'back_hip_flexors')

# ── ABS (not visible from back — empty) ──────────────────────────────────────
save_mask_pair(np.zeros((H, W), dtype=bool), 'back_abs')


print()
files = sorted(os.listdir(OUT_DIR))
print(f'Done! {len(files)} files in {OUT_DIR}')
for f in files:
    size = os.path.getsize(os.path.join(OUT_DIR, f))
    print(f'  {f}  ({size:,} bytes)')
