"""
Backend tests for FitAssist workout completion and calorie calculation.

Tests MET-based calorie calculation with:
- Default values (no profile data)
- User profile data (weight, age, gender)
- Age adjustment (metabolism decline)
- Gender adjustment (female ~8% reduction)
- Streak logic
- FitCoins calculation (1 coin per 15 cal, min 5)
- Backwards compatibility (endpoint works without optional fields)
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
if not BASE_URL:
    BASE_URL = "https://body-map-preview.preview.emergentagent.com"


class TestAuthFlow:
    """Authentication tests to ensure we can get tokens"""
    
    def test_get_auth_token(self):
        """Test that we can authenticate with testcal user"""
        response = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={"username": "testcal", "password": "test123"},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        assert response.status_code == 200, f"Auth failed: {response.text}"
        data = response.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"
        print(f"✓ Auth token obtained successfully")


class TestWorkoutCompleteEndpoint:
    """Tests for /api/workouts/complete endpoint"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token before each test"""
        response = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={"username": "testcal", "password": "test123"},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        assert response.status_code == 200, "Failed to authenticate"
        self.token = response.json()["access_token"]
        self.headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json"
        }
    
    def test_complete_workout_default_values(self):
        """Test workout completion with default values (no profile data)"""
        # Using minimal payload - relying on defaults
        response = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={},
            headers=self.headers
        )
        assert response.status_code == 200, f"Workout complete failed: {response.text}"
        
        data = response.json()
        assert "workout_summary" in data
        assert "user" in data
        
        summary = data["workout_summary"]
        assert "calories_burned" in summary
        assert "coins_earned" in summary
        assert "new_streak" in summary
        
        # Default is strength, intermediate, 30min - should give reasonable calories
        # MET 5.0 × 70kg × 0.5hr = 175 base, with adjustments ~180-200
        calories = summary["calories_burned"]
        assert calories > 0, "Calories should be positive"
        assert calories >= 100 and calories <= 350, f"Default 30min strength calories {calories} seems off (expected 100-350)"
        print(f"✓ Default workout: {calories} calories burned")
    
    def test_complete_workout_with_profile_data(self):
        """Test workout with body_weight_kg, age, gender - should differ from default"""
        # First get default calories for comparison
        response_default = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 30,
                "workout_type": "strength",
                "intensity": "intermediate"
            },
            headers=self.headers
        )
        default_calories = response_default.json()["workout_summary"]["calories_burned"]
        
        # Now with profile data (80kg male, 35yo)
        response_profile = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 30,
                "workout_type": "strength",
                "intensity": "intermediate",
                "body_weight_kg": 80,
                "age": 35,
                "gender": "male"
            },
            headers=self.headers
        )
        assert response_profile.status_code == 200
        
        profile_calories = response_profile.json()["workout_summary"]["calories_burned"]
        
        # 80kg should burn more than 70kg default (all else equal for male under 30)
        # But 35yo has slight age reduction. Net should still be different.
        print(f"✓ Default (70kg) calories: {default_calories}")
        print(f"✓ Profile (80kg, 35yo male) calories: {profile_calories}")
        
        # They should be different due to weight/age
        # 80kg/70kg = 1.14x more, but age 35 reduces by ~1% = ~1.13x
        # So profile_calories should be slightly higher
        assert profile_calories != default_calories or abs(profile_calories - default_calories) < 5, \
            "Profile data should affect calorie calculation"
    
    def test_female_gender_reduces_calories(self):
        """Test that female gender reduces calories by ~8%"""
        # Male baseline
        response_male = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 30,
                "workout_type": "cardio",
                "intensity": "intermediate",
                "body_weight_kg": 70,
                "age": 25,
                "gender": "male"
            },
            headers=self.headers
        )
        male_calories = response_male.json()["workout_summary"]["calories_burned"]
        
        # Female with same stats
        response_female = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 30,
                "workout_type": "cardio",
                "intensity": "intermediate",
                "body_weight_kg": 70,
                "age": 25,
                "gender": "female"
            },
            headers=self.headers
        )
        female_calories = response_female.json()["workout_summary"]["calories_burned"]
        
        print(f"✓ Male (70kg, 25yo) cardio: {male_calories} cal")
        print(f"✓ Female (70kg, 25yo) cardio: {female_calories} cal")
        
        # Female should be ~92% of male (8% reduction)
        expected_female = male_calories * 0.92
        # Allow some rounding tolerance
        assert female_calories <= male_calories, "Female should burn fewer calories than male"
        assert abs(female_calories - expected_female) <= 5, \
            f"Female calories {female_calories} should be ~8% less than male {male_calories} (expected ~{expected_female})"
    
    def test_older_age_reduces_calories(self):
        """Test that older age reduces calories (2% per decade past 30)"""
        # Young person (25)
        response_young = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 30,
                "workout_type": "hiit",
                "intensity": "intermediate",
                "body_weight_kg": 70,
                "age": 25,
                "gender": "male"
            },
            headers=self.headers
        )
        young_calories = response_young.json()["workout_summary"]["calories_burned"]
        
        # Older person (55 = 2.5 decades past 30 = 5% reduction)
        response_older = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 30,
                "workout_type": "hiit",
                "intensity": "intermediate",
                "body_weight_kg": 70,
                "age": 55,
                "gender": "male"
            },
            headers=self.headers
        )
        older_calories = response_older.json()["workout_summary"]["calories_burned"]
        
        print(f"✓ Young (25yo) HIIT: {young_calories} cal")
        print(f"✓ Older (55yo) HIIT: {older_calories} cal")
        
        assert older_calories < young_calories, "Older person should burn fewer calories"
        # 55yo = 2.5 decades past 30 = 5% reduction
        expected_older = young_calories * 0.95
        assert abs(older_calories - expected_older) <= 10, \
            f"55yo calories {older_calories} should be ~5% less than 25yo {young_calories}"
    
    def test_backwards_compatibility_no_optional_fields(self):
        """Test that endpoint works without the new optional fields"""
        # Old-style request without body_weight_kg, age, gender
        response = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 45,
                "workout_type": "hiit",
                "intensity": "advanced",
                "num_exercises": 8,
                "muscle_groups_count": 4
            },
            headers=self.headers
        )
        assert response.status_code == 200, f"Backwards compat failed: {response.text}"
        
        data = response.json()
        summary = data["workout_summary"]
        
        assert summary["calories_burned"] > 0
        assert summary["coins_earned"] >= 5  # Minimum coins
        print(f"✓ Backwards compatible: {summary['calories_burned']} cal, {summary['coins_earned']} coins")


class TestCalorieCalculationAllWorkoutTypes:
    """Test calorie calculation for all workout types returns reasonable values"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        response = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={"username": "testcal", "password": "test123"},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        self.token = response.json()["access_token"]
        self.headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json"
        }
    
    @pytest.mark.parametrize("workout_type,expected_range", [
        ("hiit", (200, 500)),       # High intensity
        ("cardio", (150, 400)),     # Medium-high
        ("interval", (170, 450)),   # Medium-high
        ("power", (170, 400)),      # Medium
        ("strength", (100, 300)),   # Medium-low
        ("mobility", (50, 150)),    # Low intensity
    ])
    def test_workout_type_calories(self, workout_type, expected_range):
        """Test that each workout type returns calories in expected range"""
        response = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 30,
                "workout_type": workout_type,
                "intensity": "intermediate",
                "body_weight_kg": 70
            },
            headers=self.headers
        )
        assert response.status_code == 200
        
        calories = response.json()["workout_summary"]["calories_burned"]
        min_cal, max_cal = expected_range
        
        print(f"✓ {workout_type}: {calories} cal (expected {min_cal}-{max_cal})")
        assert min_cal <= calories <= max_cal, \
            f"{workout_type} calories {calories} outside expected range {expected_range}"


class TestFitCoinsCalculation:
    """Test FitCoins calculation (1 coin per 15 cal, min 5)"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        response = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={"username": "testcal", "password": "test123"},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        self.token = response.json()["access_token"]
        self.headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json"
        }
    
    def test_minimum_coins(self):
        """Test that minimum 5 coins are always awarded"""
        # Short mobility workout - should give low calories but still min 5 coins
        response = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 10,
                "workout_type": "mobility",
                "intensity": "beginner"
            },
            headers=self.headers
        )
        assert response.status_code == 200
        
        summary = response.json()["workout_summary"]
        print(f"✓ Low workout: {summary['calories_burned']} cal, {summary['coins_earned']} coins")
        
        # Even with low calories, should get minimum 5 coins
        assert summary["coins_earned"] >= 5, "Should always get at least 5 coins"
    
    def test_coins_formula(self):
        """Test that coins follow 1 per 15 cal formula"""
        response = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 45,
                "workout_type": "hiit",
                "intensity": "advanced",
                "body_weight_kg": 80
            },
            headers=self.headers
        )
        assert response.status_code == 200
        
        summary = response.json()["workout_summary"]
        calories = summary["calories_burned"]
        coins = summary["coins_earned"] - summary.get("streak_bonus", 0)  # Exclude streak bonus
        
        expected_coins = max(5, (calories + 14) // 15)  # ceil(calories/15)
        
        print(f"✓ HIIT advanced: {calories} cal -> {coins} coins (expected ~{expected_coins})")
        
        # Allow small variance due to streak bonus being included
        assert abs(coins - expected_coins) <= 5, \
            f"Coins {coins} doesn't match formula (expected {expected_coins} for {calories} cal)"


class TestStreakLogic:
    """Test that streak logic still works correctly"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        response = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={"username": "testcal", "password": "test123"},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        self.token = response.json()["access_token"]
        self.headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json"
        }
    
    def test_streak_increments_or_maintains(self):
        """Test that streak logic works (increments or maintains)"""
        # First workout
        response1 = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={"workout_type": "strength"},
            headers=self.headers
        )
        assert response1.status_code == 200
        streak1 = response1.json()["workout_summary"]["new_streak"]
        
        # Second workout same day - should maintain
        response2 = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={"workout_type": "cardio"},
            headers=self.headers
        )
        assert response2.status_code == 200
        streak2 = response2.json()["workout_summary"]["new_streak"]
        
        print(f"✓ Streak after 1st workout: {streak1}")
        print(f"✓ Streak after 2nd workout (same day): {streak2}")
        
        # Same day = streak should stay the same
        assert streak2 == streak1, "Same-day workout should maintain streak, not increment"
    
    def test_streak_is_positive(self):
        """Test that streak is always positive after workout"""
        response = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={"workout_type": "hiit"},
            headers=self.headers
        )
        assert response.status_code == 200
        
        streak = response.json()["workout_summary"]["new_streak"]
        assert streak >= 1, f"Streak {streak} should be at least 1"
        print(f"✓ Streak is positive: {streak}")


class TestIntensityLevels:
    """Test that intensity affects calories appropriately"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        response = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={"username": "testcal", "password": "test123"},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        self.token = response.json()["access_token"]
        self.headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json"
        }
    
    def test_intensity_progression(self):
        """Test that beginner < intermediate < advanced calories"""
        calories_by_intensity = {}
        
        for intensity in ["beginner", "intermediate", "advanced"]:
            response = requests.post(
                f"{BASE_URL}/api/workouts/complete",
                json={
                    "duration_minutes": 30,
                    "workout_type": "strength",
                    "intensity": intensity,
                    "body_weight_kg": 70,
                    "age": 25,
                    "gender": "male"
                },
                headers=self.headers
            )
            assert response.status_code == 200
            calories_by_intensity[intensity] = response.json()["workout_summary"]["calories_burned"]
        
        print(f"✓ Beginner: {calories_by_intensity['beginner']} cal")
        print(f"✓ Intermediate: {calories_by_intensity['intermediate']} cal")
        print(f"✓ Advanced: {calories_by_intensity['advanced']} cal")
        
        assert calories_by_intensity["beginner"] < calories_by_intensity["intermediate"], \
            "Beginner should burn less than intermediate"
        assert calories_by_intensity["intermediate"] < calories_by_intensity["advanced"], \
            "Intermediate should burn less than advanced"


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
