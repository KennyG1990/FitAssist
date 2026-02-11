import re

file_path = '/app/frontend/src/data/exerciseDatabase.ts'

with open(file_path, 'r') as f:
    content = f.read()

# Extract all keys in MUSCLE_GROUP_DISPLAY
# Matches: key: { name: ... }
display_keys_pattern = r"^\s*([a-zA-Z_]+):\s*\{\s*name:"
display_keys = set(re.findall(display_keys_pattern, content, re.MULTILINE))

# Extract all used muscle groups
# Matches: muscleGroups: ['key1', 'key2']
# Matches: secondaryMuscles: ['key1', 'key2']
muscle_arrays_pattern = r"(?:muscleGroups|secondaryMuscles):\s*\[([^\]]*)\]"
all_arrays = re.findall(muscle_arrays_pattern, content)

used_keys = set()
for array_str in all_arrays:
    keys = [k.strip().strip("'").strip('"') for k in array_str.split(',')]
    for k in keys:
        if k:
            used_keys.add(k)

missing_keys = used_keys - display_keys

print("Keys in MUSCLE_GROUP_DISPLAY:", sorted(list(display_keys)))
print("\nUsed keys missing from display:", sorted(list(missing_keys)))
