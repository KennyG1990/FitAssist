# FitAssist - Social Fitness App PRD

## Original Problem Statement
Build a full-featured social fitness application with gamification, social features, personalization, and infinite procedural progression.

## Architecture
- **Frontend:** React Native (Expo), expo-router, Zustand
- **Backend:** Python FastAPI, MongoDB (Motor async)
- **Auth:** JWT tokens, OAuth 2.0 for Spotify

## Implemented Features

### Procedural Milestone System (NEW - Feb 2026)
- **Infinite progression** across 5 core categories: Workouts, Streak, Coins, Calories, Social
- **Per-type milestones**: HIIT Pro, Cardio Pro, Strength Pro, etc.
- **Per-muscle milestones**: Chest Master, Back Master, Legs Master, etc.
- **Monthly badges**: Bronze through Mythic tiers for workouts completed each month
- **Tier system**: Bronze -> Silver -> Gold -> Diamond -> Legendary -> Mythic -> Mythic 2+
- **Streak Goals**: User-settable targets (1, 3, 7, 10, 15, 30, 60, 100, 200, 365, 500, 1000) with auto-suggestion when achieved
- **Achievements screen**: 3 tabs (Next Up with progress bars, Earned gallery, Streak Goal)
- All milestones computed dynamically from user stats — zero manual badge creation needed

### Core
- Full auth (signup, login, JWT)
- Workout generation with phased exercises
- Active workout with timer, progressive overload UI, set logging
- Workout completion with calorie calculation (MET-based)

### Gamification
- fitCoins, streaks, 30-day heatmap
- Leaderboard (fit_coins, streak, workouts)

### Social
- Community feed with visual workout cards
- Likes, friends system
- Visual workout sharing (structured workout_data in posts)

### Personalization
- Equipment profile, fitness notebook (custom exercises)
- Expandable body map muscle selector

### Planning
- Workout Planner/Calendar (CRUD, mark complete)

### Integrations
- Spotify (auth + playback + energy-based recommendations)

### UI/UX
- Complete dark/light theme
- Onboarding tutorial
- Android tab bar fix

## Test Status
- **87/87 tests passing** (iteration 5)

## Prioritized Backlog

### P1
- Real subscription/monetization (currently MOCKED)

### P2
- Push notifications for reminders
- Native share sheet for workout images
- ESLint cleanup

## Credentials
- Spotify Client ID: cf0a70601bd34eaa9f3ba603ba05f931
- Spotify Client Secret: f73917d2018f4b5c939728ae0b543f7e
