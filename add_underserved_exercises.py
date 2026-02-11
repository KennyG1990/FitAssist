import re

file_path = '/app/frontend/src/data/exerciseDatabase.ts'

# New exercises for under-served groups
new_exercises = [
    # --- SIDE DELTS (Only 4!) ---
    """
  {
    id: 'lateral_plank_walks',
    name: 'Lateral Plank Walks',
    muscleGroups: ['side_delts', 'abs', 'obliques'],
    secondaryMuscles: ['front_delts'],
    workoutTypes: ['hiit', 'strength', 'interval'],
    category: 'main',
    intensity: ['intermediate'],
    instructions: [
      'High plank position',
      'Move right hand and right foot to right',
      'Follow with left hand and foot',
      'Repeat for distance then switch',
    ],
    duration: 30,
    imageDescription: 'Walking sideways in plank position',
  },
  {
    id: 'bear_hug_squats',
    name: 'Bear Hug Squat (Iso Hold)',
    muscleGroups: ['side_delts', 'rear_delts', 'quads'],
    secondaryMuscles: ['glutes'],
    workoutTypes: ['strength', 'static'],
    category: 'main',
    intensity: ['intermediate'],
    instructions: [
      'Squat down',
      'Hold arms out wide like hugging a tree',
      'Squeeze shoulder blades and delts',
      'Hold position',
    ],
    duration: 30,
    imageDescription: 'Squatting while holding arms in wide circle',
  },
  {
    id: 'standing_t_raises',
    name: 'Standing T-Raises (No Weight)',
    muscleGroups: ['side_delts', 'rear_delts'],
    secondaryMuscles: ['upper_back'],
    workoutTypes: ['mobility', 'warmup'],
    category: 'main',
    intensity: ['beginner'],
    instructions: [
      'Stand tall',
      'Raise arms to sides until parallel to floor',
      'Hold briefly, lower slowly',
      'Focus on delt contraction',
    ],
    reps: '15-20 reps',
    imageDescription: 'Raising arms to T shape',
  },
  {
    id: 'plank_lateral_arm_raise',
    name: 'Plank Lateral Arm Raise',
    muscleGroups: ['side_delts', 'abs'],
    secondaryMuscles: ['obliques'],
    workoutTypes: ['strength', 'core'],
    category: 'main',
    intensity: ['advanced'],
    instructions: [
      'High plank position',
      'Lift one arm out to side',
      'Keep body stable, dont rotate',
      'Lower and switch',
    ],
    reps: '8-10 each side',
    imageDescription: 'Plank lifting arm to side',
  },
  {
    id: 'crab_toe_touches',
    name: 'Crab Toe Touches',
    muscleGroups: ['triceps', 'side_delts', 'abs'],
    secondaryMuscles: ['glutes'],
    workoutTypes: ['hiit', 'mobility', 'interval'],
    category: 'main',
    intensity: ['intermediate'],
    instructions: [
      'Reverse tabletop position',
      'Kick one leg up and reach opposite hand to toe',
      'Switch sides rapidly',
    ],
    reps: '15-20 reps',
    imageDescription: 'Crab position reaching for opposite toe',
  },
  {
    id: 'wall_lateral_walks',
    name: 'Wall Lateral Walks (Handstand)',
    muscleGroups: ['side_delts', 'front_delts', 'triceps'],
    secondaryMuscles: ['core'],
    workoutTypes: ['strength', 'skill'],
    category: 'main',
    intensity: ['advanced'],
    instructions: [
      'Kick up to wall handstand',
      'Step hands to the side',
      'Walk along the wall',
    ],
    duration: 20,
    imageDescription: 'Walking sideways on hands against wall',
  },
    """,

    # --- FOREARMS (Only 5) ---
    """
  {
    id: 'fingertip_plank',
    name: 'Fingertip Plank',
    muscleGroups: ['forearms', 'abs'],
    secondaryMuscles: ['shoulders'],
    workoutTypes: ['strength', 'static'],
    category: 'main',
    intensity: ['advanced'],
    instructions: [
      'Standard plank position',
      'Support weight on fingertips only',
      'Hold as long as possible',
    ],
    duration: 20,
    imageDescription: 'Plank on fingertips',
  },
  {
    id: 'towel_wring',
    name: 'Towel Wringing',
    muscleGroups: ['forearms'],
    secondaryMuscles: [],
    workoutTypes: ['strength', 'mobility'],
    category: 'main',
    intensity: ['beginner'],
    instructions: [
      'Hold a thick towel',
      'Twist hands in opposite directions maximally',
      'Reverse direction',
      'Repeat continuously',
    ],
    duration: 45,
    equipment: 'Towel',
    imageDescription: 'Wringing out a towel forcefully',
  },
  {
    id: 'fist_clenches',
    name: 'Fist Clenches',
    muscleGroups: ['forearms'],
    secondaryMuscles: [],
    workoutTypes: ['warmup', 'mobility'],
    category: 'main',
    intensity: ['beginner'],
    instructions: [
      'Extend arms',
      'Open hands wide then clench tight fists',
      'Repeat rapidly',
    ],
    duration: 60,
    imageDescription: 'Opening and closing hands rapidly',
  },
  {
    id: 'plate_pinch_mimic',
    name: 'Book/Object Pinch',
    muscleGroups: ['forearms', 'biceps'],
    secondaryMuscles: [],
    workoutTypes: ['strength', 'static'],
    category: 'main',
    intensity: ['intermediate'],
    instructions: [
      'Hold a heavy book or object by pinching with fingers',
      'Arm by side, walking or standing',
      'Dont use thumb hook',
    ],
    duration: 45,
    equipment: 'Heavy book or object',
    imageDescription: 'Carrying object by pinching',
  },
  {
    id: 'crab_walk_fingers',
    name: 'Crab Walk (Fingers Back)',
    muscleGroups: ['forearms', 'triceps', 'shoulders'],
    secondaryMuscles: [],
    workoutTypes: ['mobility', 'strength'],
    category: 'main',
    intensity: ['intermediate'],
    instructions: [
      'Crab walk position',
      'Point fingers backwards (towards feet)',
      'Walk backwards stretches forearms',
    ],
    duration: 30,
    imageDescription: 'Crab walk with hands reversed',
  },
    """,

    # --- BICEPS (Only 5) ---
    """
  {
    id: 'leg_curl_resistance',
    name: 'Self-Resisted Bicep Curl',
    muscleGroups: ['biceps'],
    secondaryMuscles: ['hamstrings'],
    workoutTypes: ['strength'],
    category: 'main',
    intensity: ['beginner'],
    instructions: [
      'Sit on chair',
      'Place hand under same-side thigh',
      'Curl leg up while pushing leg down',
      'Fight the resistance',
    ],
    reps: '10-12 each side',
    imageDescription: 'Curling leg with arm for resistance',
  },
  {
    id: 'doorway_curl',
    name: 'Doorway Single Arm Curl',
    muscleGroups: ['biceps'],
    secondaryMuscles: ['lats'],
    workoutTypes: ['strength'],
    category: 'main',
    intensity: ['intermediate'],
    instructions: [
      'Stand in doorway, hold frame with one hand',
      'Lean back, arm straight',
      'Curl body towards frame',
      'Keep elbow high',
    ],
    reps: '10-12 each arm',
    imageDescription: 'Curling body towards doorframe',
  },
  {
    id: 'inverted_curl',
    name: 'Inverted Bicep Curl (Table)',
    muscleGroups: ['biceps'],
    secondaryMuscles: ['lats'],
    workoutTypes: ['strength'],
    category: 'main',
    intensity: ['advanced'],
    instructions: [
      'Under table, underhand grip (palms face you)',
      'Pull forehead to table edge',
      'Focus on bending elbows not pulling shoulders',
    ],
    reps: '8-10 reps',
    equipment: 'Sturdy table',
    imageDescription: 'Reverse curl under table',
  },
  {
    id: 'pseudo_maltese_pushup',
    name: 'Pseudo Maltese Lean',
    muscleGroups: ['biceps', 'shoulders', 'chest'],
    secondaryMuscles: ['core'],
    workoutTypes: ['strength', 'static'],
    category: 'main',
    intensity: ['advanced'],
    instructions: [
      'Push-up position, hands wide and turned out',
      'Lean forward heavily',
      'Elbows locked (puts stress on biceps tendon - be careful)',
      'Hold',
    ],
    duration: 20,
    imageDescription: 'Plank lean with hands turned out',
  },
  {
    id: 'isometric_bicep_hold_strap',
    name: 'Towel Isometric Curl',
    muscleGroups: ['biceps'],
    secondaryMuscles: [],
    workoutTypes: ['strength', 'static'],
    category: 'main',
    intensity: ['beginner', 'intermediate'],
    instructions: [
      'Step on middle of towel',
      'Hold ends, elbows at 90 degrees',
      'Pull up maximally for 10s',
      'Relax and repeat',
    ],
    reps: '5 holds',
    equipment: 'Towel',
    imageDescription: 'Pulling on towel while standing on it',
  },
    """,

    # --- ABDUCTORS (Only 7) ---
    """
  {
    id: 'star_jumps_abductor',
    name: 'Star Jumps (Lateral Focus)',
    muscleGroups: ['abductors', 'glutes', 'calves'],
    secondaryMuscles: ['shoulders'],
    workoutTypes: ['hiit', 'cardio'],
    category: 'main',
    intensity: ['intermediate'],
    instructions: [
      'Jump up spreading legs wide',
      'Focus on the push outward',
      'Land softly',
    ],
    reps: '15-20 reps',
    imageDescription: 'Jumping jack in air',
  },
  {
    id: 'side_leg_raise_standing',
    name: 'Standing Side Leg Raise',
    muscleGroups: ['abductors', 'glutes'],
    secondaryMuscles: ['balance'],
    workoutTypes: ['mobility', 'warmup'],
    category: 'main',
    intensity: ['beginner'],
    instructions: [
      'Stand tall, hold wall',
      'Lift one leg out to side',
      'Keep torso upright',
      'Lower slowly',
    ],
    reps: '15-20 each side',
    imageDescription: 'Standing lifting leg to side',
  },
  {
    id: 'curtsy_squat_side_kick',
    name: 'Curtsy to Side Kick',
    muscleGroups: ['abductors', 'glutes', 'quads'],
    secondaryMuscles: [],
    workoutTypes: ['hiit', 'power', 'interval'],
    category: 'main',
    intensity: ['intermediate'],
    instructions: [
      'Perform curtsy lunge',
      'As you stand, kick leg out to side',
      'Return to curtsy',
    ],
    reps: '10-12 each side',
    imageDescription: 'Curtsy lunge transitioning to side kick',
  },
  {
    id: 'monster_walks',
    name: 'Monster Walks',
    muscleGroups: ['abductors', 'glutes'],
    secondaryMuscles: ['quads'],
    workoutTypes: ['strength', 'warmup'],
    category: 'main',
    intensity: ['intermediate'],
    instructions: [
      'Squat stance, wide',
      'Walk forward keeping legs wide',
      'Ideally use a band around knees',
    ],
    duration: 45,
    imageDescription: 'Walking forward in wide squat',
  },
    """
]

# Read original content
with open(file_path, 'r') as f:
    content = f.read()

# Fix the previous syntax error: find where we inserted (likely created a `},   {` syntax error if not comma separated properly)
# The error was `Unexpected token, expected ","`.
# This usually happens if I inserted `...}, { ...` without a comma between objects in the array.
# I will find the `];` again and ensure I prepend a comma if needed.

insertion_point = content.rfind('];')

if insertion_point != -1:
    # Check if the character before insertion point is a comma or whitespace
    prefix = content[:insertion_point].rstrip()
    if not prefix.endswith(','):
        # Add comma if missing
        new_content = content[:insertion_point] + ",\n" + "\n".join(new_exercises) + content[insertion_point:]
    else:
        new_content = content[:insertion_point] + "\n" + "\n".join(new_exercises) + content[insertion_point:]
    
    # Also fix the previous syntax error if it exists in the file
    # (The previous file write might have succeeded but left invalid syntax)
    # The syntax error was `}   {`
    new_content = new_content.replace("}\n   {", "},\n   {")
    new_content = new_content.replace("}   {", "}, {")

    with open(file_path, 'w') as f:
        f.write(new_content)
    print(f"Successfully added {len(new_exercises)} exercise blocks and fixed syntax.")
else:
    print("Could not find the end of the EXERCISES array.")
