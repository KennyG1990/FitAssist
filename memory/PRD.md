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
- Workout generation with phased exercises
- Active workout with timer, progressive overload UI, set logging
- Workout completion with calorie calculation (MET-based, age/weight/gender)

### Procedural Milestone System
- Infinite progression: workouts, streak, coins, calories, social, per-type, per-muscle
- Monthly badges (Bronze through Mythic)
- Streak Goals: user-settable targets with auto-suggestion

### Gamification
- fitCoins, streaks, 30-day heatmap, leaderboard (fit_coins, streak, workouts)

### Social
- Community feed with visual workout summary cards
- Likes, friends system

### Spotify Integration
- OAuth connection, Premium detection (is_premium)
- **Smart playback**: Premium users get in-app Spotify Connect controls; Free users get deep link to Spotify app
- Search-based recommendations per workout type (replaced deprecated /v1/recommendations)
- Curated fallback playlists when API fails
- Account type indicator shown in UI

### Planning
- Workout Planner/Calendar (CRUD, mark complete)

### UI/UX
- Complete dark/light theme across all screens

## Test Status
- **93/93 backend tests passing** (iteration 7)

## Bug Fixes This Session
- Leaderboard NameError (`user` -> `my_user` lookup from DB)
- Spotify recommendations 404 (deprecated API -> search-based approach)
- Spotify track playback not working (added smart Premium/Free detection with fallback)

## Prioritized Backlog

### P1
- Real subscription/monetization (currently MOCKED)

### P2
- ESLint hook dependency cleanup
- Push notifications

## Credentials
- Spotify Client ID: cf0a70601bd34eaa9f3ba603ba05f931
- Spotify Client Secret: f73917d2018f4b5c939728ae0b543f7e
