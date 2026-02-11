
file_path = '/app/frontend/src/data/exerciseDatabase.ts'

with open(file_path, 'r') as f:
    content = f.read()

# Fix unescaped quotes
new_content = content.replace("'Don't use arms to lift, use hips'", "'Don\\'t use arms to lift, use hips'")
new_content = new_content.replace("'Don't let weights swing'", "'Don\\'t let weights swing'")

with open(file_path, 'w') as f:
    f.write(new_content)

print("Fixed unescaped quotes.")
