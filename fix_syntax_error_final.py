import re

file_path = '/app/frontend/src/data/exerciseDatabase.ts'

with open(file_path, 'r') as f:
    content = f.read()

# Fix the previous syntax error: find where we inserted (likely created a `},   {` syntax error if not comma separated properly)
# The error was `Unexpected token, expected ","`.
# We need to look for `},` followed by whitespace and `{` but it might be missing the comma.
# The error reported was at line 2168.

# Let's search for `}\s*\{` and replace with `},\n  {`
# This is a safe way to fix missing commas between objects in the array.

new_content = re.sub(r"\}\s*\{", "},\n  {", content)

with open(file_path, 'w') as f:
    f.write(new_content)

print("Fixed syntax error: added missing commas between exercise objects.")
