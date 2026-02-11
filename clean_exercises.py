
import re

file_path = '/app/frontend/src/data/exerciseDatabase.ts'

with open(file_path, 'r') as f:
    content = f.read()

def clean_interval(match):
    full_str = match.group(0)
    types_str = match.group(1)
    
    # Parse types
    types = [t.strip().strip("'").strip('"') for t in types_str.split(',')]
    types = [t for t in types if t] # remove empty
    
    has_interval = 'interval' in types
    has_cardio = 'cardio' in types
    has_hiit = 'hiit' in types
    has_power = 'power' in types
    has_strength = 'strength' in types
    has_mobility = 'mobility' in types
    
    # Logic: Keep interval ONLY if it also has hiit, cardio, or power
    # Remove interval if it's purely strength or mobility
    # Exception: some compound strength moves might be good for interval, but let's be strict to fix the "junk" complaint.
    # The user complained about "Prone Y Raises" (strength, mobility) and "Inverted Rows" (strength, power).
    # Wait, Inverted Rows has Power. Power is often explosive. But Inverted Rows isn't usually "Interval" in the HIIT sense.
    # Let's say: Interval requires HIIT or Cardio.
    
    should_have_interval = has_hiit or has_cardio
    
    if has_interval and not should_have_interval:
        # Remove interval
        types = [t for t in types if t != 'interval']
    elif not has_interval and should_have_interval:
        # Add interval (should already be there from previous script, but good to be safe)
        types.append('interval')
        
    # Reconstruct string
    new_types_str = ", ".join([f"'{t}'" for t in types])
    return f"workoutTypes: [{new_types_str}]"

# Regex to find workoutTypes arrays
pattern = r"workoutTypes: \[([^\]]*)\]"

new_content = re.sub(pattern, clean_interval, content)

with open(file_path, 'w') as f:
    f.write(new_content)

print("Successfully cleaned 'interval' from inappropriate exercises.")
