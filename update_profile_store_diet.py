import re

file_path = '/app/frontend/src/store/profileStore.ts'

with open(file_path, 'r') as f:
    content = f.read()

# 1. Add `dietaryPreference` to UserProfile interface
# Search for: fitnessGoal: ... | null;
# Add: dietaryPreference: 'none' | 'vegan' | 'vegetarian' | 'pescatarian';
new_field = "  dietaryPreference: 'none' | 'vegan' | 'vegetarian' | 'pescatarian';"
insert_marker = "fitnessGoal:"
content = content.replace(insert_marker, f"{new_field}\n  {insert_marker}")

# 2. Update DEFAULT_PROFILE
# Search for: fitnessGoal: null,
new_default = "  dietaryPreference: 'none',"
insert_default_marker = "fitnessGoal: null,"
content = content.replace(insert_default_marker, f"{insert_default_marker}\n{new_default}")

# 3. Update getNutritionalAdvice
# Currently: getNutritionalAdvice: (workoutType) => string[];
# We need to change the store definition first:
# getNutritionalAdvice: (workoutType: WorkoutType, dietaryPreference?: string) => string[];
# Or rely on getting preference from store state inside the function (better).

# Let's rewrite `getNutritionalAdvice` implementation.
# Original:
#   getNutritionalAdvice: (workoutType) => {
#     return NUTRITIONAL_ADVICE[workoutType] || [];
#   },

# New:
#   getNutritionalAdvice: (workoutType) => {
#     const { dietaryPreference } = get().profile;
#     const advice = [...(NUTRITIONAL_ADVICE[workoutType] || [])];
#     
#     if (dietaryPreference === 'vegan') {
#        return advice.map(tip => 
#          tip.replace(/fish|red meat/gi, 'lentils, tofu, tempeh')
#             .replace(/whey/gi, 'plant-based')
#             .replace(/eggs|dairy/gi, 'legumes, seeds')
#        );
#     }
#     // ... simple string replacements or appends
#     return advice;
#   },

# Actually, replacing text in static strings is brittle.
# Better to append specific advice.

new_get_advice = """
  getNutritionalAdvice: (workoutType) => {
    const { dietaryPreference } = get().profile;
    const advice = [...(NUTRITIONAL_ADVICE[workoutType] || [])];
    
    if (dietaryPreference === 'vegan') {
      advice.push("🌱 Vegan Tip: Focus on lentil, tofu, and quinoa sources.");
      advice.push("🌱 Supplement B12 and Iron if needed.");
    } else if (dietaryPreference === 'vegetarian') {
      advice.push("🥚 Vegetarian Tip: Eggs and Greek yogurt are great protein sources.");
    } else if (dietaryPreference === 'pescatarian') {
      advice.push("🐟 Pescatarian Tip: Fatty fish is excellent for Omega-3s.");
    }
    
    return advice;
  },
"""

# Replace the implementation
regex = r"getNutritionalAdvice: \(workoutType\) => \{[\s\S]*?\},"
if re.search(regex, content):
    content = re.sub(regex, new_get_advice.strip(), content)
else:
    print("WARNING: Could not find getNutritionalAdvice implementation.")

with open(file_path, 'w') as f:
    f.write(content)

print("Updated profileStore.ts with dietary preferences.")
