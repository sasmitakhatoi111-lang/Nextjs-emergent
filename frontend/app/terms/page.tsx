import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'WeboAsk Terms of Service - Read the terms and conditions for using our platform.',
};

export default function TermsOfServicePage() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl" data-testid="terms-of-service-page">
      <h1 className="text-4xl font-bold mb-8">Terms of Service</h1>
      <p className="text-gray-600 mb-8">Last updated: March 2026</p>

      <div className="prose prose-purple max-w-none space-y-8">
        <section>
          <h2 className="text-2xl font-semibold mb-4">1. Acceptance of Terms</h2>
          <p className="text-gray-700 leading-relaxed">
            By accessing or using WeboAsk, you agree to be bound by these Terms of Service and all 
            applicable laws and regulations. If you do not agree with any of these terms, you are 
            prohibited from using this platform.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">2. Description of Service</h2>
          <p className="text-gray-700 leading-relaxed">
            WeboAsk is a community-driven Q&A platform where users can ask questions, provide answers, 
            and engage in knowledge sharing. We provide tools for creating, sharing, and discovering 
            user-generated content.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">3. User Accounts</h2>
          <ul className="list-disc pl-6 text-gray-700 space-y-2">
            <li>You must be at least 13 years old to create an account</li>
            <li>You are responsible for maintaining the security of your account</li>
            <li>You must provide accurate and complete information</li>
            <li>One person may not maintain more than one account</li>
            <li>You may not transfer your account to another person</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">4. User Content</h2>
          <h3 className="text-xl font-medium mb-2">Your Rights</h3>
          <p className="text-gray-700 leading-relaxed">
            You retain ownership of the content you post. By posting content, you grant WeboAsk a 
            non-exclusive, worldwide, royalty-free license to use, display, and distribute your content 
            on our platform.
          </p>
          
          <h3 className="text-xl font-medium mb-2 mt-4">Content Guidelines</h3>
          <p className="text-gray-700 leading-relaxed">You agree not to post content that:</p>
          <ul className="list-disc pl-6 text-gray-700 space-y-2 mt-2">
            <li>Is illegal, harmful, or threatening</li>
            <li>Infringes on intellectual property rights</li>
            <li>Contains spam or malicious links</li>
            <li>Harasses or bullies other users</li>
            <li>Contains misleading or false information</li>
            <li>Violates any person's privacy</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">5. Prohibited Activities</h2>
          <ul className="list-disc pl-6 text-gray-700 space-y-2">
            <li>Impersonating others or misrepresenting your identity</li>
            <li>Attempting to access other users' accounts</li>
            <li>Using automated systems to access the platform without permission</li>
            <li>Interfering with the proper functioning of the platform</li>
            <li>Circumventing any security measures</li>
            <li>Collecting user data without consent</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">6. Intellectual Property</h2>
          <p className="text-gray-700 leading-relaxed">
            The WeboAsk platform, including its design, features, and code, is protected by copyright, 
            trademark, and other intellectual property laws. You may not copy, modify, or distribute 
            any part of our platform without permission.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">7. Termination</h2>
          <p className="text-gray-700 leading-relaxed">
            We reserve the right to suspend or terminate your account at any time for violations of 
            these terms or for any other reason at our discretion. You may also delete your account 
            at any time through your account settings.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">8. Disclaimer of Warranties</h2>
          <p className="text-gray-700 leading-relaxed">
            WeboAsk is provided "as is" without warranties of any kind. We do not guarantee that the 
            platform will be error-free, secure, or continuously available. User-generated content 
            represents the views of individual users, not WeboAsk.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">9. Limitation of Liability</h2>
          <p className="text-gray-700 leading-relaxed">
            WeboAsk shall not be liable for any indirect, incidental, special, consequential, or 
            punitive damages arising from your use of the platform. Our total liability shall not 
            exceed the amount you paid us in the past twelve months.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">10. Changes to Terms</h2>
          <p className="text-gray-700 leading-relaxed">
            We may modify these terms at any time. Continued use of the platform after changes 
            constitutes acceptance of the new terms. We will notify users of material changes 
            through the platform or by email.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">11. Governing Law</h2>
          <p className="text-gray-700 leading-relaxed">
            These terms shall be governed by and construed in accordance with applicable laws, 
            without regard to conflicts of law principles.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">12. Contact Us</h2>
          <p className="text-gray-700 leading-relaxed">
            If you have questions about these Terms of Service, please contact us at:
          </p>
          <p className="text-gray-700 mt-2">
            <strong>Email:</strong> legal@weboask.com
          </p>
        </section>
      </div>
    </div>
  );
}
