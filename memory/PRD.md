# FitAssist - Social Fitness App PRD

## Original Problem Statement
Build a full-featured social fitness application with accounts, unit conversion, tutorials, body map workout selection, gamification, and social features. The app should support equipment-based workout generation, Spotify integration, and an in-app premium subscription.

## Tech Stack
- **Frontend:** React Native (Expo), expo-router, Zustand, react-native-svg, react-native-reanimated
- **Backend:** Python FastAPI, MongoDB
- **Auth:** JWT (app), OAuth 2.0 (Spotify)

## Core Requirements
- Dark/light theme across all screens
- Gamification: fitCoins, procedural badges/milestones, streaks, 30-day heatmap, leaderboards
- Social: Community feed, workout sharing cards, likes/kudos
- Personalization: Fitness notebook, equipment profile, workout planner/calendar
- Spotify integration: search-based recommendations, smart playback (in-app for premium, deep-link for free)
- Premium subscription (MOCKED): gates advanced features like in-app Spotify controls
- Equipment-based workout generation: filters exercises by user's gear, bodyweight always included
- Expanded exercise database: 50+ new exercises across dumbbells, barbell, kettlebell, pull-up bar, resistance bands, cables

## Key DB Collections
- **users**: is_premium, fit_coins, streak_days, friends, etc.
- **posts**: workout_data (optional), content, likes
- **planner_events**: user_id, title, date, details
- **user_equipment**: username, equipment[]
- **workout_history**: username, workout_type, duration, calories, etc.

## What's Been Implemented
### Session 1 (Completed)
- Full dark/light theme
- Procedural gamification (infinite badges/milestones)
- Workout planner/calendar
- Visual workout sharing in community feed
- Smart Spotify playback (Premium vs Free detection)
- Spotify search-based recommendations
- Leaderboard fix

### Session 2 (Feb 2026)
- **Equipment-based workout generation**: exerciseMatchesEquipment() filters by user equipment, bodyweight always included
- **Expanded exercise database**: 50+ new exercises with requiredEquipment field (dumbbells, barbell, kettlebell, pull_up_bar, resistance_bands, cables)
- **Spotify premium gating**: In-app controls locked behind app's is_premium flag (not Spotify's)
- **Premium upsell banner**: Non-premium users see upgrade prompt on Spotify screen
- **Subscription screen fix**: Fixed broken nested if-statement in handleSubscribe
- **Equipment sync**: Equipment screen now syncs with workout store on save
- **Home screen**: Loads user equipment profile on mount for filtered workouts
- **Tutorial UX overhaul**: Replaced circular spotlight with tight rounded-rectangle cutout; added auto-scroll-then-remeasure so spotlight tracks elements correctly after scrolling; targets re-measure on each step change
- **Tutorial refactored to static inline card**: Completely ditched the spotlight/scroll/measure system. Now a simple static card at the top of the screen with 6 steps explaining app features, ending with Quick Start suggestion. No overlays, no scrolling, no target wrapping.

## Testing Status
- 106/106 backend tests passing (13 new premium/equipment tests + 93 existing)
- No regressions

## Credentials
- Spotify Client ID: cf0a70601bd34eaa9f3ba603ba05f931
- Spotify Client Secret: f73917d2018f4b5c939728ae0b543f7e

## Backlog
### P1
- Real subscription/monetization (replace mock with payment provider)
- Fix Spotify playback launch (start app if closed)

### P2
- ESLint hook dependency cleanup
- Investigate intermittent "Web server returned an unknown error" (recurring 3+ times)
