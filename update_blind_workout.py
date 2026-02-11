import re

file_path = '/app/frontend/src/store/workoutStore.ts'

with open(file_path, 'r') as f:
    content = f.read()

# I need to update the `generateBlindWorkout` function to include the broadened filter logic
# and the 2-day recovery logic, which were only applied to `generateWorkout` previously.

# 1. Update filter logic in `generateBlindWorkout`
# Original filter block in `generateBlindWorkout`:
#     const allMainExercises = EXERCISES.filter(
#       (ex) =>
#         ex.category === 'main' &&
#         ex.workoutTypes.includes(randomWorkoutType) &&
#         ex.intensity.includes(randomIntensity)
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
    const allowedTypes = compatibleTypes[randomWorkoutType] || [randomWorkoutType];

    const allMainExercises = EXERCISES.filter(
      (ex) =>
        ex.category === 'main' &&
        ex.workoutTypes.some(t => allowedTypes.includes(t)) &&
        ex.intensity.includes(randomIntensity)
    );
"""

# Regex to find the filter block inside generateBlindWorkout
# It's tricky to target only the one inside generateBlindWorkout without accidental replace
# I'll search for the context "const randomWorkoutType" nearby.

# Actually, the file content shows `generateBlindWorkout` starts around line 219.
# The filter is around line 265.

regex_pattern = r"(const allMainExercises = EXERCISES\.filter\(\s*\(ex\)\s*=>\s*ex\.category === 'main' &&\s*ex\.workoutTypes\.includes\(randomWorkoutType\) &&\s*ex\.intensity\.includes\(randomIntensity\)\s*\);)"

# We replace the *second* occurrence of this pattern or ensure we are inside generateBlindWorkout?
# Actually, the pattern is unique because it uses `randomWorkoutType` instead of `selectedWorkoutType`.
# The main `generateWorkout` uses `selectedWorkoutType`.

if re.search(regex_pattern, content):
    content = re.sub(regex_pattern, new_filter_logic.strip(), content)
else:
    print("WARNING: Could not find blind workout filter logic.")

# 2. Update 3 days to 2 days in `getRecentMuscleGroups`
# Wait, I already did this in step 10. `getRecentMuscleGroups` is shared.
# But `generateBlindWorkout` also calls `getRecentMuscleGroups` and then has this line:
# const recentWorkouts = workoutHistory.filter( ... ) inside getRecentMuscleGroups helper.
# BUT `generateBlindWorkout` itself DOES NOT have the `threeDaysAgo` logic, it calls the helper.
# Ah, but look at the previous `view_file` output:
# Line 484: threeDaysAgo.setDate(threeDaysAgo.getDate() - 2);
# So `getRecentMuscleGroups` is already fixed to 2 days.

# However, `generateBlindWorkout` does use `recentMuscles` to filter `availableMuscles`.
# That part is fine.

# 3. Update the exercise selection loop in `generateBlindWorkout`
# The user's issue was "resulted in zero main exercises".
# This happens if `selectedMain` is empty.
# In `generateBlindWorkout`, the loop is:
#     for (const muscleGroup of selectedMuscles) {
#       const muscleExercises = prioritizedExercises.filter(...)
#       if (muscleExercises.length > 0 && selectedMain.length < numExercises) {
#          ... pick one ...
#       }
#     }
#     const remaining = ...
#
# If `prioritizedExercises` is empty, `selectedMain` is empty.
# Broadening the filter (Step 1) should fix `prioritizedExercises` being empty for "Power" + "Beginner".

# Write changes
with open(file_path, 'w') as f:
    f.write(content)

print("Updated generateBlindWorkout with broadened filtering logic.")
