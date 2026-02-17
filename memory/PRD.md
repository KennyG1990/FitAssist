# FitAssist - Social Fitness App PRD

## Original Problem Statement
Build a full-featured social fitness application with gamification, social features, personalization, infinite procedural progression, and music integration.

## Architecture
- **Frontend:** React Native (Expo), expo-router, Zustand
- **Backend:** Python FastAPI, MongoDB (Motor async)
- **Auth:** JWT tokens, OAuth 2.0 for Spotify

## Implemented Features

### Core
- Full auth (signup, login, JWT)
- Workout generation with phased exercises (warmup, main, cooldown)
- Active workout with timer, progressive overload UI, set logging
- Workout completion with calorie calculation (MET-based, age/weight/gender)

### Procedural Milestone System
- Infinite progression across 5+ categories (workouts, streak, coins, calories, social, per-type, per-muscle)
- Monthly badges (Bronze through Mythic)
- Tier system: Bronze -> Silver -> Gold -> Diamond -> Legendary -> Mythic -> Mythic 2+
- Streak Goals: user-settable targets with auto-suggestion
- Achievements screen with 3 tabs (Next Up, Earned, Streak Goal)

### Gamification
- fitCoins, streaks, 30-day heatmap, leaderboard

### Social
- Community feed with visual workout summary cards
- Likes, friends system
- Visual workout sharing (structured workout_data in posts)

### Personalization
- Equipment profile, fitness notebook (custom exercises)
- Expandable body map muscle selector

### Planning
- Workout Planner/Calendar (CRUD, mark complete, calendar grid)

### Spotify Integration
- OAuth connection/disconnect
- Playback controls (play, pause, next, previous)
- **Search-based recommendations** per workout type (replaced deprecated /v1/recommendations with /v1/search)
- Curated fallback playlists per workout energy level
- Auto-fetch on connect, error handling with user feedback

### UI/UX
- Complete dark/light theme across all screens
- Onboarding tutorial
- Android tab bar fix

## Test Status
- **91/91 backend tests passing** (iteration 6)

## Prioritized Backlog

### P1
- Real subscription/monetization (currently MOCKED - Stripe recommended)

### P2
- Push notifications for workout reminders
- ESLint hook dependency cleanup

## Credentials
- Spotify Client ID: cf0a70601bd34eaa9f3ba603ba05f931
- Spotify Client Secret: f73917d2018f4b5c939728ae0b543f7e
