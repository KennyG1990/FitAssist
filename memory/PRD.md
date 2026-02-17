# FitAssist - Personal Exercise Assistant PRD

## Product Overview
FitAssist is a React Native (Expo) mobile app — a complete fitness ecosystem with AI-driven workout generation, social features, gamification, Spotify integration, and progressive overload tracking.

## Technical Stack
- **Frontend**: React Native, Expo, TypeScript, Zustand, expo-router (tab navigation)
- **Backend**: Python, FastAPI, MongoDB, Spotipy
- **State**: Zustand stores + AsyncStorage (offline-first)
- **Navigation**: Bottom tab bar (Home, Community, Notebook, Profile)

## Implemented Features

### Core
- Workout generation by body parts, intensity, duration
- Expandable muscle group selector (fine-tune individual muscles)
- Active workout mode with timer, rest periods
- Workout history logging

### Gamification & Progression
- **FitCoins**: Calorie-based rewards (MET formula with EPOC, age/gender adjustments)
- **Streaks**: Consecutive workout days with milestone bonuses
- **Badges & Milestones**: 15 badges across 6 categories (milestone, streak, calorie, coins, strength, variety, special). Auto-awarded on workout completion.
- **Leaderboard**: Ranked by FitCoins, streak, or total workouts
- **Progressive Overload**: Log sets (weight/reps), get AI suggestions for next session. Tracks PRs.

### Social
- Community feed with workout sharing
- Like/Kudos on posts
- Friend system

### Recovery & Planning
- T-pose body recovery map (anatomically-correct SVG, color-coded)
- Daily readiness score
- 30-day activity heatmap

### Integrations
- **Spotify**: OAuth connection, playback control, energy-based song recommendations per workout type
- **Equipment Profiling**: 12 equipment types, workouts adapt to available gear

### Personalization
- User profile (age, weight, height, gender, dietary prefs, fitness goals)
- Daily nutrition targets (calories, protein, carbs, fats)
- Dark/light mode (partially implemented)

## Architecture
```
/app
├── backend/
│   ├── routes/
│   │   ├── auth_routes.py
│   │   ├── social_routes.py
│   │   ├── workout_routes.py
│   │   ├── gamification_routes.py  (badges, leaderboard, equipment, overload)
│   │   └── spotify_routes.py       (OAuth, playback, recommendations)
│   ├── models.py, auth.py, server.py
└── frontend/
    ├── app/
    │   ├── (tabs)/ (Home, Community, Notebook, Profile)
    │   ├── badges.tsx, equipment.tsx, leaderboard.tsx, spotify.tsx
    │   ├── fitness-notebook.tsx, workout-complete.tsx, active-workout.tsx
    ├── src/components/ (BodyMap, ShareWorkoutModal, SettingsModal...)
    └── src/store/ (profileStore, workoutStore, themeStore, notebookStore...)
```

## What Was Built (Feb 2026 - Current Session)
- Body Map SVG redesign (natural anatomy)
- MET-based calorie calculation (backend + frontend aligned)
- Expandable muscle group selector
- Badge system (15 badges, auto-awarding)
- Leaderboard (3 metrics)
- Equipment profiling (12 types)
- Progressive overload tracking (log sets, PR detection, suggestions)
- Spotify integration (OAuth, playback control, energy-matched recommendations)
- Quick links from Profile to all new screens
- **45/45 backend tests passing**

## Prioritized Backlog

### P1 - Next
- Complete dark/light theme across all screens
- Visual workout sharing (graphical posts)
- Fitness Notebook expansion (custom exercises)
- Surface progressive overload suggestions during active workout

### P2 - Future
- Computer vision form correction
- Monthly badges and long-term milestones
- Real subscription/monetization (replace mocked)
- Workout planner/calendar
- Fix intermittent "Web server returned an unknown error"
