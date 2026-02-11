import re

file_path = '/app/frontend/src/data/exerciseDatabase.ts'

with open(file_path, 'r') as f:
    content = f.read()

# The error indicates a missing comma between objects in the array.
# Specifically around line 2168 where `archer_pushups` starts.
# It likely looks like `... } { ...` instead of `... }, { ...`

# We will look for instances of closing brace followed by opening brace with only whitespace in between
# and replace it with closing brace, comma, newline, opening brace.

# Regex: } followed by whitespace (including newlines) followed by {
pattern = r"\}\s*\{"

# Replace with },\n  {
new_content = re.sub(pattern, "},\n  {", content)

# Also check if there's a trailing comma at the end of the last object before `];`
# Although trailing commas are usually valid in JS/TS, let's be sure.

with open(file_path, 'w') as f:
    f.write(new_content)

print("Fixed missing commas between exercise objects.")
