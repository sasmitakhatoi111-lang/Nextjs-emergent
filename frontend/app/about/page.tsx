import { Metadata } from 'next';
import Link from 'next/link';
import { Users, MessageSquare, Award, Globe } from 'lucide-react';

export const metadata: Metadata = {
  title: 'About Us',
  description: 'Learn about WeboAsk - A community-driven Q&A platform where knowledge grows through collaboration.',
};

export default function AboutPage() {
  const stats = [
    { label: 'Active Users', value: '10K+', icon: Users },
    { label: 'Questions Asked', value: '50K+', icon: MessageSquare },
    { label: 'Answers Given', value: '150K+', icon: Award },
    { label: 'Topics', value: '20+', icon: Globe },
  ];

  return (
    <div className="min-h-screen" data-testid="about-page">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-purple-600 to-pink-600 text-white py-20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">About WeboAsk</h1>
          <p className="text-xl md:text-2xl opacity-90 max-w-3xl mx-auto">
            A community-driven Q&A platform where knowledge grows through collaboration
          </p>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-100 rounded-full mb-4">
                  <stat.icon className="h-8 w-8 text-purple-600" />
                </div>
                <div className="text-3xl font-bold text-gray-900">{stat.value}</div>
                <div className="text-gray-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4 max-w-4xl">
          <h2 className="text-3xl font-bold text-center mb-8">Our Mission</h2>
          <div className="prose prose-lg max-w-none text-gray-700">
            <p>
              WeboAsk was founded with a simple belief: everyone has knowledge worth sharing, 
              and everyone has questions worth asking. Our mission is to connect curious minds 
              with knowledgeable people, creating a global community where learning never stops.
            </p>
            <p className="mt-4">
              We're building more than just a Q&A platform – we're building a community where 
              diverse perspectives come together, where expertise is recognized and rewarded, 
              and where the joy of learning and helping others drives everything we do.
            </p>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4 max-w-5xl">
          <h2 className="text-3xl font-bold text-center mb-12">Our Values</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-purple-50 rounded-xl p-6">
              <h3 className="text-xl font-semibold mb-3 text-purple-800">Quality Over Quantity</h3>
              <p className="text-gray-700">
                We prioritize thoughtful, well-researched answers over quick responses. 
                Quality knowledge benefits everyone.
              </p>
            </div>
            <div className="bg-pink-50 rounded-xl p-6">
              <h3 className="text-xl font-semibold mb-3 text-pink-800">Inclusive Community</h3>
              <p className="text-gray-700">
                Everyone is welcome here, regardless of background or experience level. 
                We celebrate diversity in thought and perspective.
              </p>
            </div>
            <div className="bg-blue-50 rounded-xl p-6">
              <h3 className="text-xl font-semibold mb-3 text-blue-800">Continuous Learning</h3>
              <p className="text-gray-700">
                We believe in lifelong learning. Every question is an opportunity, 
                and every answer is a chance to grow.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4 max-w-5xl">
          <h2 className="text-3xl font-bold text-center mb-12">What Makes Us Different</h2>
          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-xl font-semibold mb-2">Reputation System</h3>
              <p className="text-gray-700">
                Earn reputation for helpful contributions. Your reputation reflects the value 
                you bring to the community and unlocks additional privileges.
              </p>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-xl font-semibold mb-2">Topic Organization</h3>
              <p className="text-gray-700">
                Questions are organized into topics, making it easy to find and follow 
                subjects you're interested in.
              </p>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-xl font-semibold mb-2">Achievement System</h3>
              <p className="text-gray-700">
                Earn badges and achievements for your contributions. Celebrate milestones 
                and showcase your expertise.
              </p>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-xl font-semibold mb-2">Rich Text Editor</h3>
              <p className="text-gray-700">
                Format your questions and answers with rich text, code blocks, images, 
                and more for clearer communication.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-gradient-to-br from-purple-600 to-pink-600 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-6">Join Our Community</h2>
          <p className="text-xl opacity-90 mb-8 max-w-2xl mx-auto">
            Whether you're here to ask questions or share knowledge, you're welcome at WeboAsk.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link 
              href="/signup" 
              className="inline-block bg-white text-purple-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
            >
              Get Started
            </Link>
            <Link 
              href="/topics" 
              className="inline-block border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white/10 transition-colors"
            >
              Browse Topics
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
