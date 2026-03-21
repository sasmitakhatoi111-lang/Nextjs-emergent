"""
Test suite for WeboAsk Voting API (upvote/downvote)
Tests: GET /api/votes, POST /api/votes
Features: upvote, downvote, toggle off, switch vote, self-voting prevention
"""

import pytest
import requests
import time

BASE_URL = "http://localhost:3000"

# Test credentials
ADMIN_EMAIL = "admin@weboask.com"
ADMIN_PASSWORD = "Santosh@7751"

# Test voter (different user to avoid self-voting)
TEST_VOTER_EMAIL = "testvoter@test.com"
TEST_VOTER_PASSWORD = "TestPass123!"

# Test data - questions owned by admin
TEST_QUESTION_ID = "q_de84ad192a5d"
TEST_QUESTION_SLUG = "how-to-use-the-rich-text-editor-in-weboask-platform"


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


class TestVotesAPIUnauthenticated:
    """Test voting API without authentication"""
    
    def test_get_vote_status_unauthenticated(self):
        """GET /api/votes - should return vote counts without user_vote for unauthenticated users"""
        response = requests.get(
            f"{BASE_URL}/api/votes",
            params={"type": "question", "target_id": TEST_QUESTION_ID}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "user_vote" in data
        assert data["user_vote"] is None  # No user vote for unauthenticated
        assert "upvotes" in data
        assert "downvotes" in data
        assert "score" in data
        assert isinstance(data["upvotes"], int)
        assert isinstance(data["downvotes"], int)
        assert isinstance(data["score"], int)
        print(f"✓ GET vote status (unauthenticated): upvotes={data['upvotes']}, downvotes={data['downvotes']}, score={data['score']}")
    
    def test_post_vote_unauthenticated(self):
        """POST /api/votes - should return 401 for unauthenticated users"""
        response = requests.post(
            f"{BASE_URL}/api/votes",
            json={
                "target_type": "question",
                "target_id": TEST_QUESTION_ID,
                "vote_type": "up"
            }
        )
        assert response.status_code == 401, f"Expected 401, got {response.status_code}: {response.text}"
        print("✓ POST vote (unauthenticated) returns 401")
    
    def test_get_vote_missing_params(self):
        """GET /api/votes - should return 400 for missing parameters"""
        response = requests.get(f"{BASE_URL}/api/votes")
        assert response.status_code == 400, f"Expected 400, got {response.status_code}: {response.text}"
        print("✓ GET vote with missing params returns 400")
    
    def test_get_vote_invalid_target(self):
        """GET /api/votes - should return 404 for non-existent target"""
        response = requests.get(
            f"{BASE_URL}/api/votes",
            params={"type": "question", "target_id": "q_nonexistent123"}
        )
        assert response.status_code == 404, f"Expected 404, got {response.status_code}: {response.text}"
        print("✓ GET vote for non-existent target returns 404")


class TestVotesAPIAuthenticated:
    """Test voting API with authentication - uses testvoter to vote on admin's questions"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as testvoter (not admin) to avoid self-voting issues"""
        self.headers, self.user = get_auth_headers(TEST_VOTER_EMAIL, TEST_VOTER_PASSWORD)
        
        if not self.headers:
            pytest.skip("Login failed")
        
        self.user_id = self.user.get("user_id")
        print(f"✓ Logged in as {TEST_VOTER_EMAIL}, user_id: {self.user_id}")
        
        # Clear any existing vote first
        try:
            check_res = requests.get(
                f"{BASE_URL}/api/votes",
                params={"type": "question", "target_id": TEST_QUESTION_ID},
                headers=self.headers
            )
            if check_res.status_code == 200:
                current_vote = check_res.json().get("user_vote")
                if current_vote:
                    # Toggle off existing vote
                    requests.post(
                        f"{BASE_URL}/api/votes",
                        json={
                            "target_type": "question",
                            "target_id": TEST_QUESTION_ID,
                            "vote_type": current_vote
                        },
                        headers=self.headers
                    )
        except:
            pass
        
        yield
        
        # Cleanup: Remove any test votes
        try:
            check_res = requests.get(
                f"{BASE_URL}/api/votes",
                params={"type": "question", "target_id": TEST_QUESTION_ID},
                headers=self.headers
            )
            if check_res.status_code == 200:
                current_vote = check_res.json().get("user_vote")
                if current_vote:
                    requests.post(
                        f"{BASE_URL}/api/votes",
                        json={
                            "target_type": "question",
                            "target_id": TEST_QUESTION_ID,
                            "vote_type": current_vote
                        },
                        headers=self.headers
                    )
        except:
            pass
    
    def test_upvote_question(self):
        """POST /api/votes - upvote a question"""
        response = requests.post(
            f"{BASE_URL}/api/votes",
            json={
                "target_type": "question",
                "target_id": TEST_QUESTION_ID,
                "vote_type": "up"
            },
            headers=self.headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        assert data.get("user_vote") == "up"
        assert "upvotes" in data
        assert "downvotes" in data
        assert "score" in data
        print(f"✓ Upvote successful: user_vote={data['user_vote']}, score={data['score']}")
    
    def test_downvote_question(self):
        """POST /api/votes - downvote a question"""
        response = requests.post(
            f"{BASE_URL}/api/votes",
            json={
                "target_type": "question",
                "target_id": TEST_QUESTION_ID,
                "vote_type": "down"
            },
            headers=self.headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        assert data.get("user_vote") == "down"
        print(f"✓ Downvote successful: user_vote={data['user_vote']}, score={data['score']}")
    
    def test_toggle_off_vote(self):
        """POST /api/votes - toggle off vote (same vote type removes vote)"""
        # First upvote
        requests.post(
            f"{BASE_URL}/api/votes",
            json={
                "target_type": "question",
                "target_id": TEST_QUESTION_ID,
                "vote_type": "up"
            },
            headers=self.headers
        )
        time.sleep(0.3)
        
        # Toggle off by voting same type again
        response = requests.post(
            f"{BASE_URL}/api/votes",
            json={
                "target_type": "question",
                "target_id": TEST_QUESTION_ID,
                "vote_type": "up"
            },
            headers=self.headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("user_vote") is None, f"Expected user_vote to be None after toggle, got {data.get('user_vote')}"
        print(f"✓ Toggle off successful: user_vote={data['user_vote']}, score={data['score']}")
    
    def test_switch_vote(self):
        """POST /api/votes - switch vote (upvote to downvote)"""
        # First upvote
        up_response = requests.post(
            f"{BASE_URL}/api/votes",
            json={
                "target_type": "question",
                "target_id": TEST_QUESTION_ID,
                "vote_type": "up"
            },
            headers=self.headers
        )
        
        assert up_response.status_code == 200, f"Initial upvote failed: {up_response.status_code}"
        
        time.sleep(0.3)
        
        # Then switch to downvote
        response = requests.post(
            f"{BASE_URL}/api/votes",
            json={
                "target_type": "question",
                "target_id": TEST_QUESTION_ID,
                "vote_type": "down"
            },
            headers=self.headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("user_vote") == "down", f"Expected user_vote to be 'down' after switch, got {data.get('user_vote')}"
        print(f"✓ Switch vote successful: user_vote={data['user_vote']}, score={data['score']}")
    
    def test_invalid_vote_type(self):
        """POST /api/votes - should return 400 for invalid vote type"""
        response = requests.post(
            f"{BASE_URL}/api/votes",
            json={
                "target_type": "question",
                "target_id": TEST_QUESTION_ID,
                "vote_type": "invalid"
            },
            headers=self.headers
        )
        assert response.status_code == 400, f"Expected 400, got {response.status_code}: {response.text}"
        print("✓ Invalid vote type returns 400")
    
    def test_invalid_target_type(self):
        """POST /api/votes - should return 400 for invalid target type"""
        response = requests.post(
            f"{BASE_URL}/api/votes",
            json={
                "target_type": "invalid",
                "target_id": TEST_QUESTION_ID,
                "vote_type": "up"
            },
            headers=self.headers
        )
        assert response.status_code == 400, f"Expected 400, got {response.status_code}: {response.text}"
        print("✓ Invalid target type returns 400")
    
    def test_vote_nonexistent_target(self):
        """POST /api/votes - should return 404 for non-existent target"""
        response = requests.post(
            f"{BASE_URL}/api/votes",
            json={
                "target_type": "question",
                "target_id": "q_nonexistent123",
                "vote_type": "up"
            },
            headers=self.headers
        )
        assert response.status_code == 404, f"Expected 404, got {response.status_code}: {response.text}"
        print("✓ Vote on non-existent target returns 404")


class TestAnswerVoting:
    """Test voting on answers"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as testvoter and get session cookies"""
        self.headers, self.user = get_auth_headers(TEST_VOTER_EMAIL, TEST_VOTER_PASSWORD)
        
        if not self.headers:
            pytest.skip("Login failed")
        
        print(f"✓ Logged in as {TEST_VOTER_EMAIL}")
        
        # Get a question with answers (use a question with answers from another user)
        self.answer_id = None
        
        # Try to get answers from the test question (q_087df7ea78e6 has answers)
        question_response = requests.get(
            f"{BASE_URL}/api/questions/test-p3-testing-question-creation-with-topic-selection-via-api",
            headers=self.headers
        )
        if question_response.status_code == 200:
            question_data = question_response.json()
            answers = question_data.get("answers", [])
            if answers:
                self.answer_id = answers[0].get("answer_id")
                print(f"✓ Found answer to test: {self.answer_id}")
        
        yield
    
    def test_get_answer_vote_status(self):
        """GET /api/votes - get vote status for an answer"""
        if not self.answer_id:
            pytest.skip("No answer found to test")
        
        response = requests.get(
            f"{BASE_URL}/api/votes",
            params={"type": "answer", "target_id": self.answer_id},
            headers=self.headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "user_vote" in data
        assert "upvotes" in data
        assert "downvotes" in data
        assert "score" in data
        print(f"✓ GET answer vote status: upvotes={data['upvotes']}, downvotes={data['downvotes']}, score={data['score']}")
    
    def test_upvote_answer(self):
        """POST /api/votes - upvote an answer"""
        if not self.answer_id:
            pytest.skip("No answer found to test")
        
        response = requests.post(
            f"{BASE_URL}/api/votes",
            json={
                "target_type": "answer",
                "target_id": self.answer_id,
                "vote_type": "up"
            },
            headers=self.headers
        )
        
        # Check if self-voting prevention kicked in (if answer belongs to testvoter)
        if response.status_code == 400:
            data = response.json()
            if "own content" in data.get("error", "").lower():
                print("✓ Self-voting prevention working for answers")
                return
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        print(f"✓ Upvote answer successful: user_vote={data.get('user_vote')}, score={data.get('score')}")
    
    def test_downvote_answer(self):
        """POST /api/votes - downvote an answer"""
        if not self.answer_id:
            pytest.skip("No answer found to test")
        
        # Clear any existing vote first
        requests.post(
            f"{BASE_URL}/api/votes",
            json={
                "target_type": "answer",
                "target_id": self.answer_id,
                "vote_type": "up"
            },
            headers=self.headers
        )
        time.sleep(0.3)
        
        response = requests.post(
            f"{BASE_URL}/api/votes",
            json={
                "target_type": "answer",
                "target_id": self.answer_id,
                "vote_type": "down"
            },
            headers=self.headers
        )
        
        # Check if self-voting prevention kicked in
        if response.status_code == 400:
            data = response.json()
            if "own content" in data.get("error", "").lower():
                print("✓ Self-voting prevention working for answers")
                return
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        print(f"✓ Downvote answer successful: user_vote={data.get('user_vote')}, score={data.get('score')}")


class TestSelfVotingPrevention:
    """Test that users cannot vote on their own content"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as admin to test self-voting prevention on admin's questions"""
        self.headers, self.user = get_auth_headers(ADMIN_EMAIL, ADMIN_PASSWORD)
        
        if not self.headers:
            pytest.skip("Login failed")
        
        self.user_id = self.user.get("user_id")
        print(f"✓ Logged in as {ADMIN_EMAIL}, user_id: {self.user_id}")
        
        # Admin owns TEST_QUESTION_ID, so we can test self-voting prevention
        self.own_question_id = TEST_QUESTION_ID
        
        yield
    
    def test_cannot_upvote_own_question(self):
        """POST /api/votes - should return 400 when trying to upvote own question"""
        response = requests.post(
            f"{BASE_URL}/api/votes",
            json={
                "target_type": "question",
                "target_id": self.own_question_id,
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
        response = requests.post(
            f"{BASE_URL}/api/votes",
            json={
                "target_type": "question",
                "target_id": self.own_question_id,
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
