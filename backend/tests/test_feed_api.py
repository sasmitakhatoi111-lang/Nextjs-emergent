"""
Feed API Tests - Testing breadcrumb navigation and homepage feed expansion
Tests for /api/feed endpoint with different feed types (explore, community, for-you, following)
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'http://localhost:3000')

class TestFeedAPIExplore:
    """Test /api/feed?type=explore - Discovery feed with recent content"""
    
    def test_explore_feed_returns_200(self):
        """Explore feed should return 200 status"""
        response = requests.get(f"{BASE_URL}/api/feed?type=explore")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ Explore feed returns 200")
    
    def test_explore_feed_returns_items(self):
        """Explore feed should return items array"""
        response = requests.get(f"{BASE_URL}/api/feed?type=explore")
        data = response.json()
        
        assert "items" in data, "Response should contain 'items' key"
        assert isinstance(data["items"], list), "Items should be a list"
        print(f"✓ Explore feed returns {len(data['items'])} items")
    
    def test_explore_feed_item_structure(self):
        """Each feed item should have required fields"""
        response = requests.get(f"{BASE_URL}/api/feed?type=explore")
        data = response.json()
        
        if len(data["items"]) > 0:
            item = data["items"][0]
            required_fields = ["question_id", "title", "slug", "content", "content_type", "id"]
            for field in required_fields:
                assert field in item, f"Item should have '{field}' field"
            print("✓ Feed item has all required fields")
        else:
            pytest.skip("No items in explore feed to test structure")
    
    def test_explore_feed_has_author_info(self):
        """Feed items should include author information"""
        response = requests.get(f"{BASE_URL}/api/feed?type=explore")
        data = response.json()
        
        if len(data["items"]) > 0:
            item = data["items"][0]
            assert "author" in item, "Item should have 'author' field"
            if item["author"]:
                assert "username" in item["author"], "Author should have 'username'"
            print("✓ Feed item has author information")
        else:
            pytest.skip("No items in explore feed to test author")
    
    def test_explore_feed_has_pagination_info(self):
        """Feed response should include pagination info"""
        response = requests.get(f"{BASE_URL}/api/feed?type=explore")
        data = response.json()
        
        assert "has_more" in data, "Response should have 'has_more' field"
        assert "page" in data, "Response should have 'page' field"
        assert isinstance(data["has_more"], bool), "has_more should be boolean"
        assert isinstance(data["page"], int), "page should be integer"
        print(f"✓ Pagination info: page={data['page']}, has_more={data['has_more']}")


class TestFeedAPICommunity:
    """Test /api/feed?type=community - Trending content based on engagement"""
    
    def test_community_feed_returns_200(self):
        """Community/Trending feed should return 200 status"""
        response = requests.get(f"{BASE_URL}/api/feed?type=community")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ Community feed returns 200")
    
    def test_community_feed_returns_items(self):
        """Community feed should return items array"""
        response = requests.get(f"{BASE_URL}/api/feed?type=community")
        data = response.json()
        
        assert "items" in data, "Response should contain 'items' key"
        assert isinstance(data["items"], list), "Items should be a list"
        print(f"✓ Community feed returns {len(data['items'])} items")
    
    def test_community_feed_has_engagement_score(self):
        """Community feed items should have engagement_score for trending"""
        response = requests.get(f"{BASE_URL}/api/feed?type=community")
        data = response.json()
        
        if len(data["items"]) > 0:
            item = data["items"][0]
            # engagement_score is added by the trending algorithm
            assert "engagement_score" in item, "Trending items should have 'engagement_score'"
            print(f"✓ First item engagement_score: {item['engagement_score']}")
        else:
            pytest.skip("No items in community feed")


class TestFeedAPIForYou:
    """Test /api/feed?type=for-you - Personalized feed"""
    
    def test_for_you_feed_returns_200(self):
        """For You feed should return 200 status"""
        response = requests.get(f"{BASE_URL}/api/feed?type=for-you")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ For You feed returns 200")
    
    def test_for_you_feed_unauthenticated_message(self):
        """For You feed should show message for unauthenticated users"""
        response = requests.get(f"{BASE_URL}/api/feed?type=for-you")
        data = response.json()
        
        # Without auth, should show sign-in message
        if "message" in data:
            assert "Sign in" in data["message"] or "personalize" in data["message"].lower()
            print(f"✓ For You feed message: {data['message']}")
        else:
            # If no message, should still return items (fallback to trending)
            assert "items" in data
            print("✓ For You feed returns items (fallback to trending)")


class TestFeedAPIFollowing:
    """Test /api/feed?type=following - Content from followed topics"""
    
    def test_following_feed_returns_200(self):
        """Following feed should return 200 status"""
        response = requests.get(f"{BASE_URL}/api/feed?type=following")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ Following feed returns 200")
    
    def test_following_feed_unauthenticated_message(self):
        """Following feed should show login message for unauthenticated users"""
        response = requests.get(f"{BASE_URL}/api/feed?type=following")
        data = response.json()
        
        # Without auth, should show login message
        if "message" in data:
            assert "login" in data["message"].lower() or "follow" in data["message"].lower()
            print(f"✓ Following feed message: {data['message']}")
        
        # Items should be empty for unauthenticated users
        assert "items" in data
        assert len(data["items"]) == 0, "Following feed should be empty without auth"
        print("✓ Following feed is empty for unauthenticated users")


class TestFeedAPIPagination:
    """Test feed pagination functionality"""
    
    def test_pagination_page_parameter(self):
        """Feed should respect page parameter"""
        response = requests.get(f"{BASE_URL}/api/feed?type=explore&page=1")
        data = response.json()
        
        assert data["page"] == 1, "Page should be 1"
        print("✓ Page parameter works correctly")
    
    def test_pagination_limit_parameter(self):
        """Feed should respect limit parameter"""
        response = requests.get(f"{BASE_URL}/api/feed?type=explore&limit=2")
        data = response.json()
        
        # Should return at most 2 items
        assert len(data["items"]) <= 2, f"Expected max 2 items, got {len(data['items'])}"
        print(f"✓ Limit parameter works: returned {len(data['items'])} items")


class TestBreadcrumbSchema:
    """Test BreadcrumbList JSON-LD schema on pages"""
    
    def test_question_page_has_breadcrumb_schema(self):
        """Question page should have BreadcrumbList JSON-LD"""
        # Get a question slug from the feed
        feed_response = requests.get(f"{BASE_URL}/api/feed?type=explore")
        feed_data = feed_response.json()
        
        if len(feed_data["items"]) > 0:
            slug = feed_data["items"][0]["slug"]
            page_response = requests.get(f"{BASE_URL}/q/{slug}")
            
            assert page_response.status_code == 200, f"Question page returned {page_response.status_code}"
            assert '"@type":"BreadcrumbList"' in page_response.text, "BreadcrumbList schema not found"
            print(f"✓ Question page /q/{slug} has BreadcrumbList schema")
        else:
            pytest.skip("No questions available to test")
    
    def test_topic_page_has_breadcrumb_schema(self):
        """Topic page should have BreadcrumbList JSON-LD"""
        page_response = requests.get(f"{BASE_URL}/t/technology")
        
        assert page_response.status_code == 200, f"Topic page returned {page_response.status_code}"
        assert '"@type":"BreadcrumbList"' in page_response.text, "BreadcrumbList schema not found"
        print("✓ Topic page /t/technology has BreadcrumbList schema")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
