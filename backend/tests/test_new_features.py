"""
Test suite for WeboAsk new features:
- Password Reset Flow
- Email Verification
- Legal Pages
- About/Contact Pages
- Reports API
- Admin Analytics API
"""

import pytest
import requests
import os

BASE_URL = "http://localhost:3000"

# Test credentials
ADMIN_EMAIL = "admin@weboask.com"
ADMIN_PASSWORD = "Santosh@7751"


class TestLegalPages:
    """Test legal pages render correctly"""
    
    def test_privacy_page_loads(self):
        """Test /privacy page loads"""
        response = requests.get(f"{BASE_URL}/privacy")
        assert response.status_code == 200
        assert "Privacy Policy" in response.text
        assert "data-testid=\"privacy-policy-page\"" in response.text
        print("✓ Privacy page loads correctly")
    
    def test_terms_page_loads(self):
        """Test /terms page loads"""
        response = requests.get(f"{BASE_URL}/terms")
        assert response.status_code == 200
        assert "Terms of Service" in response.text
        assert "data-testid=\"terms-of-service-page\"" in response.text
        print("✓ Terms page loads correctly")
    
    def test_cookie_policy_page_loads(self):
        """Test /cookie-policy page loads"""
        response = requests.get(f"{BASE_URL}/cookie-policy")
        assert response.status_code == 200
        assert "Cookie Policy" in response.text
        assert "data-testid=\"cookie-policy-page\"" in response.text
        print("✓ Cookie policy page loads correctly")
    
    def test_community_guidelines_page_loads(self):
        """Test /community-guidelines page loads"""
        response = requests.get(f"{BASE_URL}/community-guidelines")
        assert response.status_code == 200
        assert "Community Guidelines" in response.text
        assert "data-testid=\"community-guidelines-page\"" in response.text
        print("✓ Community guidelines page loads correctly")


class TestAboutContactPages:
    """Test about and contact pages"""
    
    def test_about_page_loads(self):
        """Test /about page loads with stats and values"""
        response = requests.get(f"{BASE_URL}/about")
        assert response.status_code == 200
        assert "About WeboAsk" in response.text
        assert "data-testid=\"about-page\"" in response.text
        # Check for stats section
        assert "Active Users" in response.text
        assert "Questions Asked" in response.text
        # Check for values section
        assert "Our Values" in response.text
        print("✓ About page loads correctly with stats and values")
    
    def test_contact_page_loads(self):
        """Test /contact page loads with form"""
        response = requests.get(f"{BASE_URL}/contact")
        assert response.status_code == 200
        assert "Contact Us" in response.text
        assert "data-testid=\"contact-page\"" in response.text
        # Check for form elements
        assert "data-testid=\"contact-name\"" in response.text
        assert "data-testid=\"contact-email\"" in response.text
        assert "data-testid=\"contact-message\"" in response.text
        assert "data-testid=\"contact-submit\"" in response.text
        print("✓ Contact page loads correctly with form")


class TestPasswordResetFlow:
    """Test password reset flow"""
    
    def test_forgot_password_page_loads(self):
        """Test /forgot-password page loads"""
        response = requests.get(f"{BASE_URL}/forgot-password")
        assert response.status_code == 200
        assert "Forgot Password" in response.text
        assert "data-testid=\"forgot-password-form\"" in response.text
        print("✓ Forgot password page loads correctly")
    
    def test_forgot_password_api_requires_email(self):
        """Test POST /api/auth/forgot-password requires email"""
        response = requests.post(
            f"{BASE_URL}/api/auth/forgot-password",
            json={},
            headers={"Content-Type": "application/json"}
        )
        assert response.status_code == 400
        data = response.json()
        assert "error" in data
        print("✓ Forgot password API validates email requirement")
    
    def test_forgot_password_api_with_valid_email(self):
        """Test POST /api/auth/forgot-password with valid email"""
        response = requests.post(
            f"{BASE_URL}/api/auth/forgot-password",
            json={"email": ADMIN_EMAIL},
            headers={"Content-Type": "application/json"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        # Should always return success to prevent email enumeration
        assert "If an account exists" in data["message"]
        print("✓ Forgot password API works with valid email")
    
    def test_forgot_password_api_with_nonexistent_email(self):
        """Test POST /api/auth/forgot-password with non-existent email"""
        response = requests.post(
            f"{BASE_URL}/api/auth/forgot-password",
            json={"email": "nonexistent@example.com"},
            headers={"Content-Type": "application/json"}
        )
        # Should still return 200 to prevent email enumeration
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        print("✓ Forgot password API handles non-existent email correctly")
    
    def test_reset_password_page_loads(self):
        """Test /reset-password page loads"""
        response = requests.get(f"{BASE_URL}/reset-password")
        assert response.status_code == 200
        # Without token/email, should show error state
        print("✓ Reset password page loads")
    
    def test_reset_password_api_requires_all_fields(self):
        """Test POST /api/auth/reset-password requires token, email, password"""
        response = requests.post(
            f"{BASE_URL}/api/auth/reset-password",
            json={"email": "test@example.com"},
            headers={"Content-Type": "application/json"}
        )
        assert response.status_code == 400
        data = response.json()
        assert "error" in data
        print("✓ Reset password API validates required fields")
    
    def test_reset_password_api_validates_password_length(self):
        """Test POST /api/auth/reset-password validates password length"""
        response = requests.post(
            f"{BASE_URL}/api/auth/reset-password",
            json={"token": "test", "email": "test@example.com", "password": "short"},
            headers={"Content-Type": "application/json"}
        )
        assert response.status_code == 400
        data = response.json()
        assert "error" in data
        assert "8 characters" in data["error"]
        print("✓ Reset password API validates password length")


class TestEmailVerification:
    """Test email verification flow"""
    
    def test_verify_email_page_loads(self):
        """Test /verify-email page loads"""
        response = requests.get(f"{BASE_URL}/verify-email")
        assert response.status_code == 200
        print("✓ Verify email page loads")
    
    def test_verify_email_api_requires_token_and_email(self):
        """Test POST /api/auth/verify-email requires token and email"""
        response = requests.post(
            f"{BASE_URL}/api/auth/verify-email",
            json={},
            headers={"Content-Type": "application/json"}
        )
        assert response.status_code == 400
        data = response.json()
        assert "error" in data
        print("✓ Verify email API validates required fields")
    
    def test_verify_email_api_with_invalid_token(self):
        """Test POST /api/auth/verify-email with invalid token"""
        response = requests.post(
            f"{BASE_URL}/api/auth/verify-email",
            json={"token": "invalid_token", "email": "test@example.com"},
            headers={"Content-Type": "application/json"}
        )
        assert response.status_code == 400
        data = response.json()
        assert "error" in data
        print("✓ Verify email API handles invalid token correctly")
    
    def test_send_verification_requires_auth(self):
        """Test POST /api/auth/send-verification requires authentication"""
        response = requests.post(
            f"{BASE_URL}/api/auth/send-verification",
            headers={"Content-Type": "application/json"}
        )
        assert response.status_code == 401
        data = response.json()
        assert "error" in data
        print("✓ Send verification API requires authentication")


class TestReportsAPI:
    """Test reports/flagging API"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as admin to get auth cookie"""
        self.session = requests.Session()
        login_response = self.session.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
            headers={"Content-Type": "application/json"}
        )
        if login_response.status_code != 200:
            pytest.skip("Admin login failed - skipping reports tests")
    
    def test_create_report_requires_auth(self):
        """Test POST /api/reports requires authentication"""
        response = requests.post(
            f"{BASE_URL}/api/reports",
            json={"target_type": "question", "target_id": "test", "reason": "spam"},
            headers={"Content-Type": "application/json"}
        )
        assert response.status_code == 401
        print("✓ Create report API requires authentication")
    
    def test_create_report_validates_target_type(self):
        """Test POST /api/reports validates target_type"""
        response = self.session.post(
            f"{BASE_URL}/api/reports",
            json={"target_type": "invalid", "target_id": "test", "reason": "spam"},
            headers={"Content-Type": "application/json"}
        )
        assert response.status_code == 400
        data = response.json()
        assert "error" in data
        print("✓ Create report API validates target_type")
    
    def test_create_report_validates_reason(self):
        """Test POST /api/reports validates reason"""
        response = self.session.post(
            f"{BASE_URL}/api/reports",
            json={"target_type": "question", "target_id": "test", "reason": "invalid_reason"},
            headers={"Content-Type": "application/json"}
        )
        assert response.status_code == 400
        data = response.json()
        assert "error" in data
        print("✓ Create report API validates reason")
    
    def test_get_reports_requires_admin(self):
        """Test GET /api/reports requires admin access"""
        # Test without auth
        response = requests.get(f"{BASE_URL}/api/reports")
        assert response.status_code == 403
        print("✓ Get reports API requires admin access")
    
    def test_get_reports_as_admin(self):
        """Test GET /api/reports as admin"""
        response = self.session.get(f"{BASE_URL}/api/reports")
        assert response.status_code == 200
        data = response.json()
        assert "reports" in data
        assert "total" in data
        assert "page" in data
        print("✓ Get reports API works for admin")
    
    def test_get_reports_with_status_filter(self):
        """Test GET /api/reports with status filter"""
        response = self.session.get(f"{BASE_URL}/api/reports?status=pending")
        assert response.status_code == 200
        data = response.json()
        assert "reports" in data
        print("✓ Get reports API supports status filter")


class TestAdminAnalytics:
    """Test admin analytics API"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as admin to get auth cookie"""
        self.session = requests.Session()
        login_response = self.session.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
            headers={"Content-Type": "application/json"}
        )
        if login_response.status_code != 200:
            pytest.skip("Admin login failed - skipping analytics tests")
    
    def test_analytics_requires_admin(self):
        """Test GET /api/admin/analytics requires admin access"""
        response = requests.get(f"{BASE_URL}/api/admin/analytics")
        assert response.status_code == 403
        print("✓ Analytics API requires admin access")
    
    def test_analytics_as_admin(self):
        """Test GET /api/admin/analytics as admin"""
        response = self.session.get(f"{BASE_URL}/api/admin/analytics")
        assert response.status_code == 200
        data = response.json()
        assert "chartData" in data
        assert "topTopics" in data
        assert "topContributors" in data
        assert "summary" in data
        print("✓ Analytics API works for admin")
    
    def test_analytics_with_days_param(self):
        """Test GET /api/admin/analytics with days parameter"""
        response = self.session.get(f"{BASE_URL}/api/admin/analytics?days=7")
        assert response.status_code == 200
        data = response.json()
        assert "chartData" in data
        # Should have 7 days of data
        assert len(data["chartData"]) <= 7
        print("✓ Analytics API supports days parameter")
    
    def test_analytics_summary_fields(self):
        """Test analytics summary contains expected fields"""
        response = self.session.get(f"{BASE_URL}/api/admin/analytics")
        assert response.status_code == 200
        data = response.json()
        summary = data["summary"]
        assert "questionsToday" in summary
        assert "questionsWeek" in summary
        assert "answersToday" in summary
        assert "answersWeek" in summary
        assert "usersToday" in summary
        assert "usersWeek" in summary
        assert "pendingReports" in summary
        print("✓ Analytics summary contains all expected fields")


class TestAdminPages:
    """Test admin pages load correctly"""
    
    def test_admin_moderation_page_loads(self):
        """Test /admin/moderation page loads"""
        response = requests.get(f"{BASE_URL}/admin/moderation")
        assert response.status_code == 200
        print("✓ Admin moderation page loads")
    
    def test_admin_analytics_page_loads(self):
        """Test /admin/analytics page loads"""
        response = requests.get(f"{BASE_URL}/admin/analytics")
        assert response.status_code == 200
        print("✓ Admin analytics page loads")


class TestFooterLinks:
    """Test footer links are present"""
    
    def test_footer_has_legal_links(self):
        """Test footer contains links to legal pages"""
        response = requests.get(f"{BASE_URL}/")
        assert response.status_code == 200
        # Check footer links
        assert 'href="/privacy"' in response.text
        assert 'href="/terms"' in response.text
        assert 'href="/cookie-policy"' in response.text
        print("✓ Footer contains legal page links")
    
    def test_footer_has_company_links(self):
        """Test footer contains links to company pages"""
        response = requests.get(f"{BASE_URL}/")
        assert response.status_code == 200
        assert 'href="/about"' in response.text
        assert 'href="/contact"' in response.text
        assert 'href="/community-guidelines"' in response.text
        print("✓ Footer contains company page links")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
