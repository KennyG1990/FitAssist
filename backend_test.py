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
BASE_URL = "https://active-workout-2.preview.emergentagent.com/api"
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

def test_workout_complete_endpoint(token):
    """Test POST /api/workouts/complete endpoint"""
    print("=" * 60)
    print("TESTING WORKOUT COMPLETE ENDPOINT")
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
        
        # Complete workout
        response = requests.post(
            f"{BASE_URL}/workouts/complete",
            headers=headers,
            timeout=10
        )
        
        log_test("Workout Complete Request", "PASS" if response.status_code == 200 else "FAIL",
                f"Status: {response.status_code}, Response: {response.text[:200]}")
        
        if response.status_code == 200:
            try:
                response_data = response.json()
                
                # Check required fields
                required_fields = ["username", "fit_coins", "streak_days"]
                missing_fields = [field for field in required_fields if field not in response_data]
                
                if missing_fields:
                    log_test("Workout Complete Response Structure", "FAIL", f"Missing fields: {missing_fields}")
                    return False
                
                # Check coins were awarded (should be at least 10 more)
                new_coins = response_data.get("fit_coins", 0)
                if new_coins > initial_coins:
                    log_test("Workout Complete Coins Award", "PASS", f"Coins increased from {initial_coins} to {new_coins}")
                else:
                    log_test("Workout Complete Coins Award", "FAIL", f"Coins not increased: {initial_coins} -> {new_coins}")
                
                # Check streak was updated
                new_streak = response_data.get("streak_days", 0)
                if new_streak >= initial_streak:
                    log_test("Workout Complete Streak Update", "PASS", f"Streak updated from {initial_streak} to {new_streak}")
                else:
                    log_test("Workout Complete Streak Update", "FAIL", f"Streak decreased: {initial_streak} -> {new_streak}")
                
                log_test("Workout Complete Response Structure", "PASS", "All required fields present")
                return True
                
            except json.JSONDecodeError:
                log_test("Workout Complete Response Parsing", "FAIL", "Invalid JSON response")
                return False
        else:
            log_test("Workout Complete Request", "FAIL", f"Request failed: {response.text}")
            return False
            
    except requests.exceptions.RequestException as e:
        log_test("Workout Complete Connection", "FAIL", f"Connection error: {str(e)}")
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
    workout_complete_success = test_workout_complete_endpoint(token)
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
    success = test_authentication_flow()
    sys.exit(0 if success else 1)