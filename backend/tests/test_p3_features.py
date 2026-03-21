"""
P3 Features Test Suite for WeboAsk
Tests: Image uploads (Cloudinary), @mentions, Real-time notifications

Note: Authenticated API tests use curl subprocess due to HTTP-only cookie handling
"""

import pytest
import requests
import subprocess
import json
import os

BASE_URL = "http://localhost:3000"

class TestP3FeaturesPublic:
    """P3 Feature Tests - Public APIs (no auth required)"""
    
    # ==================== User Search API Tests ====================
    
    def test_user_search_api_returns_users(self):
        """Test GET /api/users/search?q=admin returns matching users"""
        response = requests.get(f"{BASE_URL}/api/users/search?q=admin")
        assert response.status_code == 200
        
        data = response.json()
        assert "users" in data
        assert len(data["users"]) > 0
        
        # Verify user structure
        user = data["users"][0]
        assert "user_id" in user
        assert "username" in user
        assert user["username"] == "admin"
        print(f"✓ User search returned: {user['username']}")
    
    def test_user_search_api_empty_query(self):
        """Test user search with empty query returns empty list"""
        response = requests.get(f"{BASE_URL}/api/users/search?q=")
        assert response.status_code == 200
        
        data = response.json()
        assert data["users"] == []
        print("✓ Empty query returns empty users list")
    
    def test_user_search_api_no_match(self):
        """Test user search with non-matching query"""
        response = requests.get(f"{BASE_URL}/api/users/search?q=nonexistentuser12345")
        assert response.status_code == 200
        
        data = response.json()
        assert data["users"] == []
        print("✓ Non-matching query returns empty list")
    
    # ==================== Topics API Tests ====================
    
    def test_topics_api_returns_20_topics(self):
        """Test GET /api/topics returns 20 production topics"""
        response = requests.get(f"{BASE_URL}/api/topics")
        assert response.status_code == 200
        
        data = response.json()
        assert "topics" in data
        assert len(data["topics"]) == 20, f"Expected 20 topics, got {len(data['topics'])}"
        
        # Verify topic structure
        topic = data["topics"][0]
        assert "topic_id" in topic
        assert "name" in topic
        assert "slug" in topic
        assert "followers_count" in topic
        print(f"✓ Topics API returned {len(data['topics'])} topics")
    
    def test_topics_have_featured_flag(self):
        """Test topics have is_featured flag"""
        response = requests.get(f"{BASE_URL}/api/topics")
        assert response.status_code == 200
        
        data = response.json()
        featured_count = sum(1 for t in data["topics"] if t.get("is_featured"))
        assert featured_count == 6, f"Expected 6 featured topics, got {featured_count}"
        print(f"✓ Found {featured_count} featured topics")
    
    def test_topics_have_correct_names(self):
        """Test topics have expected names"""
        response = requests.get(f"{BASE_URL}/api/topics")
        assert response.status_code == 200
        
        data = response.json()
        topic_names = [t["name"] for t in data["topics"]]
        
        expected_topics = ["Technology", "Career & Jobs", "Travel", "Relationships", 
                          "Philosophy", "Science", "Entertainment", "Sports"]
        
        for expected in expected_topics:
            assert expected in topic_names, f"Missing topic: {expected}"
        
        print(f"✓ All expected topics found")
    
    # ==================== Auth Required Tests ====================
    
    def test_cloudinary_signature_requires_auth(self):
        """Test Cloudinary signature API requires authentication"""
        response = requests.get(f"{BASE_URL}/api/cloudinary/signature?folder=questions")
        assert response.status_code == 401
        
        data = response.json()
        assert "error" in data
        print("✓ Cloudinary signature requires authentication")
    
    def test_notifications_api_requires_auth(self):
        """Test notifications API requires authentication"""
        response = requests.get(f"{BASE_URL}/api/notifications")
        assert response.status_code == 401
        print("✓ Notifications API requires authentication")


class TestP3FeaturesAuthenticated:
    """P3 Feature Tests - Authenticated APIs (using curl for cookie handling)"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup: Login and get session cookie"""
        # Login using curl to properly handle cookies
        login_cmd = [
            "curl", "-s", "-c", "/tmp/test_cookies.txt", "-b", "/tmp/test_cookies.txt",
            "-X", "POST", f"{BASE_URL}/api/auth/login",
            "-H", "Content-Type: application/json",
            "-d", '{"email":"admin@weboask.com","password":"Santosh@7751"}'
        ]
        result = subprocess.run(login_cmd, capture_output=True, text=True)
        login_data = json.loads(result.stdout)
        assert "user" in login_data, f"Login failed: {result.stdout}"
        self.user = login_data["user"]
        print(f"✓ Logged in as: {self.user['username']}")
    
    def _curl_get(self, endpoint):
        """Helper to make authenticated GET request using curl"""
        cmd = [
            "curl", "-s", "-b", "/tmp/test_cookies.txt",
            f"{BASE_URL}{endpoint}"
        ]
        result = subprocess.run(cmd, capture_output=True, text=True)
        return json.loads(result.stdout)
    
    def _curl_post(self, endpoint, data):
        """Helper to make authenticated POST request using curl"""
        cmd = [
            "curl", "-s", "-b", "/tmp/test_cookies.txt",
            "-X", "POST", f"{BASE_URL}{endpoint}",
            "-H", "Content-Type: application/json",
            "-d", json.dumps(data)
        ]
        result = subprocess.run(cmd, capture_output=True, text=True)
        return json.loads(result.stdout)
    
    def test_cloudinary_signature_with_auth(self):
        """Test Cloudinary signature API returns valid signature with auth"""
        data = self._curl_get("/api/cloudinary/signature?folder=questions")
        
        assert "signature" in data, f"Missing signature: {data}"
        assert "timestamp" in data
        assert "cloud_name" in data
        assert "api_key" in data
        assert "folder" in data
        assert data["folder"] == "weboask/questions"
        print(f"✓ Cloudinary signature generated: {data['signature'][:20]}...")
    
    def test_cloudinary_signature_different_folders(self):
        """Test Cloudinary signature works for different allowed folders"""
        allowed_folders = ["uploads", "questions", "answers", "avatars"]
        
        for folder in allowed_folders:
            data = self._curl_get(f"/api/cloudinary/signature?folder={folder}")
            assert "signature" in data, f"Failed for folder: {folder}"
            assert data["folder"] == f"weboask/{folder}"
        
        print(f"✓ All allowed folders work: {allowed_folders}")
    
    def test_notifications_api_returns_notifications(self):
        """Test GET /api/notifications returns notifications list"""
        data = self._curl_get("/api/notifications?limit=20")
        
        assert "notifications" in data, f"Missing notifications: {data}"
        # unreadCount or unread_count
        assert "unreadCount" in data or "unread_count" in data
        print(f"✓ Notifications API returned {len(data['notifications'])} notifications")
    
    def test_create_question_with_topic(self):
        """Test creating a question with topic selection"""
        # First get a topic
        topics_data = self._curl_get("/api/topics")
        topics = topics_data["topics"]
        topic = topics[0]
        
        # Create question with topic
        question_data = {
            "title": "TEST_P3: Testing question creation with topic selection via API",
            "content": "<p>This is a test question to verify P3 features are working correctly with topic selection via the API.</p>",
            "topic_id": topic["topic_id"],
            "tags": ["test", "p3", "api"]
        }
        
        result = self._curl_post("/api/questions", question_data)
        
        assert "question" in result, f"Failed to create question: {result}"
        assert result["question"]["topic_id"] == topic["topic_id"]
        print(f"✓ Question created with topic: {topic['name']}")
        print(f"  Question ID: {result['question']['question_id']}")


class TestTopicsPage:
    """Test Topics page functionality"""
    
    def test_topics_page_loads(self):
        """Test topics page returns HTML"""
        response = requests.get(f"{BASE_URL}/topics")
        assert response.status_code == 200
        assert "Browse Topics" in response.text or "topics" in response.text.lower()
        print("✓ Topics page loads successfully")
    
    def test_ask_page_loads(self):
        """Test ask question page returns HTML"""
        response = requests.get(f"{BASE_URL}/ask")
        assert response.status_code == 200
        # Page should redirect to login or show ask form
        assert "Ask" in response.text or "login" in response.text.lower()
        print("✓ Ask page loads successfully")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
