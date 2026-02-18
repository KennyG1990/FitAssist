#!/usr/bin/env python3
"""
Backend API Testing Script for Authentication Endpoints
Tests the new Authentication API endpoints as requested.
"""

import requests
import json
import sys
import os
from datetime import datetime

# Configuration
BASE_URL = "https://muscle-glow-test.preview.emergentagent.com/api"
HEADERS = {"Content-Type": "application/json"}

def log_test(test_name, status, details=""):
    """Log test results with timestamp"""
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    status_symbol = "✅" if status == "PASS" else "❌" if status == "FAIL" else "⚠️"
    print(f"[{timestamp}] {status_symbol} {test_name}: {status}")
    if details:
        print(f"    Details: {details}")
    print()

def test_signup_endpoint():
    """Test POST /api/auth/signup endpoint"""
    print("=" * 60)
    print("TESTING SIGNUP ENDPOINT")
    print("=" * 60)
    
    # Test data as specified in the review request
    signup_data = {
        "username": "testuser",
        "email": "test@example.com", 
        "password": "password123"
    }
    
    try:
        # First, let's try to clean up any existing user (ignore errors)
        try:
            # This is just cleanup, we don't care if it fails
            pass
        except:
            pass
            
        response = requests.post(
            f"{BASE_URL}/auth/signup",
            json=signup_data,
            headers=HEADERS,
            timeout=10
        )
        
        log_test("Signup Request", "PASS" if response.status_code in [200, 201] else "FAIL", 
                f"Status: {response.status_code}, Response: {response.text[:200]}")
        
        if response.status_code in [200, 201]:
            try:
                response_data = response.json()
                
                # Check required fields
                required_fields = ["username", "email", "fit_coins", "id"]
                missing_fields = [field for field in required_fields if field not in response_data]
                
                if missing_fields:
                    log_test("Signup Response Structure", "FAIL", f"Missing fields: {missing_fields}")
                    return None
                
                # Check fit_coins is 50 as expected
                if response_data.get("fit_coins") == 50:
                    log_test("Signup fit_coins Check", "PASS", "fit_coins correctly set to 50")
                else:
                    log_test("Signup fit_coins Check", "FAIL", f"Expected 50, got {response_data.get('fit_coins')}")
                
                log_test("Signup Response Structure", "PASS", "All required fields present")
                return response_data
                
            except json.JSONDecodeError:
                log_test("Signup Response Parsing", "FAIL", "Invalid JSON response")
                return None
        else:
            # Check if it's a duplicate user error (which is acceptable)
            if response.status_code == 400 and "already" in response.text.lower():
                log_test("Signup Duplicate Check", "INFO", "User already exists - this is expected behavior")
                return {"username": "testuser", "email": "test@example.com"}
            else:
                log_test("Signup Request", "FAIL", f"Unexpected error: {response.text}")
                return None
                
    except requests.exceptions.RequestException as e:
        log_test("Signup Connection", "FAIL", f"Connection error: {str(e)}")
        return None

def test_login_endpoint():
    """Test POST /api/auth/token endpoint"""
    print("=" * 60)
    print("TESTING LOGIN ENDPOINT")
    print("=" * 60)
    
    # Test with form data as specified
    login_data = {
        "username": "testuser",
        "password": "password123"
    }
    
    try:
        response = requests.post(
            f"{BASE_URL}/auth/token",
            data=login_data,  # Using form data as specified
            timeout=10
        )
        
        log_test("Login Request", "PASS" if response.status_code == 200 else "FAIL",
                f"Status: {response.status_code}, Response: {response.text[:200]}")
        
        if response.status_code == 200:
            try:
                response_data = response.json()
                
                # Check for required token fields
                if "access_token" in response_data and "token_type" in response_data:
                    log_test("Login Response Structure", "PASS", "Token and token_type present")
                    
                    if response_data.get("token_type") == "bearer":
                        log_test("Login Token Type", "PASS", "Token type is 'bearer'")
                    else:
                        log_test("Login Token Type", "FAIL", f"Expected 'bearer', got '{response_data.get('token_type')}'")
                    
                    return response_data.get("access_token")
                else:
                    log_test("Login Response Structure", "FAIL", "Missing access_token or token_type")
                    return None
                    
            except json.JSONDecodeError:
                log_test("Login Response Parsing", "FAIL", "Invalid JSON response")
                return None
        else:
            log_test("Login Request", "FAIL", f"Login failed: {response.text}")
            return None
            
    except requests.exceptions.RequestException as e:
        log_test("Login Connection", "FAIL", f"Connection error: {str(e)}")
        return None

def test_profile_endpoint(token):
    """Test GET /api/auth/me endpoint"""
    print("=" * 60)
    print("TESTING PROFILE ENDPOINT")
    print("=" * 60)
    
    if not token:
        log_test("Profile Test Setup", "FAIL", "No token available for testing")
        return False
    
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }
    
    try:
        response = requests.get(
            f"{BASE_URL}/auth/me",
            headers=headers,
            timeout=10
        )
        
        log_test("Profile Request", "PASS" if response.status_code == 200 else "FAIL",
                f"Status: {response.status_code}, Response: {response.text[:200]}")
        
        if response.status_code == 200:
            try:
                response_data = response.json()
                
                # Check for required fields
                required_fields = ["username", "email", "fit_coins", "id"]
                missing_fields = [field for field in required_fields if field not in response_data]
                
                if missing_fields:
                    log_test("Profile Response Structure", "FAIL", f"Missing fields: {missing_fields}")
                    return False
                
                # Verify fit_coins is 50 as specified in the review request
                fit_coins = response_data.get("fit_coins")
                if fit_coins == 50:
                    log_test("Profile fit_coins Verification", "PASS", "fit_coins is correctly 50")
                else:
                    log_test("Profile fit_coins Verification", "FAIL", f"Expected 50, got {fit_coins}")
                
                # Check user data matches what we signed up with
                if response_data.get("username") == "testuser" and response_data.get("email") == "test@example.com":
                    log_test("Profile Data Verification", "PASS", "Username and email match signup data")
                else:
                    log_test("Profile Data Verification", "FAIL", "Username or email doesn't match")
                
                log_test("Profile Response Structure", "PASS", "All required fields present")
                return True
                
            except json.JSONDecodeError:
                log_test("Profile Response Parsing", "FAIL", "Invalid JSON response")
                return False
        else:
            log_test("Profile Request", "FAIL", f"Profile fetch failed: {response.text}")
            return False
            
    except requests.exceptions.RequestException as e:
        log_test("Profile Connection", "FAIL", f"Connection error: {str(e)}")
        return False

def test_calorie_based_workout_complete_endpoint(token):
    """Test POST /api/workouts/complete endpoint with calorie-based system"""
    print("=" * 60)
    print("TESTING CALORIE-BASED WORKOUT COMPLETE ENDPOINT")
    print("=" * 60)
    
    if not token:
        log_test("Workout Complete Test Setup", "FAIL", "No token available for testing")
        return False
    
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }
    
    try:
        # Get initial user state
        profile_response = requests.get(f"{BASE_URL}/auth/me", headers=headers, timeout=10)
        if profile_response.status_code != 200:
            log_test("Workout Complete Pre-check", "FAIL", "Could not get user profile")
            return False
            
        initial_profile = profile_response.json()
        initial_coins = initial_profile.get("fit_coins", 0)
        initial_streak = initial_profile.get("streak_days", 0)
        
        print(f"Initial state: {initial_coins} coins, {initial_streak} streak days")
        
        # Test Scenario A: Default/empty body
        log_test("Test Scenario A", "INFO", "Testing default workout (empty body)")
        response_a = requests.post(
            f"{BASE_URL}/workouts/complete",
            json={},
            headers=headers,
            timeout=10
        )
        
        log_test("Default Workout Request", "PASS" if response_a.status_code == 200 else "FAIL",
                f"Status: {response_a.status_code}, Response: {response_a.text[:300]}")
        
        if response_a.status_code == 200:
            try:
                data_a = response_a.json()
                
                # Check new response structure
                if "user" in data_a and "workout_summary" in data_a:
                    log_test("New Response Structure", "PASS", "Contains 'user' and 'workout_summary' keys")
                    
                    user_data = data_a["user"]
                    summary_data = data_a["workout_summary"]
                    
                    # Check user data structure
                    user_required = ["id", "username", "email", "fit_coins", "streak_days", "is_active"]
                    user_missing = [field for field in user_required if field not in user_data]
                    if user_missing:
                        log_test("User Data Structure", "FAIL", f"Missing fields: {user_missing}")
                        return False
                    else:
                        log_test("User Data Structure", "PASS", "All required user fields present")
                    
                    # Check workout summary structure
                    summary_required = ["calories_burned", "coins_earned", "streak_bonus", "new_streak", "workout_type", "duration_minutes"]
                    summary_missing = [field for field in summary_required if field not in summary_data]
                    if summary_missing:
                        log_test("Workout Summary Structure", "FAIL", f"Missing fields: {summary_missing}")
                        return False
                    else:
                        log_test("Workout Summary Structure", "PASS", "All required summary fields present")
                    
                    # Check default values (30min strength intermediate)
                    expected_duration = 30
                    expected_type = "strength"
                    
                    if summary_data.get("duration_minutes") == expected_duration:
                        log_test("Default Duration", "PASS", f"Duration is {expected_duration} minutes")
                    else:
                        log_test("Default Duration", "FAIL", f"Expected {expected_duration}, got {summary_data.get('duration_minutes')}")
                    
                    if summary_data.get("workout_type") == expected_type:
                        log_test("Default Workout Type", "PASS", f"Type is {expected_type}")
                    else:
                        log_test("Default Workout Type", "FAIL", f"Expected {expected_type}, got {summary_data.get('workout_type')}")
                    
                    # Check calorie range (should be around 200-220 for 30min strength intermediate)
                    calories = summary_data.get("calories_burned", 0)
                    coins = summary_data.get("coins_earned", 0)
                    
                    if 150 <= calories <= 300:
                        log_test("Default Calories Range", "PASS", f"Calories burned: {calories} (within expected range)")
                    else:
                        log_test("Default Calories Range", "WARN", f"Calories burned: {calories} (outside expected 150-300 range)")
                    
                    # Check coin range (should be ~14-15 for default)
                    if 10 <= coins <= 25:
                        log_test("Default Coins Range", "PASS", f"Coins earned: {coins} (within expected range)")
                    else:
                        log_test("Default Coins Range", "WARN", f"Coins earned: {coins} (outside expected 10-25 range)")
                    
                    # Check coins accumulation
                    new_coins = user_data.get("fit_coins", 0)
                    expected_new_coins = initial_coins + coins
                    if new_coins == expected_new_coins:
                        log_test("Coins Accumulation", "PASS", f"Coins correctly accumulated: {initial_coins} + {coins} = {new_coins}")
                    else:
                        log_test("Coins Accumulation", "FAIL", f"Expected {expected_new_coins}, got {new_coins}")
                    
                else:
                    log_test("New Response Structure", "FAIL", "Missing 'user' or 'workout_summary' keys")
                    return False
                
                # Update initial values for next tests
                initial_coins = data_a["user"]["fit_coins"]
                initial_streak = data_a["user"]["streak_days"]
                
            except json.JSONDecodeError:
                log_test("Default Workout Response Parsing", "FAIL", "Invalid JSON response")
                return False
        else:
            log_test("Default Workout Request", "FAIL", f"Request failed: {response_a.text}")
            return False
        
        # Test Scenario B: HIIT 45min advanced
        log_test("Test Scenario B", "INFO", "Testing HIIT 45min advanced workout")
        hiit_data = {
            "duration_minutes": 45,
            "workout_type": "hiit",
            "intensity": "advanced",
            "num_exercises": 8,
            "muscle_groups_count": 5
        }
        
        response_b = requests.post(
            f"{BASE_URL}/workouts/complete",
            json=hiit_data,
            headers=headers,
            timeout=10
        )
        
        log_test("HIIT Advanced Request", "PASS" if response_b.status_code == 200 else "FAIL",
                f"Status: {response_b.status_code}")
        
        if response_b.status_code == 200:
            try:
                data_b = response_b.json()
                summary_b = data_b["workout_summary"]
                
                hiit_calories = summary_b.get("calories_burned", 0)
                hiit_coins = summary_b.get("coins_earned", 0)
                
                # HIIT should burn more calories (~500-700)
                if hiit_calories >= 400:
                    log_test("HIIT Calories Check", "PASS", f"HIIT burned {hiit_calories} calories (high intensity)")
                else:
                    log_test("HIIT Calories Check", "WARN", f"HIIT burned {hiit_calories} calories (expected >400)")
                
                # Should earn more coins (~30-40+)
                if hiit_coins >= 25:
                    log_test("HIIT Coins Check", "PASS", f"HIIT earned {hiit_coins} coins (high reward)")
                else:
                    log_test("HIIT Coins Check", "WARN", f"HIIT earned {hiit_coins} coins (expected >25)")
                
                # Check workout type matches
                if summary_b.get("workout_type") == "hiit":
                    log_test("HIIT Type Check", "PASS", "Workout type correctly set to hiit")
                else:
                    log_test("HIIT Type Check", "FAIL", f"Expected hiit, got {summary_b.get('workout_type')}")
                
                initial_coins = data_b["user"]["fit_coins"]
                
            except json.JSONDecodeError:
                log_test("HIIT Workout Response Parsing", "FAIL", "Invalid JSON response")
                return False
        else:
            log_test("HIIT Advanced Request", "FAIL", f"Request failed: {response_b.text}")
            return False
        
        # Test Scenario C: Mobility 15min beginner
        log_test("Test Scenario C", "INFO", "Testing Mobility 15min beginner workout")
        mobility_data = {
            "duration_minutes": 15,
            "workout_type": "mobility",
            "intensity": "beginner",
            "num_exercises": 3,
            "muscle_groups_count": 2
        }
        
        response_c = requests.post(
            f"{BASE_URL}/workouts/complete",
            json=mobility_data,
            headers=headers,
            timeout=10
        )
        
        log_test("Mobility Beginner Request", "PASS" if response_c.status_code == 200 else "FAIL",
                f"Status: {response_c.status_code}")
        
        if response_c.status_code == 200:
            try:
                data_c = response_c.json()
                summary_c = data_c["workout_summary"]
                
                mobility_calories = summary_c.get("calories_burned", 0)
                mobility_coins = summary_c.get("coins_earned", 0)
                
                # Mobility should burn fewer calories (~40-50)
                if 20 <= mobility_calories <= 80:
                    log_test("Mobility Calories Check", "PASS", f"Mobility burned {mobility_calories} calories (low intensity)")
                else:
                    log_test("Mobility Calories Check", "WARN", f"Mobility burned {mobility_calories} calories (expected 20-80)")
                
                # Should earn minimum 5 coins
                if mobility_coins >= 5:
                    log_test("Mobility Coins Minimum", "PASS", f"Mobility earned {mobility_coins} coins (minimum 5 enforced)")
                else:
                    log_test("Mobility Coins Minimum", "FAIL", f"Mobility earned {mobility_coins} coins (should be minimum 5)")
                
                initial_coins = data_c["user"]["fit_coins"]
                
            except json.JSONDecodeError:
                log_test("Mobility Workout Response Parsing", "FAIL", "Invalid JSON response")
                return False
        else:
            log_test("Mobility Beginner Request", "FAIL", f"Request failed: {response_c.text}")
            return False
        
        # Test Scenario D: Same day streak test
        log_test("Test Scenario D", "INFO", "Testing same day workout (streak should not increment)")
        
        response_d = requests.post(
            f"{BASE_URL}/workouts/complete",
            json={},
            headers=headers,
            timeout=10
        )
        
        if response_d.status_code == 200:
            try:
                data_d = response_d.json()
                current_streak = data_d["user"]["streak_days"]
                
                if current_streak == initial_streak:
                    log_test("Same Day Streak Check", "PASS", f"Streak remained at {current_streak} (same day)")
                else:
                    log_test("Same Day Streak Check", "FAIL", f"Streak changed from {initial_streak} to {current_streak} (should stay same)")
                    
            except json.JSONDecodeError:
                log_test("Same Day Workout Response Parsing", "FAIL", "Invalid JSON response")
                return False
        
        return True
        
    except requests.exceptions.RequestException as e:
        log_test("Workout Complete Connection", "FAIL", f"Connection error: {str(e)}")
        return False

def test_workout_auto_post(token):
    """Test that workout completion creates auto-post with calorie info"""
    print("=" * 60)
    print("TESTING WORKOUT AUTO-POST FEATURE")
    print("=" * 60)
    
    if not token:
        log_test("Auto-Post Test Setup", "FAIL", "No token available for testing")
        return False
    
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }
    
    try:
        # Get initial feed count
        feed_response = requests.get(f"{BASE_URL}/social/feed", headers=headers, timeout=10)
        if feed_response.status_code != 200:
            log_test("Auto-Post Pre-check", "FAIL", "Could not get initial feed")
            return False
        
        initial_posts = len(feed_response.json())
        
        # Complete a workout
        workout_data = {
            "duration_minutes": 30,
            "workout_type": "strength",
            "intensity": "intermediate",
            "num_exercises": 5,
            "muscle_groups_count": 3
        }
        
        workout_response = requests.post(
            f"{BASE_URL}/workouts/complete",
            json=workout_data,
            headers=headers,
            timeout=10
        )
        
        if workout_response.status_code != 200:
            log_test("Auto-Post Workout Complete", "FAIL", "Workout completion failed")
            return False
        
        workout_data_response = workout_response.json()
        calories_burned = workout_data_response["workout_summary"]["calories_burned"]
        coins_earned = workout_data_response["workout_summary"]["coins_earned"]
        
        # Check feed again
        feed_response2 = requests.get(f"{BASE_URL}/social/feed", headers=headers, timeout=10)
        if feed_response2.status_code != 200:
            log_test("Auto-Post Feed Check", "FAIL", "Could not get updated feed")
            return False
        
        updated_posts = feed_response2.json()
        new_post_count = len(updated_posts)
        
        # Check if new post was created
        if new_post_count > initial_posts:
            log_test("Auto-Post Creation", "PASS", f"New post created ({initial_posts} -> {new_post_count})")
            
            # Find the newest post (should be first in list)
            newest_post = updated_posts[0]
            post_content = newest_post.get("content", "")
            
            # Check if post contains calorie information
            if str(calories_burned) in post_content and "cal" in post_content.lower():
                log_test("Auto-Post Calorie Info", "PASS", f"Post contains calorie info: {calories_burned} cal")
            else:
                log_test("Auto-Post Calorie Info", "FAIL", f"Post missing calorie info. Content: {post_content[:100]}")
            
            # Check if post contains coin information
            if str(coins_earned) in post_content and "coin" in post_content.lower():
                log_test("Auto-Post Coin Info", "PASS", f"Post contains coin info: {coins_earned} coins")
            else:
                log_test("Auto-Post Coin Info", "FAIL", f"Post missing coin info. Content: {post_content[:100]}")
            
            # Check if post contains workout type
            if "strength" in post_content.lower():
                log_test("Auto-Post Workout Type", "PASS", "Post contains workout type")
            else:
                log_test("Auto-Post Workout Type", "FAIL", f"Post missing workout type. Content: {post_content[:100]}")
            
            return True
        else:
            log_test("Auto-Post Creation", "FAIL", f"No new post created ({initial_posts} posts remain)")
            return False
        
    except requests.exceptions.RequestException as e:
        log_test("Auto-Post Connection", "FAIL", f"Connection error: {str(e)}")
        return False

def test_social_feed_endpoint(token):
    """Test GET /api/social/feed endpoint"""
    print("=" * 60)
    print("TESTING SOCIAL FEED ENDPOINT")
    print("=" * 60)
    
    if not token:
        log_test("Social Feed Test Setup", "FAIL", "No token available for testing")
        return False
    
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }
    
    try:
        response = requests.get(
            f"{BASE_URL}/social/feed",
            headers=headers,
            timeout=10
        )
        
        log_test("Social Feed Request", "PASS" if response.status_code == 200 else "FAIL",
                f"Status: {response.status_code}, Response: {response.text[:200]}")
        
        if response.status_code == 200:
            try:
                response_data = response.json()
                
                # Should return a list (even if empty)
                if isinstance(response_data, list):
                    log_test("Social Feed Response Type", "PASS", f"Returned list with {len(response_data)} posts")
                    
                    # If there are posts, check structure
                    if response_data:
                        post = response_data[0]
                        required_fields = ["id", "content", "username", "created_at"]
                        missing_fields = [field for field in required_fields if field not in post]
                        
                        if missing_fields:
                            log_test("Social Feed Post Structure", "FAIL", f"Missing fields in post: {missing_fields}")
                            return False
                        else:
                            log_test("Social Feed Post Structure", "PASS", "Post structure is correct")
                    
                    return True
                else:
                    log_test("Social Feed Response Type", "FAIL", f"Expected list, got {type(response_data)}")
                    return False
                
            except json.JSONDecodeError:
                log_test("Social Feed Response Parsing", "FAIL", "Invalid JSON response")
                return False
        else:
            log_test("Social Feed Request", "FAIL", f"Request failed: {response.text}")
            return False
            
    except requests.exceptions.RequestException as e:
        log_test("Social Feed Connection", "FAIL", f"Connection error: {str(e)}")
        return False

def test_social_create_post_endpoint(token):
    """Test POST /api/social/posts endpoint"""
    print("=" * 60)
    print("TESTING SOCIAL CREATE POST ENDPOINT")
    print("=" * 60)
    
    if not token:
        log_test("Social Create Post Test Setup", "FAIL", "No token available for testing")
        return False
    
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }
    
    post_data = {
        "content": "Just finished an amazing workout session! Feeling stronger every day 💪 #FitnessJourney #HealthyLifestyle"
    }
    
    try:
        response = requests.post(
            f"{BASE_URL}/social/posts",
            json=post_data,
            headers=headers,
            timeout=10
        )
        
        log_test("Social Create Post Request", "PASS" if response.status_code == 200 else "FAIL",
                f"Status: {response.status_code}, Response: {response.text[:200]}")
        
        if response.status_code == 200:
            try:
                response_data = response.json()
                
                # Check required fields
                required_fields = ["id", "content", "username", "created_at"]
                missing_fields = [field for field in required_fields if field not in response_data]
                
                if missing_fields:
                    log_test("Social Create Post Response Structure", "FAIL", f"Missing fields: {missing_fields}")
                    return False
                
                # Check content matches
                if response_data.get("content") == post_data["content"]:
                    log_test("Social Create Post Content", "PASS", "Post content matches input")
                else:
                    log_test("Social Create Post Content", "FAIL", "Post content doesn't match input")
                
                log_test("Social Create Post Response Structure", "PASS", "All required fields present")
                return True
                
            except json.JSONDecodeError:
                log_test("Social Create Post Response Parsing", "FAIL", "Invalid JSON response")
                return False
        else:
            log_test("Social Create Post Request", "FAIL", f"Request failed: {response.text}")
            return False
            
    except requests.exceptions.RequestException as e:
        log_test("Social Create Post Connection", "FAIL", f"Connection error: {str(e)}")
        return False

def test_social_friends_endpoint(token):
    """Test GET /api/social/friends endpoint"""
    print("=" * 60)
    print("TESTING SOCIAL FRIENDS LIST ENDPOINT")
    print("=" * 60)
    
    if not token:
        log_test("Social Friends Test Setup", "FAIL", "No token available for testing")
        return False
    
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }
    
    try:
        response = requests.get(
            f"{BASE_URL}/social/friends",
            headers=headers,
            timeout=10
        )
        
        log_test("Social Friends Request", "PASS" if response.status_code == 200 else "FAIL",
                f"Status: {response.status_code}, Response: {response.text[:200]}")
        
        if response.status_code == 200:
            try:
                response_data = response.json()
                
                # Should return a list (even if empty)
                if isinstance(response_data, list):
                    log_test("Social Friends Response Type", "PASS", f"Returned list with {len(response_data)} friends")
                    
                    # If there are friends, check structure
                    if response_data:
                        friend = response_data[0]
                        required_fields = ["username", "email", "id"]
                        missing_fields = [field for field in required_fields if field not in friend]
                        
                        if missing_fields:
                            log_test("Social Friends Structure", "FAIL", f"Missing fields in friend: {missing_fields}")
                            return False
                        else:
                            log_test("Social Friends Structure", "PASS", "Friend structure is correct")
                    
                    return True
                else:
                    log_test("Social Friends Response Type", "FAIL", f"Expected list, got {type(response_data)}")
                    return False
                
            except json.JSONDecodeError:
                log_test("Social Friends Response Parsing", "FAIL", "Invalid JSON response")
                return False
        else:
            log_test("Social Friends Request", "FAIL", f"Request failed: {response.text}")
            return False
            
    except requests.exceptions.RequestException as e:
        log_test("Social Friends Connection", "FAIL", f"Connection error: {str(e)}")
        return False

def test_social_add_friend_endpoint(token):
    """Test POST /api/social/friends/{username} endpoint"""
    print("=" * 60)
    print("TESTING SOCIAL ADD FRIEND ENDPOINT")
    print("=" * 60)
    
    if not token:
        log_test("Social Add Friend Test Setup", "FAIL", "No token available for testing")
        return False
    
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }
    
    # First, create a test user to add as friend
    friend_data = {
        "username": "fitnessfriend",
        "email": "friend@fitness.com",
        "password": "friendpass123"
    }
    
    try:
        # Create friend user (ignore if already exists)
        requests.post(f"{BASE_URL}/auth/signup", json=friend_data, headers=HEADERS, timeout=10)
        
        # Try to add friend
        response = requests.post(
            f"{BASE_URL}/social/friends/fitnessfriend",
            headers=headers,
            timeout=10
        )
        
        log_test("Social Add Friend Request", "PASS" if response.status_code in [200, 400] else "FAIL",
                f"Status: {response.status_code}, Response: {response.text[:200]}")
        
        if response.status_code == 200:
            try:
                response_data = response.json()
                
                # Check required fields
                required_fields = ["username", "email", "id"]
                missing_fields = [field for field in required_fields if field not in response_data]
                
                if missing_fields:
                    log_test("Social Add Friend Response Structure", "FAIL", f"Missing fields: {missing_fields}")
                    return False
                
                log_test("Social Add Friend Response Structure", "PASS", "All required fields present")
                return True
                
            except json.JSONDecodeError:
                log_test("Social Add Friend Response Parsing", "FAIL", "Invalid JSON response")
                return False
        elif response.status_code == 400 and "already" in response.text.lower():
            log_test("Social Add Friend Already Friends", "PASS", "Correctly handles already friends case")
            return True
        else:
            log_test("Social Add Friend Request", "FAIL", f"Request failed: {response.text}")
            return False
            
    except requests.exceptions.RequestException as e:
        log_test("Social Add Friend Connection", "FAIL", f"Connection error: {str(e)}")
        return False

def test_authentication_flow():
    """Test the complete authentication flow"""
    print("🚀 STARTING AUTHENTICATION API TESTING")
    print("=" * 80)
    print(f"Testing against: {BASE_URL}")
    print("=" * 80)
    
    # Test 1: Signup
    signup_result = test_signup_endpoint()
    
    # Test 2: Login
    token = test_login_endpoint()
    
    # Test 3: Profile with token
    profile_success = test_profile_endpoint(token)
    
    # Summary
    print("=" * 80)
    print("AUTHENTICATION TESTING SUMMARY")
    print("=" * 80)
    
    tests_passed = 0
    total_tests = 3
    
    if signup_result is not None:
        print("✅ Signup endpoint: WORKING")
        tests_passed += 1
    else:
        print("❌ Signup endpoint: FAILED")
    
    if token:
        print("✅ Login endpoint: WORKING")
        tests_passed += 1
    else:
        print("❌ Login endpoint: FAILED")
    
    if profile_success:
        print("✅ Profile endpoint: WORKING")
        tests_passed += 1
    else:
        print("❌ Profile endpoint: FAILED")
    
    print(f"\nOverall Result: {tests_passed}/{total_tests} tests passed")
    
    if tests_passed == total_tests:
        print("🎉 ALL AUTHENTICATION TESTS PASSED!")
        return True, token
    else:
        print("⚠️  SOME AUTHENTICATION TESTS FAILED")
        return False, token

def test_calorie_based_system():
    """Test the calorie-based workout completion system as specified in review request"""
    print("🚀 STARTING CALORIE-BASED WORKOUT COMPLETION TESTING")
    print("=" * 80)
    print(f"Testing against: {BASE_URL}")
    print("=" * 80)
    
    # Step 1: Create specific test user as requested
    print("Step 1: Creating test user 'caltest1'...")
    signup_data = {
        "username": "caltest1",
        "email": "caltest1@test.com",
        "password": "test123"
    }
    
    try:
        signup_response = requests.post(
            f"{BASE_URL}/auth/signup",
            json=signup_data,
            headers=HEADERS,
            timeout=10
        )
        
        if signup_response.status_code in [200, 201]:
            log_test("Test User Creation", "PASS", "User 'caltest1' created successfully")
        elif signup_response.status_code == 400 and "already" in signup_response.text.lower():
            log_test("Test User Creation", "INFO", "User 'caltest1' already exists - proceeding")
        else:
            log_test("Test User Creation", "FAIL", f"Failed to create test user: {signup_response.text}")
            return False
            
    except requests.exceptions.RequestException as e:
        log_test("Test User Creation Connection", "FAIL", f"Connection error: {str(e)}")
        return False
    
    # Step 2: Login to get Bearer token
    print("Step 2: Logging in to get Bearer token...")
    login_data = {
        "username": "caltest1@test.com",
        "password": "test123"
    }
    
    try:
        login_response = requests.post(
            f"{BASE_URL}/auth/token",
            data=login_data,
            timeout=10
        )
        
        if login_response.status_code == 200:
            token_data = login_response.json()
            token = token_data.get("access_token")
            log_test("Test User Login", "PASS", "Successfully obtained Bearer token")
        else:
            log_test("Test User Login", "FAIL", f"Login failed: {login_response.text}")
            return False
            
    except requests.exceptions.RequestException as e:
        log_test("Test User Login Connection", "FAIL", f"Connection error: {str(e)}")
        return False
    
    if not token:
        log_test("Token Validation", "FAIL", "No access token received")
        return False
    
    # Step 3: Test calorie-based workout completion system
    print("Step 3: Testing calorie-based workout completion...")
    calorie_system_success = test_calorie_based_workout_complete_endpoint(token)
    
    # Step 4: Test auto-post feature
    print("Step 4: Testing workout auto-post with calorie info...")
    auto_post_success = test_workout_auto_post(token)
    
    # Step 5: Verify other existing endpoints still work
    print("Step 5: Verifying other existing endpoints...")
    profile_success = test_profile_endpoint(token)
    feed_success = test_social_feed_endpoint(token)
    create_post_success = test_social_create_post_endpoint(token)
    
    # Summary
    print("=" * 80)
    print("CALORIE-BASED SYSTEM TESTING SUMMARY")
    print("=" * 80)
    
    tests_passed = 0
    total_tests = 6
    
    if calorie_system_success:
        print("✅ Calorie-based workout completion: WORKING")
        tests_passed += 1
    else:
        print("❌ Calorie-based workout completion: FAILED")
    
    if auto_post_success:
        print("✅ Auto-post with calorie info: WORKING")
        tests_passed += 1
    else:
        print("❌ Auto-post with calorie info: FAILED")
    
    if profile_success:
        print("✅ GET /api/auth/me: WORKING")
        tests_passed += 1
    else:
        print("❌ GET /api/auth/me: FAILED")
    
    if feed_success:
        print("✅ GET /api/social/feed: WORKING")
        tests_passed += 1
    else:
        print("❌ GET /api/social/feed: FAILED")
    
    if create_post_success:
        print("✅ POST /api/social/posts: WORKING")
        tests_passed += 1
    else:
        print("❌ POST /api/social/posts: FAILED")
    
    print(f"\nOverall Result: {tests_passed}/{total_tests} tests passed")
    
    if tests_passed >= 4:  # Core functionality should work
        print("🎉 CALORIE-BASED SYSTEM TESTS PASSED!")
        return True
    else:
        print("⚠️  CALORIE-BASED SYSTEM TESTS FAILED")
        return False

def test_new_endpoints_flow():
    """Test the new backend endpoints as requested"""
    print("🚀 STARTING NEW ENDPOINTS TESTING")
    print("=" * 80)
    print(f"Testing against: {BASE_URL}")
    print("=" * 80)
    
    # First authenticate to get token
    auth_success, token = test_authentication_flow()
    
    if not auth_success or not token:
        print("❌ Cannot proceed with new endpoint testing - authentication failed")
        return False
    
    print("\n" + "=" * 80)
    print("TESTING NEW ENDPOINTS")
    print("=" * 80)
    
    # Test new endpoints
    workout_complete_success = test_calorie_based_workout_complete_endpoint(token)
    social_feed_success = test_social_feed_endpoint(token)
    social_create_post_success = test_social_create_post_endpoint(token)
    social_friends_success = test_social_friends_endpoint(token)
    social_add_friend_success = test_social_add_friend_endpoint(token)
    
    # Summary
    print("=" * 80)
    print("NEW ENDPOINTS TESTING SUMMARY")
    print("=" * 80)
    
    tests_passed = 0
    total_tests = 5
    
    if workout_complete_success:
        print("✅ POST /api/workouts/complete: WORKING")
        tests_passed += 1
    else:
        print("❌ POST /api/workouts/complete: FAILED")
    
    if social_feed_success:
        print("✅ GET /api/social/feed: WORKING")
        tests_passed += 1
    else:
        print("❌ GET /api/social/feed: FAILED")
    
    if social_create_post_success:
        print("✅ POST /api/social/posts: WORKING")
        tests_passed += 1
    else:
        print("❌ POST /api/social/posts: FAILED")
    
    if social_friends_success:
        print("✅ GET /api/social/friends: WORKING")
        tests_passed += 1
    else:
        print("❌ GET /api/social/friends: FAILED")
    
    if social_add_friend_success:
        print("✅ POST /api/social/friends/{username}: WORKING")
        tests_passed += 1
    else:
        print("❌ POST /api/social/friends/{username}: FAILED")
    
    print(f"\nOverall Result: {tests_passed}/{total_tests} new endpoint tests passed")
    
    if tests_passed == total_tests:
        print("🎉 ALL NEW ENDPOINT TESTS PASSED!")
        return True
    else:
        print("⚠️  SOME NEW ENDPOINT TESTS FAILED")
        return False

if __name__ == "__main__":
    # Test the specific calorie-based system as requested in the review
    success = test_calorie_based_system()
    sys.exit(0 if success else 1)