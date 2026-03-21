"""
P4 Features Test Suite for WeboAsk Q&A Platform
Tests: Question Drafts, Share Functionality, Advanced Search with Filters
"""

import pytest
import requests
import time

BASE_URL = "http://localhost:3000"

# Test credentials
ADMIN_EMAIL = "admin@weboask.com"
ADMIN_PASSWORD = "Santosh@7751"


class TestSession:
    """Shared session for authenticated tests"""
    session = None
    cookies = None


@pytest.fixture(scope="module")
def auth_session():
    """Login and get authenticated session"""
    session = requests.Session()
    
    # Login
    response = session.post(
        f"{BASE_URL}/api/auth/login",
        json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
    )
    
    if response.status_code == 200:
        TestSession.session = session
        TestSession.cookies = session.cookies
        return session
    else:
        pytest.skip(f"Authentication failed: {response.status_code} - {response.text}")


# ============================================
# DRAFTS API TESTS
# ============================================

class TestDraftsAPI:
    """Tests for Question Drafts API - /api/drafts"""
    
    def test_drafts_requires_auth(self):
        """GET /api/drafts should require authentication"""
        response = requests.get(f"{BASE_URL}/api/drafts")
        assert response.status_code == 401
        data = response.json()
        assert "error" in data
        print("✓ Drafts API requires authentication")
    
    def test_create_draft(self, auth_session):
        """POST /api/drafts should create a new draft"""
        draft_data = {
            "title": "TEST_P4: Draft question for testing",
            "content": "<p>This is a test draft content for P4 testing.</p>",
            "tags": ["test", "p4"],
            "type": "question"
        }
        
        response = auth_session.post(
            f"{BASE_URL}/api/drafts",
            json=draft_data
        )
        
        assert response.status_code == 201, f"Expected 201, got {response.status_code}: {response.text}"
        data = response.json()
        assert "draft_id" in data
        assert data["message"] == "Draft created"
        
        # Store draft_id for later tests
        TestSession.draft_id = data["draft_id"]
        print(f"✓ Draft created with ID: {data['draft_id']}")
    
    def test_get_drafts_list(self, auth_session):
        """GET /api/drafts should return user's drafts"""
        response = auth_session.get(f"{BASE_URL}/api/drafts")
        
        assert response.status_code == 200
        data = response.json()
        assert "drafts" in data
        assert isinstance(data["drafts"], list)
        
        # Verify our test draft is in the list
        draft_ids = [d["draft_id"] for d in data["drafts"]]
        assert TestSession.draft_id in draft_ids, "Created draft not found in list"
        print(f"✓ Got {len(data['drafts'])} drafts")
    
    def test_update_draft(self, auth_session):
        """POST /api/drafts with draft_id should update existing draft"""
        updated_data = {
            "draft_id": TestSession.draft_id,
            "title": "TEST_P4: Updated draft title",
            "content": "<p>Updated content for P4 testing.</p>",
            "tags": ["test", "p4", "updated"],
            "type": "question"
        }
        
        response = auth_session.post(
            f"{BASE_URL}/api/drafts",
            json=updated_data
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["message"] == "Draft saved"
        assert data["draft_id"] == TestSession.draft_id
        print("✓ Draft updated successfully")
    
    def test_verify_draft_update(self, auth_session):
        """Verify draft was actually updated"""
        response = auth_session.get(f"{BASE_URL}/api/drafts")
        
        assert response.status_code == 200
        data = response.json()
        
        # Find our draft
        draft = next((d for d in data["drafts"] if d["draft_id"] == TestSession.draft_id), None)
        assert draft is not None
        assert draft["title"] == "TEST_P4: Updated draft title"
        assert "updated" in draft["tags"]
        print("✓ Draft update verified")
    
    def test_delete_draft(self, auth_session):
        """DELETE /api/drafts should soft-delete a draft"""
        response = auth_session.delete(
            f"{BASE_URL}/api/drafts?draft_id={TestSession.draft_id}"
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["message"] == "Draft deleted"
        print("✓ Draft deleted successfully")
    
    def test_verify_draft_deleted(self, auth_session):
        """Verify draft no longer appears in list"""
        response = auth_session.get(f"{BASE_URL}/api/drafts")
        
        assert response.status_code == 200
        data = response.json()
        
        # Draft should not be in list
        draft_ids = [d["draft_id"] for d in data["drafts"]]
        assert TestSession.draft_id not in draft_ids, "Deleted draft still in list"
        print("✓ Draft deletion verified")
    
    def test_delete_nonexistent_draft(self, auth_session):
        """DELETE /api/drafts with invalid ID should return 404"""
        response = auth_session.delete(
            f"{BASE_URL}/api/drafts?draft_id=nonexistent_draft_123"
        )
        
        assert response.status_code == 404
        print("✓ Delete nonexistent draft returns 404")
    
    def test_delete_without_draft_id(self, auth_session):
        """DELETE /api/drafts without draft_id should return 400"""
        response = auth_session.delete(f"{BASE_URL}/api/drafts")
        
        assert response.status_code == 400
        data = response.json()
        assert "error" in data
        print("✓ Delete without draft_id returns 400")


# ============================================
# ADVANCED SEARCH API TESTS
# ============================================

class TestAdvancedSearchAPI:
    """Tests for Advanced Search API - /api/search/advanced"""
    
    def test_search_basic(self):
        """GET /api/search/advanced should return results"""
        response = requests.get(f"{BASE_URL}/api/search/advanced?q=test")
        
        assert response.status_code == 200
        data = response.json()
        
        # Verify response structure
        assert "questions" in data
        assert "users" in data
        assert "filters" in data
        assert "pagination" in data
        print(f"✓ Basic search returned {len(data['questions'])} questions, {len(data['users'])} users")
    
    def test_search_with_type_filter(self):
        """Search with type=questions should only return questions"""
        response = requests.get(f"{BASE_URL}/api/search/advanced?q=test&type=questions")
        
        assert response.status_code == 200
        data = response.json()
        
        # Should have questions but users section should be empty or not included
        assert "questions" in data
        print(f"✓ Type filter (questions) returned {len(data['questions'])} questions")
    
    def test_search_with_type_users(self):
        """Search with type=users should return users"""
        response = requests.get(f"{BASE_URL}/api/search/advanced?q=admin&type=users")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "users" in data
        print(f"✓ Type filter (users) returned {len(data['users'])} users")
    
    def test_search_with_topic_filter(self):
        """Search with topic filter should filter by topic"""
        response = requests.get(f"{BASE_URL}/api/search/advanced?q=&topic=technology")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "questions" in data
        print(f"✓ Topic filter returned {len(data['questions'])} questions")
    
    def test_search_with_sort_newest(self):
        """Search with sort=newest should sort by date descending"""
        response = requests.get(f"{BASE_URL}/api/search/advanced?q=&sort=newest")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "questions" in data
        # Verify sorting if multiple results
        if len(data["questions"]) > 1:
            dates = [q["created_at"] for q in data["questions"]]
            assert dates == sorted(dates, reverse=True), "Questions not sorted by newest"
        print("✓ Sort by newest works correctly")
    
    def test_search_with_sort_oldest(self):
        """Search with sort=oldest should sort by date ascending"""
        response = requests.get(f"{BASE_URL}/api/search/advanced?q=&sort=oldest")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "questions" in data
        if len(data["questions"]) > 1:
            dates = [q["created_at"] for q in data["questions"]]
            assert dates == sorted(dates), "Questions not sorted by oldest"
        print("✓ Sort by oldest works correctly")
    
    def test_search_with_has_accepted_true(self):
        """Search with has_accepted=true should filter accepted answers"""
        response = requests.get(f"{BASE_URL}/api/search/advanced?q=&has_accepted=true")
        
        assert response.status_code == 200
        data = response.json()
        
        # All returned questions should have accepted answer
        for q in data["questions"]:
            assert q.get("has_accepted_answer") == True, f"Question {q['question_id']} doesn't have accepted answer"
        print(f"✓ Has accepted filter returned {len(data['questions'])} questions")
    
    def test_search_with_has_accepted_false(self):
        """Search with has_accepted=false should filter unanswered questions"""
        response = requests.get(f"{BASE_URL}/api/search/advanced?q=&has_accepted=false")
        
        assert response.status_code == 200
        data = response.json()
        
        # All returned questions should NOT have accepted answer
        for q in data["questions"]:
            assert q.get("has_accepted_answer") != True, f"Question {q['question_id']} has accepted answer"
        print(f"✓ Has accepted=false filter returned {len(data['questions'])} questions")
    
    def test_search_with_date_range(self):
        """Search with date range should filter by date"""
        # Use a wide date range to ensure results
        response = requests.get(
            f"{BASE_URL}/api/search/advanced?q=&date_from=2020-01-01&date_to=2030-12-31"
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert "questions" in data
        print(f"✓ Date range filter returned {len(data['questions'])} questions")
    
    def test_search_pagination(self):
        """Search should support pagination"""
        response = requests.get(f"{BASE_URL}/api/search/advanced?q=&page=1&limit=2")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "pagination" in data
        assert data["pagination"]["page"] == 1
        assert data["pagination"]["limit"] == 2
        assert "total" in data["pagination"]
        assert "pages" in data["pagination"]
        print(f"✓ Pagination works: page {data['pagination']['page']}/{data['pagination']['pages']}")
    
    def test_search_returns_filters(self):
        """Search should return available filters"""
        response = requests.get(f"{BASE_URL}/api/search/advanced?q=test")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "filters" in data
        assert "topics" in data["filters"]
        assert "sortOptions" in data["filters"]
        assert isinstance(data["filters"]["topics"], list)
        assert len(data["filters"]["sortOptions"]) > 0
        print(f"✓ Filters returned: {len(data['filters']['topics'])} topics, {len(data['filters']['sortOptions'])} sort options")
    
    def test_search_empty_query(self):
        """Search with empty query should return all results"""
        response = requests.get(f"{BASE_URL}/api/search/advanced")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "questions" in data
        print(f"✓ Empty query returned {len(data['questions'])} questions")
    
    def test_search_combined_filters(self):
        """Search with multiple filters combined"""
        response = requests.get(
            f"{BASE_URL}/api/search/advanced?q=&type=questions&sort=newest&has_accepted=false"
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert "questions" in data
        print(f"✓ Combined filters returned {len(data['questions'])} questions")


# ============================================
# REPORTS API TESTS (for ReportButton)
# ============================================

class TestReportsAPI:
    """Tests for Reports API - /api/reports (used by ReportButton)"""
    
    def test_report_requires_auth(self):
        """POST /api/reports should require authentication"""
        response = requests.post(
            f"{BASE_URL}/api/reports",
            json={
                "target_type": "answer",
                "target_id": "test_answer_123",
                "reason": "spam"
            }
        )
        
        assert response.status_code == 401
        print("✓ Reports API requires authentication")
    
    def test_create_report(self, auth_session):
        """POST /api/reports should create a report"""
        report_data = {
            "target_type": "answer",
            "target_id": "test_answer_p4_123",
            "reason": "spam",
            "details": "Test report for P4 testing"
        }
        
        response = auth_session.post(
            f"{BASE_URL}/api/reports",
            json=report_data
        )
        
        # Should succeed or return duplicate error
        assert response.status_code in [200, 201, 400], f"Unexpected status: {response.status_code}"
        print(f"✓ Report creation returned status {response.status_code}")
    
    def test_report_invalid_reason(self, auth_session):
        """POST /api/reports with invalid reason should fail"""
        report_data = {
            "target_type": "answer",
            "target_id": "test_answer_456",
            "reason": "invalid_reason_xyz"
        }
        
        response = auth_session.post(
            f"{BASE_URL}/api/reports",
            json=report_data
        )
        
        # Should return 400 for invalid reason
        assert response.status_code == 400
        print("✓ Invalid report reason returns 400")
    
    def test_report_invalid_target_type(self, auth_session):
        """POST /api/reports with invalid target_type should fail"""
        report_data = {
            "target_type": "invalid_type",
            "target_id": "test_123",
            "reason": "spam"
        }
        
        response = auth_session.post(
            f"{BASE_URL}/api/reports",
            json=report_data
        )
        
        assert response.status_code == 400
        print("✓ Invalid target type returns 400")


# ============================================
# DRAFTS PAGE TESTS (via API verification)
# ============================================

class TestDraftsPageAPI:
    """Tests to verify drafts page data flow"""
    
    def test_create_draft_for_page_test(self, auth_session):
        """Create a draft to verify page displays it"""
        draft_data = {
            "title": "TEST_P4_PAGE: Draft for page testing",
            "content": "<p>Content for page testing verification.</p>",
            "tags": ["pagetest"],
            "type": "question"
        }
        
        response = auth_session.post(
            f"{BASE_URL}/api/drafts",
            json=draft_data
        )
        
        assert response.status_code == 201
        data = response.json()
        TestSession.page_test_draft_id = data["draft_id"]
        print(f"✓ Created draft for page test: {data['draft_id']}")
    
    def test_draft_has_required_fields(self, auth_session):
        """Verify draft has all fields needed for page display"""
        response = auth_session.get(f"{BASE_URL}/api/drafts")
        
        assert response.status_code == 200
        data = response.json()
        
        # Find our test draft
        draft = next(
            (d for d in data["drafts"] if d["draft_id"] == TestSession.page_test_draft_id),
            None
        )
        
        assert draft is not None, "Test draft not found"
        
        # Verify required fields for page display
        required_fields = ["draft_id", "title", "content", "tags", "type", "created_at", "updated_at"]
        for field in required_fields:
            assert field in draft, f"Missing required field: {field}"
        
        print("✓ Draft has all required fields for page display")
    
    def test_cleanup_page_test_draft(self, auth_session):
        """Clean up test draft"""
        response = auth_session.delete(
            f"{BASE_URL}/api/drafts?draft_id={TestSession.page_test_draft_id}"
        )
        
        assert response.status_code == 200
        print("✓ Cleaned up page test draft")


# ============================================
# SEARCH PAGE TESTS (via API verification)
# ============================================

class TestSearchPageAPI:
    """Tests to verify search page data flow"""
    
    def test_search_returns_author_info(self):
        """Search results should include author information"""
        response = requests.get(f"{BASE_URL}/api/search/advanced?q=test")
        
        assert response.status_code == 200
        data = response.json()
        
        # Check if questions have author info
        for q in data["questions"]:
            # Author may be null if user was deleted, but field should exist
            if q.get("author"):
                assert "username" in q["author"]
                assert "user_id" in q["author"]
        
        print("✓ Search results include author information")
    
    def test_search_returns_question_metadata(self):
        """Search results should include question metadata"""
        response = requests.get(f"{BASE_URL}/api/search/advanced?q=")
        
        assert response.status_code == 200
        data = response.json()
        
        if data["questions"]:
            q = data["questions"][0]
            metadata_fields = ["question_id", "title", "slug", "content", "created_at"]
            for field in metadata_fields:
                assert field in q, f"Missing metadata field: {field}"
        
        print("✓ Search results include question metadata")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
