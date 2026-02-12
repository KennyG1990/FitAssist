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
        return True
    else:
        print("⚠️  SOME AUTHENTICATION TESTS FAILED")
        return False

if __name__ == "__main__":
    success = test_authentication_flow()
    sys.exit(0 if success else 1)