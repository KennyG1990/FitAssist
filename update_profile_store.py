import re

file_path = '/app/frontend/src/store/profileStore.ts'

with open(file_path, 'r') as f:
    content = f.read()

# 1. Add 'build_strength' to FitnessGoal type/interface
# Search for: fitnessGoal: 'lose_weight' | 'build_muscle' | 'maintain' | 'improve_endurance' | null;
old_type = "fitnessGoal: 'lose_weight' | 'build_muscle' | 'maintain' | 'improve_endurance' | null;"
new_type = "fitnessGoal: 'lose_weight' | 'build_muscle' | 'build_strength' | 'maintain' | 'improve_endurance' | null;"
content = content.replace(old_type, new_type)

# 2. Update GOAL_CALORIE_ADJUSTMENTS
# Search for:
#   lose_weight: -500,
#   build_muscle: 300,
#   maintain: 0,
#   improve_endurance: 200,
old_goals = """  lose_weight: -500,
  build_muscle: 300,
  maintain: 0,
  improve_endurance: 200,"""
new_goals = """  lose_weight: -500,
  build_muscle: 300,
  build_strength: 250, // Slight surplus for recovery, less than hypertrophy
  maintain: 0,
  improve_endurance: 200,"""
content = content.replace(old_goals, new_goals)

# 3. Add to NUTRITIONAL_ADVICE (optional, but good practice if I add a 'getAdviceByGoal' later)
# The store currently only has advice by WORKOUT TYPE, not GOAL.
# But I can add a new helper function or mapping for Goal advice if I want to display it in the profile.
# For now, let's stick to the requested changes.

with open(file_path, 'w') as f:
    f.write(content)

print("Updated profileStore.ts with 'build_strength' goal.")
