import { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/lib/db';
import { QuestionCard } from '@/components/questions/QuestionCard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Users, MessageSquare, Award } from 'lucide-react';

export const metadata: Metadata = {
  title: 'WeboAsk - Q&A Platform for Knowledge Sharing',
  description: 'WeboAsk is a community-driven Q&A platform where knowledge grows through collaboration. Ask questions, get answers, and share your expertise.',
  alternates: {
    canonical: '/'
  }
};

async function getHomeData() {
  try {
    const db = await getDb();

    // Get recent questions
    const questions = await db.collection('questions')
      .find({ is_deleted: { $ne: true } }, { projection: { _id: 0 } })
      .sort({ created_at: -1 })
      .limit(10)
      .toArray();

    // Get user info for questions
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

    // Get featured topics
    const topics = await db.collection('topics')
      .find({ is_featured: true }, { projection: { _id: 0 } })
      .sort({ question_count: -1 })
      .limit(6)
      .toArray();

    // Get stats
    const stats = {
      questions: await db.collection('questions').countDocuments({ is_deleted: { $ne: true } }),
      answers: await db.collection('answers').countDocuments({ is_deleted: { $ne: true } }),
      users: await db.collection('users').countDocuments({ is_deleted: { $ne: true } }),
      topics: await db.collection('topics').countDocuments()
    };

    return { questions: questionsWithUsers, topics, stats };
  } catch (error) {
    console.error('Home data fetch error:', error);
    return { questions: [], topics: [], stats: { questions: 0, answers: 0, users: 0, topics: 0 } };
  }
}

export default async function HomePage() {
  const { questions, topics, stats } = await getHomeData();

  return (
    <div className="min-h-screen" data-testid="home-page">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-purple-600 via-purple-700 to-pink-600 text-white py-16 md:py-24">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6" data-testid="hero-title">
            Get Answers, Share Knowledge
          </h1>
          <p className="text-xl md:text-2xl text-purple-100 mb-8 max-w-2xl mx-auto">
            Join our community of curious minds. Ask questions, share your expertise, and learn together.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/ask">
              <Button size="lg" className="bg-white text-purple-600 hover:bg-gray-100 text-lg px-8" data-testid="ask-question-hero-btn">
                Ask a Question
              </Button>
            </Link>
            <Link href="/topics">
              <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10 text-lg px-8" data-testid="explore-topics-btn">
                Explore Topics
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-8 border-b bg-white">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div className="flex flex-col items-center">
              <MessageSquare className="h-8 w-8 text-purple-600 mb-2" />
              <span className="text-2xl font-bold text-gray-900">{stats.questions.toLocaleString()}</span>
              <span className="text-sm text-gray-600">Questions</span>
            </div>
            <div className="flex flex-col items-center">
              <TrendingUp className="h-8 w-8 text-green-600 mb-2" />
              <span className="text-2xl font-bold text-gray-900">{stats.answers.toLocaleString()}</span>
              <span className="text-sm text-gray-600">Answers</span>
            </div>
            <div className="flex flex-col items-center">
              <Users className="h-8 w-8 text-blue-600 mb-2" />
              <span className="text-2xl font-bold text-gray-900">{stats.users.toLocaleString()}</span>
              <span className="text-sm text-gray-600">Members</span>
            </div>
            <div className="flex flex-col items-center">
              <Award className="h-8 w-8 text-amber-600 mb-2" />
              <span className="text-2xl font-bold text-gray-900">{stats.topics.toLocaleString()}</span>
              <span className="text-sm text-gray-600">Topics</span>
            </div>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold" data-testid="recent-questions-title">Recent Questions</h2>
              <Link href="/search?sort=newest">
                <Button variant="ghost" size="sm">View All</Button>
              </Link>
            </div>

            {questions.length > 0 ? (
              <div className="space-y-4" data-testid="questions-list">
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {questions.map((question: any) => (
                  <QuestionCard key={question.question_id} question={question} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-white rounded-xl border">
                <MessageSquare className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold mb-2">No questions yet</h3>
                <p className="text-gray-600 mb-4">Be the first to ask a question!</p>
                <Link href="/ask">
                  <Button>Ask a Question</Button>
                </Link>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Featured Topics */}
            {topics.length > 0 && (
              <div className="bg-white rounded-xl border p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-lg">Featured Topics</h3>
                  <Link href="/topics">
                    <Button variant="ghost" size="sm">All Topics</Button>
                  </Link>
                </div>
                <div className="space-y-3">
                  {topics.slice(0, 5).map((topic) => (
                    <Link
                      key={topic.topic_id}
                      href={`/topics/${topic.slug}`}
                      className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{topic.icon || '💬'}</span>
                        <span className="font-medium">{topic.name}</span>
                      </div>
                      <Badge variant="secondary">{topic.question_count}</Badge>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* How It Works */}
            <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl border p-6">
              <h3 className="font-semibold text-lg mb-4">How WeboAsk Works</h3>
              <div className="space-y-4">
                <div className="flex gap-3">
                  <div className="h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-bold text-sm flex-shrink-0">1</div>
                  <div>
                    <p className="font-medium">Ask a Question</p>
                    <p className="text-sm text-gray-600">Describe your problem clearly</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-bold text-sm flex-shrink-0">2</div>
                  <div>
                    <p className="font-medium">Get Answers</p>
                    <p className="text-sm text-gray-600">Community experts help you</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-bold text-sm flex-shrink-0">3</div>
                  <div>
                    <p className="font-medium">Share Knowledge</p>
                    <p className="text-sm text-gray-600">Help others & earn reputation</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
