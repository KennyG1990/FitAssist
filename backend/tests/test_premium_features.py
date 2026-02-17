"""
Backend tests for Premium and Equipment features requested in review_request.

Tests:
- POST /api/auth/signup creates user with is_premium=false
- POST /api/auth/token returns access token
- GET /api/auth/me returns user with is_premium field
- POST /api/auth/upgrade sets is_premium to true (MOCKED)
- GET /api/gamification/equipment/options returns list of equipment
- POST /api/gamification/equipment saves equipment profile
- GET /api/gamification/equipment/mine returns saved equipment
- POST /api/workouts/complete returns workout summary with correct calorie calculation
- GET /api/gamification/leaderboard returns leaderboard
- GET /api/gamification/badges/mine returns badges
- POST /api/social/posts creates a post
- GET /api/social/feed returns posts
"""

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
if not BASE_URL:
    BASE_URL = "https://fitpulse-workout.preview.emergentagent.com"


class TestAuthSignupWithPremiumFlag:
    """Test signup creates user with is_premium=false"""
    
    def test_signup_creates_user_with_is_premium_false(self):
        """POST /api/auth/signup creates user with is_premium=false"""
        new_user = {
            "username": f"TEST_premium_{uuid.uuid4().hex[:8]}",
            "email": f"TEST_premium_{uuid.uuid4().hex[:8]}@test.com",
            "password": "test123"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/auth/signup",
            json=new_user
        )
        assert response.status_code == 200, f"Signup failed: {response.text}"
        
        data = response.json()
        assert "is_premium" in data, "Signup response should include is_premium field"
        assert data["is_premium"] is False, "New user should have is_premium=false"
        assert "username" in data
        assert data["username"] == new_user["username"]
        
        print(f"✓ Signup creates user with is_premium=false: {new_user['username']}")
        return {"username": new_user["username"], "password": new_user["password"]}


class TestAuthTokenEndpoint:
    """Test token endpoint returns access token"""
    
    @pytest.fixture
    def test_user(self):
        """Create test user and return credentials"""
        new_user = {
            "username": f"TEST_token_{uuid.uuid4().hex[:8]}",
            "email": f"TEST_token_{uuid.uuid4().hex[:8]}@test.com",
            "password": "test123"
        }
        response = requests.post(f"{BASE_URL}/api/auth/signup", json=new_user)
        assert response.status_code == 200, f"User creation failed: {response.text}"
        return {"username": new_user["username"], "password": new_user["password"]}
    
    def test_token_returns_access_token(self, test_user):
        """POST /api/auth/token returns access token"""
        response = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={
                "username": test_user["username"],
                "password": test_user["password"]
            },
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        assert response.status_code == 200, f"Token failed: {response.text}"
        
        data = response.json()
        assert "access_token" in data, "Should return access_token"
        assert "token_type" in data, "Should return token_type"
        assert data["token_type"] == "bearer", "Token type should be bearer"
        assert len(data["access_token"]) > 0, "Access token should not be empty"
        
        print(f"✓ Token endpoint returns access_token for {test_user['username']}")


class TestAuthMeEndpoint:
    """Test /me endpoint returns user with is_premium field"""
    
    @pytest.fixture
    def auth_user(self):
        """Create user and return token"""
        new_user = {
            "username": f"TEST_me_{uuid.uuid4().hex[:8]}",
            "email": f"TEST_me_{uuid.uuid4().hex[:8]}@test.com",
            "password": "test123"
        }
        signup_resp = requests.post(f"{BASE_URL}/api/auth/signup", json=new_user)
        assert signup_resp.status_code == 200
        
        token_resp = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={"username": new_user["username"], "password": new_user["password"]},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        assert token_resp.status_code == 200
        return {
            "username": new_user["username"],
            "token": token_resp.json()["access_token"]
        }
    
    def test_me_returns_user_with_is_premium(self, auth_user):
        """GET /api/auth/me returns user with is_premium field"""
        response = requests.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {auth_user['token']}"}
        )
        assert response.status_code == 200, f"Me endpoint failed: {response.text}"
        
        data = response.json()
        assert "is_premium" in data, "User response should include is_premium field"
        assert isinstance(data["is_premium"], bool), "is_premium should be boolean"
        assert "username" in data
        assert data["username"] == auth_user["username"]
        assert "fit_coins" in data
        assert "streak_days" in data
        
        print(f"✓ /me endpoint returns is_premium field: is_premium={data['is_premium']}")


class TestAuthUpgradeEndpoint:
    """Test premium upgrade endpoint (MOCKED)"""
    
    @pytest.fixture
    def auth_user(self):
        """Create user and return token"""
        new_user = {
            "username": f"TEST_upgrade_{uuid.uuid4().hex[:8]}",
            "email": f"TEST_upgrade_{uuid.uuid4().hex[:8]}@test.com",
            "password": "test123"
        }
        signup_resp = requests.post(f"{BASE_URL}/api/auth/signup", json=new_user)
        assert signup_resp.status_code == 200
        
        token_resp = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={"username": new_user["username"], "password": new_user["password"]},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        assert token_resp.status_code == 200
        return {
            "username": new_user["username"],
            "token": token_resp.json()["access_token"]
        }
    
    def test_upgrade_sets_is_premium_true(self, auth_user):
        """POST /api/auth/upgrade sets is_premium to true (MOCKED)"""
        headers = {"Authorization": f"Bearer {auth_user['token']}"}
        
        # Verify user is not premium initially
        me_before = requests.get(f"{BASE_URL}/api/auth/me", headers=headers)
        assert me_before.status_code == 200
        assert me_before.json()["is_premium"] is False, "User should not be premium initially"
        
        # Upgrade to premium (MOCKED)
        upgrade_response = requests.post(
            f"{BASE_URL}/api/auth/upgrade",
            headers=headers
        )
        assert upgrade_response.status_code == 200, f"Upgrade failed: {upgrade_response.text}"
        
        upgrade_data = upgrade_response.json()
        assert "is_premium" in upgrade_data, "Upgrade response should include is_premium"
        assert upgrade_data["is_premium"] is True, "User should be premium after upgrade"
        
        # Verify /me also reflects premium status
        me_after = requests.get(f"{BASE_URL}/api/auth/me", headers=headers)
        assert me_after.status_code == 200
        assert me_after.json()["is_premium"] is True, "/me should show is_premium=true after upgrade"
        
        print(f"✓ Upgrade sets is_premium=true (MOCKED): {auth_user['username']}")
    
    def test_upgrade_requires_auth(self):
        """POST /api/auth/upgrade requires authentication"""
        response = requests.post(f"{BASE_URL}/api/auth/upgrade")
        assert response.status_code == 401, "Upgrade should require auth"


class TestEquipmentEndpoints:
    """Test equipment CRUD endpoints"""
    
    @pytest.fixture(scope="class")
    def auth_token(self):
        """Get auth token"""
        resp = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={"username": "testcal", "password": "test123"},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        if resp.status_code == 200:
            return resp.json()["access_token"]
        
        # Create new user if testcal doesn't exist
        new_user = {
            "username": f"TEST_equip_{uuid.uuid4().hex[:8]}",
            "email": f"TEST_equip_{uuid.uuid4().hex[:8]}@test.com",
            "password": "test123"
        }
        requests.post(f"{BASE_URL}/api/auth/signup", json=new_user)
        resp = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={"username": new_user["username"], "password": new_user["password"]},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        return resp.json()["access_token"]
    
    def test_get_equipment_options_returns_list(self, auth_token):
        """GET /api/gamification/equipment/options returns list of equipment"""
        response = requests.get(f"{BASE_URL}/api/gamification/equipment/options")
        assert response.status_code == 200, f"Equipment options failed: {response.text}"
        
        data = response.json()
        assert "options" in data
        options = data["options"]
        assert isinstance(options, list)
        assert len(options) >= 10, f"Expected at least 10 equipment options, got {len(options)}"
        
        # Verify structure
        for opt in options:
            assert "id" in opt
            assert "name" in opt
            assert "icon" in opt
        
        # Verify expected equipment types
        ids = [o["id"] for o in options]
        expected_equipment = ["dumbbells", "barbell", "kettlebell", "pull_up_bar", "resistance_bands", "cables"]
        for eq in expected_equipment:
            assert eq in ids, f"Missing equipment type: {eq}"
        
        print(f"✓ Equipment options returns {len(options)} equipment types")
    
    def test_save_equipment_profile(self, auth_token):
        """POST /api/gamification/equipment saves equipment profile"""
        equipment_list = ["dumbbells", "barbell", "pull_up_bar", "bench"]
        
        response = requests.post(
            f"{BASE_URL}/api/gamification/equipment",
            json={"equipment": equipment_list},
            headers={
                "Authorization": f"Bearer {auth_token}",
                "Content-Type": "application/json"
            }
        )
        assert response.status_code == 200, f"Save equipment failed: {response.text}"
        
        data = response.json()
        assert "equipment" in data
        assert set(data["equipment"]) == set(equipment_list)
        
        print(f"✓ Equipment profile saved: {equipment_list}")
    
    def test_get_my_equipment(self, auth_token):
        """GET /api/gamification/equipment/mine returns saved equipment"""
        # First save some equipment
        equipment_list = ["kettlebell", "resistance_bands"]
        requests.post(
            f"{BASE_URL}/api/gamification/equipment",
            json={"equipment": equipment_list},
            headers={
                "Authorization": f"Bearer {auth_token}",
                "Content-Type": "application/json"
            }
        )
        
        # Get equipment
        response = requests.get(
            f"{BASE_URL}/api/gamification/equipment/mine",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert response.status_code == 200, f"Get equipment failed: {response.text}"
        
        data = response.json()
        assert "equipment" in data
        assert set(data["equipment"]) == set(equipment_list)
        
        print(f"✓ Equipment profile retrieved: {data['equipment']}")


class TestWorkoutCompleteCalories:
    """Test workout complete endpoint returns correct calorie calculation"""
    
    @pytest.fixture(scope="class")
    def auth_headers(self):
        """Get auth headers"""
        resp = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={"username": "testcal", "password": "test123"},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        if resp.status_code != 200:
            new_user = {
                "username": f"TEST_workout_{uuid.uuid4().hex[:8]}",
                "email": f"TEST_workout_{uuid.uuid4().hex[:8]}@test.com",
                "password": "test123"
            }
            requests.post(f"{BASE_URL}/api/auth/signup", json=new_user)
            resp = requests.post(
                f"{BASE_URL}/api/auth/token",
                data={"username": new_user["username"], "password": new_user["password"]},
                headers={"Content-Type": "application/x-www-form-urlencoded"}
            )
        token = resp.json()["access_token"]
        return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    
    def test_workout_complete_returns_summary_with_calories(self, auth_headers):
        """POST /api/workouts/complete returns workout summary with correct calorie calculation"""
        workout_data = {
            "duration_minutes": 30,
            "workout_type": "strength",
            "intensity": "intermediate",
            "num_exercises": 5,
            "muscle_groups_count": 3,
            "body_weight_kg": 70.0
        }
        
        response = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json=workout_data,
            headers=auth_headers
        )
        assert response.status_code == 200, f"Workout complete failed: {response.text}"
        
        data = response.json()
        assert "workout_summary" in data
        assert "user" in data
        
        summary = data["workout_summary"]
        assert "calories_burned" in summary, "Should return calories_burned"
        assert "coins_earned" in summary, "Should return coins_earned"
        assert "new_streak" in summary, "Should return new_streak"
        assert "workout_type" in summary
        assert "duration_minutes" in summary
        
        # Verify calorie calculation is reasonable for 30min strength workout
        calories = summary["calories_burned"]
        assert 50 <= calories <= 300, f"Calories {calories} should be 50-300 for 30min strength"
        
        # Verify user includes is_premium
        user = data["user"]
        assert "is_premium" in user, "User in response should include is_premium"
        
        print(f"✓ Workout complete: {calories} calories, {summary['coins_earned']} coins")


class TestLeaderboardEndpoint:
    """Test leaderboard endpoint"""
    
    @pytest.fixture(scope="class")
    def auth_headers(self):
        """Get auth headers"""
        resp = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={"username": "testcal", "password": "test123"},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        if resp.status_code != 200:
            new_user = {
                "username": f"TEST_leader_{uuid.uuid4().hex[:8]}",
                "email": f"TEST_leader_{uuid.uuid4().hex[:8]}@test.com",
                "password": "test123"
            }
            requests.post(f"{BASE_URL}/api/auth/signup", json=new_user)
            resp = requests.post(
                f"{BASE_URL}/api/auth/token",
                data={"username": new_user["username"], "password": new_user["password"]},
                headers={"Content-Type": "application/x-www-form-urlencoded"}
            )
        token = resp.json()["access_token"]
        return {"Authorization": f"Bearer {token}"}
    
    def test_leaderboard_returns_entries(self, auth_headers):
        """GET /api/gamification/leaderboard returns leaderboard"""
        response = requests.get(
            f"{BASE_URL}/api/gamification/leaderboard",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Leaderboard failed: {response.text}"
        
        data = response.json()
        assert "metric" in data
        assert "entries" in data
        
        entries = data["entries"]
        assert isinstance(entries, list)
        
        if entries:
            for entry in entries:
                assert "rank" in entry
                assert "username" in entry
                assert "value" in entry
                assert "is_me" in entry
        
        print(f"✓ Leaderboard returns {len(entries)} entries")


class TestBadgesEndpoint:
    """Test badges endpoint"""
    
    @pytest.fixture(scope="class")
    def auth_headers(self):
        """Get auth headers"""
        resp = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={"username": "testcal", "password": "test123"},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        if resp.status_code != 200:
            new_user = {
                "username": f"TEST_badges_{uuid.uuid4().hex[:8]}",
                "email": f"TEST_badges_{uuid.uuid4().hex[:8]}@test.com",
                "password": "test123"
            }
            requests.post(f"{BASE_URL}/api/auth/signup", json=new_user)
            resp = requests.post(
                f"{BASE_URL}/api/auth/token",
                data={"username": new_user["username"], "password": new_user["password"]},
                headers={"Content-Type": "application/x-www-form-urlencoded"}
            )
        token = resp.json()["access_token"]
        return {"Authorization": f"Bearer {token}"}
    
    def test_badges_mine_returns_badges(self, auth_headers):
        """GET /api/gamification/badges/mine returns badges"""
        response = requests.get(
            f"{BASE_URL}/api/gamification/badges/mine",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Badges mine failed: {response.text}"
        
        data = response.json()
        assert "badges" in data
        
        badges = data["badges"]
        assert isinstance(badges, list)
        assert len(badges) == 4, f"Expected 4 legacy badges, got {len(badges)}"
        
        for badge in badges:
            assert "id" in badge
            assert "name" in badge
            assert "earned" in badge
        
        print(f"✓ Badges mine returns {len(badges)} badges")


class TestSocialPostsAndFeed:
    """Test social posts and feed endpoints"""
    
    @pytest.fixture(scope="class")
    def auth_headers(self):
        """Get auth headers"""
        resp = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={"username": "testcal", "password": "test123"},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        if resp.status_code != 200:
            new_user = {
                "username": f"TEST_social_{uuid.uuid4().hex[:8]}",
                "email": f"TEST_social_{uuid.uuid4().hex[:8]}@test.com",
                "password": "test123"
            }
            requests.post(f"{BASE_URL}/api/auth/signup", json=new_user)
            resp = requests.post(
                f"{BASE_URL}/api/auth/token",
                data={"username": new_user["username"], "password": new_user["password"]},
                headers={"Content-Type": "application/x-www-form-urlencoded"}
            )
        token = resp.json()["access_token"]
        return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    
    def test_create_post(self, auth_headers):
        """POST /api/social/posts creates a post"""
        post_data = {
            "content": f"TEST: Premium feature test post {uuid.uuid4().hex[:6]}",
            "type": "text"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/social/posts",
            json=post_data,
            headers=auth_headers
        )
        assert response.status_code == 200, f"Create post failed: {response.text}"
        
        data = response.json()
        assert "id" in data
        assert "content" in data
        assert data["content"] == post_data["content"]
        assert "username" in data
        
        print(f"✓ Post created with id: {data['id']}")
        return data["id"]
    
    def test_get_feed_returns_posts(self, auth_headers):
        """GET /api/social/feed returns posts"""
        response = requests.get(
            f"{BASE_URL}/api/social/feed",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Feed failed: {response.text}"
        
        posts = response.json()
        assert isinstance(posts, list)
        
        if posts:
            post = posts[0]
            assert "id" in post
            assert "content" in post
            assert "username" in post
            assert "is_liked_by_me" in post
            assert "likes_count" in post
        
        print(f"✓ Feed returns {len(posts)} posts")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
