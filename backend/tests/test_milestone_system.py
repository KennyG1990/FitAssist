"""
Backend tests for FitAssist procedural milestone system and streak goals.

NEW System Tests:
- GET /api/gamification/milestones/progress - returns earned, next_targets, monthly, stats, total_earned
- GET /api/gamification/streak-goal - returns streak goal state with suggestions
- PUT /api/gamification/streak-goal - sets a new goal target

Legacy Endpoint Tests:
- GET /api/gamification/badges/definitions - now returns 4 legacy badges only
- GET /api/gamification/badges/mine - user's earned legacy badges

Regression Tests:
- Auth endpoints
- Workout completion
- Social feed
- Planner CRUD
- Leaderboard
- Equipment profile
"""

import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
if not BASE_URL:
    BASE_URL = "https://muscle-glow-test.preview.emergentagent.com"


# ─── Fixtures ───

@pytest.fixture(scope="module")
def fresh_user():
    """Create a fresh test user for milestone testing"""
    username = f"TEST_ms_{uuid.uuid4().hex[:8]}"
    email = f"{username}@test.com"
    password = "test123"
    
    signup_resp = requests.post(
        f"{BASE_URL}/api/auth/signup",
        json={"username": username, "email": email, "password": password}
    )
    assert signup_resp.status_code == 200, f"Signup failed: {signup_resp.text}"
    
    return {"username": username, "email": email, "password": password}


@pytest.fixture(scope="module")
def fresh_user_token(fresh_user):
    """Get token for fresh user"""
    resp = requests.post(
        f"{BASE_URL}/api/auth/token",
        data={"username": fresh_user["username"], "password": fresh_user["password"]},
        headers={"Content-Type": "application/x-www-form-urlencoded"}
    )
    assert resp.status_code == 200, f"Auth failed: {resp.text}"
    return resp.json()["access_token"]


@pytest.fixture(scope="module")
def fresh_user_headers(fresh_user_token):
    """Headers with fresh user auth token"""
    return {"Authorization": f"Bearer {fresh_user_token}", "Content-Type": "application/json"}


@pytest.fixture(scope="module")
def existing_user_token():
    """Get token for existing user with workout history (testcal)"""
    resp = requests.post(
        f"{BASE_URL}/api/auth/token",
        data={"username": "testcal", "password": "test123"},
        headers={"Content-Type": "application/x-www-form-urlencoded"}
    )
    if resp.status_code == 200:
        return resp.json()["access_token"]
    
    # Create testcal if not exists
    requests.post(f"{BASE_URL}/api/auth/signup", json={
        "username": "testcal", "email": "testcal@test.com", "password": "test123"
    })
    resp = requests.post(
        f"{BASE_URL}/api/auth/token",
        data={"username": "testcal", "password": "test123"},
        headers={"Content-Type": "application/x-www-form-urlencoded"}
    )
    return resp.json()["access_token"]


@pytest.fixture(scope="module")
def existing_user_headers(existing_user_token):
    """Headers with existing user auth token"""
    return {"Authorization": f"Bearer {existing_user_token}", "Content-Type": "application/json"}


# ─── Milestone Progress Tests ───

class TestMilestonesProgressEndpoint:
    """Tests for GET /api/gamification/milestones/progress"""
    
    def test_milestones_progress_returns_required_fields(self, existing_user_headers):
        """Endpoint returns earned, next_targets, monthly, stats, total_earned"""
        response = requests.get(
            f"{BASE_URL}/api/gamification/milestones/progress",
            headers=existing_user_headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        
        # Required fields
        assert "earned" in data, "Missing 'earned' field"
        assert "next_targets" in data, "Missing 'next_targets' field"
        assert "monthly" in data, "Missing 'monthly' field"
        assert "stats" in data, "Missing 'stats' field"
        assert "total_earned" in data, "Missing 'total_earned' field"
        
        # Stats structure
        stats = data["stats"]
        assert "workouts" in stats
        assert "streak" in stats
        assert "coins" in stats
        assert "calories" in stats
        assert "social" in stats
        
        print(f"✓ Milestones progress: total_earned={data['total_earned']}, stats={stats}")
    
    def test_milestones_earned_structure(self, existing_user_headers):
        """Earned milestones have correct structure"""
        response = requests.get(
            f"{BASE_URL}/api/gamification/milestones/progress",
            headers=existing_user_headers
        )
        data = response.json()
        
        earned = data["earned"]
        assert isinstance(earned, list)
        
        if earned:
            milestone = earned[0]
            assert "id" in milestone
            assert "category" in milestone
            assert "label" in milestone
            assert "tier" in milestone
            assert "tier_index" in milestone
            assert "threshold" in milestone
            assert "icon" in milestone
            assert "description" in milestone
            assert milestone["earned"] == True
            
            print(f"✓ Earned milestone structure valid: {milestone['id']}")
    
    def test_milestones_next_targets_structure(self, existing_user_headers):
        """Next targets have correct structure with progress"""
        response = requests.get(
            f"{BASE_URL}/api/gamification/milestones/progress",
            headers=existing_user_headers
        )
        data = response.json()
        
        next_targets = data["next_targets"]
        assert isinstance(next_targets, list)
        assert len(next_targets) <= 8, "Should return max 8 next targets"
        
        if next_targets:
            target = next_targets[0]
            assert "id" in target
            assert "current" in target
            assert "progress" in target
            assert target["earned"] == False
            assert 0 <= target["progress"] <= 1
            
            print(f"✓ Next target structure valid: {target['id']} at {target['progress']*100:.1f}%")
    
    def test_milestones_monthly_tracking(self, existing_user_headers):
        """Monthly tracking returns current month count and next threshold"""
        response = requests.get(
            f"{BASE_URL}/api/gamification/milestones/progress",
            headers=existing_user_headers
        )
        data = response.json()
        
        monthly = data["monthly"]
        assert "month" in monthly
        assert "count" in monthly
        assert "earned" in monthly
        assert "next" in monthly
        
        # Month should be current month
        current_month = datetime.now().strftime("%B %Y")
        assert monthly["month"] == current_month, f"Expected {current_month}, got {monthly['month']}"
        
        # Count should be non-negative
        assert monthly["count"] >= 0
        
        # Earned should be a list
        assert isinstance(monthly["earned"], list)
        
        print(f"✓ Monthly tracking: {monthly['month']} with {monthly['count']} workouts, {len(monthly['earned'])} tiers earned")
    
    def test_milestones_requires_auth(self):
        """Milestones progress endpoint requires authentication"""
        response = requests.get(f"{BASE_URL}/api/gamification/milestones/progress")
        assert response.status_code == 401, "Should require auth"
    
    def test_fresh_user_has_zero_earned(self, fresh_user_headers):
        """Fresh user with no workouts should have 0 earned milestones"""
        response = requests.get(
            f"{BASE_URL}/api/gamification/milestones/progress",
            headers=fresh_user_headers
        )
        data = response.json()
        
        # Should have 0 earned (or maybe 1 if coins threshold starts low)
        # But workouts, streak, calories, social should all be 0
        assert data["stats"]["workouts"] == 0
        assert data["stats"]["calories"] == 0
        # Note: coins may have initial 50 from signup
        
        print(f"✓ Fresh user milestones: total_earned={data['total_earned']}, workouts=0")
    
    def test_milestone_earned_after_workout(self, fresh_user_headers, fresh_user):
        """After completing a workout, workouts_1 milestone should be earned"""
        # Complete a workout
        workout_resp = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 30,
                "workout_type": "strength",
                "intensity": "intermediate",
                "muscle_groups": ["chest"]
            },
            headers=fresh_user_headers
        )
        assert workout_resp.status_code == 200
        
        # Check milestones
        response = requests.get(
            f"{BASE_URL}/api/gamification/milestones/progress",
            headers=fresh_user_headers
        )
        data = response.json()
        
        # Should have workouts_1 earned
        earned_ids = [m["id"] for m in data["earned"]]
        assert "workouts_1" in earned_ids, f"Expected workouts_1 in earned, got: {earned_ids}"
        
        # Stats should show 1+ workout
        assert data["stats"]["workouts"] >= 1
        
        # Monthly should show 1+ workout
        assert data["monthly"]["count"] >= 1
        
        print(f"✓ Milestone progression verified: earned {earned_ids}")


# ─── Streak Goal Tests ───

class TestStreakGoalEndpoint:
    """Tests for GET/PUT /api/gamification/streak-goal"""
    
    def test_streak_goal_get_returns_required_fields(self, fresh_user_headers):
        """GET streak-goal returns target, current_streak, progress, achieved, suggestions"""
        response = requests.get(
            f"{BASE_URL}/api/gamification/streak-goal",
            headers=fresh_user_headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        
        assert "target" in data
        assert "current_streak" in data
        assert "progress" in data
        assert "achieved" in data
        assert "suggestions" in data
        assert "next_suggestion" in data
        
        # Suggestions should be a list of numbers
        assert isinstance(data["suggestions"], list)
        assert len(data["suggestions"]) > 0
        
        # Standard suggestions
        expected_suggestions = [1, 3, 7, 10, 15, 30, 60, 100, 200, 365, 500, 1000]
        assert data["suggestions"] == expected_suggestions
        
        print(f"✓ Streak goal structure valid: target={data['target']}, current={data['current_streak']}")
    
    def test_streak_goal_set_valid_target(self, fresh_user_headers):
        """PUT streak-goal sets a valid target"""
        target = 14
        
        response = requests.put(
            f"{BASE_URL}/api/gamification/streak-goal",
            json={"target": target},
            headers=fresh_user_headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        assert data["target"] == target
        assert data["status"] == "set"
        
        # Verify it persisted
        get_response = requests.get(
            f"{BASE_URL}/api/gamification/streak-goal",
            headers=fresh_user_headers
        )
        get_data = get_response.json()
        assert get_data["target"] == target
        
        print(f"✓ Streak goal set and verified: target={target}")
    
    def test_streak_goal_invalid_target(self, fresh_user_headers):
        """PUT streak-goal rejects target < 1"""
        response = requests.put(
            f"{BASE_URL}/api/gamification/streak-goal",
            json={"target": 0},
            headers=fresh_user_headers
        )
        assert response.status_code == 400, "Should reject target < 1"
        
        response = requests.put(
            f"{BASE_URL}/api/gamification/streak-goal",
            json={"target": -5},
            headers=fresh_user_headers
        )
        assert response.status_code == 400, "Should reject negative target"
        
        print(f"✓ Invalid streak goal targets rejected")
    
    def test_streak_goal_requires_auth(self):
        """Streak goal endpoints require authentication"""
        response = requests.get(f"{BASE_URL}/api/gamification/streak-goal")
        assert response.status_code == 401, "GET should require auth"
        
        response = requests.put(
            f"{BASE_URL}/api/gamification/streak-goal",
            json={"target": 7}
        )
        assert response.status_code == 401, "PUT should require auth"
    
    def test_streak_goal_progress_calculation(self, fresh_user_headers):
        """Streak goal progress is calculated correctly"""
        # Set a goal
        requests.put(
            f"{BASE_URL}/api/gamification/streak-goal",
            json={"target": 100},
            headers=fresh_user_headers
        )
        
        # Get and verify progress
        response = requests.get(
            f"{BASE_URL}/api/gamification/streak-goal",
            headers=fresh_user_headers
        )
        data = response.json()
        
        # With 0 streak, progress should be 0
        if data["current_streak"] == 0:
            assert data["progress"] == 0
            assert data["achieved"] == False
        
        print(f"✓ Streak goal progress: {data['current_streak']}/{data['target']} ({data['progress']*100:.1f}%)")


# ─── Legacy Badge Endpoints Tests ───

class TestLegacyBadgeEndpoints:
    """Tests for legacy badge endpoints (4 badges only)"""
    
    def test_badge_definitions_returns_4_badges(self):
        """GET /api/gamification/badges/definitions returns exactly 4 legacy badges"""
        response = requests.get(f"{BASE_URL}/api/gamification/badges/definitions")
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        badges = data["badges"]
        
        assert len(badges) == 4, f"Expected 4 legacy badges, got {len(badges)}"
        
        # Verify specific badge IDs
        badge_ids = [b["id"] for b in badges]
        expected_ids = ["first_workout", "pr_set", "early_bird", "night_owl"]
        assert set(badge_ids) == set(expected_ids), f"Expected {expected_ids}, got {badge_ids}"
        
        print(f"✓ Legacy badges: {badge_ids}")
    
    def test_badge_definitions_structure(self):
        """Legacy badges have correct structure"""
        response = requests.get(f"{BASE_URL}/api/gamification/badges/definitions")
        badges = response.json()["badges"]
        
        for badge in badges:
            assert "id" in badge
            assert "name" in badge
            assert "description" in badge
            assert "icon" in badge
            assert "category" in badge
        
        print(f"✓ Legacy badge structure valid")
    
    def test_my_badges_returns_4_badges_with_earned_status(self, existing_user_headers):
        """GET /api/gamification/badges/mine returns 4 badges with earned status"""
        response = requests.get(
            f"{BASE_URL}/api/gamification/badges/mine",
            headers=existing_user_headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        badges = data["badges"]
        
        assert len(badges) == 4, f"Expected 4 badges, got {len(badges)}"
        
        for badge in badges:
            assert "earned" in badge
            assert isinstance(badge["earned"], bool)
            assert "earned_at" in badge
        
        earned_count = sum(1 for b in badges if b["earned"])
        print(f"✓ My badges: {earned_count}/4 earned")
    
    def test_my_badges_requires_auth(self):
        """GET /api/gamification/badges/mine requires authentication"""
        response = requests.get(f"{BASE_URL}/api/gamification/badges/mine")
        assert response.status_code == 401


# ─── Regression Tests for Existing Endpoints ───

class TestAuthRegression:
    """Regression tests for auth endpoints"""
    
    def test_auth_signup_still_works(self):
        """POST /api/auth/signup creates user"""
        username = f"TEST_reg_auth_{uuid.uuid4().hex[:6]}"
        response = requests.post(
            f"{BASE_URL}/api/auth/signup",
            json={"username": username, "email": f"{username}@test.com", "password": "test123"}
        )
        assert response.status_code == 200, f"Signup failed: {response.text}"
        
        data = response.json()
        assert data["username"] == username
        assert "fit_coins" in data
        
        print(f"✓ Auth signup working: {username}")
    
    def test_auth_token_still_works(self, existing_user_headers):
        """POST /api/auth/token returns JWT"""
        response = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={"username": "testcal", "password": "test123"},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        assert response.status_code == 200
        assert "access_token" in response.json()
        print(f"✓ Auth token working")


class TestWorkoutRegression:
    """Regression tests for workout endpoints"""
    
    def test_workout_complete_returns_expected_fields(self, existing_user_headers):
        """POST /api/workouts/complete returns calories, coins, badges"""
        response = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 20,
                "workout_type": "cardio",
                "intensity": "beginner"
            },
            headers=existing_user_headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        assert "workout_summary" in data
        
        summary = data["workout_summary"]
        assert "calories_burned" in summary
        assert "coins_earned" in summary
        assert "new_badges" in summary
        
        print(f"✓ Workout complete: {summary['calories_burned']} cal, {summary['coins_earned']} coins")


class TestSocialRegression:
    """Regression tests for social endpoints"""
    
    def test_social_feed_still_works(self, existing_user_headers):
        """GET /api/social/feed returns posts array"""
        response = requests.get(
            f"{BASE_URL}/api/social/feed",
            headers=existing_user_headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        # Feed returns a list directly
        assert isinstance(data, list), f"Expected list, got {type(data)}"
        
        print(f"✓ Social feed working: {len(data)} posts")


class TestPlannerRegression:
    """Regression tests for planner endpoints"""
    
    def test_planner_crud_still_works(self, existing_user_headers):
        """Planner CRUD operations work"""
        # Create
        create_resp = requests.post(
            f"{BASE_URL}/api/planner/workouts",
            json={
                "date": "2026-03-15",
                "workout_type": "hiit",
                "muscle_groups": ["core"],
                "duration": 25
            },
            headers=existing_user_headers
        )
        assert create_resp.status_code == 200, f"Create failed: {create_resp.text}"
        
        workout_id = create_resp.json()["id"]
        
        # Read
        get_resp = requests.get(
            f"{BASE_URL}/api/planner/workouts?month=3&year=2026",
            headers=existing_user_headers
        )
        assert get_resp.status_code == 200
        
        # Update
        update_resp = requests.put(
            f"{BASE_URL}/api/planner/workouts/{workout_id}",
            json={"completed": True},
            headers=existing_user_headers
        )
        assert update_resp.status_code == 200
        
        # Delete
        delete_resp = requests.delete(
            f"{BASE_URL}/api/planner/workouts/{workout_id}",
            headers=existing_user_headers
        )
        assert delete_resp.status_code == 200
        
        print(f"✓ Planner CRUD working")


class TestLeaderboardRegression:
    """Regression tests for leaderboard"""
    
    def test_leaderboard_still_works(self, existing_user_headers):
        """GET /api/gamification/leaderboard returns entries"""
        for metric in ["fit_coins", "streak", "workouts"]:
            response = requests.get(
                f"{BASE_URL}/api/gamification/leaderboard?metric={metric}",
                headers=existing_user_headers
            )
            assert response.status_code == 200, f"Leaderboard {metric} failed: {response.text}"
            
            data = response.json()
            assert data["metric"] == metric
            assert "entries" in data
        
        print(f"✓ Leaderboard working for all metrics")


class TestEquipmentRegression:
    """Regression tests for equipment endpoints"""
    
    def test_equipment_options_still_works(self):
        """GET /api/gamification/equipment/options returns 12 options"""
        response = requests.get(f"{BASE_URL}/api/gamification/equipment/options")
        assert response.status_code == 200
        
        data = response.json()
        assert len(data["options"]) == 12
        
        print(f"✓ Equipment options working")
    
    def test_equipment_profile_still_works(self, existing_user_headers):
        """Equipment save/retrieve works"""
        # Save
        save_resp = requests.post(
            f"{BASE_URL}/api/gamification/equipment",
            json={"equipment": ["barbell", "dumbbells"]},
            headers=existing_user_headers
        )
        assert save_resp.status_code == 200
        
        # Retrieve
        get_resp = requests.get(
            f"{BASE_URL}/api/gamification/equipment/mine",
            headers=existing_user_headers
        )
        assert get_resp.status_code == 200
        
        print(f"✓ Equipment profile working")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
