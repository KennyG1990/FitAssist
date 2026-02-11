# FitAssist - Personal Exercise Assistant PRD

## Product Overview
FitAssist is a React Native (Expo) mobile application designed to generate personalized workouts, track progress, and provide nutritional advice. It functions as a complete offline exercise assistant.

## Core Features

### 1. Workout Generation
- **Customizable Workouts**: Users can select body parts, intensity (Beginner to Advanced), and duration.
- **Algorithms**: 
  - Intelligent filtering to avoid overtraining recent muscle groups (2-day recovery logic).
  - "Blind Workout" mode for one-tap random generation.
- **Exercise Database**: Extensive library of exercises with "Stick Figure" visualizations.

### 2. Weekly Planner
- **Auto-Generation**: Creates a weekly schedule based on fitness goals (Lose Weight, Build Muscle, etc.) and availability.
- **Manual Customization**: Users can toggle rest days, swap workout types, and adjust intensity per day.
- **Persistence**: Plans are saved locally and persist across app restarts.
- **Calendar Integration**: Export weekly plans to the device's native calendar.

### 3. User Profile & Personalization
- **Biometrics**: Height, Weight, Age, Gender calculation for BMI and Calories.
- **Goals**: "Build Strength", "Lose Weight", "Build Muscle", etc. affect workout intensity and nutritional targets.
- **Dietary Preferences**: (New) Options for Vegan, Vegetarian, Pescatarian, and Omnivore. Affects nutritional advice tips.
- **Reminders**: Customizable daily workout notifications.
- **Feedback**: Built-in "Send Feedback" mailto integration.

### 4. Active Workout Mode
- **Timer**: Visual timer with audio cues (ticks, countdown alarms).
- **Guidance**: Next exercise previews, rest timers.

### 5. Progress Tracking
- **History**: Logs completed workouts.
- **Stats**: Tracks weight history and consistency.

## Recent Updates (June 2025)
- **Dietary Preferences**: Added Vegan/Vegetarian support with tailored nutritional tips in Profile and Calendar.
- **Strength Goal**: Added specific "Build Strength" goal path.
- **Audio Cues**: Enhanced timer with sound effects.
- **Visuals**: Replaced generic icons with custom Stick Figure components.
- **Quality of Life**: Fixed "0 exercises" bug, ESLint configuration, and state persistence issues.

## Technical Stack
- **Frontend**: React Native, Expo, TypeScript.
- **State Management**: Zustand.
- **Storage**: AsyncStorage (Offline First).
- **Navigation**: Expo Router.
