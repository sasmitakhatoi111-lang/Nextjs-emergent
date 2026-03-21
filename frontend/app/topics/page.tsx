import { Metadata } from 'next';
import { getDb } from '@/lib/db';
import { TopicsGrid } from '@/components/topics/TopicCard';

export const metadata: Metadata = {
  title: 'All Topics',
  description: 'Browse all topics on WeboAsk. Find questions and discussions in your areas of interest.',
  alternates: {
    canonical: '/topics'
  }
};

interface Topic {
  topic_id: string;
  name: string;
  slug: string;
  description?: string;
  question_count: number;
  followers_count: number;
  icon?: string;
  color?: string;
  is_featured?: boolean;
}

async function getTopics(): Promise<Topic[]> {
  try {
    const db = await getDb();
    const topics = await db.collection('topics')
      .find({}, { projection: { _id: 0 } })
      .sort({ question_count: -1 })
      .toArray();

    return topics as unknown as Topic[];
  } catch (error) {
    console.error('Topics fetch error:', error);
    return [];
  }
}

export default async function TopicsPage() {
  const topics = await getTopics();
  const featuredTopics = topics.filter(t => t.is_featured);
  const otherTopics = topics.filter(t => !t.is_featured);

  return (
    <div className="container mx-auto px-4 py-8" data-testid="topics-page">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Browse Topics</h1>
          <p className="text-gray-600">Find questions and discussions in your areas of interest</p>
        </div>
      </div>

      {/* Featured Topics */}
      {featuredTopics.length > 0 && (
        <section className="mb-12">
          <h2 className="text-xl font-semibold mb-4">Featured Topics</h2>
          <TopicsGrid topics={featuredTopics} />
        </section>
      )}

      {/* All Topics */}
      <section>
        <h2 className="text-xl font-semibold mb-4">All Topics</h2>
        {topics.length > 0 ? (
          <TopicsGrid topics={otherTopics.length > 0 ? otherTopics : topics} />
        ) : (
          <div className="text-center py-12 bg-white rounded-xl border">
            <p className="text-gray-600">No topics available yet.</p>
          </div>
        )}
      </section>
    </div>
  );
}
