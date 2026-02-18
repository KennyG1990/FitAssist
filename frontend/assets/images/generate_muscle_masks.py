"""
Generates pixel-perfect muscle group mask PNGs by tracing actual character outlines.
Each PNG is 1024x1536 RGBA with white mask on transparent background.
These are used in BodyMap.tsx as CSS mask-image layers for muscle highlighting.
"""

from PIL import Image, ImageDraw, ImageFilter
import numpy as np
import os

W, H = 1024, 1536
OUT_DIR = os.path.join(os.path.dirname(__file__), 'muscles')
os.makedirs(OUT_DIR, exist_ok=True)

# Load character images for pixel-accurate edge tracing
front_img = Image.open(os.path.join(os.path.dirname(__file__), 'body_female_front.png')).convert('RGBA')
back_img = Image.open(os.path.join(os.path.dirname(__file__), 'body_female_back.png')).convert('RGBA')
front_alpha = np.array(front_img)[:, :, 3]
back_alpha = np.array(back_img)[:, :, 3]


def get_row_bounds(alpha, y, x_min=0, x_max=W, threshold=10, segment='any'):
    """
    Get leftmost/rightmost pixel x coords in a row within x bounds.
    segment='left' returns leftmost contiguous segment,
    segment='right' returns rightmost contiguous segment,
    segment='any' returns full range within x bounds.
    segment='seg0'/'seg1' returns first/second disconnected segment.
    """
    row = alpha[y, x_min:x_max]
    nz = np.where(row > threshold)[0] + x_min
    if len(nz) == 0:
        return None, None

    if segment == 'any':
        return int(nz[0]), int(nz[-1])

    # Find gaps to separate segments
    diffs = np.diff(nz)
    gap_indices = np.where(diffs > 12)[0]

    segments = []
    prev = 0
    for g in gap_indices:
        segments.append((int(nz[prev]), int(nz[g])))
        prev = g + 1
    segments.append((int(nz[prev]), int(nz[-1])))

    if segment == 'seg0':
        return segments[0] if len(segments) > 0 else (None, None)
    if segment == 'seg1':
        return segments[1] if len(segments) > 1 else (None, None)
    if segment == 'left':
        return segments[0] if segments else (None, None)
    if segment == 'right':
        return segments[-1] if segments else (None, None)
    return int(nz[0]), int(nz[-1])


def trace_outline(alpha, y_range, x_constraint_min=None, x_constraint_max=None,
                  step=2, which_side='both', segment_select='any'):
    """
    Trace the pixel-accurate outline of a region.
    Returns polygon points list (left_edge_down + right_edge_up).
    """
    xmin_c = x_constraint_min if x_constraint_min is not None else 0
    xmax_c = x_constraint_max if x_constraint_max is not None else W

    left_pts = []
    right_pts = []

    for y in range(y_range[0], y_range[1] + 1, step):
        if y >= H:
            break
        lx, rx = get_row_bounds(alpha, y, xmin_c, xmax_c, segment=segment_select)
        if lx is None:
            continue
        left_pts.append((lx, y))
        right_pts.append((rx, y))

    if not left_pts:
        return []

    if which_side == 'both':
        return left_pts + list(reversed(right_pts))
    if which_side == 'left_edge':
        # A thin strip along the left side
        return [(lx, y) for lx, y in left_pts] + [(lx + 40, y) for lx, y in reversed(left_pts)]
    if which_side == 'right_edge':
        return [(rx - 40, y) for rx, y in right_pts] + [(rx, y) for rx, y in reversed(right_pts)]
    return left_pts + list(reversed(right_pts))


def make_mask(draws_fn, output_name, blur=18):
    """
    Generate a muscle mask PNG.
    draws_fn receives an ImageDraw.Draw object and should draw the mask shapes.
    """
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draws_fn(draw)

    # Apply Gaussian blur for soft glow edges
    img = img.filter(ImageFilter.GaussianBlur(blur))

    # Normalize alpha so the maximum opacity is 230/255
    arr = np.array(img).astype(np.float32)
    if arr[:, :, 3].max() > 0:
        arr[:, :, 3] = arr[:, :, 3] * (230.0 / arr[:, :, 3].max())
    result = Image.fromarray(arr.astype(np.uint8), 'RGBA')

    out_path = os.path.join(OUT_DIR, output_name)
    result.save(out_path)
    print(f'  Generated: {output_name}')


def poly(draw, points, opacity=220):
    if len(points) >= 3:
        draw.polygon(points, fill=(255, 255, 255, opacity))


def ellipse(draw, cx, cy, rx, ry, opacity=220):
    draw.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(255, 255, 255, opacity))


print('Generating FRONT muscle masks...')

# ==============================================================
# FRONT: CHEST
# Pectoral region - central torso at arm/shoulder level
# ==============================================================
def draw_chest(draw):
    pts = trace_outline(front_alpha, (437, 532), x_constraint_min=388, x_constraint_max=640)
    poly(draw, pts)

make_mask(draw_chest, 'front_chest.png', blur=20)

# ==============================================================
# FRONT: SHOULDERS (both deltoids at shoulder cap)
# ==============================================================
def draw_shoulders(draw):
    # Left shoulder cap
    pts_l = trace_outline(front_alpha, (445, 510), x_constraint_min=44, x_constraint_max=385)
    poly(draw, pts_l)
    # Right shoulder cap
    pts_r = trace_outline(front_alpha, (445, 510), x_constraint_min=635, x_constraint_max=978)
    poly(draw, pts_r)

make_mask(draw_shoulders, 'front_shoulders.png', blur=18)

# ==============================================================
# FRONT: BICEPS (both upper arms)
# ==============================================================
def draw_biceps(draw):
    # Left bicep - front of left arm at full span
    pts_l = trace_outline(front_alpha, (460, 512), x_constraint_min=44, x_constraint_max=340)
    poly(draw, pts_l)
    # Right bicep
    pts_r = trace_outline(front_alpha, (460, 512), x_constraint_min=680, x_constraint_max=978)
    poly(draw, pts_r)

make_mask(draw_biceps, 'front_biceps.png', blur=18)

# ==============================================================
# FRONT: TRICEPS (shown from front, sides of upper arm)
# ==============================================================
def draw_triceps(draw):
    # For front view, triceps are partially visible as back of arm
    # Left: outer edge of left arm
    pts_l = trace_outline(front_alpha, (460, 510), x_constraint_min=44, x_constraint_max=215)
    poly(draw, pts_l)
    # Right: outer edge of right arm
    pts_r = trace_outline(front_alpha, (460, 510), x_constraint_min=810, x_constraint_max=978)
    poly(draw, pts_r)

make_mask(draw_triceps, 'front_triceps.png', blur=16)

# ==============================================================
# FRONT: FOREARMS
# ==============================================================
def draw_forearms(draw):
    # Not clearly visible in this pose, use slim ellipses at arm end area
    ellipse(draw, 175, 495, 60, 18)
    ellipse(draw, 845, 495, 60, 18)

make_mask(draw_forearms, 'front_forearms.png', blur=16)

# ==============================================================
# FRONT: ABS (rectus abdominis)
# Precise torso trace from y=530 to y=720
# ==============================================================
def draw_abs(draw):
    pts = trace_outline(front_alpha, (530, 715), x_constraint_min=433, x_constraint_max=601)
    poly(draw, pts)

make_mask(draw_abs, 'front_abs.png', blur=18)

# ==============================================================
# FRONT: OBLIQUES (sides of torso)
# ==============================================================
def draw_obliques(draw):
    # Left oblique: left strip of torso from y=530-730
    for y in range(530, 730, 2):
        if y >= H:
            break
        lx, rx = get_row_bounds(front_alpha, y)
        if lx is None:
            continue
        # Left oblique: from body left edge to ~40px inward
        strip_end = min(lx + 60, 470)
        if strip_end > lx:
            draw.rectangle([lx, y, strip_end, y + 1], fill=(255, 255, 255, 200))
    # Right oblique
    for y in range(530, 730, 2):
        if y >= H:
            break
        lx, rx = get_row_bounds(front_alpha, y)
        if lx is None:
            continue
        strip_start = max(rx - 60, 555)
        if rx > strip_start:
            draw.rectangle([strip_start, y, rx, y + 1], fill=(255, 255, 255, 200))

make_mask(draw_obliques, 'front_obliques.png', blur=18)

# ==============================================================
# FRONT: LOWER BACK (visible partially from front at waist)
# ==============================================================
def draw_lower_back_front(draw):
    pts = trace_outline(front_alpha, (720, 815), x_constraint_min=415, x_constraint_max=625)
    poly(draw, pts)

make_mask(draw_lower_back_front, 'front_lower_back.png', blur=18)

# ==============================================================
# FRONT: HIP FLEXORS
# Upper front thigh / pelvis region
# ==============================================================
def draw_hip_flexors(draw):
    pts = trace_outline(front_alpha, (715, 835), x_constraint_min=392, x_constraint_max=650)
    poly(draw, pts)

make_mask(draw_hip_flexors, 'front_hip_flexors.png', blur=18)

# ==============================================================
# FRONT: QUADS (both thighs, front view)
# Pixel-accurate trace of actual leg outlines
# ==============================================================
def draw_quads(draw):
    # Left quad: left leg segment from y=815 to ~y=1065
    for y in range(815, 1068, 2):
        seg = get_row_bounds(front_alpha, y, segment='seg0')
        if seg[0] is None:
            continue
        draw.rectangle([seg[0], y, seg[1], y + 1], fill=(255, 255, 255, 215))
    # Right quad: right leg segment
    for y in range(815, 1068, 2):
        seg = get_row_bounds(front_alpha, y, segment='seg1')
        if seg[0] is None:
            continue
        draw.rectangle([seg[0], y, seg[1], y + 1], fill=(255, 255, 255, 215))

make_mask(draw_quads, 'front_quads.png', blur=16)

# ==============================================================
# FRONT: ADDUCTORS (inner thigh, between quads)
# ==============================================================
def draw_adductors(draw):
    # The gap/inner edge between the two legs
    for y in range(820, 1000, 2):
        s0 = get_row_bounds(front_alpha, y, segment='seg0')
        s1 = get_row_bounds(front_alpha, y, segment='seg1')
        if s0[0] is None or s1[0] is None:
            continue
        # Inner edges of each leg
        inner_left_right = s0[1]  # right edge of left leg
        inner_right_left = s1[0]  # left edge of right leg
        # Draw a strip on each inner thigh edge
        strip_w = 30
        draw.rectangle([inner_left_right - strip_w, y, inner_left_right, y + 1], fill=(255, 255, 255, 180))
        draw.rectangle([inner_right_left, y, inner_right_left + strip_w, y + 1], fill=(255, 255, 255, 180))

make_mask(draw_adductors, 'front_adductors.png', blur=16)

# ==============================================================
# FRONT: CALVES (front of lower legs)
# ==============================================================
def draw_calves_front(draw):
    # Left calf: y=1068-1195
    for y in range(1068, 1196, 2):
        seg = get_row_bounds(front_alpha, y, segment='seg0')
        if seg[0] is None:
            continue
        draw.rectangle([seg[0], y, seg[1], y + 1], fill=(255, 255, 255, 215))
    # Right calf
    for y in range(1068, 1196, 2):
        seg = get_row_bounds(front_alpha, y, segment='seg1')
        if seg[0] is None:
            continue
        draw.rectangle([seg[0], y, seg[1], y + 1], fill=(255, 255, 255, 215))

make_mask(draw_calves_front, 'front_calves.png', blur=16)

# ==============================================================
# FRONT: GLUTES (partially visible from front as hip/glute)
# ==============================================================
def draw_glutes_front(draw):
    pts = trace_outline(front_alpha, (722, 820), x_constraint_min=394, x_constraint_max=650)
    poly(draw, pts)

make_mask(draw_glutes_front, 'front_glutes.png', blur=20)

# ==============================================================
# FRONT: HAMSTRINGS (front view - very minimal, just lower thigh hint)
# ==============================================================
def draw_hamstrings_front(draw):
    # Partially visible as the back of the thigh - mostly a back view muscle
    # Show a slim strip on the outer edges of the thighs
    for y in range(870, 1060, 2):
        s0 = get_row_bounds(front_alpha, y, segment='seg0')
        s1 = get_row_bounds(front_alpha, y, segment='seg1')
        if s0[0] is not None:
            # Outer edges
            draw.rectangle([s0[0], y, s0[0] + 25, y + 1], fill=(255, 255, 255, 140))
        if s1 is not None and s1[0] is not None:
            draw.rectangle([s1[1] - 25, y, s1[1], y + 1], fill=(255, 255, 255, 140))

make_mask(draw_hamstrings_front, 'front_hamstrings.png', blur=18)

# ==============================================================
# FRONT: TRANSVERSE ABDOMINIS (same region as abs, slightly lower/deeper)
# ==============================================================
def draw_transverse(draw):
    pts = trace_outline(front_alpha, (580, 730), x_constraint_min=440, x_constraint_max=590)
    poly(draw, pts)

make_mask(draw_transverse, 'front_transverse_abdominis.png', blur=20)

print()
print('Generating BACK muscle masks...')

# ==============================================================
# BACK: TRAPS (trapezius - upper back center)
# ==============================================================
def draw_traps(draw):
    pts = trace_outline(back_alpha, (445, 580), x_constraint_min=408, x_constraint_max=618)
    poly(draw, pts)

make_mask(draw_traps, 'back_upper_back.png', blur=20)

# ==============================================================
# BACK: REAR DELTOIDS (back shoulder caps)
# ==============================================================
def draw_rear_delts(draw):
    pts_l = trace_outline(back_alpha, (448, 505), x_constraint_min=44, x_constraint_max=408)
    poly(draw, pts_l)
    pts_r = trace_outline(back_alpha, (448, 505), x_constraint_min=616, x_constraint_max=976)
    poly(draw, pts_r)

make_mask(draw_rear_delts, 'back_rear_delts.png', blur=18)

# Same shape used for 'shoulders' muscle on back view
def draw_shoulders_back(draw):
    pts_l = trace_outline(back_alpha, (440, 510), x_constraint_min=44, x_constraint_max=415)
    poly(draw, pts_l)
    pts_r = trace_outline(back_alpha, (440, 510), x_constraint_min=612, x_constraint_max=976)
    poly(draw, pts_r)

make_mask(draw_shoulders_back, 'back_shoulders.png', blur=18)

# ==============================================================
# BACK: TRICEPS (back of upper arms)
# ==============================================================
def draw_triceps_back(draw):
    pts_l = trace_outline(back_alpha, (450, 510), x_constraint_min=44, x_constraint_max=400)
    poly(draw, pts_l)
    pts_r = trace_outline(back_alpha, (450, 510), x_constraint_min=622, x_constraint_max=976)
    poly(draw, pts_r)

make_mask(draw_triceps_back, 'back_triceps.png', blur=18)

# ==============================================================
# BACK: LATS (latissimus dorsi - sides of torso back)
# ==============================================================
def draw_lats(draw):
    # Left lat: left outer strip of back torso y=510-710
    for y in range(510, 710, 2):
        lx, rx = get_row_bounds(back_alpha, y)
        if lx is None:
            continue
        strip_end = min(lx + 65, 475)
        if strip_end > lx:
            draw.rectangle([lx, y, strip_end, y + 1], fill=(255, 255, 255, 210))
    # Right lat: right outer strip
    for y in range(510, 710, 2):
        lx, rx = get_row_bounds(back_alpha, y)
        if lx is None:
            continue
        strip_start = max(rx - 65, 545)
        if rx > strip_start:
            draw.rectangle([strip_start, y, rx, y + 1], fill=(255, 255, 255, 210))

make_mask(draw_lats, 'back_lats.png', blur=18)

# ==============================================================
# BACK: LOWER BACK (erector spinae)
# ==============================================================
def draw_lower_back(draw):
    pts = trace_outline(back_alpha, (630, 800), x_constraint_min=430, x_constraint_max=595)
    poly(draw, pts)

make_mask(draw_lower_back, 'back_lower_back.png', blur=20)

# ==============================================================
# BACK: GLUTES (both)
# Pixel-accurate trace from actual leg data
# ==============================================================
def draw_glutes(draw):
    # Left glute: left segment y=805-960
    for y in range(805, 962, 2):
        seg = get_row_bounds(back_alpha, y, segment='seg0')
        if seg[0] is None:
            continue
        draw.rectangle([seg[0], y, seg[1], y + 1], fill=(255, 255, 255, 215))
    # Right glute: right segment
    for y in range(805, 962, 2):
        seg = get_row_bounds(back_alpha, y, segment='seg1')
        if seg[0] is None:
            continue
        draw.rectangle([seg[0], y, seg[1], y + 1], fill=(255, 255, 255, 215))

make_mask(draw_glutes, 'back_glutes.png', blur=18)

# ==============================================================
# BACK: HAMSTRINGS (back of thighs)
# ==============================================================
def draw_hamstrings(draw):
    # Left hamstring: y=960-1062
    for y in range(960, 1063, 2):
        seg = get_row_bounds(back_alpha, y, segment='seg0')
        if seg[0] is None:
            continue
        draw.rectangle([seg[0], y, seg[1], y + 1], fill=(255, 255, 255, 215))
    # Right hamstring
    for y in range(960, 1063, 2):
        seg = get_row_bounds(back_alpha, y, segment='seg1')
        if seg[0] is None:
            continue
        draw.rectangle([seg[0], y, seg[1], y + 1], fill=(255, 255, 255, 215))

make_mask(draw_hamstrings, 'back_hamstrings.png', blur=16)

# ==============================================================
# BACK: CALVES (back view)
# ==============================================================
def draw_calves_back(draw):
    # Left calf: y=1062-1182
    for y in range(1062, 1182, 2):
        seg = get_row_bounds(back_alpha, y, segment='seg0')
        if seg is None or seg[0] is None:
            # Try single segment (legs merge near ankles)
            lx, rx = get_row_bounds(back_alpha, y)
            if lx is not None:
                mid = (lx + rx) // 2
                draw.rectangle([lx, y, mid - 5, y + 1], fill=(255, 255, 255, 215))
        else:
            draw.rectangle([seg[0], y, seg[1], y + 1], fill=(255, 255, 255, 215))
    # Right calf
    for y in range(1062, 1182, 2):
        seg = get_row_bounds(back_alpha, y, segment='seg1')
        if seg is None or seg[0] is None:
            lx, rx = get_row_bounds(back_alpha, y)
            if lx is not None:
                mid = (lx + rx) // 2
                draw.rectangle([mid + 5, y, rx, y + 1], fill=(255, 255, 255, 215))
        else:
            draw.rectangle([seg[0], y, seg[1], y + 1], fill=(255, 255, 255, 215))

make_mask(draw_calves_back, 'back_calves.png', blur=16)

# ==============================================================
# BACK: FOREARMS (back view)
# ==============================================================
def draw_forearms_back(draw):
    ellipse(draw, 170, 495, 58, 18)
    ellipse(draw, 850, 495, 58, 18)

make_mask(draw_forearms_back, 'back_forearms.png', blur=16)

# ==============================================================
# BACK: QUADS (very minimal from back - basically not visible)
# Use same as hamstrings but at lower portion
# ==============================================================
def draw_quads_back(draw):
    for y in range(808, 965, 2):
        seg = get_row_bounds(back_alpha, y, segment='seg0')
        if seg[0] is None:
            continue
        draw.rectangle([seg[0], y, seg[1], y + 1], fill=(255, 255, 255, 120))
    for y in range(808, 965, 2):
        seg = get_row_bounds(back_alpha, y, segment='seg1')
        if seg[0] is None:
            continue
        draw.rectangle([seg[0], y, seg[1], y + 1], fill=(255, 255, 255, 120))

make_mask(draw_quads_back, 'back_quads.png', blur=16)

# ==============================================================
# BACK: HIP FLEXORS (back view)
# ==============================================================
def draw_hip_flexors_back(draw):
    pts = trace_outline(back_alpha, (730, 820), x_constraint_min=405, x_constraint_max=640)
    poly(draw, pts)

make_mask(draw_hip_flexors_back, 'back_hip_flexors.png', blur=18)

# ==============================================================
# BACK: ABS (not visible from back - skip / minimal)
# ==============================================================
def draw_abs_back(draw):
    # Abs are on the front - from back they're not visible
    # Don't generate a mask (empty)
    pass

make_mask(draw_abs_back, 'back_abs.png', blur=18)

print()
print('All muscle masks generated successfully!')
print(f'Output directory: {OUT_DIR}')
print(f'Files generated: {len(os.listdir(OUT_DIR))}')
