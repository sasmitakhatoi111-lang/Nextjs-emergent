import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Community Guidelines',
  description: 'WeboAsk Community Guidelines - Rules and best practices for participating in our community.',
};

export default function CommunityGuidelinesPage() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl" data-testid="community-guidelines-page">
      <h1 className="text-4xl font-bold mb-8">Community Guidelines</h1>
      <p className="text-gray-600 mb-8">Building a helpful and respectful community together</p>

      <div className="prose prose-purple max-w-none space-y-8">
        <section className="bg-purple-50 rounded-xl p-6">
          <h2 className="text-2xl font-semibold mb-4 text-purple-800">Our Mission</h2>
          <p className="text-gray-700 leading-relaxed">
            WeboAsk is a community-driven Q&A platform where knowledge grows through collaboration. 
            Our goal is to create a welcoming environment where everyone can ask questions, share 
            knowledge, and learn together.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">Be Respectful</h2>
          <ul className="list-disc pl-6 text-gray-700 space-y-2">
            <li>Treat others the way you want to be treated</li>
            <li>Disagree constructively without personal attacks</li>
            <li>Respect different perspectives and backgrounds</li>
            <li>Avoid discriminatory or offensive language</li>
            <li>Be patient with newcomers</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">Ask Good Questions</h2>
          <ul className="list-disc pl-6 text-gray-700 space-y-2">
            <li><strong>Be specific:</strong> Clearly describe what you're asking</li>
            <li><strong>Do your research:</strong> Check if your question has been asked before</li>
            <li><strong>Provide context:</strong> Include relevant details and what you've tried</li>
            <li><strong>Use clear titles:</strong> Summarize your question in the title</li>
            <li><strong>Choose the right topic:</strong> Categorize your question appropriately</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">Provide Helpful Answers</h2>
          <ul className="list-disc pl-6 text-gray-700 space-y-2">
            <li><strong>Answer the question:</strong> Address what was actually asked</li>
            <li><strong>Be thorough:</strong> Provide complete, well-explained answers</li>
            <li><strong>Cite sources:</strong> Link to relevant resources when applicable</li>
            <li><strong>Be accurate:</strong> Only share information you're confident about</li>
            <li><strong>Update if needed:</strong> Edit your answer if better information becomes available</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">What's Not Allowed</h2>
          <div className="bg-red-50 rounded-xl p-6">
            <ul className="list-disc pl-6 text-gray-700 space-y-2">
              <li><strong>Spam:</strong> Promotional content, repetitive posts, or irrelevant links</li>
              <li><strong>Harassment:</strong> Bullying, threats, or targeted attacks</li>
              <li><strong>Hate speech:</strong> Content that promotes discrimination or violence</li>
              <li><strong>Illegal content:</strong> Anything that violates laws or encourages illegal activity</li>
              <li><strong>Plagiarism:</strong> Copying others' work without attribution</li>
              <li><strong>Personal information:</strong> Sharing others' private information</li>
              <li><strong>Impersonation:</strong> Pretending to be someone you're not</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">Reputation & Privileges</h2>
          <p className="text-gray-700 leading-relaxed">
            Your reputation reflects your contributions to the community. You earn reputation by:
          </p>
          <ul className="list-disc pl-6 text-gray-700 space-y-2 mt-2">
            <li>Receiving upvotes on your questions and answers</li>
            <li>Having your answer accepted as the best answer</li>
            <li>Earning achievements for positive contributions</li>
          </ul>
          <p className="text-gray-700 leading-relaxed mt-4">
            Higher reputation unlocks additional privileges like voting, commenting, and moderation tools.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">Reporting Issues</h2>
          <p className="text-gray-700 leading-relaxed">
            If you see content that violates these guidelines:
          </p>
          <ul className="list-disc pl-6 text-gray-700 space-y-2 mt-2">
            <li>Use the "Report" button on the content</li>
            <li>Provide a clear description of the issue</li>
            <li>Don't engage with the violating user directly</li>
            <li>Let our moderation team handle it</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4">Consequences</h2>
          <p className="text-gray-700 leading-relaxed">
            Violations of these guidelines may result in:
          </p>
          <ul className="list-disc pl-6 text-gray-700 space-y-2 mt-2">
            <li>Content removal</li>
            <li>Warnings</li>
            <li>Temporary suspension</li>
            <li>Permanent ban</li>
          </ul>
          <p className="text-gray-700 leading-relaxed mt-4">
            The severity of action depends on the nature and frequency of violations.
          </p>
        </section>

        <section className="bg-green-50 rounded-xl p-6">
          <h2 className="text-2xl font-semibold mb-4 text-green-800">Thank You!</h2>
          <p className="text-gray-700 leading-relaxed">
            By following these guidelines, you help make WeboAsk a valuable resource for everyone. 
            Thank you for being part of our community!
          </p>
        </section>
      </div>
    </div>
  );
}
