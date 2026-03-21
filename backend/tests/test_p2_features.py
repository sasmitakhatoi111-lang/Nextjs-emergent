"""
P2 Features Backend API Tests
Tests for Admin Dashboard, Achievements, and related APIs
"""
import pytest
import requests
import os

BASE_URL = "http://localhost:3000"

# Test credentials
ADMIN_EMAIL = "admin@weboask.com"
ADMIN_PASSWORD = "Santosh@7751"


class TestAuthentication:
    """Authentication tests"""
    
    def test_admin_login(self):
        """Test admin login returns token and user data"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert "user" in data
        assert data["user"]["is_admin"] == True
        assert data["user"]["email"] == ADMIN_EMAIL
        print(f"✓ Admin login successful - user_id: {data['user']['user_id']}")
        return data["token"]


class TestAdminAPIs:
    """Admin Dashboard API tests"""
    
    @pytest.fixture
    def admin_session(self):
        """Get authenticated admin session"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        token = response.json()["token"]
        session = requests.Session()
        session.cookies.set("session_token", token)
        return session
    
    def test_admin_stats_requires_auth(self):
        """Test admin stats API requires authentication"""
        response = requests.get(f"{BASE_URL}/api/admin/stats")
        assert response.status_code == 403
        data = response.json()
        assert "error" in data
        print("✓ Admin stats correctly requires authentication")
    
    def test_admin_users_requires_auth(self):
        """Test admin users API requires authentication"""
        response = requests.get(f"{BASE_URL}/api/admin/users")
        assert response.status_code == 403
        print("✓ Admin users correctly requires authentication")
    
    def test_admin_topics_requires_auth(self):
        """Test admin topics API requires authentication"""
        response = requests.get(f"{BASE_URL}/api/admin/topics")
        assert response.status_code == 403
        print("✓ Admin topics correctly requires authentication")


class TestAchievementsAPI:
    """Achievements API tests"""
    
    def test_achievements_requires_auth(self):
        """Test achievements API requires authentication"""
        response = requests.get(f"{BASE_URL}/api/achievements")
        assert response.status_code == 401
        data = response.json()
        assert "error" in data
        print("✓ Achievements correctly requires authentication")


class TestQuestionsAPI:
    """Questions API tests"""
    
    def test_get_questions(self):
        """Test getting questions list"""
        response = requests.get(f"{BASE_URL}/api/questions")
        assert response.status_code == 200
        data = response.json()
        assert "questions" in data
        print(f"✓ Questions API working - found {len(data['questions'])} questions")
    
    def test_get_topics(self):
        """Test getting topics list"""
        response = requests.get(f"{BASE_URL}/api/topics")
        assert response.status_code == 200
        data = response.json()
        assert "topics" in data
        print(f"✓ Topics API working - found {len(data['topics'])} topics")


class TestPublicPages:
    """Test public page accessibility"""
    
    def test_homepage_loads(self):
        """Test homepage loads"""
        response = requests.get(f"{BASE_URL}/")
        assert response.status_code == 200
        assert "WeboAsk" in response.text
        print("✓ Homepage loads correctly")
    
    def test_login_page_loads(self):
        """Test login page loads"""
        response = requests.get(f"{BASE_URL}/login")
        assert response.status_code == 200
        print("✓ Login page loads correctly")
    
    def test_ask_page_loads(self):
        """Test ask question page loads"""
        response = requests.get(f"{BASE_URL}/ask")
        assert response.status_code == 200
        print("✓ Ask question page loads correctly")
    
    def test_achievements_page_loads(self):
        """Test achievements page loads"""
        response = requests.get(f"{BASE_URL}/achievements")
        assert response.status_code == 200
        print("✓ Achievements page loads correctly")
    
    def test_admin_page_loads(self):
        """Test admin page loads (will redirect if not logged in)"""
        response = requests.get(f"{BASE_URL}/admin")
        assert response.status_code == 200
        print("✓ Admin page loads correctly")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
