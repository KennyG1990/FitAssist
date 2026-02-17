# FitAssist - Personal Exercise Assistant PRD

## Product Overview
FitAssist is a React Native (Expo) mobile application designed to generate personalized workouts, track progress, and provide nutritional advice. It functions as a complete offline exercise assistant with social/gamification features.

## Core Features

### 1. Workout Generation
- Customizable workouts by body parts, intensity, and duration
- **Expandable Muscle Group Selector**: 3 body categories (Upper Body, Core, Lower Body) that expand to show individual muscle group chips for fine-grained targeting
- "Blind Workout" mode for one-tap random generation
- Extensive exercise database with stick figure visualizations

### 2. Weekly Planner
- Auto-generated weekly schedules based on fitness goals
- Manual customization of rest days and workout types
- Calendar integration for export

### 3. User Profile & Personalization
- Biometrics: Height, Weight, Age, Gender for BMI and calorie calculations
- Dietary Preferences: Vegan, Vegetarian, Pescatarian, Omnivore
- Fitness goals affect workout intensity and nutritional targets

### 4. Active Workout Mode
- Visual timer with audio cues
- Next exercise previews, rest timers

### 5. Progress Tracking
- Workout history logging
- Weight history and consistency tracking

### 6. Social & Gamification
- Community feed for sharing workouts
- FitCoins earned based on calorie burn
- Workout streaks with 7-day milestone bonuses
- Fitness Notebook for tracking personal records
- Share workouts from completion screen and history

### 7. Recovery Tracking
- T-pose body recovery map (SVG) showing muscle group recovery status
- Color-coded: Fresh (dark), Ready (teal), Moderate (yellow), Rest (red)
- Recovery advice based on muscle group status

### 8. Theme System
- Dark/Light mode toggle (partially implemented)

## Technical Stack
- **Frontend**: React Native, Expo, TypeScript, Zustand, expo-router (tab navigation)
- **Backend**: Python, FastAPI, MongoDB
- **State**: Zustand stores + AsyncStorage (offline-first)
- **Navigation**: Bottom tab bar (Home, Community, Notebook, Profile)

## What's Been Implemented

### Feb 2026 - Expandable Muscle Group Selector
- Category buttons (Upper Body, Core, Lower Body) now expand on tap to reveal individual muscle group chips
- Each chip can be toggled independently for fine-grained workout targeting
- "Select All" / "Clear All" button in each expanded panel
- Category button shows selection count (e.g., "9/11") with partial/full state indicators
- Smooth LayoutAnimation for expand/collapse transitions

### Feb 2026 - Body Map & Calorie Improvements
- Body Map redesigned with anatomically-correct SVG using smooth bezier curves
- MET-based calorie calculation (backend + frontend aligned)
- Formula: MET x weight x duration_hours + EPOC + age/gender adjustments
- Frontend sends user profile (weight, age, gender) to backend for personalized estimates
- 17/17 backend tests pass

### Previous Session
- Tab-based navigation, FitCoins, streaks, Fitness Notebook
- Dark/Light mode system (partially applied)
- Workout sharing, Android crash fix

## Prioritized Backlog

### P1 - Upcoming
- Complete dark/light theme across all components
- Visual workout sharing (generate graphics for posts)
- AI hashtag suggestions for ShareWorkoutModal
- Fitness Notebook expansion (custom exercises)

### P2 - Future
- "High-five"/like feature on community posts
- Monthly badges and milestone tracking
- Real payment provider (replace mocked subscription)
- Workout planner/calendar feature
- Fix intermittent "Web server returned an unknown error"
- Clean up ESLint hook dependency warnings
