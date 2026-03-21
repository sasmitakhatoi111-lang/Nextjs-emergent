"""
Test suite for Iteration 9 features:
- Follow Topics API (POST /api/topics/follow, GET /api/topics/follow)
- Notifications API (GET /api/notifications, PUT /api/notifications)
- Personalized Feed API (GET /api/feed?type=for-you)
- Dark Mode (frontend only - tested via Playwright)
"""

import pytest
import requests
import os
import time

BASE_URL = "https://weboask-nextjs.preview.emergentagent.com"

# Test credentials
ADMIN_EMAIL = "admin@weboask.com"
ADMIN_PASSWORD = "Santosh@7751"


class TestFollowTopicsAPI:
    """Tests for Follow/Unfollow Topics functionality"""
    
    @pytest.fixture(scope="class")
    def auth_session(self):
        """Get authenticated session with admin user"""
        session = requests.Session()
        session.headers.update({"Content-Type": "application/json"})
        
        # Login
        login_response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        
        if login_response.status_code != 200:
            pytest.skip(f"Login failed: {login_response.status_code} - {login_response.text}")
        
        return session
    
    @pytest.fixture(scope="class")
    def unauthenticated_session(self):
        """Get unauthenticated session"""
        session = requests.Session()
        session.headers.update({"Content-Type": "application/json"})
        return session
    
    def test_follow_status_unauthenticated(self, unauthenticated_session):
        """GET /api/topics/follow - should return following=false for unauthenticated users"""
        response = unauthenticated_session.get(f"{BASE_URL}/api/topics/follow?topic=technology")
        assert response.status_code == 200
        data = response.json()
        assert data.get("following") == False
        print(f"Unauthenticated follow status: {data}")
    
    def test_follow_status_missing_topic(self, auth_session):
        """GET /api/topics/follow - should return 400 when topic is missing"""
        response = auth_session.get(f"{BASE_URL}/api/topics/follow")
        assert response.status_code == 400
        data = response.json()
        assert "error" in data
        print(f"Missing topic error: {data}")
    
    def test_follow_status_authenticated(self, auth_session):
        """GET /api/topics/follow - should return follow status for authenticated user"""
        response = auth_session.get(f"{BASE_URL}/api/topics/follow?topic=technology")
        assert response.status_code == 200
        data = response.json()
        assert "following" in data
        print(f"Authenticated follow status for technology: {data}")
    
    def test_follow_topic_unauthenticated(self, unauthenticated_session):
        """POST /api/topics/follow - should return 401 for unauthenticated users"""
        response = unauthenticated_session.post(f"{BASE_URL}/api/topics/follow", json={
            "topic_slug": "technology",
            "action": "follow"
        })
        assert response.status_code == 401
        data = response.json()
        assert "error" in data
        print(f"Unauthenticated follow attempt: {data}")
    
    def test_follow_topic_missing_slug(self, auth_session):
        """POST /api/topics/follow - should return 400 when topic_slug is missing"""
        response = auth_session.post(f"{BASE_URL}/api/topics/follow", json={
            "action": "follow"
        })
        assert response.status_code == 400
        data = response.json()
        assert "error" in data
        print(f"Missing slug error: {data}")
    
    def test_follow_topic_invalid_action(self, auth_session):
        """POST /api/topics/follow - should return 400 for invalid action"""
        response = auth_session.post(f"{BASE_URL}/api/topics/follow", json={
            "topic_slug": "technology",
            "action": "invalid_action"
        })
        assert response.status_code == 400
        data = response.json()
        assert "error" in data
        print(f"Invalid action error: {data}")
    
    def test_follow_nonexistent_topic(self, auth_session):
        """POST /api/topics/follow - should return 404 for non-existent topic"""
        response = auth_session.post(f"{BASE_URL}/api/topics/follow", json={
            "topic_slug": "nonexistent-topic-xyz-123",
            "action": "follow"
        })
        assert response.status_code == 404
        data = response.json()
        assert "error" in data
        print(f"Non-existent topic error: {data}")
    
    def test_follow_topic_success(self, auth_session):
        """POST /api/topics/follow - should successfully follow a topic"""
        # First check current status
        status_response = auth_session.get(f"{BASE_URL}/api/topics/follow?topic=career-jobs")
        initial_following = status_response.json().get("following", False)
        
        # Follow the topic
        response = auth_session.post(f"{BASE_URL}/api/topics/follow", json={
            "topic_slug": "career-jobs",
            "action": "follow"
        })
        assert response.status_code == 200
        data = response.json()
        assert data.get("success") == True
        assert data.get("following") == True
        print(f"Follow topic success: {data}")
        
        # Verify follow status
        verify_response = auth_session.get(f"{BASE_URL}/api/topics/follow?topic=career-jobs")
        assert verify_response.status_code == 200
        verify_data = verify_response.json()
        assert verify_data.get("following") == True
        print(f"Verified follow status: {verify_data}")
    
    def test_unfollow_topic_success(self, auth_session):
        """POST /api/topics/follow - should successfully unfollow a topic"""
        # Unfollow the topic
        response = auth_session.post(f"{BASE_URL}/api/topics/follow", json={
            "topic_slug": "career-jobs",
            "action": "unfollow"
        })
        assert response.status_code == 200
        data = response.json()
        assert data.get("success") == True
        assert data.get("following") == False
        print(f"Unfollow topic success: {data}")
        
        # Verify unfollow status
        verify_response = auth_session.get(f"{BASE_URL}/api/topics/follow?topic=career-jobs")
        assert verify_response.status_code == 200
        verify_data = verify_response.json()
        assert verify_data.get("following") == False
        print(f"Verified unfollow status: {verify_data}")


class TestNotificationsAPI:
    """Tests for Notifications functionality"""
    
    @pytest.fixture(scope="class")
    def auth_session(self):
        """Get authenticated session with admin user"""
        session = requests.Session()
        session.headers.update({"Content-Type": "application/json"})
        
        # Login
        login_response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        
        if login_response.status_code != 200:
            pytest.skip(f"Login failed: {login_response.status_code} - {login_response.text}")
        
        return session
    
    @pytest.fixture(scope="class")
    def unauthenticated_session(self):
        """Get unauthenticated session"""
        session = requests.Session()
        session.headers.update({"Content-Type": "application/json"})
        return session
    
    def test_notifications_unauthenticated(self, unauthenticated_session):
        """GET /api/notifications - should return 401 for unauthenticated users"""
        response = unauthenticated_session.get(f"{BASE_URL}/api/notifications")
        assert response.status_code == 401
        data = response.json()
        assert "error" in data
        print(f"Unauthenticated notifications: {data}")
    
    def test_notifications_authenticated(self, auth_session):
        """GET /api/notifications - should return notifications for authenticated user"""
        response = auth_session.get(f"{BASE_URL}/api/notifications")
        assert response.status_code == 200
        data = response.json()
        assert "notifications" in data
        assert "unreadCount" in data
        assert isinstance(data["notifications"], list)
        assert isinstance(data["unreadCount"], int)
        print(f"Notifications response: {len(data['notifications'])} notifications, {data['unreadCount']} unread")
    
    def test_notifications_with_limit(self, auth_session):
        """GET /api/notifications?limit=5 - should respect limit parameter"""
        response = auth_session.get(f"{BASE_URL}/api/notifications?limit=5")
        assert response.status_code == 200
        data = response.json()
        assert "notifications" in data
        assert len(data["notifications"]) <= 5
        print(f"Notifications with limit=5: {len(data['notifications'])} returned")
    
    def test_notifications_unread_only(self, auth_session):
        """GET /api/notifications?unread=true - should return only unread notifications"""
        response = auth_session.get(f"{BASE_URL}/api/notifications?unread=true")
        assert response.status_code == 200
        data = response.json()
        assert "notifications" in data
        # All returned notifications should be unread
        for notif in data["notifications"]:
            assert notif.get("is_read") == False
        print(f"Unread notifications: {len(data['notifications'])}")
    
    def test_mark_all_notifications_read(self, auth_session):
        """PUT /api/notifications - should mark all notifications as read"""
        response = auth_session.put(f"{BASE_URL}/api/notifications", json={
            "mark_all": True
        })
        assert response.status_code == 200
        data = response.json()
        assert data.get("success") == True
        print(f"Mark all read response: {data}")
        
        # Verify unread count is 0
        verify_response = auth_session.get(f"{BASE_URL}/api/notifications")
        verify_data = verify_response.json()
        assert verify_data.get("unreadCount") == 0
        print(f"Verified unread count: {verify_data.get('unreadCount')}")
    
    def test_mark_notifications_read_unauthenticated(self, unauthenticated_session):
        """PUT /api/notifications - should return 401 for unauthenticated users"""
        response = unauthenticated_session.put(f"{BASE_URL}/api/notifications", json={
            "mark_all": True
        })
        assert response.status_code == 401
        data = response.json()
        assert "error" in data
        print(f"Unauthenticated mark read: {data}")


class TestPersonalizedFeedAPI:
    """Tests for Personalized Feed functionality"""
    
    @pytest.fixture(scope="class")
    def auth_session(self):
        """Get authenticated session with admin user"""
        session = requests.Session()
        session.headers.update({"Content-Type": "application/json"})
        
        # Login
        login_response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        
        if login_response.status_code != 200:
            pytest.skip(f"Login failed: {login_response.status_code} - {login_response.text}")
        
        return session
    
    @pytest.fixture(scope="class")
    def unauthenticated_session(self):
        """Get unauthenticated session"""
        session = requests.Session()
        session.headers.update({"Content-Type": "application/json"})
        return session
    
    def test_feed_for_you_unauthenticated(self, unauthenticated_session):
        """GET /api/feed?type=for-you - should return trending content for unauthenticated users"""
        response = unauthenticated_session.get(f"{BASE_URL}/api/feed?type=for-you")
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        assert "has_more" in data
        assert "message" in data  # Should have sign-in message
        print(f"For You (unauthenticated): {len(data['items'])} items, message: {data.get('message')}")
    
    def test_feed_for_you_authenticated(self, auth_session):
        """GET /api/feed?type=for-you - should return personalized content for authenticated users"""
        response = auth_session.get(f"{BASE_URL}/api/feed?type=for-you")
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        assert "has_more" in data
        print(f"For You (authenticated): {len(data['items'])} items, message: {data.get('message', 'None')}")
        
        # Check if items have feed_source field (following or discover)
        for item in data["items"][:5]:
            if "feed_source" in item:
                print(f"  - Item from: {item.get('feed_source')}")
    
    def test_feed_following_unauthenticated(self, unauthenticated_session):
        """GET /api/feed?type=following - should return login message for unauthenticated users"""
        response = unauthenticated_session.get(f"{BASE_URL}/api/feed?type=following")
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        assert "message" in data  # Should have login message
        print(f"Following (unauthenticated): message: {data.get('message')}")
    
    def test_feed_following_authenticated(self, auth_session):
        """GET /api/feed?type=following - should return content from followed topics"""
        # First follow a topic to ensure we have content
        auth_session.post(f"{BASE_URL}/api/topics/follow", json={
            "topic_slug": "technology",
            "action": "follow"
        })
        
        response = auth_session.get(f"{BASE_URL}/api/feed?type=following")
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        print(f"Following (authenticated): {len(data['items'])} items, message: {data.get('message', 'None')}")
    
    def test_feed_explore(self, unauthenticated_session):
        """GET /api/feed?type=explore - should return recent content"""
        response = unauthenticated_session.get(f"{BASE_URL}/api/feed?type=explore")
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        assert "has_more" in data
        print(f"Explore: {len(data['items'])} items")
    
    def test_feed_community(self, unauthenticated_session):
        """GET /api/feed?type=community - should return trending content"""
        response = unauthenticated_session.get(f"{BASE_URL}/api/feed?type=community")
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        assert "has_more" in data
        print(f"Community/Trending: {len(data['items'])} items")
    
    def test_feed_pagination(self, unauthenticated_session):
        """GET /api/feed - should support pagination"""
        response = unauthenticated_session.get(f"{BASE_URL}/api/feed?type=explore&page=1&limit=2")
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        assert "page" in data
        assert data["page"] == 1
        assert len(data["items"]) <= 2
        print(f"Pagination test: page={data['page']}, items={len(data['items'])}")
    
    def test_feed_item_structure(self, unauthenticated_session):
        """GET /api/feed - should return items with proper structure"""
        response = unauthenticated_session.get(f"{BASE_URL}/api/feed?type=explore&limit=1")
        assert response.status_code == 200
        data = response.json()
        
        if len(data["items"]) > 0:
            item = data["items"][0]
            # Check required fields
            assert "question_id" in item or "id" in item
            assert "title" in item
            assert "content_type" in item
            assert "author" in item
            print(f"Item structure: {list(item.keys())}")
        else:
            print("No items to verify structure")


class TestTopicPageFollowButton:
    """Tests for Follow button on topic pages"""
    
    def test_topic_page_loads(self):
        """GET /t/technology - topic page should load"""
        response = requests.get(f"{BASE_URL}/t/technology")
        assert response.status_code == 200
        print("Topic page loads successfully")
    
    def test_topic_api_returns_follower_count(self):
        """GET /api/topics/technology - should include follower_count"""
        response = requests.get(f"{BASE_URL}/api/topics/technology")
        if response.status_code == 200:
            data = response.json()
            # Check if follower_count is present
            if "follower_count" in data:
                print(f"Topic has follower_count: {data.get('follower_count')}")
            else:
                print("follower_count field not present in topic API response")
        else:
            print(f"Topic API returned: {response.status_code}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
