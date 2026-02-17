# FitAssist - Social Fitness App PRD

## Original Problem Statement
Build a full-featured social fitness application with accounts, unit conversion, tutorials, gamification, social features, and personalization.

## Core Requirements
- User authentication (JWT)
- Workout generation based on muscle groups, type, duration, intensity
- Progressive overload suggestions
- Gamification: fitCoins, streaks, badges, leaderboard
- Community feed with likes
- Equipment profile
- Fitness notebook with custom exercises
- Spotify integration
- Dark/light theme
- Calorie calculations using user biometrics

## Architecture
- **Frontend:** React Native (Expo), expo-router, Zustand state management
- **Backend:** Python FastAPI, MongoDB (Motor async driver)
- **Auth:** JWT tokens, OAuth 2.0 for Spotify

## What's Been Implemented

### Completed Features
- Full auth flow (signup, login, JWT)
- Workout generation engine with phased exercises
- Active workout screen with timer, progressive overload UI, set logging
- Workout completion with calorie calculation (MET-based, age/weight/gender)
- Badge system (15 badges, 6 categories, auto-award on workout completion)
- Leaderboard with ranked entries
- Community feed with posts and likes
- Equipment profile (12 equipment types)
- Fitness notebook with custom exercise support
- Spotify OAuth integration (auth flow complete)
- Natural body map with expandable muscle group selector
- Onboarding tutorial
- Dark/light theme system (themeStore with DARK_THEME and LIGHT_THEME)
- Android tab bar overlap fix

### Theme Implementation Status (Current Session)
Screens fully themed with `useThemeStore` colors:
- `active-workout.tsx` - Full theme with overload UI styles
- `workout-complete.tsx` - Trophy, rewards, stats, buttons
- `community.tsx` - Feed, friends, find people, create post modal
- `history.tsx` - Stats, workout cards, share buttons
- `ShareWorkoutModal.tsx` - Workout card, caption, hashtags
- `profile.tsx` - Header, avatar, quick links, placeholder colors
- `badges.tsx` - Already themed
- `leaderboard.tsx` - Already themed
- `equipment.tsx` - Already themed
- `spotify.tsx` - Already themed
- `notebook.tsx` - Already themed
- `(tabs)/index.tsx` - Body map and muscle selector

### Backend Test Results
- 45/45 pytest tests passing (iteration 3)
- 13 API endpoints manually verified

## Prioritized Backlog

### P0 - Critical
- (none remaining)

### P1 - Next
- Spotify Integration Phase 2: playback controls, energy-based song suggestions
- Visual workout sharing: generate graphical summary image for community posts
- Profile settings modal theming completion (remaining inline colors in static StyleSheet)

### P2 - Future
- Real subscription/monetization (currently MOCKED)
- Workout planner/calendar
- ESLint hook dependency warnings cleanup
- Investigate intermittent "Web server returned an unknown error"

## Known Issues
- Profile.tsx static StyleSheet still has some hardcoded colors (cosmetic, not breaking)
- Subscription/monetization is MOCKED
- Spotify has auth flow only, no playback controls yet

## Credentials
- Spotify Client ID: cf0a70601bd34eaa9f3ba603ba05f931
- Spotify Client Secret: f73917d2018f4b5c939728ae0b543f7e
