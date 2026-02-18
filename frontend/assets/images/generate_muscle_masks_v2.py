"""
Pixel-perfect muscle mask generator using flood-fill bounded by the character's own muscle lines.
The character already has bright white separating lines between muscles — we use these as barriers.
Result: crisp, anatomically exact mask PNGs with 1px anti-alias (no spreading blur).
"""

from PIL import Image, ImageFilter, ImageMorphology
import numpy as np
from scipy import ndimage
import os

W, H = 1024, 1536
OUT_DIR = os.path.join(os.path.dirname(__file__), 'muscles')
os.makedirs(OUT_DIR, exist_ok=True)

def load_image(filename):
    img = Image.open(os.path.join(os.path.dirname(__file__), filename)).convert('RGBA')
    arr = np.array(img).astype(np.float32)
    alpha = arr[:, :, 3]
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    return arr, alpha, r, g, b

front_arr, front_alpha, fr, fg, fb = load_image('body_female_front.png')
back_arr,  back_alpha,  br, bg, bb = load_image('body_female_back.png')

def get_barrier_mask(alpha, r, g, b, brightness_threshold=170, sat_threshold=0.35):
    """
    Detect the bright white separating lines between muscles, plus outside-character area.
    These act as barriers for flood-fill.
    """
    brightness = (r + g + b) / 3.0
    maxc = np.maximum(np.maximum(r, g), b)
    saturation = (maxc - np.minimum(np.minimum(r, g), b)) / (maxc + 1)

    # Bright low-saturation pixels = muscle lines / bright outlines
    muscle_lines = (brightness > brightness_threshold) & (saturation < sat_threshold) & (alpha > 20)
    # Outside character
    outside = alpha < 20
    return muscle_lines | outside

def flood_fill(barrier, seed_points, grow_into_char_mask):
    """
    BFS flood-fill from multiple seed points.
    Returns boolean mask of filled region.
    Stops at barriers and at character boundary.
    grow_into_char_mask: where we're allowed to fill.
    """
    filled = np.zeros(barrier.shape, dtype=bool)
    can_fill = (~barrier) & grow_into_char_mask

    queue = []
    for (sy, sx) in seed_points:
        if 0 <= sy < H and 0 <= sx < W and can_fill[sy, sx] and not filled[sy, sx]:
            filled[sy, sx] = True
            queue.append((sy, sx))

    head = 0
    while head < len(queue):
        y, x = queue[head]; head += 1
        for dy, dx in [(-1,0),(1,0),(0,-1),(0,1)]:
            ny, nx = y+dy, x+dx
            if 0 <= ny < H and 0 <= nx < W and can_fill[ny, nx] and not filled[ny, nx]:
                filled[ny, nx] = True
                queue.append((ny, nx))

    return filled

def make_mask_from_fill(filled_mask, output_name, blur_radius=1.5, opacity=230):
    """
    Convert a filled boolean mask to a PNG.
    Very minimal blur (1.5px) — just enough to anti-alias without spreading.
    """
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    arr_out = np.array(img)
    arr_out[filled_mask] = [255, 255, 255, opacity]
    result = Image.fromarray(arr_out.astype(np.uint8), 'RGBA')

    # Minimal blur for anti-aliasing only
    if blur_radius > 0:
        result = result.filter(ImageFilter.GaussianBlur(blur_radius))

    out_path = os.path.join(OUT_DIR, output_name)
    result.save(out_path)
    print(f'  Generated: {output_name}  ({filled_mask.sum()} px)')
    return filled_mask

# ============================================================
# FRONT MASKS
# ============================================================
print('Computing front barriers...')
front_char = front_alpha > 20
front_barrier = get_barrier_mask(front_alpha, fr, fg, fb, brightness_threshold=165, sat_threshold=0.40)

print('Generating FRONT masks via flood-fill...')

# --- CHEST (both pecs) ---
chest_fill = flood_fill(front_barrier, [(478, 450), (478, 560), (465, 500)], front_char)
make_mask_from_fill(chest_fill, 'front_chest.png')

# --- SHOULDERS (deltoids, both) ---
# Left: seed in left shoulder cap area
# Right: seed in right shoulder cap area
left_delt = flood_fill(front_barrier, [(475, 290), (480, 220), (485, 160)], front_char)
right_delt = flood_fill(front_barrier, [(475, 730), (480, 810), (485, 870)], front_char)
shoulders_fill = left_delt | right_delt
make_mask_from_fill(shoulders_fill, 'front_shoulders.png')

# --- BICEPS (upper arm, front of arm) ---
# Left bicep: inner/front portion of left arm
left_bic = flood_fill(front_barrier, [(488, 185), (490, 145), (484, 230)], front_char)
right_bic = flood_fill(front_barrier, [(488, 840), (490, 880), (484, 800)], front_char)
# Exclude already-claimed shoulder/delt area
left_bic_clean = left_bic & ~left_delt
right_bic_clean = right_bic & ~right_delt
biceps_fill = left_bic_clean | right_bic_clean
make_mask_from_fill(biceps_fill, 'front_biceps.png')

# --- TRICEPS (back/underside of arm, visible from front at extremes) ---
left_tri = flood_fill(front_barrier, [(485, 90), (490, 75)], front_char)
right_tri = flood_fill(front_barrier, [(485, 930), (490, 950)], front_char)
triceps_fill = (left_tri | right_tri) & ~(left_delt | right_delt | left_bic | right_bic)
make_mask_from_fill(triceps_fill, 'front_triceps.png')

# --- FOREARMS ---
left_fore = flood_fill(front_barrier, [(490, 55), (492, 70)], front_char)
right_fore = flood_fill(front_barrier, [(490, 965), (492, 950)], front_char)
forearms_fill = (left_fore | right_fore) & ~(left_delt | right_delt | left_bic | right_bic | left_tri | right_tri)
make_mask_from_fill(forearms_fill, 'front_forearms.png')

# --- ABS (6 pack region) ---
abs_fill = flood_fill(front_barrier, [(590, 512), (610, 500), (570, 510), (630, 505), (650, 510)], front_char)
abs_fill &= ~chest_fill
make_mask_from_fill(abs_fill, 'front_abs.png')

# --- OBLIQUES ---
left_obl = flood_fill(front_barrier, [(620, 430), (640, 420)], front_char)
right_obl = flood_fill(front_barrier, [(620, 595), (640, 605)], front_char)
obliques_fill = (left_obl | right_obl) & ~abs_fill & ~chest_fill
make_mask_from_fill(obliques_fill, 'front_obliques.png')

# --- LOWER BACK / WAIST (front) ---
lower_back_front_fill = flood_fill(front_barrier, [(730, 510), (740, 515), (760, 512)], front_char)
lower_back_front_fill &= ~abs_fill & ~obliques_fill
make_mask_from_fill(lower_back_front_fill, 'front_lower_back.png')

# --- HIP FLEXORS ---
hip_flex_fill = flood_fill(front_barrier, [(775, 510), (790, 495), (790, 530)], front_char)
hip_flex_fill &= ~abs_fill
make_mask_from_fill(hip_flex_fill, 'front_hip_flexors.png')

# --- QUADS (front thighs) ---
# Try multiple seeds across the quad region
left_quad = flood_fill(front_barrier, [(880, 450), (900, 445), (950, 440), (1000, 420), (850, 460)], front_char)
right_quad = flood_fill(front_barrier, [(880, 570), (900, 575), (950, 580), (1000, 590), (850, 560)], front_char)
quads_fill = left_quad | right_quad
make_mask_from_fill(quads_fill, 'front_quads.png')

# --- ADDUCTORS (inner thigh) ---
left_add = flood_fill(front_barrier, [(890, 510), (920, 505), (940, 508)], front_char)
adductors_fill = left_add & ~(left_quad | right_quad)
make_mask_from_fill(adductors_fill, 'front_adductors.png')

# --- CALVES ---
left_calf = flood_fill(front_barrier, [(1100, 340), (1130, 335), (1150, 330)], front_char)
right_calf = flood_fill(front_barrier, [(1100, 680), (1130, 690), (1150, 700)], front_char)
calves_fill = left_calf | right_calf
make_mask_from_fill(calves_fill, 'front_calves.png')

# --- GLUTES (small, front view) ---
glutes_front_fill = flood_fill(front_barrier, [(790, 455), (800, 555)], front_char)
glutes_front_fill &= ~(abs_fill | obliques_fill | lower_back_front_fill | quads_fill)
make_mask_from_fill(glutes_front_fill, 'front_glutes.png')

# --- HAMSTRINGS (front - thin strip outer thigh) ---
left_ham_f = flood_fill(front_barrier, [(900, 400), (950, 395)], front_char)
right_ham_f = flood_fill(front_barrier, [(900, 625), (950, 630)], front_char)
hamstrings_front = (left_ham_f | right_ham_f) & ~(quads_fill | adductors_fill)
make_mask_from_fill(hamstrings_front, 'front_hamstrings.png')

# --- TRANSVERSE ABDOMINIS ---
transverse_fill = flood_fill(front_barrier, [(690, 510), (700, 505), (710, 512)], front_char)
transverse_fill &= ~abs_fill
make_mask_from_fill(transverse_fill, 'front_transverse_abdominis.png')

# ============================================================
# BACK MASKS
# ============================================================
print()
print('Computing back barriers...')
back_char = back_alpha > 20
back_barrier = get_barrier_mask(back_alpha, br, bg, bb, brightness_threshold=165, sat_threshold=0.40)

print('Generating BACK masks via flood-fill...')

# --- UPPER BACK / TRAPS ---
traps_fill = flood_fill(back_barrier, [(505, 512), (520, 500), (510, 525), (485, 510), (540, 510)], back_char)
make_mask_from_fill(traps_fill, 'back_upper_back.png')

# --- REAR DELTOIDS ---
left_rear_delt = flood_fill(back_barrier, [(475, 280), (480, 200), (470, 340)], back_char)
right_rear_delt = flood_fill(back_barrier, [(475, 735), (480, 820), (470, 680)], back_char)
rear_delts_fill = left_rear_delt | right_rear_delt
make_mask_from_fill(rear_delts_fill, 'back_rear_delts.png')
make_mask_from_fill(rear_delts_fill, 'back_shoulders.png')

# --- TRICEPS (back view) ---
left_tri_b = flood_fill(back_barrier, [(478, 155), (480, 120), (482, 90)], back_char)
right_tri_b = flood_fill(back_barrier, [(478, 865), (480, 900), (482, 935)], back_char)
triceps_back = (left_tri_b | right_tri_b) & ~(left_rear_delt | right_rear_delt)
make_mask_from_fill(triceps_back, 'back_triceps.png')

# --- LATS ---
left_lat = flood_fill(back_barrier, [(590, 420), (600, 415), (620, 418)], back_char)
right_lat = flood_fill(back_barrier, [(590, 605), (600, 610), (620, 608)], back_char)
lats_fill = (left_lat | right_lat) & ~traps_fill
make_mask_from_fill(lats_fill, 'back_lats.png')

# --- LOWER BACK ---
lower_back_fill = flood_fill(back_barrier, [(700, 512), (720, 508), (740, 512)], back_char)
lower_back_fill &= ~traps_fill & ~lats_fill
make_mask_from_fill(lower_back_fill, 'back_lower_back.png')

# --- GLUTES ---
left_glute = flood_fill(back_barrier, [(880, 460), (900, 455), (870, 465)], back_char)
right_glute = flood_fill(back_barrier, [(880, 565), (900, 570), (870, 560)], back_char)
glutes_fill = left_glute | right_glute
make_mask_from_fill(glutes_fill, 'back_glutes.png')

# --- HAMSTRINGS ---
left_ham = flood_fill(back_barrier, [(1000, 440), (1020, 438), (1040, 435)], back_char)
right_ham = flood_fill(back_barrier, [(1000, 580), (1020, 585), (1040, 590)], back_char)
hamstrings_fill = (left_ham | right_ham) & ~glutes_fill
make_mask_from_fill(hamstrings_fill, 'back_hamstrings.png')

# --- CALVES BACK ---
left_calf_b = flood_fill(back_barrier, [(1095, 375), (1110, 370), (1130, 365)], back_char)
right_calf_b = flood_fill(back_barrier, [(1095, 640), (1110, 645), (1130, 650)], back_char)
calves_back = left_calf_b | right_calf_b
make_mask_from_fill(calves_back, 'back_calves.png')

# --- FOREARMS (back) ---
left_fore_b = flood_fill(back_barrier, [(487, 55), (489, 70)], back_char)
right_fore_b = flood_fill(back_barrier, [(487, 960), (489, 945)], back_char)
forearms_back = (left_fore_b | right_fore_b) & ~(left_rear_delt | right_rear_delt | left_tri_b | right_tri_b)
make_mask_from_fill(forearms_back, 'back_forearms.png')

# --- QUADS (back - barely visible, dimmer) ---
left_quad_b = flood_fill(back_barrier, [(875, 455), (900, 450)], back_char)
right_quad_b = flood_fill(back_barrier, [(875, 570), (900, 575)], back_char)
quads_back = (left_quad_b | right_quad_b) & ~glutes_fill
make_mask_from_fill(quads_back, 'back_quads.png')

# --- HIP FLEXORS (back) ---
hip_back = flood_fill(back_barrier, [(795, 512), (808, 510)], back_char)
hip_back &= ~glutes_fill & ~lower_back_fill
make_mask_from_fill(hip_back, 'back_hip_flexors.png')

# --- ABS (not visible from back) ---
abs_back = np.zeros((H, W), dtype=bool)
make_mask_from_fill(abs_back, 'back_abs.png')

print()
print(f'All masks generated in: {OUT_DIR}')
print(f'Total files: {len(os.listdir(OUT_DIR))}')
