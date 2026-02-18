"""
Backend tests for weight volume bonus in calorie calculation.

Tests the new total_weight_volume parameter:
- No volume = baseline calories
- With volume (2000 kg·reps) = ~10% bonus
- With volume (4000 kg·reps) = ~20% bonus (capped)
- Verify POST /api/workouts/complete accepts total_weight_volume field

Formula: Every 1000 kg·reps adds ~5% up to max 20%
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
if not BASE_URL:
    BASE_URL = "https://muscle-glow-test.preview.emergentagent.com"


class TestWeightVolumeBonus:
    """Tests for weight volume bonus in calorie calculation"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token before each test"""
        response = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={"username": "vol_test99", "password": "test1234"},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        # If vol_test99 doesn't exist, try testcal
        if response.status_code != 200:
            response = requests.post(
                f"{BASE_URL}/api/auth/token",
                data={"username": "testcal", "password": "test123"},
                headers={"Content-Type": "application/x-www-form-urlencoded"}
            )
        assert response.status_code == 200, f"Failed to authenticate: {response.text}"
        self.token = response.json()["access_token"]
        self.headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json"
        }
    
    def test_complete_workout_accepts_total_weight_volume(self):
        """Test that /api/workouts/complete accepts total_weight_volume field"""
        response = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 30,
                "workout_type": "strength",
                "intensity": "intermediate",
                "total_weight_volume": 2000  # 2000 kg·reps
            },
            headers=self.headers
        )
        assert response.status_code == 200, f"Request failed: {response.text}"
        
        data = response.json()
        assert "workout_summary" in data
        assert "calories_burned" in data["workout_summary"]
        print(f"✓ Endpoint accepts total_weight_volume, returned {data['workout_summary']['calories_burned']} cal")
    
    def test_no_volume_baseline_calories(self):
        """Test baseline calories when no weight volume is provided"""
        response = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 30,
                "workout_type": "strength",
                "intensity": "intermediate",
                "body_weight_kg": 70,
                "num_exercises": 5,
                "muscle_groups_count": 3
            },
            headers=self.headers
        )
        assert response.status_code == 200
        
        baseline = response.json()["workout_summary"]["calories_burned"]
        print(f"✓ Baseline (no volume): {baseline} cal")
        
        # Should be in reasonable range for 30min strength intermediate
        assert 100 <= baseline <= 300, f"Baseline {baseline} seems off"
        return baseline
    
    def test_volume_2000_gives_10_percent_bonus(self):
        """Test that 2000 kg·reps gives ~10% calorie bonus"""
        # Baseline without volume
        response_base = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 30,
                "workout_type": "strength",
                "intensity": "intermediate",
                "body_weight_kg": 70,
                "num_exercises": 5,
                "muscle_groups_count": 3
            },
            headers=self.headers
        )
        baseline = response_base.json()["workout_summary"]["calories_burned"]
        
        # With 2000 kg·reps volume (should be ~10% bonus)
        response_vol = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 30,
                "workout_type": "strength",
                "intensity": "intermediate",
                "body_weight_kg": 70,
                "num_exercises": 5,
                "muscle_groups_count": 3,
                "total_weight_volume": 2000
            },
            headers=self.headers
        )
        with_volume = response_vol.json()["workout_summary"]["calories_burned"]
        
        print(f"✓ Baseline: {baseline} cal")
        print(f"✓ With 2000 kg·reps volume: {with_volume} cal")
        
        # 2000 kg·reps = 2 * 5% = 10% bonus
        expected_min = int(baseline * 1.05)  # At least 5% bonus
        expected_max = int(baseline * 1.15)  # Up to 15% bonus
        
        assert with_volume > baseline, f"Volume should increase calories: {with_volume} vs {baseline}"
        assert expected_min <= with_volume <= expected_max, \
            f"2000 kg·reps should give ~10% bonus: {with_volume} vs baseline {baseline}"
    
    def test_volume_4000_gives_20_percent_bonus(self):
        """Test that 4000 kg·reps gives ~20% calorie bonus (capped)"""
        # Baseline without volume
        response_base = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 30,
                "workout_type": "strength",
                "intensity": "intermediate",
                "body_weight_kg": 70,
                "num_exercises": 5,
                "muscle_groups_count": 3
            },
            headers=self.headers
        )
        baseline = response_base.json()["workout_summary"]["calories_burned"]
        
        # With 4000 kg·reps volume (should be ~20% bonus, capped)
        response_vol = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 30,
                "workout_type": "strength",
                "intensity": "intermediate",
                "body_weight_kg": 70,
                "num_exercises": 5,
                "muscle_groups_count": 3,
                "total_weight_volume": 4000
            },
            headers=self.headers
        )
        with_volume = response_vol.json()["workout_summary"]["calories_burned"]
        
        print(f"✓ Baseline: {baseline} cal")
        print(f"✓ With 4000 kg·reps volume: {with_volume} cal")
        
        # 4000 kg·reps = 4 * 5% = 20% bonus (at cap)
        expected_min = int(baseline * 1.15)  # At least 15% bonus
        expected_max = int(baseline * 1.25)  # Up to 25% (some rounding tolerance)
        
        assert with_volume > baseline, f"Volume should increase calories: {with_volume} vs {baseline}"
        assert expected_min <= with_volume <= expected_max, \
            f"4000 kg·reps should give ~20% bonus: {with_volume} vs baseline {baseline}"
    
    def test_volume_5000_capped_at_20_percent(self):
        """Test that volume > 4000 kg·reps is capped at 20% bonus"""
        # With 4000 kg·reps
        response_4k = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 30,
                "workout_type": "strength",
                "intensity": "intermediate",
                "body_weight_kg": 70,
                "total_weight_volume": 4000
            },
            headers=self.headers
        )
        cal_4k = response_4k.json()["workout_summary"]["calories_burned"]
        
        # With 5000 kg·reps (should be same as 4000 due to cap)
        response_5k = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 30,
                "workout_type": "strength",
                "intensity": "intermediate",
                "body_weight_kg": 70,
                "total_weight_volume": 5000
            },
            headers=self.headers
        )
        cal_5k = response_5k.json()["workout_summary"]["calories_burned"]
        
        print(f"✓ With 4000 kg·reps: {cal_4k} cal")
        print(f"✓ With 5000 kg·reps: {cal_5k} cal")
        
        # Should be same (both capped at 20%)
        assert abs(cal_5k - cal_4k) <= 2, \
            f"Volume bonus should cap at 20%: {cal_5k} vs {cal_4k}"
    
    def test_volume_zero_or_none_gives_no_bonus(self):
        """Test that volume=0 or None gives no bonus"""
        # With explicit 0
        response_zero = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 30,
                "workout_type": "strength",
                "intensity": "intermediate",
                "body_weight_kg": 70,
                "total_weight_volume": 0
            },
            headers=self.headers
        )
        cal_zero = response_zero.json()["workout_summary"]["calories_burned"]
        
        # Without volume field
        response_none = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 30,
                "workout_type": "strength",
                "intensity": "intermediate",
                "body_weight_kg": 70
            },
            headers=self.headers
        )
        cal_none = response_none.json()["workout_summary"]["calories_burned"]
        
        print(f"✓ With volume=0: {cal_zero} cal")
        print(f"✓ Without volume: {cal_none} cal")
        
        # Both should be the same (no bonus)
        assert abs(cal_zero - cal_none) <= 2, \
            f"Volume=0 should equal no volume: {cal_zero} vs {cal_none}"


class TestWeightVolumeWithOtherFactors:
    """Test weight volume bonus combined with other factors"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        response = requests.post(
            f"{BASE_URL}/api/auth/token",
            data={"username": "vol_test99", "password": "test1234"},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        if response.status_code != 200:
            response = requests.post(
                f"{BASE_URL}/api/auth/token",
                data={"username": "testcal", "password": "test123"},
                headers={"Content-Type": "application/x-www-form-urlencoded"}
            )
        assert response.status_code == 200
        self.token = response.json()["access_token"]
        self.headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json"
        }
    
    def test_volume_bonus_stacks_with_intensity(self):
        """Test that volume bonus works with different intensity levels"""
        results = {}
        
        for intensity in ["beginner", "intermediate", "advanced"]:
            # Without volume
            resp_base = requests.post(
                f"{BASE_URL}/api/workouts/complete",
                json={
                    "duration_minutes": 30,
                    "workout_type": "strength",
                    "intensity": intensity,
                    "body_weight_kg": 70
                },
                headers=self.headers
            )
            base = resp_base.json()["workout_summary"]["calories_burned"]
            
            # With volume
            resp_vol = requests.post(
                f"{BASE_URL}/api/workouts/complete",
                json={
                    "duration_minutes": 30,
                    "workout_type": "strength",
                    "intensity": intensity,
                    "body_weight_kg": 70,
                    "total_weight_volume": 2000
                },
                headers=self.headers
            )
            with_vol = resp_vol.json()["workout_summary"]["calories_burned"]
            
            results[intensity] = (base, with_vol)
            print(f"✓ {intensity}: {base} cal → {with_vol} cal with 2000 kg·reps volume")
        
        # All intensities should show bonus
        for intensity, (base, with_vol) in results.items():
            assert with_vol > base, f"{intensity} should get volume bonus"
    
    def test_volume_bonus_returns_coins_earned(self):
        """Test that workout with volume returns proper coins_earned"""
        response = requests.post(
            f"{BASE_URL}/api/workouts/complete",
            json={
                "duration_minutes": 30,
                "workout_type": "strength",
                "intensity": "intermediate",
                "total_weight_volume": 2000
            },
            headers=self.headers
        )
        assert response.status_code == 200
        
        summary = response.json()["workout_summary"]
        assert "coins_earned" in summary
        assert summary["coins_earned"] >= 5  # Minimum coins
        
        # Coins should be ~1 per 15 cal
        calories = summary["calories_burned"]
        expected_coins = max(5, (calories + 14) // 15)
        
        # Account for potential streak bonus
        actual_coins = summary["coins_earned"] - summary.get("streak_bonus", 0)
        
        print(f"✓ With 2000 kg·reps: {calories} cal, {summary['coins_earned']} coins (expected ~{expected_coins})")
        
        # Allow some variance
        assert abs(actual_coins - expected_coins) <= 5


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
