import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getDb } from '@/lib/db';
import { QuestionCard } from '@/components/questions/QuestionCard';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Users, MessageSquare, ChevronRight, Home } from 'lucide-react';

interface Props {
  params: Promise<{ slug: string }>;
}

async function getTopicData(slug: string) {
  const db = await getDb();

  const topic = await db.collection('topics').findOne(
    { slug },
    { projection: { _id: 0 } }
  );

  if (!topic) return null;

  // Get questions in topic
  const questions = await db.collection('questions')
    .find({ 'topic.slug': slug, is_deleted: { $ne: true } }, { projection: { _id: 0 } })
    .sort({ created_at: -1 })
    .limit(20)
    .toArray();

  // Get users for questions
  const userIds = [...new Set(questions.map(q => q.user_id))];
  const users = await db.collection('users')
    .find({ user_id: { $in: userIds } }, { projection: { _id: 0, password: 0 } })
    .toArray();
  const userMap = new Map(users.map(u => [u.user_id, u]));

  const questionsWithUsers = questions.map(q => ({
    ...q,
    user: userMap.get(q.user_id) ? {
      username: userMap.get(q.user_id)?.username,
      avatar_url: userMap.get(q.user_id)?.avatar_url,
      reputation: userMap.get(q.user_id)?.reputation
    } : null
  }));

  // Get top contributors
  const contributors = await db.collection('questions').aggregate([
    { $match: { 'topic.slug': slug, is_deleted: { $ne: true } } },
    { $group: { _id: '$user_id', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 5 }
  ]).toArray();

  const contributorIds = contributors.map(c => c._id);
  const contributorUsers = await db.collection('users')
    .find({ user_id: { $in: contributorIds } }, { projection: { _id: 0, password: 0 } })
    .toArray();

  const topContributors = contributorUsers.map(u => ({
    ...u,
    question_count: contributors.find(c => c._id === u.user_id)?.count || 0
  }));

  return { topic, questions: questionsWithUsers, topContributors };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getTopicData(slug);

  if (!data) {
    return { title: 'Topic Not Found' };
  }

  const { topic } = data;
  return {
    title: `${topic.name} - Questions & Discussions`,
    description: topic.description || `Browse questions and discussions about ${topic.name} on WeboAsk.`,
    alternates: {
      canonical: `/t/${slug}`
    },
    openGraph: {
      title: `${topic.name} - WeboAsk`,
      description: topic.description || `Browse questions about ${topic.name}`,
    }
  };
}

export default async function TopicPage({ params }: Props) {
  const { slug } = await params;
  const data = await getTopicData(slug);

  if (!data) {
    notFound();
  }

  const { topic, questions, topContributors } = data;
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://weboask.com';

  // BreadcrumbList JSON-LD for SEO
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: baseUrl
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Topics',
        item: `${baseUrl}/topics`
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: topic.name
      }
    ]
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <div className="container mx-auto px-4 py-6" data-testid="topic-page">
        {/* Breadcrumb */}
        <nav 
          className="flex items-center gap-1.5 text-xs sm:text-sm text-gray-500 mb-6"
          aria-label="Breadcrumb"
          data-testid="breadcrumb-nav"
        >
          <Link href="/" className="hover:text-purple-600 flex items-center gap-1">
            <Home className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Home</span>
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
          <Link href="/topics" className="hover:text-purple-600">Topics</Link>
          <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
          <span className="text-gray-400 truncate max-w-[150px] sm:max-w-none">{topic.name}</span>
        </nav>

      {/* Topic Header */}
      <div className="bg-white rounded-xl border p-6 mb-6">
        <div className="flex items-start gap-4">
          <div 
            className="h-16 w-16 rounded-xl flex items-center justify-center text-3xl"
            style={{ backgroundColor: topic.color || '#f3e8ff' }}
          >
            {topic.icon || '💬'}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <h1 className="text-2xl md:text-3xl font-bold">{topic.name}</h1>
              {topic.is_featured && <Badge variant="purple">Featured</Badge>}
            </div>
            <p className="text-gray-600 mb-4">{topic.description || `Questions about ${topic.name}`}</p>
            <div className="flex items-center gap-6 text-sm">
              <span className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-purple-600" />
                <strong>{topic.question_count}</strong> questions
              </span>
              <span className="flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-600" />
                <strong>{topic.follower_count}</strong> followers
              </span>
            </div>
          </div>
          <Link href={`/ask?topic=${slug}`}>
            <Button>Ask Question</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Questions */}
        <div className="lg:col-span-2">
          <h2 className="text-xl font-semibold mb-4">Questions in {topic.name}</h2>
          {questions.length > 0 ? (
            <div className="space-y-4">
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {questions.map((question: any) => (
                <QuestionCard key={question.question_id} question={question} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-white rounded-xl border">
              <MessageSquare className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-600 mb-4">No questions in this topic yet</p>
              <Link href={`/ask?topic=${slug}`}>
                <Button>Ask the first question</Button>
              </Link>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Top Contributors */}
          {topContributors.length > 0 && (
            <div className="bg-white rounded-xl border p-6">
              <h3 className="font-semibold mb-4">Top Contributors</h3>
              <div className="space-y-3">
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {topContributors.map((user: any) => (
                  <Link
                    key={user.user_id}
                    href={`/u/${user.username}`}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={user.avatar_url} />
                      <AvatarFallback>{user.username?.[0]?.toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{user.username}</p>
                      <p className="text-sm text-gray-500">{user.question_count} questions</p>
                    </div>
                    <span className="text-purple-600 font-medium">{user.reputation}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
    </>
  );
}
