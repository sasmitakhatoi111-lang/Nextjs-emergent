#!/usr/bin/env python3

import requests
import json
import sys
from datetime import datetime
import time

class WeboAskP0P1Tester:
    def __init__(self, base_url="https://weboask.com"):
        self.base_url = base_url
        self.session = requests.Session()
        self.session.headers.update({'Content-Type': 'application/json'})
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        self.session_token = None
        self.test_question_id = None
        self.test_answer_id = None
        self.test_comment_id = None
        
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
            session_headers = {}
            if self.session_token:
                session_headers['Authorization'] = f'Bearer {self.session_token}'
            if headers:
                session_headers.update(headers)
                
            if method == 'GET':
                response = self.session.get(url, headers=session_headers)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=session_headers)
            elif method == 'PUT':
                response = self.session.put(url, json=data, headers=session_headers)
            elif method == 'DELETE':
                response = self.session.delete(url, headers=session_headers)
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

    def login_admin_user(self):
        """Login with admin credentials"""
        login_data = {
            "email": "admin@weboask.com",
            "password": "Santosh@7751"
        }
        
        result = self.test_api_endpoint(
            "Admin Login",
            "POST",
            "/api/auth/login",
            200,
            login_data
        )
        
        if result:
            # Check for access_token (Bearer token)
            if 'access_token' in result:
                self.session_token = result['access_token']
                print(f"✅ Access token obtained: {self.session_token[:20]}...")
                return True
            # Check for token field
            elif 'token' in result:
                self.session_token = result['token']
                print(f"✅ Token obtained: {self.session_token[:20]}...")
                return True
            # Check if session cookie was set
            elif 'user' in result:
                cookies = self.session.cookies.get_dict()
                if 'session_token' in cookies:
                    self.session_token = cookies['session_token']
                    print(f"✅ Session token from cookie: {self.session_token[:20]}...")
                    return True
        
        print("❌ No authentication token found")
        print(f"Cookies: {self.session.cookies.get_dict()}")
        print(f"Response: {result}")
        return False

    def setup_test_data(self):
        """Create test question and answer for testing likes/comments"""
        # Get first available topic
        topics_result = self.test_api_endpoint(
            "Get Topics for Test Data",
            "GET",
            "/api/topics",
            200
        )
        
        if not topics_result or len(topics_result) == 0:
            self.log_test("Setup Test Data", False, "No topics available")
            return False
            
        topic_id = topics_result[0]['id']
        
        # Create a test question
        question_data = {
            "title": "Test Question for P0/P1 Features",
            "content": "This is a test question to test likes, comments, and other features.",
            "topic_id": topic_id,
            "tags": ["testing", "api"]
        }
        
        result = self.test_api_endpoint(
            "Create Test Question",
            "POST",
            "/api/questions",
            200,  # API returns 200, not 201
            question_data
        )
        
        if result and 'id' in result:
            self.test_question_id = result['id']
            
            # Create a test answer
            answer_data = {
                "question_id": self.test_question_id,
                "content": "This is a test answer for testing likes and comments."
            }
            
            answer_result = self.test_api_endpoint(
                "Create Test Answer",
                "POST",
                "/api/answers",
                200,  # Assuming same pattern
                answer_data
            )
            
            if answer_result and 'id' in answer_result:
                self.test_answer_id = answer_result['id']
                return True
            elif answer_result and 'answer' in answer_result and 'id' in answer_result['answer']:
                self.test_answer_id = answer_result['answer']['id']
                return True
        
        return False

    def test_likes_api(self):
        """Test Likes API endpoints"""
        if not self.test_answer_id:
            self.log_test("Likes API Setup", False, "No test answer available")
            return
            
        # Test GET /api/likes - Check like status
        result = self.test_api_endpoint(
            "Check Like Status",
            "GET",
            f"/api/likes?type=answer&target_id={self.test_answer_id}",
            200
        )
        
        # Test POST /api/likes - Toggle like on answer
        like_data = {
            "target_type": "answer",
            "target_id": self.test_answer_id
        }
        
        result = self.test_api_endpoint(
            "Toggle Like on Answer",
            "POST",
            "/api/likes",
            200,
            like_data
        )
        
        # Test like status after toggle
        self.test_api_endpoint(
            "Check Like Status After Toggle",
            "GET",
            f"/api/likes?type=answer&target_id={self.test_answer_id}",
            200
        )
        
        # Test toggle again (unlike)
        self.test_api_endpoint(
            "Toggle Unlike on Answer",
            "POST",
            "/api/likes",
            200,
            like_data
        )

    def test_comments_api(self):
        """Test Comments API endpoints"""
        if not self.test_answer_id:
            self.log_test("Comments API Setup", False, "No test answer available")
            return
            
        # Test GET /api/comments - Get comments for answer
        self.test_api_endpoint(
            "Get Comments for Answer",
            "GET",
            f"/api/comments?type=answer&target_id={self.test_answer_id}",
            200
        )
        
        # Test POST /api/comments - Create comment
        comment_data = {
            "target_type": "answer",
            "target_id": self.test_answer_id,
            "content": "This is a test comment on the answer."
        }
        
        result = self.test_api_endpoint(
            "Create Comment on Answer",
            "POST",
            "/api/comments",
            201,
            comment_data
        )
        
        if result and 'comment' in result:
            self.test_comment_id = result['comment']['comment_id']
        
        # Test GET comments again to see the new comment
        self.test_api_endpoint(
            "Get Comments After Creation",
            "GET",
            f"/api/comments?type=answer&target_id={self.test_answer_id}",
            200
        )

    def test_notifications_api(self):
        """Test Notifications API endpoints"""
        # Test GET /api/notifications
        result = self.test_api_endpoint(
            "Get User Notifications",
            "GET",
            "/api/notifications",
            200
        )
        
        # Test GET with limit
        self.test_api_endpoint(
            "Get Notifications with Limit",
            "GET",
            "/api/notifications?limit=5",
            200
        )
        
        # Test GET unread only
        self.test_api_endpoint(
            "Get Unread Notifications",
            "GET",
            "/api/notifications?unread=true",
            200
        )
        
        # Test PUT /api/notifications - Mark all as read
        mark_read_data = {
            "mark_all": True
        }
        
        self.test_api_endpoint(
            "Mark All Notifications as Read",
            "PUT",
            "/api/notifications",
            200,
            mark_read_data
        )

    def test_topic_follow_api(self):
        """Test Topic Follow API endpoints"""
        # First, get a topic to test with
        topics_result = self.test_api_endpoint(
            "Get Topics for Follow Test",
            "GET",
            "/api/topics",
            200
        )
        
        if topics_result and len(topics_result) > 0:
            test_topic_slug = topics_result[0]['slug']
            
            # Test POST /api/topics/[slug]/follow
            self.test_api_endpoint(
                "Toggle Follow Topic",
                "POST",
                f"/api/topics/{test_topic_slug}/follow",
                200
            )
            
            # Test GET follow status
            self.test_api_endpoint(
                "Check Topic Follow Status",
                "GET",
                f"/api/topics/{test_topic_slug}/follow",
                200
            )
            
            # Test unfollow
            self.test_api_endpoint(
                "Toggle Unfollow Topic",
                "POST",
                f"/api/topics/{test_topic_slug}/follow",
                200
            )
        else:
            self.log_test("Topic Follow API", False, "No topics available for testing")

    def test_user_settings_api(self):
        """Test User Settings API endpoints"""
        # Test GET /api/users/me/settings
        self.test_api_endpoint(
            "Get User Settings",
            "GET",
            "/api/users/me/settings",
            200
        )
        
        # Test PUT /api/users/me/settings
        settings_data = {
            "email_notifications": True,
            "new_answers": True,
            "upvotes": False,
            "achievements": True,
            "profile_visibility": "public",
            "show_email": False,
            "activity_visibility": "public"
        }
        
        self.test_api_endpoint(
            "Update User Settings",
            "PUT",
            "/api/users/me/settings",
            200,
            settings_data
        )
        
        # Test GET settings again to verify update
        self.test_api_endpoint(
            "Get Updated User Settings",
            "GET",
            "/api/users/me/settings",
            200
        )

    def test_user_profile_api(self):
        """Test User Profile API endpoints"""
        # Test GET /api/auth/me (correct endpoint for current user)
        self.test_api_endpoint(
            "Get Current User Profile",
            "GET",
            "/api/auth/me",
            200
        )
        
        # Test PUT /api/users/me - Update profile
        profile_data = {
            "full_name": "Updated Admin User",
            "bio": "This is an updated bio for testing purposes.",
            "employment": "Software Tester",
            "education": "Computer Science",
            "current_city": "Test City",
            "home_city": "Home City",
            "website": "https://example.com"
        }
        
        self.test_api_endpoint(
            "Update User Profile",
            "PUT",
            "/api/users/me",
            200,
            profile_data
        )
        
        # Test GET profile again to verify update
        self.test_api_endpoint(
            "Get Updated User Profile",
            "GET",
            "/api/auth/me",
            200
        )

    def test_saved_questions_api(self):
        """Test Saved Questions API endpoints"""
        if not self.test_question_id:
            self.log_test("Saved Questions API Setup", False, "No test question available")
            return
            
        # Test GET /api/saved
        self.test_api_endpoint(
            "Get Saved Questions",
            "GET",
            "/api/saved",
            200
        )
        
        # Test POST /api/saved - Save question
        save_data = {
            "question_id": self.test_question_id
        }
        
        self.test_api_endpoint(
            "Save Question",
            "POST",
            "/api/saved",
            200,
            save_data
        )
        
        # Test GET saved questions again
        self.test_api_endpoint(
            "Get Saved Questions After Save",
            "GET",
            "/api/saved",
            200
        )
        
        # Test unsave (toggle again)
        self.test_api_endpoint(
            "Unsave Question",
            "POST",
            "/api/saved",
            200,
            save_data
        )

    def run_all_tests(self):
        """Run all P0/P1 feature tests"""
        print("🚀 Starting WeboAsk P0/P1 Features API Tests")
        print("=" * 60)
        
        # Login first
        if not self.login_admin_user():
            print("❌ Failed to login admin user. Cannot proceed with authenticated tests.")
            return False
        
        # Setup test data
        self.setup_test_data()
        
        # Test all P0/P1 features
        print("\n📝 Testing Likes API...")
        self.test_likes_api()
        
        print("\n💬 Testing Comments API...")
        self.test_comments_api()
        
        print("\n🔔 Testing Notifications API...")
        self.test_notifications_api()
        
        print("\n📌 Testing Topic Follow API...")
        self.test_topic_follow_api()
        
        print("\n⚙️ Testing User Settings API...")
        self.test_user_settings_api()
        
        print("\n👤 Testing User Profile API...")
        self.test_user_profile_api()
        
        print("\n💾 Testing Saved Questions API...")
        self.test_saved_questions_api()
        
        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All P0/P1 feature tests passed!")
            return True
        else:
            print("⚠️  Some P0/P1 feature tests failed")
            return False

def main():
    """Main test function"""
    tester = WeboAskP0P1Tester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/test_reports/p0_p1_features_results.json', 'w') as f:
        json.dump({
            "timestamp": datetime.now().isoformat(),
            "total_tests": tester.tests_run,
            "passed_tests": tester.tests_passed,
            "success_rate": f"{(tester.tests_passed/tester.tests_run)*100:.1f}%" if tester.tests_run > 0 else "0%",
            "results": tester.test_results
        }, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())