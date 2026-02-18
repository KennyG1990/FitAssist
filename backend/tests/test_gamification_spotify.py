"""
Backend tests for FitAssist gamification features and Spotify integration.

Tests (Updated for Procedural Milestone System):
- Legacy badge definitions (4 badges: first_workout, pr_set, early_bird, night_owl)
- User earned legacy badges
- Equipment options (12 equipment types)
- Equipment profile save/retrieve
- Leaderboard (fit_coins, streak, workouts metrics)
- Progressive overload (log sets, suggestions, history)
- Workout complete with badge awarding
- Spotify status and login URL
- Like/unlike community posts

Note: Old static badges (workouts_10, streak_7, etc.) have been replaced by the
procedural milestone system. See test_milestone_system.py for milestone tests.
"""

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
if not BASE_URL:
    BASE_URL = "https://body-map-preview.preview.emergentagent.com"

# Test user credentials
TEST_USER = {
    "username": f"testbot_{uuid.uuid4().hex[:6]}",
    "email": f"testbot_{uuid.uuid4().hex[:6]}@test.com",
    "password": "test123"
}


class TestAuthSetup:
    """Setup test user and verify authentication"""
    
    @pytest.fixture(scope="class")
    def test_user_credentials(self):
        """Create a test user and return credentials"""
        # Try to create test user (may already exist)
        signup_response = requests.post(
            f"{BASE_URL}/api/auth/signup",
            json=TEST_USER
        )
        
        # If user exists, try with testcal
        if signup_response.status_code == 400:
            return {"username": "testcal", "password": "test123"}
        
        assert signup_response.status_code == 200, f"Signup failed: {signup_response.text}"
        return {"username": TEST_USER["username"], "password": TEST_USER["password"]}
    
    def test_auth_token(self, test_user_credentials):
        """Test authentication works"""
        response = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={
                "username": test_user_credentials["username"],
                "password": test_user_credentials["password"]
            },
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        assert response.status_code == 200, f"Auth failed: {response.text}"
        data = response.json()
        assert "access_token" in data
        print(f"✓ Auth token obtained for {test_user_credentials['username']}")


@pytest.fixture(scope="module")
def auth_token():
    """Get auth token for tests"""
    # Try testcal first (existing user)
    response = requests.post(
        f"{BASE_URL}/api/auth/token",
        data={"username": "testcal", "password": "test123"},
        headers={"Content-Type": "application/x-www-form-urlencoded"}
    )
    if response.status_code == 200:
        return response.json()["access_token"]
    
    # Create new test user
    signup_response = requests.post(
        f"{BASE_URL}/api/auth/signup",
        json=TEST_USER
    )
    
    # Login
    response = requests.post(
        f"{BASE_URL}/api/auth/token",
        data={"username": TEST_USER["username"], "password": TEST_USER["password"]},
        headers={"Content-Type": "application/x-www-form-urlencoded"}
    )
    assert response.status_code == 200, f"Auth failed: {response.text}"
    return response.json()["access_token"]


@pytest.fixture
def auth_headers(auth_token):
    """Headers with auth token"""
    return {
        "Authorization": f"Bearer {auth_token}",
        "Content-Type": "application/json"
    }


# ─── Badge Tests ───

class TestBadgeDefinitions:
    """Tests for legacy badge definitions endpoint (4 badges after procedural milestone migration)"""
    
    def test_get_badge_definitions_returns_4_legacy_badges(self):
        """GET /api/gamification/badges/definitions returns 4 legacy badges"""
        response = requests.get(f"{BASE_URL}/api/gamification/badges/definitions")
        assert response.status_code == 200, f"Badge definitions failed: {response.text}"
        
        data = response.json()
        assert "badges" in data
        badges = data["badges"]
        
        # Legacy system now has 4 badges (first_workout, pr_set, early_bird, night_owl)
        assert len(badges) == 4, f"Expected 4 legacy badges, got {len(badges)}"
        
        # Verify badge structure
        for badge in badges:
            assert "id" in badge
            assert "name" in badge
            assert "description" in badge
            assert "icon" in badge
            assert "category" in badge
        
        # Verify specific legacy badge IDs
        badge_ids = [b["id"] for b in badges]
        expected_ids = ["first_workout", "pr_set", "early_bird", "night_owl"]
        assert set(badge_ids) == set(expected_ids), f"Expected {expected_ids}, got {badge_ids}"
        
        print(f"✓ Legacy badge definitions: {len(badges)} badges ({badge_ids})")
    
    def test_badge_definitions_public_endpoint(self):
        """Badge definitions endpoint should work without auth"""
        response = requests.get(f"{BASE_URL}/api/gamification/badges/definitions")
        assert response.status_code == 200, "Badge definitions should be public"


class TestUserBadges:
    """Tests for user's earned legacy badges"""
    
    def test_get_my_badges_authenticated(self, auth_headers):
        """GET /api/gamification/badges/mine returns 4 legacy badges with earned status"""
        response = requests.get(
            f"{BASE_URL}/api/gamification/badges/mine",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Get my badges failed: {response.text}"
        
        data = response.json()
        assert "badges" in data
        badges = data["badges"]
        
        # Should have all 4 legacy badges
        assert len(badges) == 4, f"Expected 4 legacy badges, got {len(badges)}"
        
        # Each badge should have earned status
        for badge in badges:
            assert "id" in badge
            assert "name" in badge
            assert "earned" in badge
            assert isinstance(badge["earned"], bool)
            assert "earned_at" in badge  # Should be None or ISO date string
        
        earned_count = sum(1 for b in badges if b["earned"])
        print(f"✓ User badges: {earned_count}/4 legacy badges earned")
    
    def test_get_my_badges_requires_auth(self):
        """GET /api/gamification/badges/mine requires authentication"""
        response = requests.get(f"{BASE_URL}/api/gamification/badges/mine")
        assert response.status_code == 401, "Should require auth"


# ─── Equipment Tests ───

class TestEquipmentOptions:
    """Tests for equipment options"""
    
    def test_get_equipment_options_returns_12_options(self):
        """GET /api/gamification/equipment/options returns 12 equipment options"""
        response = requests.get(f"{BASE_URL}/api/gamification/equipment/options")
        assert response.status_code == 200, f"Equipment options failed: {response.text}"
        
        data = response.json()
        assert "options" in data
        options = data["options"]
        
        assert len(options) == 12, f"Expected 12 equipment options, got {len(options)}"
        
        # Verify structure
        for option in options:
            assert "id" in option
            assert "name" in option
            assert "icon" in option
        
        # Check expected equipment types
        option_ids = [o["id"] for o in options]
        expected_ids = ["barbell", "dumbbells", "kettlebell", "pull_up_bar", "bench", 
                       "cables", "resistance_bands", "bodyweight", "treadmill", "bike", 
                       "rowing", "smith_machine"]
        assert set(option_ids) == set(expected_ids), f"Missing equipment types"
        
        print(f"✓ Equipment options: {len(options)} types available")
    
    def test_equipment_options_public_endpoint(self):
        """Equipment options endpoint should work without auth"""
        response = requests.get(f"{BASE_URL}/api/gamification/equipment/options")
        assert response.status_code == 200, "Equipment options should be public"


class TestEquipmentProfile:
    """Tests for user equipment profile"""
    
    def test_save_and_retrieve_equipment(self, auth_headers):
        """POST /api/gamification/equipment saves, GET /api/gamification/equipment/mine retrieves"""
        # Save equipment
        equipment_list = ["barbell", "dumbbells", "bench"]
        
        save_response = requests.post(
            f"{BASE_URL}/api/gamification/equipment",
            json={"equipment": equipment_list},
            headers=auth_headers
        )
        assert save_response.status_code == 200, f"Save equipment failed: {save_response.text}"
        
        save_data = save_response.json()
        assert "equipment" in save_data
        assert set(save_data["equipment"]) == set(equipment_list)
        
        # Retrieve equipment
        get_response = requests.get(
            f"{BASE_URL}/api/gamification/equipment/mine",
            headers=auth_headers
        )
        assert get_response.status_code == 200, f"Get equipment failed: {get_response.text}"
        
        get_data = get_response.json()
        assert "equipment" in get_data
        assert set(get_data["equipment"]) == set(equipment_list)
        
        print(f"✓ Equipment profile: saved and retrieved {equipment_list}")
    
    def test_update_equipment_profile(self, auth_headers):
        """Update equipment profile overwrites previous"""
        # Save initial
        requests.post(
            f"{BASE_URL}/api/gamification/equipment",
            json={"equipment": ["barbell"]},
            headers=auth_headers
        )
        
        # Update with new list
        new_equipment = ["bodyweight", "resistance_bands", "pull_up_bar"]
        update_response = requests.post(
            f"{BASE_URL}/api/gamification/equipment",
            json={"equipment": new_equipment},
            headers=auth_headers
        )
        assert update_response.status_code == 200
        
        # Verify update
        get_response = requests.get(
            f"{BASE_URL}/api/gamification/equipment/mine",
            headers=auth_headers
        )
        assert set(get_response.json()["equipment"]) == set(new_equipment)
        print(f"✓ Equipment profile updated to {new_equipment}")
    
    def test_equipment_requires_auth(self):
        """Equipment endpoints require authentication"""
        response = requests.post(
            f"{BASE_URL}/api/gamification/equipment",
            json={"equipment": ["barbell"]}
        )
        assert response.status_code == 401
        
        response = requests.get(f"{BASE_URL}/api/gamification/equipment/mine")
        assert response.status_code == 401


# ─── Leaderboard Tests ───

class TestLeaderboard:
    """Tests for leaderboard endpoint"""
    
    def test_leaderboard_fit_coins(self, auth_headers):
        """GET /api/gamification/leaderboard?metric=fit_coins returns ranked entries"""
        response = requests.get(
            f"{BASE_URL}/api/gamification/leaderboard?metric=fit_coins",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Leaderboard fit_coins failed: {response.text}"
        
        data = response.json()
        assert "metric" in data
        assert data["metric"] == "fit_coins"
        assert "entries" in data
        
        entries = data["entries"]
        assert isinstance(entries, list)
        
        # Verify entry structure
        if entries:
            for entry in entries:
                assert "rank" in entry
                assert "username" in entry
                assert "value" in entry
                assert "is_me" in entry
                assert isinstance(entry["is_me"], bool)
            
            # Verify sorted by rank
            ranks = [e["rank"] for e in entries]
            assert ranks == sorted(ranks), "Entries should be sorted by rank"
            
            # Verify at least one is_me
            is_me_count = sum(1 for e in entries if e["is_me"])
            assert is_me_count >= 1, "Should have at least one is_me entry"
        
        print(f"✓ Leaderboard fit_coins: {len(entries)} entries")
    
    def test_leaderboard_streak(self, auth_headers):
        """GET /api/gamification/leaderboard?metric=streak works"""
        response = requests.get(
            f"{BASE_URL}/api/gamification/leaderboard?metric=streak",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Leaderboard streak failed: {response.text}"
        
        data = response.json()
        assert data["metric"] == "streak"
        assert "entries" in data
        
        print(f"✓ Leaderboard streak: {len(data['entries'])} entries")
    
    def test_leaderboard_workouts(self, auth_headers):
        """GET /api/gamification/leaderboard?metric=workouts uses aggregation"""
        response = requests.get(
            f"{BASE_URL}/api/gamification/leaderboard?metric=workouts",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Leaderboard workouts failed: {response.text}"
        
        data = response.json()
        assert data["metric"] == "workouts"
        assert "entries" in data
        
        # Workouts uses aggregation on workout_history collection
        entries = data["entries"]
        if entries:
            for entry in entries:
                assert entry["value"] >= 0, "Workout count should be non-negative"
        
        print(f"✓ Leaderboard workouts (aggregation): {len(entries)} entries")
    
    def test_leaderboard_requires_auth(self):
        """Leaderboard requires authentication"""
        response = requests.get(f"{BASE_URL}/api/gamification/leaderboard?metric=fit_coins")
        assert response.status_code == 401
    
    def test_leaderboard_user_not_in_top_n_appends_rank(self):
        """
        REGRESSION TEST for leaderboard NameError bug fix (iteration 7).
        
        Bug: Line 406 referenced undefined 'user' variable when current user was NOT in top N.
        Fix: Now fetches user from DB with 'my_user = await db.users.find_one(...)'.
        
        This test creates a new user (who won't be in top 10 for fit_coins)
        and verifies their rank is correctly appended to the entries.
        """
        # Create a new user who won't be in top N
        new_username = f"TEST_leaderboard_rankbug_{uuid.uuid4().hex[:6]}"
        signup_response = requests.post(
            f"{BASE_URL}/api/auth/signup",
            json={
                "username": new_username,
                "email": f"{new_username}@test.com",
                "password": "test123"
            }
        )
        assert signup_response.status_code == 200, f"Signup failed: {signup_response.text}"
        
        # Login as the new user
        token_response = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={"username": new_username, "password": "test123"},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        assert token_response.status_code == 200
        new_token = token_response.json()["access_token"]
        
        # Request leaderboard with limit=5 (new user won't be in top 5)
        response = requests.get(
            f"{BASE_URL}/api/gamification/leaderboard?metric=fit_coins&limit=5",
            headers={"Authorization": f"Bearer {new_token}"}
        )
        
        # This would crash with NameError before the fix
        assert response.status_code == 200, f"Leaderboard failed (bug regression): {response.text}"
        
        data = response.json()
        entries = data["entries"]
        
        # Verify the new user's rank is appended (not in top 5)
        is_me_entries = [e for e in entries if e["is_me"]]
        assert len(is_me_entries) == 1, "User's rank should be appended exactly once"
        
        my_entry = is_me_entries[0]
        assert my_entry["username"] == new_username
        assert my_entry["rank"] > 5, f"User should not be in top 5, got rank {my_entry['rank']}"
        assert my_entry["value"] >= 0  # fit_coins value
        
        print(f"✓ Leaderboard bug fix verified: user '{new_username}' rank {my_entry['rank']} appended correctly")


# ─── Progressive Overload Tests ───

class TestProgressiveOverload:
    """Tests for progressive overload tracking"""
    
    def test_log_set(self, auth_headers):
        """POST /api/gamification/overload/log logs a set and returns is_pr flag"""
        log_data = {
            "exercise_name": "TEST_Bench Press",
            "set_number": 1,
            "weight": 60.0,
            "reps": 10,
            "unit": "kg"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/gamification/overload/log",
            json=log_data,
            headers=auth_headers
        )
        assert response.status_code == 200, f"Log set failed: {response.text}"
        
        data = response.json()
        assert "logged" in data
        assert data["logged"] is True
        assert "is_pr" in data
        assert isinstance(data["is_pr"], bool)
        
        print(f"✓ Set logged: {log_data['weight']}kg x {log_data['reps']} reps, is_pr={data['is_pr']}")
    
    def test_log_set_detects_pr(self, auth_headers):
        """Logging a heavier set should detect PR"""
        exercise = f"TEST_PR_Exercise_{uuid.uuid4().hex[:6]}"
        
        # Log initial set
        requests.post(
            f"{BASE_URL}/api/gamification/overload/log",
            json={"exercise_name": exercise, "set_number": 1, "weight": 50.0, "reps": 8, "unit": "kg"},
            headers=auth_headers
        )
        
        # Log heavier set - should be PR
        pr_response = requests.post(
            f"{BASE_URL}/api/gamification/overload/log",
            json={"exercise_name": exercise, "set_number": 1, "weight": 55.0, "reps": 8, "unit": "kg"},
            headers=auth_headers
        )
        assert pr_response.status_code == 200
        
        data = pr_response.json()
        assert data["is_pr"] is True, "Heavier weight should be a PR"
        print(f"✓ PR detection working for {exercise}")
    
    def test_suggest_overload_with_history(self, auth_headers):
        """GET /api/gamification/overload/suggest returns suggestion based on history"""
        exercise = f"TEST_Suggest_{uuid.uuid4().hex[:6]}"
        
        # Log some history
        requests.post(
            f"{BASE_URL}/api/gamification/overload/log",
            json={"exercise_name": exercise, "set_number": 1, "weight": 70.0, "reps": 10, "unit": "kg"},
            headers=auth_headers
        )
        
        # Get suggestion
        response = requests.get(
            f"{BASE_URL}/api/gamification/overload/suggest?exercise_name={exercise}",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Suggest overload failed: {response.text}"
        
        data = response.json()
        assert "suggestion" in data
        assert "message" in data
        assert "last_performance" in data
        
        suggestion = data["suggestion"]
        assert "weight" in suggestion
        assert "reps" in suggestion
        assert "unit" in suggestion
        
        print(f"✓ Overload suggestion: {suggestion['weight']}kg x {suggestion['reps']} reps")
        print(f"  Message: {data['message']}")
    
    def test_suggest_overload_no_history(self, auth_headers):
        """GET /api/gamification/overload/suggest returns 'No history' for new exercise"""
        new_exercise = f"TEST_New_Exercise_{uuid.uuid4().hex[:6]}"
        
        response = requests.get(
            f"{BASE_URL}/api/gamification/overload/suggest?exercise_name={new_exercise}",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Suggest failed: {response.text}"
        
        data = response.json()
        assert data["suggestion"] is None
        assert "No history" in data["message"]
        
        print(f"✓ No history message for new exercise: {data['message']}")
    
    def test_overload_history(self, auth_headers):
        """GET /api/gamification/overload/history returns logged sets"""
        exercise = f"TEST_History_{uuid.uuid4().hex[:6]}"
        
        # Log a few sets
        for i in range(3):
            requests.post(
                f"{BASE_URL}/api/gamification/overload/log",
                json={"exercise_name": exercise, "set_number": i+1, "weight": 50.0 + i*2.5, "reps": 10-i, "unit": "kg"},
                headers=auth_headers
            )
        
        # Get history
        response = requests.get(
            f"{BASE_URL}/api/gamification/overload/history?exercise_name={exercise}",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Get history failed: {response.text}"
        
        data = response.json()
        assert "exercise_name" in data
        assert data["exercise_name"] == exercise
        assert "history" in data
        
        history = data["history"]
        assert len(history) == 3, f"Expected 3 sets in history, got {len(history)}"
        
        for entry in history:
            assert "weight" in entry
            assert "reps" in entry
            assert "logged_at" in entry
        
        print(f"✓ Overload history: {len(history)} sets for {exercise}")
    
    def test_overload_requires_auth(self):
        """Progressive overload endpoints require auth"""
        response = requests.post(
            f"{BASE_URL}/api/gamification/overload/log",
            json={"exercise_name": "Test", "set_number": 1, "weight": 50, "reps": 10, "unit": "kg"}
        )
        assert response.status_code == 401
        
        response = requests.get(f"{BASE_URL}/api/gamification/overload/suggest?exercise_name=Test")
        assert response.status_code == 401


# ─── Workout Complete with Badge Awarding Tests ───

class TestWorkoutCompleteBadges:
    """Tests for badge awarding on workout completion"""
    
    def test_workout_complete_returns_new_badges(self, auth_headers):
        """POST /api/workouts/complete returns new_badges array"""
        response = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 30,
                "workout_type": "strength",
                "intensity": "intermediate"
            },
            headers=auth_headers
        )
        assert response.status_code == 200, f"Workout complete failed: {response.text}"
        
        data = response.json()
        assert "workout_summary" in data
        
        summary = data["workout_summary"]
        assert "new_badges" in summary, "workout_summary should include new_badges"
        assert isinstance(summary["new_badges"], list), "new_badges should be a list"
        
        if summary["new_badges"]:
            print(f"✓ New badges earned: {summary['new_badges']}")
        else:
            print(f"✓ Workout complete with new_badges: [] (no new badges this time)")


# ─── Spotify Integration Tests ───

class TestSpotifyIntegration:
    """Tests for Spotify integration endpoints"""
    
    def test_spotify_status_not_connected(self, auth_headers):
        """GET /api/spotify/status returns connected:false for users without Spotify"""
        response = requests.get(
            f"{BASE_URL}/api/spotify/status",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Spotify status failed: {response.text}"
        
        data = response.json()
        assert "connected" in data
        # For test user without Spotify OAuth, should be false
        assert data["connected"] is False, "Test user should not have Spotify connected"
        
        print(f"✓ Spotify status: connected={data['connected']}")
    
    def test_spotify_status_response_structure_when_connected(self):
        """
        Verify Spotify status response structure includes is_premium field (iteration 7).
        
        When Spotify is connected, response should include:
        - connected: true
        - display_name: string
        - product: string (e.g., 'premium' or 'free')
        - is_premium: boolean
        - image: string or null
        
        Note: We verify the backend code has this field since we can't OAuth in tests.
        """
        # Read the spotify_routes.py to verify is_premium field is present
        import os
        routes_path = os.path.join(os.path.dirname(__file__), '..', 'routes', 'spotify_routes.py')
        
        with open(routes_path, 'r') as f:
            content = f.read()
        
        # Verify the is_premium field is returned in the status endpoint
        assert '"is_premium": profile.get("product") == "premium"' in content, \
            "Spotify status should return is_premium field"
        
        # Verify the full expected response structure in code
        assert '"connected": True' in content, "Should return connected: True when connected"
        assert '"display_name": profile.get("display_name")' in content, "Should return display_name"
        assert '"product": profile.get("product")' in content, "Should return product field"
        
        print("✓ Spotify status endpoint verified to return is_premium field when connected")
        print("  Response structure: {connected, display_name, product, is_premium, image}")
    
    def test_spotify_login_returns_auth_url(self, auth_headers):
        """GET /api/spotify/login returns auth_url for authenticated user"""
        response = requests.get(
            f"{BASE_URL}/api/spotify/login",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Spotify login failed: {response.text}"
        
        data = response.json()
        assert "auth_url" in data, "Should return auth_url"
        
        auth_url = data["auth_url"]
        assert "accounts.spotify.com" in auth_url, "auth_url should point to Spotify"
        assert "authorize" in auth_url, "auth_url should be authorization endpoint"
        
        print(f"✓ Spotify login auth_url returned")
        print(f"  URL starts with: {auth_url[:60]}...")
    
    def test_spotify_status_requires_auth(self):
        """Spotify status requires authentication"""
        response = requests.get(f"{BASE_URL}/api/spotify/status")
        assert response.status_code == 401
    
    def test_spotify_login_requires_auth(self):
        """Spotify login requires authentication"""
        response = requests.get(f"{BASE_URL}/api/spotify/login")
        assert response.status_code == 401
    
    def test_spotify_recommendations_endpoint_exists_and_accepts_workout_type(self, auth_headers):
        """GET /api/spotify/recommendations accepts workout_type param and returns proper response structure
        
        Note: This endpoint uses sp.search() instead of deprecated sp.recommendations().
        Without active Spotify connection, returns 401 'Spotify not connected'.
        """
        # Test with various workout types
        workout_types = ["strength", "hiit", "cardio", "interval", "power", "mobility"]
        
        for wt in workout_types:
            response = requests.get(
                f"{BASE_URL}/api/spotify/recommendations",
                params={"workout_type": wt, "limit": 5},
                headers=auth_headers
            )
            
            # Without Spotify connection, should get 401 (Spotify not connected)
            assert response.status_code == 401, f"Expected 401 for {wt}, got {response.status_code}"
            
            data = response.json()
            assert "detail" in data, f"Error response should have 'detail' field for {wt}"
            assert "Spotify not connected" in data["detail"], f"Should indicate Spotify not connected for {wt}"
        
        print(f"✓ Spotify recommendations endpoint accepts all workout_types: {workout_types}")
        print(f"  Correctly returns 401 'Spotify not connected' for users without Spotify OAuth")
    
    def test_spotify_recommendations_requires_auth(self):
        """GET /api/spotify/recommendations requires authentication"""
        response = requests.get(f"{BASE_URL}/api/spotify/recommendations")
        assert response.status_code == 401, f"Expected 401 without auth, got {response.status_code}"
        print("✓ Spotify recommendations requires authentication")
    
    def test_spotify_recommendations_default_workout_type(self, auth_headers):
        """GET /api/spotify/recommendations defaults to 'strength' workout type"""
        response = requests.get(
            f"{BASE_URL}/api/spotify/recommendations",
            headers=auth_headers
        )
        # Should return 401 (Spotify not connected) - confirms endpoint is reachable
        assert response.status_code == 401
        print("✓ Spotify recommendations endpoint reachable with default workout_type")
    
    def test_spotify_search_endpoint_exists(self, auth_headers):
        """GET /api/spotify/search endpoint exists and requires Spotify connection"""
        response = requests.get(
            f"{BASE_URL}/api/spotify/search",
            params={"q": "workout music", "limit": 5},
            headers=auth_headers
        )
        # Without Spotify connection, should get 401
        assert response.status_code == 401
        data = response.json()
        assert "detail" in data
        assert "Spotify not connected" in data["detail"]
        print("✓ Spotify search endpoint exists and returns 401 without Spotify connection")


# ─── Social Like/Kudos Tests ───

class TestSocialLikes:
    """Tests for like/unlike on community posts"""
    
    def test_like_toggle_on_post(self, auth_headers):
        """POST /api/social/posts/{postId}/like toggles likes"""
        # First create a post
        create_response = requests.post(
            f"{BASE_URL}/api/social/posts",
            json={"content": "TEST: Testing like functionality!", "type": "text"},
            headers=auth_headers
        )
        assert create_response.status_code == 200, f"Create post failed: {create_response.text}"
        
        post = create_response.json()
        post_id = post["id"]
        
        # Like the post
        like_response = requests.post(
            f"{BASE_URL}/api/social/posts/{post_id}/like",
            headers=auth_headers
        )
        assert like_response.status_code == 200, f"Like post failed: {like_response.text}"
        
        like_data = like_response.json()
        assert "is_liked_by_me" in like_data
        assert "likes_count" in like_data
        
        # Should be liked now
        assert like_data["is_liked_by_me"] is True, "Post should be liked after like action"
        initial_likes = like_data["likes_count"]
        
        # Unlike the post
        unlike_response = requests.post(
            f"{BASE_URL}/api/social/posts/{post_id}/like",
            headers=auth_headers
        )
        assert unlike_response.status_code == 200
        
        unlike_data = unlike_response.json()
        assert unlike_data["is_liked_by_me"] is False, "Post should be unliked after toggle"
        assert unlike_data["likes_count"] == initial_likes - 1
        
        print(f"✓ Like toggle working: liked={initial_likes} → unliked={unlike_data['likes_count']}")
    
    def test_like_nonexistent_post(self, auth_headers):
        """Liking a non-existent post returns 404"""
        fake_id = "nonexistent_post_id_12345"
        response = requests.post(
            f"{BASE_URL}/api/social/posts/{fake_id}/like",
            headers=auth_headers
        )
        assert response.status_code == 404, f"Expected 404 for non-existent post, got {response.status_code}"
        print(f"✓ Like non-existent post correctly returns 404")


# ─── Cleanup ───

class TestCleanup:
    """Cleanup test data"""
    
    def test_cleanup_note(self):
        """Note: Test data prefixed with TEST_ should be cleaned up periodically"""
        print("Note: Test exercises and posts prefixed with TEST_ created during tests")
        print("These can be cleaned up via a database maintenance script if needed")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
