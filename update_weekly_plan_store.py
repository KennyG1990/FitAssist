import re

file_path = '/app/frontend/src/store/weeklyPlanStore.ts'

with open(file_path, 'r') as f:
    content = f.read()

# 1. Update filter logic in weeklyPlanStore as well (Cross-compatibility)
# Find the block where `mainExercises` is filtered
# original:
#   const mainExercises = EXERCISES.filter(
#     (ex) =>
#       ex.category === 'main' &&
#       ex.workoutTypes.some(t => allTypes.includes(t)) &&
#       ex.intensity.includes(intensity) &&
#       ex.muscleGroups.some((mg) => muscleGroups.includes(mg))
#   );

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

  // Expand allowed types based on compatibility
  const expandedTypes = new Set<WorkoutType>();
  allTypes.forEach(type => {
    expandedTypes.add(type);
    const compatible = compatibleTypes[type] || [];
    compatible.forEach(t => expandedTypes.add(t));
  });
  const finalAllowedTypes = Array.from(expandedTypes);

  // Get main exercises - check if ANY of the selected types match
  const mainExercises = EXERCISES.filter(
    (ex) =>
      ex.category === 'main' &&
      ex.workoutTypes.some(t => finalAllowedTypes.includes(t)) &&
      ex.intensity.includes(intensity) &&
      ex.muscleGroups.some((mg) => muscleGroups.includes(mg))
  );
"""

# Regex to find the original filter block
filter_pattern = r"const mainExercises = EXERCISES\.filter\(\s*\(ex\)\s*=>\s*ex\.category === 'main' &&\s*ex\.workoutTypes\.some\(t => allTypes\.includes\(t\)\) &&\s*ex\.intensity\.includes\(intensity\) &&\s*ex\.muscleGroups\.some\(\(mg\) => muscleGroups\.includes\(mg\)\)\s*\);"

if re.search(filter_pattern, content):
    content = re.sub(filter_pattern, new_filter_logic.strip(), content)
else:
    print("WARNING: Could not find exact filter block match in weeklyPlanStore.ts.")

with open(file_path, 'w') as f:
    f.write(content)

print("Updated weeklyPlanStore.ts with broadened exercise filtering.")
