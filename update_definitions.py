import re

file_path = '/app/frontend/src/data/exerciseDatabase.ts'

with open(file_path, 'r') as f:
    content = f.read()

# 1. Update MuscleGroup type
# Find the end of the type definition
type_end_pattern = r"\|\s*'abductors';"
new_types = """  | 'abductors'
  // Other
  | 'shoulders'
  | 'serratus_anterior'
  | 'shins'
  | 'full_body'
  | 'mobility'
  | 'core'
  | 'balance'
  | 'cardio';"""

if re.search(type_end_pattern, content):
    content = re.sub(type_end_pattern, new_types, content)
else:
    print("WARNING: Could not find MuscleGroup type definition end.")

# 2. Update MUSCLE_GROUP_DISPLAY
# Find the end of the object
display_end_pattern = r"abductors:\s*\{\s*name:\s*'Abductors',\s*bodyPart:\s*'Lower Body'\s*\},"
new_display = """  abductors: { name: 'Abductors', bodyPart: 'Lower Body' },
  // Other / Compound
  shoulders: { name: 'Shoulders', bodyPart: 'Upper Body' },
  serratus_anterior: { name: 'Serratus', bodyPart: 'Upper Body' },
  shins: { name: 'Shins', bodyPart: 'Lower Body' },
  full_body: { name: 'Full Body', bodyPart: 'Core' },
  mobility: { name: 'Mobility', bodyPart: 'Core' },
  core: { name: 'Core', bodyPart: 'Core' },
  balance: { name: 'Balance', bodyPart: 'Core' },
  cardio: { name: 'Cardio', bodyPart: 'Core' },"""

# The regex needs to be careful about newlines and spaces
# The file content usually has 'abductors: { name: 'Abductors', bodyPart: 'Lower Body' },'
# Let's try to match it more loosely
display_end_regex = r"abductors:\s*\{\s*name:\s*'Abductors',\s*bodyPart:\s*'Lower Body'\s*\},"

if re.search(display_end_regex, content):
    content = re.sub(display_end_regex, new_display, content)
else:
    print("WARNING: Could not find MUSCLE_GROUP_DISPLAY definition end.")

with open(file_path, 'w') as f:
    f.write(content)

print("Updated MuscleGroup type and MUSCLE_GROUP_DISPLAY.")
