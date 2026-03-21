import { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/lib/db';
import { QuestionCard } from '@/components/questions/QuestionCard';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Search } from 'lucide-react';

interface Props {
  searchParams: Promise<{ q?: string; topic?: string; sort?: string }>;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  const query = params.q;
  
  return {
    title: query ? `Search: ${query}` : 'Search Questions',
    description: query 
      ? `Search results for "${query}" on WeboAsk` 
      : 'Search questions and discussions on WeboAsk',
  };
}

async function searchQuestions(query?: string, topic?: string, sort?: string) {
  if (!query && !topic) return [];

  try {
    const db = await getDb();
    
    const filter: Record<string, unknown> = { is_deleted: { $ne: true } };
    
    if (query) {
      filter.$or = [
        { title: { $regex: query, $options: 'i' } },
        { content: { $regex: query, $options: 'i' } },
        { tags: { $in: [query.toLowerCase()] } }
      ];
    }
    
    if (topic) {
      filter['topic.slug'] = topic;
    }

    let sortQuery: Record<string, 1 | -1> = { created_at: -1 };
    if (sort === 'popular') {
      sortQuery = { like_count: -1, view_count: -1 };
    } else if (sort === 'relevant' && query) {
      // For relevance, we'd ideally use text search, but simple recency works for now
      sortQuery = { created_at: -1 };
    }

    const questions = await db.collection('questions')
      .find(filter, { projection: { _id: 0 } })
      .sort(sortQuery)
      .limit(20)
      .toArray();

    // Get users
    const userIds = [...new Set(questions.map(q => q.user_id))];
    const users = await db.collection('users')
      .find({ user_id: { $in: userIds } }, { projection: { _id: 0, password: 0 } })
      .toArray();
    const userMap = new Map(users.map(u => [u.user_id, u]));

    return questions.map(q => ({
      ...q,
      user: userMap.get(q.user_id) ? {
        username: userMap.get(q.user_id)?.username,
        avatar_url: userMap.get(q.user_id)?.avatar_url,
        reputation: userMap.get(q.user_id)?.reputation
      } : null
    }));
  } catch (error) {
    console.error('Search error:', error);
    return [];
  }
}

export default async function SearchPage({ searchParams }: Props) {
  const params = await searchParams;
  const { q, topic, sort } = params;
  const questions = await searchQuestions(q, topic, sort);

  return (
    <div className="container mx-auto px-4 py-8" data-testid="search-page">
      <div className="max-w-4xl mx-auto">
        {/* Search Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-4">Search Questions</h1>
          
          <form className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                name="q"
                type="search"
                placeholder="Search questions..."
                defaultValue={q}
                className="pl-10 h-12 text-lg"
                data-testid="search-input"
              />
            </div>
            <Button type="submit" size="lg" data-testid="search-submit-btn">
              Search
            </Button>
          </form>
        </div>

        {/* Results */}
        {q ? (
          <>
            <div className="flex items-center justify-between mb-6">
              <p className="text-gray-600">
                {questions.length} {questions.length === 1 ? 'result' : 'results'} for &quot;{q}&quot;
              </p>
              <div className="flex gap-2">
                <Link href={`/search?q=${q}&sort=newest`}>
                  <Badge variant={sort !== 'popular' ? 'default' : 'secondary'} className="cursor-pointer">
                    Newest
                  </Badge>
                </Link>
                <Link href={`/search?q=${q}&sort=popular`}>
                  <Badge variant={sort === 'popular' ? 'default' : 'secondary'} className="cursor-pointer">
                    Popular
                  </Badge>
                </Link>
              </div>
            </div>

            {questions.length > 0 ? (
              <div className="space-y-4" data-testid="search-results">
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {questions.map((question: any) => (
                  <QuestionCard key={question.question_id} question={question} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-white rounded-xl border">
                <Search className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold mb-2">No results found</h3>
                <p className="text-gray-600 mb-4">Try different keywords or browse topics</p>
                <Link href="/topics">
                  <Button variant="outline">Browse Topics</Button>
                </Link>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12 bg-white rounded-xl border">
            <Search className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Search WeboAsk</h3>
            <p className="text-gray-600">Enter keywords to find questions and discussions</p>
          </div>
        )}
      </div>
    </div>
  );
}
