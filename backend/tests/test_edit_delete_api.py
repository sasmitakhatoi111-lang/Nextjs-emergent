"""
Test suite for WeboAsk Edit/Delete APIs
Tests: PUT/DELETE /api/questions/[slug]/edit, PUT/DELETE /api/answers/[answerId]/edit
Features: Edit question, delete question, edit answer, delete answer, ownership validation
"""

import pytest
import requests
import time
import uuid

BASE_URL = "http://localhost:3000"

# Test credentials
ADMIN_EMAIL = "admin@weboask.com"
ADMIN_PASSWORD = "Santosh@7751"

# Test voter (different user to test ownership restrictions)
TEST_VOTER_EMAIL = "testvoter@test.com"
TEST_VOTER_PASSWORD = "TestPass123!"

# Test data - questions owned by admin
TEST_QUESTION_SLUG = "how-to-use-the-rich-text-editor-in-weboask-platform"
TEST_ANSWER_ID = "a_74dbe0e3737b"


def get_auth_headers(email, password):
    """Login and return headers with Cookie for authentication"""
    login_response = requests.post(
        f"{BASE_URL}/api/auth/login",
        json={"email": email, "password": password}
    )
    if login_response.status_code != 200:
        return None, None
    
    data = login_response.json()
    token = data.get("token")
    user = data.get("user")
    
    headers = {
        "Content-Type": "application/json",
        "Cookie": f"session_token={token}"
    }
    return headers, user


class TestEditQuestionAPIUnauthenticated:
    """Test question edit API without authentication"""
    
    def test_edit_question_unauthenticated(self):
        """PUT /api/questions/[slug]/edit - should return 401 for unauthenticated users"""
        response = requests.put(
            f"{BASE_URL}/api/questions/{TEST_QUESTION_SLUG}/edit",
            json={
                "title": "Updated Title Here",
                "content": "Updated content that is at least 30 characters long for validation"
            }
        )
        assert response.status_code == 401, f"Expected 401, got {response.status_code}: {response.text}"
        print("✓ PUT edit question (unauthenticated) returns 401")
    
    def test_delete_question_unauthenticated(self):
        """DELETE /api/questions/[slug]/edit - should return 401 for unauthenticated users"""
        response = requests.delete(
            f"{BASE_URL}/api/questions/{TEST_QUESTION_SLUG}/edit"
        )
        assert response.status_code == 401, f"Expected 401, got {response.status_code}: {response.text}"
        print("✓ DELETE question (unauthenticated) returns 401")


class TestEditQuestionAPIValidation:
    """Test question edit API validation rules"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as admin (owner of test question)"""
        self.headers, self.user = get_auth_headers(ADMIN_EMAIL, ADMIN_PASSWORD)
        
        if not self.headers:
            pytest.skip("Login failed")
        
        print(f"✓ Logged in as {ADMIN_EMAIL}")
        yield
    
    def test_edit_question_title_too_short(self):
        """PUT /api/questions/[slug]/edit - should return 400 for title < 10 chars"""
        response = requests.put(
            f"{BASE_URL}/api/questions/{TEST_QUESTION_SLUG}/edit",
            json={
                "title": "Short",  # Less than 10 characters
                "content": "This is valid content that is at least 30 characters long for validation"
            },
            headers=self.headers
        )
        assert response.status_code == 400, f"Expected 400, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "title" in data.get("error", "").lower() or "10" in data.get("error", "")
        print("✓ Edit question with short title returns 400")
    
    def test_edit_question_content_too_short(self):
        """PUT /api/questions/[slug]/edit - should return 400 for content < 30 chars"""
        response = requests.put(
            f"{BASE_URL}/api/questions/{TEST_QUESTION_SLUG}/edit",
            json={
                "title": "This is a valid title with more than 10 characters",
                "content": "Short content"  # Less than 30 characters
            },
            headers=self.headers
        )
        assert response.status_code == 400, f"Expected 400, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "content" in data.get("error", "").lower() or "30" in data.get("error", "")
        print("✓ Edit question with short content returns 400")
    
    def test_edit_question_not_found(self):
        """PUT /api/questions/[slug]/edit - should return 404 for non-existent question"""
        response = requests.put(
            f"{BASE_URL}/api/questions/non-existent-question-slug-12345/edit",
            json={
                "title": "This is a valid title with more than 10 characters",
                "content": "This is valid content that is at least 30 characters long for validation"
            },
            headers=self.headers
        )
        assert response.status_code == 404, f"Expected 404, got {response.status_code}: {response.text}"
        print("✓ Edit non-existent question returns 404")


class TestEditQuestionAPIOwnership:
    """Test question edit API ownership restrictions"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as testvoter (NOT owner of test question)"""
        self.headers, self.user = get_auth_headers(TEST_VOTER_EMAIL, TEST_VOTER_PASSWORD)
        
        if not self.headers:
            pytest.skip("Login failed")
        
        print(f"✓ Logged in as {TEST_VOTER_EMAIL}")
        yield
    
    def test_edit_question_not_owner(self):
        """PUT /api/questions/[slug]/edit - should return 403 for non-owner"""
        response = requests.put(
            f"{BASE_URL}/api/questions/{TEST_QUESTION_SLUG}/edit",
            json={
                "title": "Trying to edit someone else's question",
                "content": "This is valid content that is at least 30 characters long for validation"
            },
            headers=self.headers
        )
        assert response.status_code == 403, f"Expected 403, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "own" in data.get("error", "").lower()
        print("✓ Edit question by non-owner returns 403")
    
    def test_delete_question_not_owner(self):
        """DELETE /api/questions/[slug]/edit - should return 403 for non-owner"""
        response = requests.delete(
            f"{BASE_URL}/api/questions/{TEST_QUESTION_SLUG}/edit",
            headers=self.headers
        )
        assert response.status_code == 403, f"Expected 403, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "own" in data.get("error", "").lower()
        print("✓ Delete question by non-owner returns 403")


class TestEditQuestionAPISuccess:
    """Test successful question edit operations"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as admin (owner of test question)"""
        self.headers, self.user = get_auth_headers(ADMIN_EMAIL, ADMIN_PASSWORD)
        
        if not self.headers:
            pytest.skip("Login failed")
        
        print(f"✓ Logged in as {ADMIN_EMAIL}")
        
        # Store original question data for restoration
        self.original_title = None
        self.original_content = None
        
        # Get original question data
        question_response = requests.get(
            f"{BASE_URL}/api/questions/{TEST_QUESTION_SLUG}",
            headers=self.headers
        )
        if question_response.status_code == 200:
            question_data = question_response.json()
            self.original_title = question_data.get("title")
            self.original_content = question_data.get("content")
        
        yield
        
        # Restore original question data
        if self.original_title and self.original_content:
            requests.put(
                f"{BASE_URL}/api/questions/{TEST_QUESTION_SLUG}/edit",
                json={
                    "title": self.original_title,
                    "content": self.original_content
                },
                headers=self.headers
            )
    
    def test_edit_question_success(self):
        """PUT /api/questions/[slug]/edit - should successfully update question"""
        unique_suffix = str(uuid.uuid4())[:8]
        new_title = f"Updated Test Question Title {unique_suffix}"
        new_content = f"This is the updated content for the test question. It has more than 30 characters. Unique: {unique_suffix}"
        
        response = requests.put(
            f"{BASE_URL}/api/questions/{TEST_QUESTION_SLUG}/edit",
            json={
                "title": new_title,
                "content": new_content
            },
            headers=self.headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        assert "updated" in data.get("message", "").lower()
        print(f"✓ Edit question successful: {data.get('message')}")
        
        # Verify the update by fetching the question
        time.sleep(0.5)
        verify_response = requests.get(
            f"{BASE_URL}/api/questions/{TEST_QUESTION_SLUG}",
            headers=self.headers
        )
        
        if verify_response.status_code == 200:
            verify_data = verify_response.json()
            # Response has nested 'question' object
            question_data = verify_data.get("question", verify_data)
            assert question_data.get("title") == new_title, f"Title not updated: {question_data.get('title')}"
            print("✓ Question title verified after update")


class TestEditAnswerAPIUnauthenticated:
    """Test answer edit API without authentication"""
    
    def test_edit_answer_unauthenticated(self):
        """PUT /api/answers/[answerId]/edit - should return 401 for unauthenticated users"""
        response = requests.put(
            f"{BASE_URL}/api/answers/{TEST_ANSWER_ID}/edit",
            json={
                "content": "Updated answer content that is at least 30 characters long for validation"
            }
        )
        assert response.status_code == 401, f"Expected 401, got {response.status_code}: {response.text}"
        print("✓ PUT edit answer (unauthenticated) returns 401")
    
    def test_delete_answer_unauthenticated(self):
        """DELETE /api/answers/[answerId]/edit - should return 401 for unauthenticated users"""
        response = requests.delete(
            f"{BASE_URL}/api/answers/{TEST_ANSWER_ID}/edit"
        )
        assert response.status_code == 401, f"Expected 401, got {response.status_code}: {response.text}"
        print("✓ DELETE answer (unauthenticated) returns 401")


class TestEditAnswerAPIValidation:
    """Test answer edit API validation rules"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as admin (owner of test answer)"""
        self.headers, self.user = get_auth_headers(ADMIN_EMAIL, ADMIN_PASSWORD)
        
        if not self.headers:
            pytest.skip("Login failed")
        
        print(f"✓ Logged in as {ADMIN_EMAIL}")
        yield
    
    def test_edit_answer_content_too_short(self):
        """PUT /api/answers/[answerId]/edit - should return 400 for content < 30 chars"""
        response = requests.put(
            f"{BASE_URL}/api/answers/{TEST_ANSWER_ID}/edit",
            json={
                "content": "Short content"  # Less than 30 characters
            },
            headers=self.headers
        )
        assert response.status_code == 400, f"Expected 400, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "content" in data.get("error", "").lower() or "30" in data.get("error", "")
        print("✓ Edit answer with short content returns 400")
    
    def test_edit_answer_not_found(self):
        """PUT /api/answers/[answerId]/edit - should return 404 for non-existent answer"""
        response = requests.put(
            f"{BASE_URL}/api/answers/a_nonexistent123/edit",
            json={
                "content": "This is valid content that is at least 30 characters long for validation"
            },
            headers=self.headers
        )
        assert response.status_code == 404, f"Expected 404, got {response.status_code}: {response.text}"
        print("✓ Edit non-existent answer returns 404")


class TestEditAnswerAPIOwnership:
    """Test answer edit API ownership restrictions"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as testvoter (NOT owner of test answer)"""
        self.headers, self.user = get_auth_headers(TEST_VOTER_EMAIL, TEST_VOTER_PASSWORD)
        
        if not self.headers:
            pytest.skip("Login failed")
        
        print(f"✓ Logged in as {TEST_VOTER_EMAIL}")
        yield
    
    def test_edit_answer_not_owner(self):
        """PUT /api/answers/[answerId]/edit - should return 403 for non-owner"""
        response = requests.put(
            f"{BASE_URL}/api/answers/{TEST_ANSWER_ID}/edit",
            json={
                "content": "Trying to edit someone else's answer with at least 30 characters"
            },
            headers=self.headers
        )
        assert response.status_code == 403, f"Expected 403, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "own" in data.get("error", "").lower()
        print("✓ Edit answer by non-owner returns 403")
    
    def test_delete_answer_not_owner(self):
        """DELETE /api/answers/[answerId]/edit - should return 403 for non-owner"""
        response = requests.delete(
            f"{BASE_URL}/api/answers/{TEST_ANSWER_ID}/edit",
            headers=self.headers
        )
        assert response.status_code == 403, f"Expected 403, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "own" in data.get("error", "").lower()
        print("✓ Delete answer by non-owner returns 403")


class TestEditAnswerAPISuccess:
    """Test successful answer edit operations"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as admin (owner of test answer)"""
        self.headers, self.user = get_auth_headers(ADMIN_EMAIL, ADMIN_PASSWORD)
        
        if not self.headers:
            pytest.skip("Login failed")
        
        print(f"✓ Logged in as {ADMIN_EMAIL}")
        
        # Store original answer data for restoration
        self.original_content = None
        
        yield
        
        # Restore original answer data if we have it
        if self.original_content:
            requests.put(
                f"{BASE_URL}/api/answers/{TEST_ANSWER_ID}/edit",
                json={"content": self.original_content},
                headers=self.headers
            )
    
    def test_edit_answer_success(self):
        """PUT /api/answers/[answerId]/edit - should successfully update answer"""
        unique_suffix = str(uuid.uuid4())[:8]
        new_content = f"This is the updated answer content for testing. It has more than 30 characters. Unique: {unique_suffix}"
        
        response = requests.put(
            f"{BASE_URL}/api/answers/{TEST_ANSWER_ID}/edit",
            json={"content": new_content},
            headers=self.headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        assert "updated" in data.get("message", "").lower()
        print(f"✓ Edit answer successful: {data.get('message')}")


class TestSelfVotingPrevention:
    """Test that users cannot vote on their own content (already implemented)"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as admin to test self-voting prevention on admin's questions"""
        self.headers, self.user = get_auth_headers(ADMIN_EMAIL, ADMIN_PASSWORD)
        
        if not self.headers:
            pytest.skip("Login failed")
        
        print(f"✓ Logged in as {ADMIN_EMAIL}")
        
        # Get admin's question ID
        question_response = requests.get(
            f"{BASE_URL}/api/questions/{TEST_QUESTION_SLUG}",
            headers=self.headers
        )
        if question_response.status_code == 200:
            self.question_id = question_response.json().get("question_id")
        else:
            self.question_id = None
        
        yield
    
    def test_cannot_upvote_own_question(self):
        """POST /api/votes - should return 400 when trying to upvote own question"""
        if not self.question_id:
            pytest.skip("Could not get question ID")
        
        response = requests.post(
            f"{BASE_URL}/api/votes",
            json={
                "target_type": "question",
                "target_id": self.question_id,
                "vote_type": "up"
            },
            headers=self.headers
        )
        
        assert response.status_code == 400, f"Expected 400 for self-voting, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "own content" in data.get("error", "").lower() or "cannot vote" in data.get("error", "").lower()
        print("✓ Self-voting prevention working: cannot upvote own question")
    
    def test_cannot_downvote_own_question(self):
        """POST /api/votes - should return 400 when trying to downvote own question"""
        if not self.question_id:
            pytest.skip("Could not get question ID")
        
        response = requests.post(
            f"{BASE_URL}/api/votes",
            json={
                "target_type": "question",
                "target_id": self.question_id,
                "vote_type": "down"
            },
            headers=self.headers
        )
        
        assert response.status_code == 400, f"Expected 400 for self-voting, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "own content" in data.get("error", "").lower() or "cannot vote" in data.get("error", "").lower()
        print("✓ Self-voting prevention working: cannot downvote own question")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
