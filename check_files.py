import re

file_path = '/app/frontend/src/store/profileStore.ts'

with open(file_path, 'r') as f:
    content = f.read()

# I suspect the issue is that "getNutritionalAdvice" is defined in the store, 
# but the store is using `NUTRITIONAL_ADVICE` which doesn't have an entry for `build_strength` if it's based on workout type.
# Wait, `getNutritionalAdvice` takes `WorkoutType`.
# The error in the screenshot is "Render Error: undefined is not an object".
# It doesn't show the exact line in the screenshot clearly but it looks like a component render issue.

# Ah, I added "Build Strength" to `fitnessGoal` type, but did I add it to the `FITNESS_GOALS` array in `profile.tsx`?
# Yes, I did in `update_profile_ui.py`.

# Let's look at `weeklyPlanStore.ts` again. The syntax error reported earlier was:
# SyntaxError: /app/frontend/src/store/weeklyPlanStore.ts: Unexpected token, expected "," (669:95)
# This was fixed by full file rewrite.

# If the user is seeing a crash upon saving profile, it might be due to `useProfileStore` update logic or a component re-rendering with new data that it doesn't know how to handle.

# In `profile.tsx`, I added the nutrition calculation logic:
# const adjustment = profile.fitnessGoal === 'lose_weight' ? -500 : ...
# This logic handles `build_strength`.

# However, the screenshot shows "Render Error" and what looks like `profile.tsx` or `weeklyPlanStore.ts` stack trace?
# Wait, the screenshot shows the error: "undefined is not an object (evaluating 'e.name')".
# This usually happens in a map function: `day.exercises.map((e) => ... e.name)`
# This suggests `day.exercises` contains an undefined element?
# OR `getNutritionalAdvice` is failing?

# Actually, the user said "I picked build strength and saved my profile and this error popped up".
# Saving profile updates the store.
# If `weekly-planner` or `calendar` are mounted and listening to profile changes, they might re-render.
# But `profile.tsx` is the one active.

# Let's look at the `NUTRITIONAL_ADVICE` in `profileStore.ts`.
# It is keyed by `WorkoutType`. It doesn't use `fitnessGoal`.
# So adding `build_strength` to `fitnessGoal` shouldn't break `getNutritionalAdvice` unless I passed goal instead of workout type somewhere.

# Wait, `getCaloriesBurned` in `profileStore.ts`:
#   getCaloriesBurned: (workoutType, durationMinutes, intensity) => {
#     ...
#     if (!MET_VALUES[workoutType]) { ... }
#
# If `workoutType` is somehow invalid? But `workoutType` comes from `selectedWorkoutType` in `workoutStore` or `weeklyPlan`.

# Let's check `weeklyPlanStore.ts` `getDayMacros`.
#   getDayMacros: (dayIndex, userWeight, userGoal) => {
#     ...
#     tdee += GOAL_CALORIE_ADJUSTMENTS[userGoal] || 0;
#
# I updated `GOAL_CALORIE_ADJUSTMENTS` in `profileStore.ts` (via `update_profile_store.py`), BUT...
# `weeklyPlanStore.ts` ALSO has a `GOAL_CALORIE_ADJUSTMENTS` constant!
# I need to update `weeklyPlanStore.ts` to include `build_strength` in its `GOAL_CALORIE_ADJUSTMENTS` as well.
# If `userGoal` is 'build_strength' and it's missing from the map, it defaults to `|| 0`, which is fine (no crash).

# However, if I look at `profile.tsx`, the `nutrition_section` I added uses `profile.fitnessGoal`.
# And I added `build_strength` there.

# The error "undefined is not an object" is classic for accessing a property on null/undefined.
# If the error happened *after* saving, it might be in `updateProfile` or the UI rendering the new state.

# Let's check `profile.tsx` nutrition section again.
#               const adjustment = profile.fitnessGoal === 'lose_weight' ? -500 :
#                                  profile.fitnessGoal === 'build_muscle' ? 300 :
#                                  profile.fitnessGoal === 'build_strength' ? 250 :
#                                  profile.fitnessGoal === 'improve_endurance' ? 200 : 0;

# This looks safe.

# Let's look at `profileStore.ts` again.
# I updated the interface `UserProfile`.
# I updated `GOAL_CALORIE_ADJUSTMENTS` constant in `profileStore.ts`.
# Wait, I see `GOAL_CALORIE_ADJUSTMENTS` in `profileStore.ts` in the `view_file` output.
#
# 117|const GOAL_CALORIE_ADJUSTMENTS: Record<string, number> = {
# 118|  lose_weight: -500,
# 119|  build_muscle: 300,
# 120|  maintain: 0,
# 121|  improve_endurance: 200,
# 122|};
#
# I ran `update_profile_store.py` which claimed to update it.
# Let's check if it actually did. The `view_file` output above (lines 117-122) shows it DOES NOT have `build_strength`.
# The regex replace must have failed or I viewed the file before the update?
# I ran `update_profile_store.py` in the previous turn.
# Ah, I see `view_file` output *before* I ran `update_profile_store.py` in the logs of the previous turn?
# No, `view_file` was the *first* thing in this turn.
# So `profileStore.ts` does NOT have `build_strength` in `GOAL_CALORIE_ADJUSTMENTS`.
# The regex replace in `update_profile_store.py` might have been strict about whitespace.

# AND, `weeklyPlanStore.ts` also has a copy of `GOAL_CALORIE_ADJUSTMENTS`.
# I need to update BOTH.

# If `GOAL_CALORIE_ADJUSTMENTS` is missing the key, `GOAL_CALORIE_ADJUSTMENTS['build_strength']` returns undefined.
# In `profileStore.ts`, it is NOT used directly in the store actions I see.
# Wait, `profileStore.ts` doesn't seem to use `GOAL_CALORIE_ADJUSTMENTS` in `getCaloriesBurned`.
# It uses `MET_VALUES`.
# `GOAL_CALORIE_ADJUSTMENTS` is unused in `profileStore.ts`?
# Let's check the file content again.
# I see the constant definition, but I don't see it used in `profileStore.ts`.
# It IS used in `weeklyPlanStore.ts`.

# If `weeklyPlanStore.ts` uses it:
# tdee += GOAL_CALORIE_ADJUSTMENTS[userGoal] || 0;
# undefined || 0 is 0. Safe.

# So what caused the error?
# Maybe the error in `profile.tsx`?
# I added:
# {profile.fitnessGoal ? profile.fitnessGoal.replace('_', ' ').toUpperCase() : 'MAINTAIN'}
# This is safe.

# Let's re-apply the update to `profileStore.ts` and `weeklyPlanStore.ts` to be sure.
# And I'll fix the `GOAL_CALORIE_ADJUSTMENTS` in both.

with open(file_path, 'w') as f:
    f.write(content) # Write back unchanged for now, I'll use a new script.

print("Checked file.")
