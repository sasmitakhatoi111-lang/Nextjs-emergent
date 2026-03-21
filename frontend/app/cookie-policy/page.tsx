import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cookie Policy',
  description: 'WeboAsk Cookie Policy - Learn how we use cookies and similar technologies.',
};

export default function CookiePolicyPage() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl" data-testid="cookie-policy-page">
      <h1 className="text-4xl font-bold mb-8">Cookie Policy</h1>
      <p className="text-gray-600 mb-8">Last updated: March 2026</p>

      <div className="prose prose-purple max-w-none space-y-8">
        <section>
          <h2 className="text-2xl font-semibold mb-4">1. What Are Cookies?</h2>
          <p className="text-gray-700 leading-relaxed">
            Cookies are small text files stored on your device when you visit websites. They help 
            websites remember your preferences, keep you logged in, and provide a better user experience.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">2. How We Use Cookies</h2>
          <p className="text-gray-700 leading-relaxed">WeboAsk uses cookies for the following purposes:</p>
          
          <h3 className="text-xl font-medium mb-2 mt-4">Essential Cookies</h3>
          <p className="text-gray-700 leading-relaxed">
            These cookies are necessary for the website to function properly. They enable core 
            functionality such as security, authentication, and session management.
          </p>
          <ul className="list-disc pl-6 text-gray-700 space-y-2 mt-2">
            <li><strong>auth_token:</strong> Keeps you logged into your account</li>
            <li><strong>session_id:</strong> Manages your browsing session</li>
          </ul>

          <h3 className="text-xl font-medium mb-2 mt-4">Functional Cookies</h3>
          <p className="text-gray-700 leading-relaxed">
            These cookies remember your preferences and choices to provide enhanced features.
          </p>
          <ul className="list-disc pl-6 text-gray-700 space-y-2 mt-2">
            <li><strong>theme:</strong> Remembers your theme preference</li>
            <li><strong>language:</strong> Stores your language preference</li>
          </ul>

          <h3 className="text-xl font-medium mb-2 mt-4">Analytics Cookies</h3>
          <p className="text-gray-700 leading-relaxed">
            These cookies help us understand how visitors interact with our website by collecting 
            information anonymously.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">3. Third-Party Cookies</h2>
          <p className="text-gray-700 leading-relaxed">
            Some cookies may be set by third-party services we use:
          </p>
          <ul className="list-disc pl-6 text-gray-700 space-y-2 mt-2">
            <li><strong>Google Analytics:</strong> For website analytics and performance monitoring</li>
            <li><strong>Cloudinary:</strong> For image optimization and delivery</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">4. Managing Cookies</h2>
          <p className="text-gray-700 leading-relaxed">
            You can control and manage cookies in several ways:
          </p>
          <ul className="list-disc pl-6 text-gray-700 space-y-2 mt-2">
            <li><strong>Browser Settings:</strong> Most browsers allow you to block or delete cookies through settings</li>
            <li><strong>Our Settings:</strong> You can manage cookie preferences in your account settings</li>
            <li><strong>Opt-Out Links:</strong> Many third-party services offer opt-out mechanisms</li>
          </ul>
          <p className="text-gray-700 leading-relaxed mt-4">
            <strong>Note:</strong> Disabling essential cookies may affect the functionality of our website 
            and prevent you from using certain features.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">5. Cookie Duration</h2>
          <ul className="list-disc pl-6 text-gray-700 space-y-2">
            <li><strong>Session Cookies:</strong> Deleted when you close your browser</li>
            <li><strong>Persistent Cookies:</strong> Remain for a set period (typically 30 days to 1 year)</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">6. Updates to This Policy</h2>
          <p className="text-gray-700 leading-relaxed">
            We may update this Cookie Policy from time to time. Changes will be posted on this page 
            with an updated revision date.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">7. Contact Us</h2>
          <p className="text-gray-700 leading-relaxed">
            If you have questions about our use of cookies, please contact us at:
          </p>
          <p className="text-gray-700 mt-2">
            <strong>Email:</strong> privacy@weboask.com
          </p>
        </section>
      </div>
    </div>
  );
}
