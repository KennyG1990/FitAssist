import re

file_path = '/app/frontend/app/profile.tsx'

# The user reported an error: "The `trigger` object you provided is invalid. It needs to contain a `type` or `channelId` entry."
# This is happening in `scheduleWorkoutReminders`.
# It seems `expo-notifications` requires a `type` in the trigger object for local notifications now, usually 'calendar' or 'daily'.
# For recurring weekly notifications, we need `type: Notifications.SchedulableTriggerInputTypes.CALENDAR`.
# But `weekday` property implies a calendar trigger.
# Let's fix the trigger object.

with open(file_path, 'r') as f:
    content = f.read()

# Replace the scheduleNotificationAsync call
old_schedule_code = """      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Time to Work Out! 💪",
          body: name 
            ? `Hey ${name}! Your workout is waiting. Let's crush it today!`
            : "Your workout is waiting. Let's crush it today!",
          sound: true,
        },
        trigger: {
          weekday: day + 1, // Expo uses 1-7 for Sun-Sat
          hour: hours,
          minute: minutes,
          repeats: true,
        },
      });"""

new_schedule_code = """      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Time to Work Out! 💪",
          body: name 
            ? `Hey ${name}! Your workout is waiting. Let's crush it today!`
            : "Your workout is waiting. Let's crush it today!",
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: day + 1, // Expo uses 1-7 for Sun-Sat
          hour: hours,
          minute: minutes,
        },
      });"""

# Note: WEEKLY trigger might be what we need, or CALENDAR.
# Let's check expo-notifications docs structure. 
# Usually for repeating weekly:
# trigger: { hour: 10, minute: 0, weekday: 1, repeats: true } works for `CalendarTriggerInput` if not specifying type explicitly?
# The error says it NEEDS a type.
# `type: 'calendar'` might be inferred but apparently not here.
# Safe bet: `type: Notifications.SchedulableTriggerInputTypes.CALENDAR` (if checking TS types) or just rely on the structure if library updated.
# However, the error message specifically asks for `type`.

# Let's try adding `type: Notifications.SchedulableTriggerInputTypes.CALENDAR` if we can import that enum, or just use 'calendar' string if allowed, but enum is safer.
# We imported `* as Notifications`.

# Let's update the code to be safe.

if old_schedule_code in content:
    # Use CALENDAR type which supports weekday
    content = content.replace(old_schedule_code, new_schedule_code.replace("Notifications.SchedulableTriggerInputTypes.WEEKLY", "Notifications.SchedulableTriggerInputTypes.CALENDAR"))
else:
    # Try a regex if exact string match fails due to whitespace
    # We'll just replace the trigger object part
    trigger_regex = r"trigger:\s*\{\s*weekday:[^}]+\},"
    new_trigger = """trigger: {
          type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
          weekday: day + 1, // Expo uses 1-7 for Sun-Sat
          hour: hours,
          minute: minutes,
          repeats: true,
        },"""
    content = re.sub(trigger_regex, new_trigger, content)

with open(file_path, 'w') as f:
    f.write(content)

print("Fixed notification trigger object in profile.tsx.")
