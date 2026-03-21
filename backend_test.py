#!/usr/bin/env python3

import requests
import json
import sys
from datetime import datetime

class WeboAskAPITester:
    def __init__(self, base_url="http://localhost:3000"):
        self.base_url = base_url
        self.session = requests.Session()
        self.session.headers.update({'Content-Type': 'application/json'})
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        
    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })
        
    def test_api_endpoint(self, name, method, endpoint, expected_status=200, data=None, headers=None):
        """Test a single API endpoint"""
        url = f"{self.base_url}{endpoint}"
        
        try:
            if headers:
                self.session.headers.update(headers)
                
            if method == 'GET':
                response = self.session.get(url)
            elif method == 'POST':
                response = self.session.post(url, json=data)
            elif method == 'PUT':
                response = self.session.put(url, json=data)
            elif method == 'DELETE':
                response = self.session.delete(url)
            else:
                self.log_test(name, False, f"Unsupported method: {method}")
                return None
                
            success = response.status_code == expected_status
            details = f"Status: {response.status_code}, Expected: {expected_status}"
            
            if not success:
                try:
                    error_data = response.json()
                    details += f", Response: {error_data}"
                except:
                    details += f", Response: {response.text[:200]}"
                    
            self.log_test(name, success, details)
            
            if success:
                try:
                    return response.json()
                except:
                    return response.text
            return None
            
        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return None

    def test_user_signup(self):
        """Test user signup"""
        timestamp = datetime.now().strftime("%H%M%S")
        signup_data = {
            "username": f"testuser_{timestamp}",
            "email": f"test_{timestamp}@example.com",
            "password": "testpassword123",
            "full_name": "Test User"
        }
        
        result = self.test_api_endpoint(
            "User Signup",
            "POST",
            "/api/auth/signup",
            201,
            signup_data
        )
        
        if result and 'user' in result:
            self.test_user = result['user']
            self.test_token = result.get('token')
            return True
        return False

    def test_user_login(self):
        """Test user login"""
        if not hasattr(self, 'test_user'):
            self.log_test("User Login", False, "No test user available")
            return False
            
        login_data = {
            "email": self.test_user['email'],
            "password": "testpassword123"
        }
        
        result = self.test_api_endpoint(
            "User Login",
            "POST",
            "/api/auth/login",
            200,
            login_data
        )
        
        if result and 'token' in result:
            self.test_token = result['token']
            return True
        return False

    def test_questions_api(self):
        """Test questions API endpoints"""
        # Test GET /api/questions
        self.test_api_endpoint(
            "Get Questions List",
            "GET",
            "/api/questions",
            200
        )
        
        # Test GET with pagination
        self.test_api_endpoint(
            "Get Questions with Pagination",
            "GET",
            "/api/questions?page=1&limit=10",
            200
        )
        
        # Test GET with sorting
        self.test_api_endpoint(
            "Get Questions with Sorting",
            "GET",
            "/api/questions?sort=popular",
            200
        )

    def test_topics_api(self):
        """Test topics API endpoints"""
        # Test GET /api/topics
        self.test_api_endpoint(
            "Get Topics List",
            "GET",
            "/api/topics",
            200
        )
        
        # Test GET with featured filter
        self.test_api_endpoint(
            "Get Featured Topics",
            "GET",
            "/api/topics?featured=true",
            200
        )

    def test_create_question(self):
        """Test creating a question (requires auth)"""
        # Note: This API uses cookie-based authentication, not Bearer tokens
        # The session cookie should be automatically set by the login endpoint
        question_data = {
            "title": "How to test Next.js API routes effectively?",
            "content": "I'm looking for best practices and tools to test Next.js API routes. What are the recommended approaches for unit testing and integration testing?",
            "tags": ["nextjs", "testing", "api"]
        }
        
        result = self.test_api_endpoint(
            "Create Question (Cookie Auth)",
            "POST",
            "/api/questions",
            201,
            question_data
        )
        
        if result and 'question' in result:
            self.test_question = result['question']
            return True
        return False

    def test_auth_validation(self):
        """Test authentication validation"""
        # Test creating question without auth
        question_data = {
            "title": "Test question without auth",
            "content": "This should fail due to missing authentication"
        }
        
        self.test_api_endpoint(
            "Create Question Without Auth",
            "POST",
            "/api/questions",
            401,
            question_data
        )

    def test_input_validation(self):
        """Test input validation"""
        # Test signup with missing fields
        self.test_api_endpoint(
            "Signup Missing Fields",
            "POST",
            "/api/auth/signup",
            400,
            {"username": "test"}
        )
        
        # Test login with missing fields
        self.test_api_endpoint(
            "Login Missing Fields",
            "POST",
            "/api/auth/login",
            400,
            {"email": "test@example.com"}
        )

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting WeboAsk API Tests")
        print("=" * 50)
        
        # Test basic endpoints
        self.test_questions_api()
        self.test_topics_api()
        
        # Test authentication
        if self.test_user_signup():
            self.test_user_login()
            self.test_create_question()
        
        # Test validation
        self.test_auth_validation()
        self.test_input_validation()
        
        # Print summary
        print("\n" + "=" * 50)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print("⚠️  Some tests failed")
            return False

def main():
    """Main test function"""
    tester = WeboAskAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/test_reports/backend_api_results.json', 'w') as f:
        json.dump({
            "timestamp": datetime.now().isoformat(),
            "total_tests": tester.tests_run,
            "passed_tests": tester.tests_passed,
            "success_rate": f"{(tester.tests_passed/tester.tests_run)*100:.1f}%",
            "results": tester.test_results
        }, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())