"""
Test suite for new Planner CRUD API and Social Posts with workout_data

Features tested:
- Planner API: POST/GET/PUT/DELETE /api/planner/workouts
- Social Posts with workout_data field
- Existing endpoints regression tests
"""
import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
if not BASE_URL:
    # Fallback for pytest
    BASE_URL = "https://body-map-preview.preview.emergentagent.com"


class TestAuth:
    """Authentication setup tests"""
    
    @pytest.fixture(scope="class")
    def test_user_credentials(self):
        """Create unique test user credentials"""
        timestamp = int(time.time())
        return {
            "username": f"TEST_planner_{timestamp}",
            "email": f"testplanner{timestamp}@test.com",
            "password": "testpass123"
        }
    
    @pytest.fixture(scope="class")
    def auth_token(self, test_user_credentials):
        """Create test user and get auth token"""
        # Sign up
        signup_resp = requests.post(
            f"{BASE_URL}/api/auth/signup",
            json=test_user_credentials
        )
        assert signup_resp.status_code in [200, 201, 400], f"Signup failed: {signup_resp.text}"
        
        # Get token via OAuth2 password flow
        token_resp = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={
                "username": test_user_credentials["username"],
                "password": test_user_credentials["password"]
            }
        )
        assert token_resp.status_code == 200, f"Token fetch failed: {token_resp.text}"
        token_data = token_resp.json()
        assert "access_token" in token_data
        return token_data["access_token"]
    
    @pytest.fixture(scope="class")
    def auth_headers(self, auth_token):
        """Return auth headers for authenticated requests"""
        return {"Authorization": f"Bearer {auth_token}"}
    
    def test_signup_and_token(self, auth_token):
        """Test auth flow works"""
        assert auth_token is not None
        assert len(auth_token) > 10
        print(f"Auth token acquired: {auth_token[:20]}...")


class TestPlannerCRUD:
    """Test Planner API CRUD operations"""
    
    @pytest.fixture(scope="class")
    def test_user_credentials(self):
        """Create unique test user credentials"""
        timestamp = int(time.time())
        return {
            "username": f"TEST_planner_crud_{timestamp}",
            "email": f"testplannercrud{timestamp}@test.com",
            "password": "testpass123"
        }
    
    @pytest.fixture(scope="class")
    def auth_token(self, test_user_credentials):
        """Create test user and get auth token"""
        # Sign up
        signup_resp = requests.post(
            f"{BASE_URL}/api/auth/signup",
            json=test_user_credentials
        )
        # Get token
        token_resp = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={
                "username": test_user_credentials["username"],
                "password": test_user_credentials["password"]
            }
        )
        assert token_resp.status_code == 200, f"Token fetch failed: {token_resp.text}"
        return token_resp.json()["access_token"]
    
    @pytest.fixture(scope="class")
    def auth_headers(self, auth_token):
        """Return auth headers"""
        return {"Authorization": f"Bearer {auth_token}"}
    
    def test_create_planned_workout(self, auth_headers):
        """POST /api/planner/workouts - creates a planned workout"""
        workout_data = {
            "date": "2026-02-15",
            "workout_type": "strength",
            "muscle_groups": ["chest", "triceps"],
            "duration": 45,
            "notes": "TEST_planned_workout"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/planner/workouts",
            json=workout_data,
            headers=auth_headers
        )
        
        assert response.status_code == 200, f"Create planned workout failed: {response.text}"
        
        data = response.json()
        assert "id" in data, "Response must contain 'id' field"
        assert data["date"] == "2026-02-15"
        assert data["workout_type"] == "strength"
        assert data["muscle_groups"] == ["chest", "triceps"]
        assert data["duration"] == 45
        assert data["completed"] == False
        print(f"Created planned workout with ID: {data['id']}")
        
        # Store for later tests
        pytest.planned_workout_id = data["id"]
    
    def test_get_planned_workouts_by_month(self, auth_headers):
        """GET /api/planner/workouts?month=2&year=2026 - returns workouts with id field"""
        response = requests.get(
            f"{BASE_URL}/api/planner/workouts",
            params={"month": 2, "year": 2026},
            headers=auth_headers
        )
        
        assert response.status_code == 200, f"Get planned workouts failed: {response.text}"
        
        data = response.json()
        assert "workouts" in data, "Response must contain 'workouts' array"
        assert isinstance(data["workouts"], list)
        
        # Find our created workout
        workouts = data["workouts"]
        assert len(workouts) > 0, "Should have at least one workout"
        
        workout = workouts[0]
        assert "id" in workout, "Each workout must have 'id' field"
        assert "date" in workout
        assert "workout_type" in workout
        print(f"Found {len(workouts)} workouts for February 2026")
    
    def test_update_planned_workout_completed(self, auth_headers):
        """PUT /api/planner/workouts/{id} - updates workout (e.g., completed=true)"""
        workout_id = getattr(pytest, 'planned_workout_id', None)
        if not workout_id:
            pytest.skip("No workout_id from previous test")
        
        update_data = {"completed": True}
        
        response = requests.put(
            f"{BASE_URL}/api/planner/workouts/{workout_id}",
            json=update_data,
            headers=auth_headers
        )
        
        assert response.status_code == 200, f"Update planned workout failed: {response.text}"
        
        data = response.json()
        assert data["status"] == "updated"
        print(f"Updated workout {workout_id} to completed=true")
        
        # Verify update persisted via GET
        get_response = requests.get(
            f"{BASE_URL}/api/planner/workouts",
            params={"month": 2, "year": 2026},
            headers=auth_headers
        )
        assert get_response.status_code == 200
        
        workouts = get_response.json()["workouts"]
        updated_workout = next((w for w in workouts if w["id"] == workout_id), None)
        assert updated_workout is not None, "Updated workout should be found"
        assert updated_workout["completed"] == True, "completed should be True after update"
        print("Verified completed=true persisted in database")
    
    def test_update_planned_workout_fields(self, auth_headers):
        """PUT /api/planner/workouts/{id} - updates other fields"""
        workout_id = getattr(pytest, 'planned_workout_id', None)
        if not workout_id:
            pytest.skip("No workout_id from previous test")
        
        update_data = {
            "duration": 60,
            "notes": "Updated notes from test"
        }
        
        response = requests.put(
            f"{BASE_URL}/api/planner/workouts/{workout_id}",
            json=update_data,
            headers=auth_headers
        )
        
        assert response.status_code == 200, f"Update failed: {response.text}"
        
        # Verify via GET
        get_response = requests.get(
            f"{BASE_URL}/api/planner/workouts",
            params={"month": 2, "year": 2026},
            headers=auth_headers
        )
        workouts = get_response.json()["workouts"]
        updated_workout = next((w for w in workouts if w["id"] == workout_id), None)
        assert updated_workout["duration"] == 60
        assert updated_workout["notes"] == "Updated notes from test"
        print("Verified duration and notes updated correctly")
    
    def test_delete_planned_workout(self, auth_headers):
        """DELETE /api/planner/workouts/{id} - removes workout"""
        workout_id = getattr(pytest, 'planned_workout_id', None)
        if not workout_id:
            pytest.skip("No workout_id from previous test")
        
        response = requests.delete(
            f"{BASE_URL}/api/planner/workouts/{workout_id}",
            headers=auth_headers
        )
        
        assert response.status_code == 200, f"Delete failed: {response.text}"
        
        data = response.json()
        assert data["status"] == "deleted"
        print(f"Deleted workout {workout_id}")
        
        # Verify deletion via GET
        get_response = requests.get(
            f"{BASE_URL}/api/planner/workouts",
            params={"month": 2, "year": 2026},
            headers=auth_headers
        )
        workouts = get_response.json()["workouts"]
        deleted_workout = next((w for w in workouts if w["id"] == workout_id), None)
        assert deleted_workout is None, "Workout should be deleted"
        print("Verified workout no longer exists")
    
    def test_delete_nonexistent_workout_404(self, auth_headers):
        """DELETE /api/planner/workouts/{id} - returns 404 for nonexistent"""
        fake_id = "507f1f77bcf86cd799439011"  # Valid ObjectId format
        
        response = requests.delete(
            f"{BASE_URL}/api/planner/workouts/{fake_id}",
            headers=auth_headers
        )
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("Correctly returns 404 for nonexistent workout")
    
    def test_update_no_fields_400(self, auth_headers):
        """PUT /api/planner/workouts/{id} with empty body returns 400"""
        # First create a workout to update
        workout_data = {
            "date": "2026-02-20",
            "workout_type": "cardio",
            "muscle_groups": ["legs"],
            "duration": 30
        }
        create_resp = requests.post(
            f"{BASE_URL}/api/planner/workouts",
            json=workout_data,
            headers=auth_headers
        )
        workout_id = create_resp.json()["id"]
        
        # Try update with empty body
        response = requests.put(
            f"{BASE_URL}/api/planner/workouts/{workout_id}",
            json={},
            headers=auth_headers
        )
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        print("Correctly returns 400 for empty update")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/planner/workouts/{workout_id}", headers=auth_headers)


class TestSocialPostsWithWorkoutData:
    """Test social posts with workout_data field"""
    
    @pytest.fixture(scope="class")
    def test_user_credentials(self):
        """Create unique test user credentials"""
        timestamp = int(time.time())
        return {
            "username": f"TEST_social_wd_{timestamp}",
            "email": f"testsocialwd{timestamp}@test.com",
            "password": "testpass123"
        }
    
    @pytest.fixture(scope="class")
    def auth_token(self, test_user_credentials):
        """Create test user and get auth token"""
        requests.post(f"{BASE_URL}/api/auth/signup", json=test_user_credentials)
        token_resp = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={
                "username": test_user_credentials["username"],
                "password": test_user_credentials["password"]
            }
        )
        return token_resp.json()["access_token"]
    
    @pytest.fixture(scope="class")
    def auth_headers(self, auth_token):
        return {"Authorization": f"Bearer {auth_token}"}
    
    def test_create_post_with_workout_data(self, auth_headers):
        """POST /api/social/posts with workout_data stores it"""
        workout_data = {
            "workout_type": "strength",
            "duration": 45,
            "muscle_groups": ["chest", "shoulders", "triceps"],
            "calories_burned": 350,
            "coins_earned": 25,
            "exercise_count": 6
        }
        
        post_payload = {
            "content": "TEST_Just crushed an amazing strength workout!",
            "workout_data": workout_data
        }
        
        response = requests.post(
            f"{BASE_URL}/api/social/posts",
            json=post_payload,
            headers=auth_headers
        )
        
        assert response.status_code == 200, f"Create post with workout_data failed: {response.text}"
        
        data = response.json()
        assert "id" in data
        assert "workout_data" in data, "Response must contain workout_data"
        assert data["workout_data"]["workout_type"] == "strength"
        assert data["workout_data"]["duration"] == 45
        assert data["workout_data"]["muscle_groups"] == ["chest", "shoulders", "triceps"]
        assert data["workout_data"]["calories_burned"] == 350
        assert data["workout_data"]["coins_earned"] == 25
        assert data["workout_data"]["exercise_count"] == 6
        print(f"Created post with workout_data, ID: {data['id']}")
        
        pytest.post_with_workout_id = data["id"]
    
    def test_get_feed_returns_workout_data(self, auth_headers):
        """GET /api/social/feed returns posts with workout_data field when present"""
        response = requests.get(
            f"{BASE_URL}/api/social/feed",
            headers=auth_headers
        )
        
        assert response.status_code == 200, f"Get feed failed: {response.text}"
        
        posts = response.json()
        assert isinstance(posts, list)
        
        # Find our post with workout_data
        post_id = getattr(pytest, 'post_with_workout_id', None)
        if post_id:
            our_post = next((p for p in posts if p.get("id") == post_id), None)
            assert our_post is not None, "Our post should be in feed"
            assert "workout_data" in our_post, "Post in feed should have workout_data"
            assert our_post["workout_data"]["workout_type"] == "strength"
            print(f"Found post in feed with workout_data: {our_post['workout_data']}")
        else:
            # Just check any post in feed
            print(f"Feed returned {len(posts)} posts")
    
    def test_create_post_without_workout_data(self, auth_headers):
        """POST /api/social/posts without workout_data still works"""
        post_payload = {
            "content": "TEST_Just a regular text post"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/social/posts",
            json=post_payload,
            headers=auth_headers
        )
        
        assert response.status_code == 200, f"Create post failed: {response.text}"
        
        data = response.json()
        assert "id" in data
        assert data["content"] == "TEST_Just a regular text post"
        # workout_data can be None or not present
        print(f"Created regular post without workout_data, ID: {data['id']}")


class TestExistingEndpointsRegression:
    """Regression tests for existing endpoints that should still work"""
    
    @pytest.fixture(scope="class")
    def test_user_credentials(self):
        """Create unique test user credentials"""
        timestamp = int(time.time())
        return {
            "username": f"TEST_regression_{timestamp}",
            "email": f"testregression{timestamp}@test.com",
            "password": "testpass123"
        }
    
    @pytest.fixture(scope="class")
    def auth_token(self, test_user_credentials):
        """Create test user and get auth token"""
        requests.post(f"{BASE_URL}/api/auth/signup", json=test_user_credentials)
        token_resp = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={
                "username": test_user_credentials["username"],
                "password": test_user_credentials["password"]
            }
        )
        return token_resp.json()["access_token"]
    
    @pytest.fixture(scope="class")
    def auth_headers(self, auth_token):
        return {"Authorization": f"Bearer {auth_token}"}
    
    def test_auth_signup(self):
        """POST /api/auth/signup - creates new user"""
        timestamp = int(time.time())
        response = requests.post(
            f"{BASE_URL}/api/auth/signup",
            json={
                "username": f"TEST_signup_{timestamp}",
                "email": f"testsignup{timestamp}@test.com",
                "password": "testpass123"
            }
        )
        
        assert response.status_code in [200, 201], f"Signup failed: {response.text}"
        data = response.json()
        assert "username" in data
        print("Signup endpoint working")
    
    def test_auth_token(self, test_user_credentials, auth_token):
        """POST /api/auth/token - returns access token"""
        # Auth token already obtained in fixture, verify it works
        assert auth_token is not None
        assert len(auth_token) > 10
        print("Token endpoint working")
    
    def test_workouts_complete(self, auth_headers):
        """POST /api/workouts/complete - completes workout"""
        response = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "workout_type": "hiit",
                "duration": 25,
                "intensity": "intermediate"
            },
            headers=auth_headers
        )
        
        assert response.status_code == 200, f"Complete workout failed: {response.text}"
        data = response.json()
        # Response has workout_summary with calories_burned and coins_earned
        assert "workout_summary" in data
        assert "calories_burned" in data["workout_summary"]
        assert "coins_earned" in data["workout_summary"]
        print(f"Workout complete: {data['workout_summary']['calories_burned']} cal, {data['workout_summary']['coins_earned']} coins")
    
    def test_social_feed(self, auth_headers):
        """GET /api/social/feed - returns posts"""
        response = requests.get(
            f"{BASE_URL}/api/social/feed",
            headers=auth_headers
        )
        
        assert response.status_code == 200, f"Feed failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        print(f"Feed returned {len(data)} posts")
    
    def test_gamification_leaderboard(self, auth_headers):
        """GET /api/gamification/leaderboard - returns ranked entries"""
        response = requests.get(
            f"{BASE_URL}/api/gamification/leaderboard",
            headers=auth_headers
        )
        
        assert response.status_code == 200, f"Leaderboard failed: {response.text}"
        data = response.json()
        # Response is {entries: [...], metric: "..."}
        assert "entries" in data
        assert isinstance(data["entries"], list)
        assert "metric" in data
        print(f"Leaderboard has {len(data['entries'])} entries for metric: {data['metric']}")
    
    def test_gamification_badges_definitions(self, auth_headers):
        """GET /api/gamification/badges/definitions - returns badges"""
        response = requests.get(
            f"{BASE_URL}/api/gamification/badges/definitions",
            headers=auth_headers
        )
        
        assert response.status_code == 200, f"Badges failed: {response.text}"
        data = response.json()
        assert "badges" in data
        # Legacy badge system now has 4 badges after procedural milestone migration
        assert len(data["badges"]) == 4  # 4 legacy badges (first_workout, pr_set, early_bird, night_owl)
        print(f"Legacy badges definitions returned {len(data['badges'])} badges")
    
    def test_gamification_equipment_options(self, auth_headers):
        """GET /api/gamification/equipment/options - returns equipment"""
        response = requests.get(
            f"{BASE_URL}/api/gamification/equipment/options",
            headers=auth_headers
        )
        
        assert response.status_code == 200, f"Equipment options failed: {response.text}"
        data = response.json()
        assert "options" in data
        assert len(data["options"]) == 12  # 12 equipment types
        print(f"Equipment options returned {len(data['options'])} types")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
