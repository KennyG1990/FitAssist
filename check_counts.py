import re
from collections import defaultdict

file_path = '/app/frontend/src/data/exerciseDatabase.ts'

with open(file_path, 'r') as f:
    content = f.read()

# Regex to find muscleGroups arrays
# Matches: muscleGroups: ['chest', 'triceps']
pattern = r"muscleGroups:\s*\[([^\]]*)\]"
matches = re.findall(pattern, content)

counts = defaultdict(int)

for match in matches:
    # Clean and split
    groups = [g.strip().strip("'").strip('"') for g in match.split(',')]
    for group in groups:
        if group:
            counts[group] += 1

print("Exercise counts per muscle group:")
sorted_counts = sorted(counts.items(), key=lambda x: x[1])
for group, count in sorted_counts:
    print(f"{group}: {count}")
