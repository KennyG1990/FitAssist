"""
Male character pixel-perfect muscle mask generator.
Uses flood-fill bounded by the character's own bright muscle-separator lines.
Generates two PNGs per muscle:
  - {muscle}_fill.png   : filled region (white, semi-opaque)
  - {muscle}_outline.png: crisp border ring only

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
front_arr = np.array(front_img)
back_arr  = np.array(back_img)

front_alpha = front_arr[:, :, 3]
back_alpha  = back_arr[:, :, 3]

# ── helpers ─────────────────────────────────────────────────────────────────

def get_barrier_mask(arr, brightness_threshold=170, sat_threshold=0.35):
    a = arr[:, :, 3]
    r = arr[:, :, 0].astype(float)
    g = arr[:, :, 1].astype(float)
    b = arr[:, :, 2].astype(float)
    brightness = (r + g + b) / 3.0
    maxc = np.maximum(np.maximum(r, g), b)
    saturation = (maxc - np.minimum(np.minimum(r, g), b)) / (maxc + 1)
    muscle_lines = (brightness > brightness_threshold) & (saturation < sat_threshold) & (a > 20)
    outside = a < 20
    return muscle_lines | outside


def flood_fill(barrier, seed_points, grow_into_mask):
    filled = np.zeros(barrier.shape, dtype=bool)
    can_fill = (~barrier) & grow_into_mask
    queue = []
    for sy, sx in seed_points:
        if 0 <= sy < H and 0 <= sx < W and can_fill[sy, sx] and not filled[sy, sx]:
            filled[sy, sx] = True
            queue.append((sy, sx))
    head = 0
    while head < len(queue):
        y, x = queue[head]; head += 1
        for dy, dx in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
            ny, nx = y + dy, x + dx
            if 0 <= ny < H and 0 <= nx < W and can_fill[ny, nx] and not filled[ny, nx]:
                filled[ny, nx] = True
                queue.append((ny, nx))
    return filled


def save_mask_pair(bool_mask, stem, outline_px=4, min_anti=1.0):
    """Save {stem}_fill.png and {stem}_outline.png."""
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


# ── compute barriers ─────────────────────────────────────────────────────────
print('Computing barriers...')
front_char    = front_alpha > 20
back_char     = back_alpha  > 20
front_barrier = get_barrier_mask(front_arr, brightness_threshold=165, sat_threshold=0.38)
back_barrier  = get_barrier_mask(back_arr,  brightness_threshold=165, sat_threshold=0.38)


# ════════════════════════════════════════════════════════════════════════════
# FRONT MASKS
# ════════════════════════════════════════════════════════════════════════════
print('\n=== Generating FRONT masks ===')

# ── CHEST (pectorals) ────────────────────────────────────────────────────────
left_pec  = flood_fill(front_barrier, [(480, 475), (490, 460), (470, 468)], front_char)
right_pec = flood_fill(front_barrier, [(480, 548), (490, 560), (470, 555)], front_char)
chest     = left_pec | right_pec
save_mask_pair(chest, 'front_chest')

# ── SHOULDERS (front deltoids) ───────────────────────────────────────────────
left_delt  = flood_fill(front_barrier, [(500, 220), (505, 250), (502, 180)], front_char)
right_delt = flood_fill(front_barrier, [(500, 805), (505, 775), (502, 845)], front_char)
shoulders  = left_delt | right_delt
save_mask_pair(shoulders, 'front_shoulders')

# ── BICEPS ────────────────────────────────────────────────────────────────────
left_bic  = flood_fill(front_barrier, [(502, 310), (505, 340), (500, 290)], front_char)
right_bic = flood_fill(front_barrier, [(502, 715), (505, 685), (500, 735)], front_char)
biceps    = (left_bic | right_bic) & ~shoulders
save_mask_pair(biceps, 'front_biceps')

# ── TRICEPS (visible from front at outer arm edges) ───────────────────────────
left_tri  = flood_fill(front_barrier, [(502, 115), (503, 90)], front_char)
right_tri = flood_fill(front_barrier, [(502, 910), (503, 935)], front_char)
triceps_front = (left_tri | right_tri) & ~shoulders & ~biceps
save_mask_pair(triceps_front, 'front_triceps')

# ── FOREARMS (lower arms) ─────────────────────────────────────────────────────
left_fore  = flood_fill(front_barrier, [(503, 60), (504, 75)], front_char)
right_fore = flood_fill(front_barrier, [(503, 960), (504, 945)], front_char)
forearms_front = (left_fore | right_fore) & ~shoulders & ~biceps & ~triceps_front
save_mask_pair(forearms_front, 'front_forearms')

# ── ABS (6-pack region) ───────────────────────────────────────────────────────
abs_fill = flood_fill(front_barrier, [(590, 480), (610, 512), (630, 500), (650, 510), (670, 490)], front_char)
abs_fill &= ~chest
save_mask_pair(abs_fill, 'front_abs')

# ── OBLIQUES (side flanks) ────────────────────────────────────────────────────
left_obl  = flood_fill(front_barrier, [(620, 425), (640, 418), (660, 430)], front_char)
right_obl = flood_fill(front_barrier, [(620, 600), (640, 608), (660, 598)], front_char)
obliques  = (left_obl | right_obl) & ~abs_fill & ~chest
save_mask_pair(obliques, 'front_obliques')

# ── LOWER BACK (front, lower torso) ──────────────────────────────────────────
lower_back_f = flood_fill(front_barrier, [(730, 490), (740, 512), (750, 500)], front_char)
lower_back_f &= ~abs_fill & ~obliques
save_mask_pair(lower_back_f, 'front_lower_back')

# ── HIP FLEXORS ───────────────────────────────────────────────────────────────
hip_flex = flood_fill(front_barrier, [(780, 490), (790, 512), (800, 500)], front_char)
hip_flex &= ~abs_fill & ~lower_back_f
save_mask_pair(hip_flex, 'front_hip_flexors')

# ── GLUTES (small front view) ─────────────────────────────────────────────────
glutes_f = flood_fill(front_barrier, [(810, 455), (820, 575)], front_char)
glutes_f &= ~abs_fill & ~obliques & ~lower_back_f & ~hip_flex
save_mask_pair(glutes_f, 'front_glutes')

# ── QUADS (front thighs) ──────────────────────────────────────────────────────
left_quad  = flood_fill(front_barrier, [(890, 440), (920, 430), (950, 425), (870, 450)], front_char)
right_quad = flood_fill(front_barrier, [(890, 580), (920, 590), (950, 595), (870, 570)], front_char)
quads      = left_quad | right_quad
save_mask_pair(quads, 'front_quads')

# ── ADDUCTORS (inner thighs) ──────────────────────────────────────────────────
left_add  = flood_fill(front_barrier, [(890, 480), (910, 475)], front_char)
adductors = left_add & ~quads
save_mask_pair(adductors, 'front_adductors')

# ── HAMSTRINGS (outer thigh strip, barely visible from front) ─────────────────
left_ham_f  = flood_fill(front_barrier, [(920, 400), (950, 390)], front_char)
right_ham_f = flood_fill(front_barrier, [(920, 625), (950, 636)], front_char)
hamstrings_front = (left_ham_f | right_ham_f) & ~quads & ~adductors
save_mask_pair(hamstrings_front, 'front_hamstrings')

# ── CALVES (front, lower legs) ────────────────────────────────────────────────
left_calf_f  = flood_fill(front_barrier, [(1090, 365), (1110, 358), (1070, 370)], front_char)
right_calf_f = flood_fill(front_barrier, [(1090, 647), (1110, 660), (1070, 638)], front_char)
calves_front = left_calf_f | right_calf_f
save_mask_pair(calves_front, 'front_calves')

# ── TRANSVERSE ABDOMINIS (deep core, lower abs area) ─────────────────────────
transverse = flood_fill(front_barrier, [(695, 490), (705, 512), (715, 500)], front_char)
transverse &= ~abs_fill
save_mask_pair(transverse, 'front_transverse_abdominis')


# ════════════════════════════════════════════════════════════════════════════
# BACK MASKS
# ════════════════════════════════════════════════════════════════════════════
print('\n=== Generating BACK masks ===')

# ── UPPER BACK / TRAPS ────────────────────────────────────────────────────────
traps = flood_fill(back_barrier, [(520, 490), (530, 512), (515, 530)], back_char)
save_mask_pair(traps, 'back_upper_back')

# ── REAR DELTS / SHOULDERS (back) ────────────────────────────────────────────
left_rear_delt  = flood_fill(back_barrier, [(470, 260), (475, 200), (473, 330)], back_char)
right_rear_delt = flood_fill(back_barrier, [(470, 760), (475, 820), (473, 700)], back_char)
rear_delts      = left_rear_delt | right_rear_delt
save_mask_pair(rear_delts, 'back_rear_delts')
save_mask_pair(rear_delts, 'back_shoulders')

# ── TRICEPS (back view) ───────────────────────────────────────────────────────
left_tri_b  = flood_fill(back_barrier, [(473, 135), (475, 110)], back_char)
right_tri_b = flood_fill(back_barrier, [(473, 885), (475, 912)], back_char)
triceps_back = (left_tri_b | right_tri_b) & ~rear_delts
save_mask_pair(triceps_back, 'back_triceps')

# ── FOREARMS (back) ───────────────────────────────────────────────────────────
left_fore_b  = flood_fill(back_barrier, [(480, 60), (482, 75)], back_char)
right_fore_b = flood_fill(back_barrier, [(480, 960), (482, 945)], back_char)
forearms_back = (left_fore_b | right_fore_b) & ~rear_delts & ~triceps_back
save_mask_pair(forearms_back, 'back_forearms')

# ── LATS (lateral back muscles) ──────────────────────────────────────────────
left_lat  = flood_fill(back_barrier, [(560, 450), (580, 443), (600, 448)], back_char)
right_lat = flood_fill(back_barrier, [(560, 573), (580, 580), (600, 576)], back_char)
lats      = (left_lat | right_lat) & ~traps
save_mask_pair(lats, 'back_lats')

# ── LOWER BACK ────────────────────────────────────────────────────────────────
lower_back_b = flood_fill(back_barrier, [(690, 490), (705, 512), (720, 500)], back_char)
lower_back_b &= ~traps & ~lats
save_mask_pair(lower_back_b, 'back_lower_back')

# ── GLUTES ────────────────────────────────────────────────────────────────────
left_glute  = flood_fill(back_barrier, [(880, 455), (900, 448), (870, 462)], back_char)
right_glute = flood_fill(back_barrier, [(880, 570), (900, 575), (870, 565)], back_char)
glutes      = left_glute | right_glute
save_mask_pair(glutes, 'back_glutes')

# ── HAMSTRINGS ────────────────────────────────────────────────────────────────
left_ham_b  = flood_fill(back_barrier, [(985, 440), (1005, 432), (1025, 425)], back_char)
right_ham_b = flood_fill(back_barrier, [(985, 585), (1005, 592), (1025, 600)], back_char)
hamstrings  = (left_ham_b | right_ham_b) & ~glutes
save_mask_pair(hamstrings, 'back_hamstrings')

# ── CALVES (back) ─────────────────────────────────────────────────────────────
left_calf_b  = flood_fill(back_barrier, [(1070, 375), (1090, 368)], back_char)
right_calf_b = flood_fill(back_barrier, [(1070, 650), (1090, 658)], back_char)
calves_back  = left_calf_b | right_calf_b
save_mask_pair(calves_back, 'back_calves')

# ── QUADS (back view — small strip) ──────────────────────────────────────────
left_quad_b  = flood_fill(back_barrier, [(870, 450), (875, 440)], back_char)
right_quad_b = flood_fill(back_barrier, [(870, 575), (875, 585)], back_char)
quads_back   = (left_quad_b | right_quad_b) & ~glutes
save_mask_pair(quads_back, 'back_quads')

# ── HIP FLEXORS (back) ────────────────────────────────────────────────────────
hip_back = flood_fill(back_barrier, [(800, 490), (810, 512)], back_char)
hip_back &= ~glutes & ~lower_back_b
save_mask_pair(hip_back, 'back_hip_flexors')

# ── ABS (not visible from back — empty mask) ──────────────────────────────────
save_mask_pair(np.zeros((H, W), dtype=bool), 'back_abs')


print()
files = sorted(os.listdir(OUT_DIR))
print(f'Done! {len(files)} files in {OUT_DIR}')
for f in files:
    print(f'  {f}')
