import re

file_path = '/app/frontend/src/store/weeklyPlanStore.ts'

with open(file_path, 'r') as f:
    content = f.read()

# I will update the exportToCalendar function to have better logic for creating calendars on Android.
# Specifically, we want to try to use the 'isPrimary' property if available, or fallback to 'com.google'.

new_export_logic = """
  exportToCalendar: async () => {
    const { currentPlan } = get();
    if (!currentPlan) return false;

    try {
      // Request permissions
      const { status } = await Calendar.requestCalendarPermissionsAsync();
      const remindersStatus = await Calendar.requestRemindersPermissionsAsync();
      
      if (status !== 'granted') {
        return false;
      }

      // Get or create calendar
      let calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
      let calendarId: string;

      if (Platform.OS === 'ios') {
        const defaultCalendar = calendars.find((c) => c.allowsModifications);
        calendarId = defaultCalendar?.id || calendars[0]?.id;
      } else {
        // Android
        // 1. Try to find existing app calendar
        const fitAssistCalendar = calendars.find((c) => c.title === 'FitAssist Workouts' && c.accessLevel === Calendar.CalendarAccessLevel.OWNER);
        
        if (fitAssistCalendar) {
          calendarId = fitAssistCalendar.id;
        } else {
          // 2. Create new calendar
          // Find a valid source (account) to attach the calendar to
          let defaultSource = calendars.find(c => c.source.name === 'Gmail' || c.source.type === 'com.google')?.source;
          
          if (!defaultSource) {
             // Fallback to any available source if no Google one found
             defaultSource = calendars.find(c => c.accessLevel === Calendar.CalendarAccessLevel.OWNER)?.source || calendars[0]?.source;
          }

          if (!defaultSource) {
            console.error('No calendar source found');
            // Last ditch effort: try to use the device's default calendar ID directly if we can't create one
            // But we can't get "default" ID easily.
            return false;
          }

          try {
            calendarId = await Calendar.createCalendarAsync({
              title: 'FitAssist Workouts',
              color: '#4ECDC4',
              entityType: Calendar.EntityTypes.EVENT,
              sourceId: defaultSource.id,
              source: defaultSource,
              name: 'fitassist',
              ownerAccount: 'personal',
              accessLevel: Calendar.CalendarAccessLevel.OWNER,
            });
          } catch (createError) {
            console.warn('Failed to create custom calendar, trying to use default existing one', createError);
            // Fallback: Use the first writable calendar found
            const writable = calendars.find(c => c.accessLevel === Calendar.CalendarAccessLevel.OWNER || c.accessLevel === Calendar.CalendarAccessLevel.EDITOR);
            if (writable) {
                calendarId = writable.id;
            } else {
                return false;
            }
          }
        }
      }

      // Create events for each workout day
      const weekStart = new Date(currentPlan.weekStartDate);

      for (let dayIndex = 0; dayIndex < currentPlan.days.length; dayIndex++) {
        const day = currentPlan.days[dayIndex];
        if (day.isRestDay) continue;

        const eventDate = new Date(weekStart);
        eventDate.setDate(eventDate.getDate() + dayIndex);
        eventDate.setHours(9, 0, 0, 0); // Default to 9 AM

        const endDate = new Date(eventDate);
        endDate.setMinutes(endDate.getMinutes() + day.duration);

        const muscleNames = day.muscleGroups
          .slice(0, 3)
          .map((mg) => MUSCLE_GROUP_DISPLAY[mg]?.name || mg)
          .join(', ');

        const workoutTypes = day.workoutTypes && day.workoutTypes.length > 1
          ? day.workoutTypes.map(t => t.toUpperCase()).join(' + ')
          : day.workoutType.toUpperCase();

        await Calendar.createEventAsync(calendarId, {
          title: `💪 ${workoutTypes} Workout`,
          notes: `Muscles: ${muscleNames}\nDuration: ${day.duration} min\nIntensity: ${day.intensity}\n\nExercises:\n${day.exercises.map((e) => `• ${e.name}`).join('\\n')}`,
          startDate: eventDate,
          endDate: endDate,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          alarms: [{ relativeOffset: -30 }], // 30 min reminder
        });
      }

      return true;
    } catch (error) {
      console.error('Failed to export to calendar:', error);
      return false;
    }
  },
"""

# Regex to replace the existing exportToCalendar function
# I will match from `exportToCalendar: async () => {` down to the closing brace before `getDayMacros`.
# This is a bit risky with regex due to nested braces.
# Instead, I'll rely on the structure: `exportToCalendar: async () => { ... },` followed by `getDayMacros`.

pattern = r"exportToCalendar: async \(\) => \{[\s\S]*?\},"
# Note: This non-greedy match might stop early if there are braces inside.
# A safer way is to match known start and known end points.

# Let's match everything between `exportToCalendar: async () => {` and `getDayMacros:`
# And assume there is only whitespace/comma between them.

start_marker = "exportToCalendar: async () => {"
end_marker = "getDayMacros:"

start_idx = content.find(start_marker)
end_idx = content.find(end_marker)

if start_idx != -1 and end_idx != -1:
    # Extract the chunk to replace
    # We need to find the last comma before `getDayMacros`
    chunk = content[start_idx:end_idx]
    last_comma = chunk.rfind(',')
    
    # Construct new content
    # The new logic string includes the trailing comma
    new_content = content[:start_idx] + new_export_logic.strip() + "\n\n  " + content[end_idx:]
    
    with open(file_path, 'w') as f:
        f.write(new_content)
    print("Successfully updated exportToCalendar logic.")
else:
    print("Could not find exportToCalendar function block.")
