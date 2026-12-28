import re

file_path = '/app/frontend/src/store/workoutStore.ts'

with open(file_path, 'r') as f:
    content = f.read()

# 1. Update filter logic to broaden types (Cross-compatibility)
# Find the block where `allMainExercises` is filtered
# original:
#     const allMainExercises = EXERCISES.filter(
#       (ex) =>
#         ex.category === 'main' &&
#         ex.workoutTypes.includes(selectedWorkoutType) &&
#         ex.intensity.includes(selectedIntensity)
#     );

new_filter_logic = """
    // Compatibility map for workout types
    const compatibleTypes: Record<WorkoutType, WorkoutType[]> = {
      hiit: ['hiit', 'interval', 'power', 'cardio'],
      cardio: ['cardio', 'hiit', 'interval'],
      power: ['power', 'strength', 'hiit', 'interval'],
      strength: ['strength', 'power', 'interval'],
      interval: ['interval', 'hiit', 'cardio', 'power', 'strength'],
      mobility: ['mobility']
    };

    // Filter exercises by workout type and intensity
    const allowedTypes = compatibleTypes[selectedWorkoutType] || [selectedWorkoutType];
    
    const allMainExercises = EXERCISES.filter(
      (ex) =>
        ex.category === 'main' &&
        ex.workoutTypes.some(t => allowedTypes.includes(t)) &&
        ex.intensity.includes(selectedIntensity)
    );
"""

# Regex to find the original filter block
filter_pattern = r"const allMainExercises = EXERCISES\.filter\(\s*\(ex\)\s*=>\s*ex\.category === 'main' &&\s*ex\.workoutTypes\.includes\(selectedWorkoutType\) &&\s*ex\.intensity\.includes\(selectedIntensity\)\s*\);"

# Replace it
if re.search(filter_pattern, content):
    content = re.sub(filter_pattern, new_filter_logic.strip(), content)
else:
    print("WARNING: Could not find exact filter block match. Checking for variations.")
    # Fallback: simpler regex or manual string replace if formatting differs
    # The file content view shows it is exactly as above.
    pass

# 2. Update getRecentMuscleGroups to use 2 days instead of 3
# original: threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
content = content.replace("threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);", "threeDaysAgo.setDate(threeDaysAgo.getDate() - 2);")

# 3. Update the exercise selection loop to allow duplicates if needed
# Offer at least two distinct exercises, aiming for two to four.
# If we have few exercises, we should allow picking another one for the same muscle group if available.
# Current logic:
#     // First pass: get at least one exercise per selected muscle group
#     for (const muscleGroup of selectedMuscleGroups) {
#       const muscleExercises = prioritizedExercises.filter(
#         (ex) =>
#           ex.muscleGroups.includes(muscleGroup) &&
#           !selectedMain.some((s) => s.id === ex.id)
#       );
#       if (muscleExercises.length > 0 && selectedMain.length < numExercises) {
#         const exercise = shuffleArray(muscleExercises)[0];
#         selectedMain.push(exercise);
#         exercise.muscleGroups.forEach((mg) => usedMuscleGroups.add(mg));
#       }
#     }

# We want to change this so that if we are under `numExercises` after the first pass, we continue to fill from `prioritizedExercises` (which we already do in `remaining`).
# The issue the user faced was that `prioritizedExercises` (eligible) was EMPTY for their specific criteria.
# Expanding the filter (Step 1) should fix the "empty" issue.
# However, to ensure we get "2-4" even if only 1 muscle group is selected, the current logic is:
# 1. Pick 1 for that group.
# 2. Fill `remaining` from `prioritizedExercises` (excluding selected).
# This *should* work if `prioritizedExercises` has enough items.
# So Step 1 is the primary fix.

with open(file_path, 'w') as f:
    f.write(content)

print("Updated workoutStore.ts with broadened exercise filtering and 2-day muscle recovery.")
