
import re

file_path = '/app/frontend/src/data/exerciseDatabase.ts'

with open(file_path, 'r') as f:
    content = f.read()

def add_interval(match):
    types_str = match.group(1)
    if "'interval'" in types_str or '"interval"' in types_str:
        return match.group(0)
    
    # Add interval
    new_types = types_str.strip()
    if new_types:
        return f"workoutTypes: [{new_types}, 'interval']"
    else:
        return f"workoutTypes: ['interval']"

# Regex to find workoutTypes arrays
# Matches: workoutTypes: ['hiit', 'cardio']
pattern = r"workoutTypes: \[([^\]]*)\]"

new_content = re.sub(pattern, add_interval, content)

with open(file_path, 'w') as f:
    f.write(new_content)

print("Successfully added 'interval' to all workoutTypes in exerciseDatabase.ts")
