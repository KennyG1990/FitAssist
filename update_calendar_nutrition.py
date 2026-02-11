import re

file_path = '/app/frontend/app/calendar.tsx'

with open(file_path, 'r') as f:
    content = f.read()

# I need to add nutrition display to the calendar Alert.
# Current alert logic:
# Alert.alert(
#   `Workout Details`,
#   `Type: ${typeNames.toUpperCase()}\\nIntensity: ${dayPlan.intensity}\\nDuration: ${dayPlan.duration} min\\nMuscles: ${dayPlan.muscleGroups.length} groups`,
#   ...
# )

# I need to calculate macros first.
# The store `useWeeklyPlanStore` already has `getDayMacros` but it requires userWeight and userGoal.
# We can get these from `useProfileStore` which is NOT imported in `calendar.tsx` yet (wait, I need to check imports).
# I'll check imports first.

# The view_file output for calendar.tsx showed:
# import { useWeeklyPlanStore } from '../src/store/weeklyPlanStore';
# import { useWorkoutStore } from '../src/store/workoutStore';
# It does NOT import `useProfileStore`.

# 1. Add import
if "useProfileStore" not in content:
    content = content.replace(
        "import { useWorkoutStore } from '../src/store/workoutStore';",
        "import { useWorkoutStore } from '../src/store/workoutStore';\nimport { useProfileStore } from '../src/store/profileStore';"
    )

# 2. Get profile data in component
# Inside `CalendarScreen` function
hook_insertion = "const { currentPlan, getTodayDayIndex, isCurrentWeek, getDayMacros } = useWeeklyPlanStore();\n  const { profile } = useProfileStore();"
content = content.replace(
    "const { currentPlan, getTodayDayIndex, isCurrentWeek } = useWeeklyPlanStore();",
    hook_insertion
)

# 3. Update `showWorkoutDetails`
# I need to find the `showWorkoutDetails` function and update the alert message.

# Original:
#   const showWorkoutDetails = (dayPlan: any, dayIndex: number) => {
#     const typeNames = ...
#     ...
#     Alert.alert(
#       `Workout Details`,
#       `Type: ${typeNames.toUpperCase()}\nIntensity: ${dayPlan.intensity}\nDuration: ${dayPlan.duration} min\nMuscles: ${dayPlan.muscleGroups.length} groups`,
#       ...

# New logic:
# Retrieve macros: const macros = getDayMacros(dayIndex, profile.weight || 70, profile.fitnessGoal || 'maintain');
# Append to string.

new_show_details = """
  const showWorkoutDetails = (dayPlan: any, dayIndex: number) => {
    const typeNames = dayPlan.workoutTypes && dayPlan.workoutTypes.length > 1
      ? dayPlan.workoutTypes.join(' + ')
      : dayPlan.workoutType;

    // Get nutritional info
    const macros = getDayMacros(dayIndex, profile.weight || 70, profile.fitnessGoal || 'maintain');
    const nutritionInfo = `\\n\\n🥗 Nutrition Target:\\n${macros.calories} kcal • ${macros.protein}g Protein • ${macros.carbs}g Carbs • ${macros.fats}g Fats`;

    Alert.alert(
      `Workout Details`,
      `Type: ${typeNames.toUpperCase()}\\nIntensity: ${dayPlan.intensity}\\nDuration: ${dayPlan.duration} min\\nMuscles: ${dayPlan.muscleGroups.length} groups${nutritionInfo}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start Workout',
          onPress: () => startWorkout(dayPlan),
        },
      ]
    );
  };
"""

# Regex to replace the function
pattern = r"const showWorkoutDetails = \(dayPlan: any, dayIndex: number\) => \{[\s\S]*?\};\n"
if re.search(pattern, content):
    content = re.sub(pattern, new_show_details.strip() + "\n", content)
else:
    print("WARNING: Could not find showWorkoutDetails function.")

with open(file_path, 'w') as f:
    f.write(content)

print("Updated calendar.tsx with nutrition info in alerts.")
