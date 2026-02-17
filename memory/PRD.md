# FitAssist - Social Fitness App PRD

## Original Problem Statement
Build a full-featured social fitness application with accounts, unit conversion, tutorials, gamification, social features, and personalization.

## Architecture
- **Frontend:** React Native (Expo), expo-router, Zustand
- **Backend:** Python FastAPI, MongoDB (Motor async)
- **Auth:** JWT tokens, OAuth 2.0 for Spotify

## What's Been Implemented

### Core Features
- Full auth flow (signup, login, JWT)
- Workout generation engine with phased exercises
- Active workout screen with timer, progressive overload UI, set logging
- Workout completion with calorie calculation (MET-based, age/weight/gender)

### Gamification
- Badge system (15 badges, 6 categories, auto-award)
- Leaderboard with ranked entries
- fitCoins earned per workout, streaks, 30-day heatmap

### Social
- Community feed with posts and likes
- **Visual Workout Sharing** - Posts include structured workout_data (type, duration, muscles, calories, coins) rendered as visual summary cards in the feed
- Friends system (add, remove, search)

### Personalization
- Equipment profile (12 equipment types)
- Fitness notebook with custom exercise support
- Expandable muscle group selector with natural body map

### Integrations
- Spotify OAuth integration (auth + playback controls + energy-based recommendations)

### Planning
- **Workout Planner/Calendar** - Full CRUD: create, view by month, mark complete, delete planned workouts. Calendar grid with dots for planned days.

### UI/UX
- Complete dark/light theme across ALL screens
- Onboarding tutorial
- Android tab bar overlap fix

### Backend Test Status
- **63/63 tests passing** (iteration 4)
- All CRUD endpoints verified
- Backwards compatibility maintained

## Screens & Routes
- `/` - Home (body map, muscle selector, readiness)
- `/active-workout` - Timer, exercises, progressive overload
- `/workout-complete` - Rewards, stats, share
- `/community` - Feed, friends, find people
- `/notebook` - Fitness notebook, custom exercises
- `/profile` - Settings, avatar, quick links
- `/badges` - Badge gallery
- `/leaderboard` - Rankings
- `/equipment` - Equipment profile
- `/spotify` - Music integration
- `/planner` - Workout calendar/planner
- `/history` - Workout history

## Prioritized Backlog

### P1 - Remaining
- Real subscription/monetization (currently MOCKED)
- ESLint hook dependency cleanup

### P2 - Future
- Monthly badges & long-term milestones
- Workout sharing as images (native share sheet)
- Push notifications for reminders

## Known Issues
- Subscription/monetization is MOCKED
- Spotify playback requires Premium account
- bcrypt version warning (cosmetic, doesn't affect functionality)

## Credentials
- Spotify Client ID: cf0a70601bd34eaa9f3ba603ba05f931
- Spotify Client Secret: f73917d2018f4b5c939728ae0b543f7e
