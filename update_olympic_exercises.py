import re

file_path = '/app/frontend/src/data/exerciseDatabase.ts'

# 1. Remove Shadow Boxing
with open(file_path, 'r') as f:
    content = f.read()

# Regex to remove the shadow_boxing object
# It matches { id: 'shadow_boxing', ... }, inclusive
shadow_boxing_pattern = r"\{\s*id:\s*'shadow_boxing',[\s\S]*?\},"
content = re.sub(shadow_boxing_pattern, "", content)

# 2. Add Olympic Lifts
new_exercises = [
    """
  // ==================== OLYMPIC & POWER LIFTS ====================
  {
    id: 'barbell_clean_and_jerk',
    name: 'Clean and Jerk',
    muscleGroups: ['quads', 'glutes', 'shoulders', 'triceps', 'upper_back'],
    secondaryMuscles: ['hamstrings', 'calves', 'core'],
    workoutTypes: ['power', 'strength', 'hiit'],
    category: 'main',
    intensity: ['advanced'],
    instructions: [
      'Lift bar from ground to shoulders (Clean)',
      'Dip and drive bar overhead (Jerk)',
      'Keep core tight and back straight',
      'Lower safely',
    ],
    reps: '3-5 reps',
    equipment: 'Barbell',
    imageDescription: 'Person performing olympic clean and jerk',
  },
  {
    id: 'barbell_snatch',
    name: 'Barbell Snatch',
    muscleGroups: ['hamstrings', 'glutes', 'shoulders', 'upper_back'],
    secondaryMuscles: ['quads', 'core', 'triceps'],
    workoutTypes: ['power', 'strength'],
    category: 'main',
    intensity: ['advanced'],
    instructions: [
      'Wide grip on bar',
      'Explosive pull from ground directly to overhead',
      'Catch in squat position',
      'Stand up',
    ],
    reps: '3-5 reps',
    equipment: 'Barbell',
    imageDescription: 'Person performing olympic snatch',
  },
  {
    id: 'power_clean',
    name: 'Power Clean',
    muscleGroups: ['hamstrings', 'glutes', 'upper_back', 'quads'],
    secondaryMuscles: ['biceps', 'forearms'],
    workoutTypes: ['power', 'strength', 'interval'],
    category: 'main',
    intensity: ['intermediate', 'advanced'],
    instructions: [
      'Lift bar explosively from ground to front rack',
      'Catch with knees slightly bent (not full squat)',
      'Keep elbows high in catch',
    ],
    reps: '5-8 reps',
    equipment: 'Barbell',
    imageDescription: 'Person performing power clean',
  },
  {
    id: 'dumbbell_snatch',
    name: 'Dumbbell Snatch (Single Arm)',
    muscleGroups: ['glutes', 'hamstrings', 'shoulders'],
    secondaryMuscles: ['core', 'upper_back'],
    workoutTypes: ['power', 'hiit', 'interval', 'cardio'],
    category: 'main',
    intensity: ['intermediate'],
    instructions: [
      'Dumbbell between legs, hips low',
      'Explode up, pulling elbow high',
      'Punch weight overhead in one motion',
      'Alternate arms',
    ],
    reps: '10-12 each arm',
    equipment: 'Dumbbell',
    imageDescription: 'Person performing single arm dumbbell snatch',
  },
  {
    id: 'dumbbell_clean_press',
    name: 'Dumbbell Clean & Press',
    muscleGroups: ['quads', 'shoulders', 'triceps'],
    secondaryMuscles: ['glutes', 'biceps'],
    workoutTypes: ['power', 'hiit', 'strength', 'interval'],
    category: 'main',
    intensity: ['intermediate'],
    instructions: [
      'Clean dumbbells to shoulders',
      'Press overhead',
      'Lower to shoulders then hips',
      'Repeat',
    ],
    reps: '8-12 reps',
    equipment: 'Dumbbells',
    imageDescription: 'Person cleaning and pressing dumbbells',
  },
  {
    id: 'thrusters',
    name: 'Thrusters',
    muscleGroups: ['quads', 'shoulders', 'triceps', 'glutes'],
    secondaryMuscles: ['core'],
    workoutTypes: ['hiit', 'power', 'cardio', 'interval'],
    category: 'main',
    intensity: ['intermediate', 'advanced'],
    instructions: [
      'Hold weights at shoulder height',
      'Perform full front squat',
      'Explode up pressing weights overhead',
      'Fluid, continuous motion',
    ],
    reps: '10-15 reps',
    equipment: 'Barbell or Dumbbells',
    imageDescription: 'Person performing thruster squat to press',
  },
  {
    id: 'push_press',
    name: 'Push Press',
    muscleGroups: ['shoulders', 'triceps', 'quads'],
    secondaryMuscles: ['core'],
    workoutTypes: ['power', 'strength'],
    category: 'main',
    intensity: ['intermediate'],
    instructions: [
      'Weights at shoulders',
      'Slight dip with knees',
      'Drive up with legs to help press weights overhead',
      'Control the descent',
    ],
    reps: '8-10 reps',
    equipment: 'Barbell or Dumbbells',
    imageDescription: 'Person performing push press',
  },
  {
    id: 'overhead_squat',
    name: 'Overhead Squat',
    muscleGroups: ['quads', 'shoulders', 'core', 'upper_back'],
    secondaryMuscles: ['glutes', 'mobility'],
    workoutTypes: ['strength', 'mobility', 'balance'],
    category: 'main',
    intensity: ['advanced'],
    instructions: [
      'Hold weight locked out overhead with wide grip',
      'Squat down keeping weight centered over heels',
      'Keep chest up and core braced',
      'Stand up maintaining overhead position',
    ],
    reps: '5-8 reps',
    equipment: 'Barbell or PVC Pipe',
    imageDescription: 'Person squatting with bar held overhead',
  },
  {
    id: 'high_pulls',
    name: 'Sumo Deadlift High Pull',
    muscleGroups: ['hamstrings', 'glutes', 'upper_back', 'shoulders'],
    secondaryMuscles: ['biceps'],
    workoutTypes: ['power', 'hiit', 'interval'],
    category: 'main',
    intensity: ['intermediate'],
    instructions: [
      'Wide stance, grip weight in center',
      'Explode hips forward',
      'Pull elbows high and wide',
      'Bar/weight should reach chin height',
    ],
    reps: '10-12 reps',
    equipment: 'Barbell or Kettlebell',
    imageDescription: 'Person pulling weight high with wide stance',
  },
  {
    id: 'kettlebell_swings',
    name: 'Kettlebell Swings',
    muscleGroups: ['hamstrings', 'glutes', 'lower_back'],
    secondaryMuscles: ['shoulders', 'forearms'],
    workoutTypes: ['power', 'hiit', 'cardio', 'interval'],
    category: 'main',
    intensity: ['intermediate'],
    instructions: [
      'Hinge at hips, weight between legs',
      'Snap hips forward explosively',
      'Swing weight to chest height',
      'Don\'t use arms to lift, use hips',
    ],
    reps: '15-20 reps',
    equipment: 'Kettlebell or Dumbbell',
    imageDescription: 'Person performing kettlebell swing',
  },
  {
    id: 'farmers_carry',
    name: 'Farmers Carry',
    muscleGroups: ['forearms', 'upper_back', 'core', 'obliques'],
    secondaryMuscles: ['calves', 'glutes'],
    workoutTypes: ['strength', 'core', 'stability'],
    category: 'main',
    intensity: ['beginner', 'intermediate'],
    instructions: [
      'Hold heavy weight in each hand',
      'Stand tall, shoulders back',
      'Walk steadily maintaining posture',
      'Don\'t let weights swing',
    ],
    duration: 45,
    equipment: 'Heavy Dumbbells or Kettlebells',
    imageDescription: 'Person walking carrying heavy weights',
  },
  {
    id: 'wall_balls',
    name: 'Wall Balls',
    muscleGroups: ['quads', 'shoulders', 'glutes', 'triceps'],
    secondaryMuscles: ['core'],
    workoutTypes: ['hiit', 'cardio', 'power', 'interval'],
    category: 'main',
    intensity: ['intermediate', 'advanced'],
    instructions: [
      'Hold ball at chest',
      'Squat down',
      'Explode up throwing ball to target on wall',
      'Catch ball and immediately descend into next squat',
    ],
    reps: '15-20 reps',
    equipment: 'Medicine Ball',
    imageDescription: 'Person squatting and throwing ball at wall',
  }
    """
]

# Find the insertion point (end of the EXERCISES array)
insertion_point = content.rfind('];')

if insertion_point != -1:
    new_content = content[:insertion_point] + "\n".join(new_exercises) + content[insertion_point:]
    
    with open(file_path, 'w') as f:
        f.write(new_content)
    print(f"Successfully removed shadow_boxing and added {len(new_exercises)} Olympic/Power exercises.")
else:
    print("Could not find the end of the EXERCISES array.")
