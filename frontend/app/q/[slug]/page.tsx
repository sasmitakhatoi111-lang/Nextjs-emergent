import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getDb } from '@/lib/db';
import { generateMetaDescription, formatDate, stripHtml } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Eye, 
  MessageSquare, 
  Bookmark,
  ChevronRight,
  Home
} from 'lucide-react';
import { QuestionPageClient } from './QuestionPageClient';
import { QuestionVoteButton } from '@/components/questions/QuestionVoteButton';
import { ShareButton } from '@/components/ShareButton';

interface Props {
  params: Promise<{ slug: string }>;
}

async function getQuestionData(slug: string): Promise<{
  question: {
    question_id: string;
    title: string;
    slug: string;
    content: string;
    topic?: { name: string; slug: string };
    tags?: string[];
    view_count: number;
    like_count: number;
    answer_count: number;
    has_accepted_answer: boolean;
    created_at: string;
    updated_at: string;
    user: {
      user_id: string;
      username: string;
      full_name?: string;
      avatar_url?: string;
      reputation: number;
      bio?: string;
    } | null;
  };
  answers: Array<{
    answer_id: string;
    content: string;
    like_count: number;
    is_accepted: boolean;
    created_at: string;
    user: {
      user_id: string;
      username: string;
      avatar_url?: string;
      reputation: number;
    } | null;
  }>;
  relatedQuestions: Array<{
    question_id: string;
    title: string;
    slug: string;
    answer_count: number;
    like_count: number;
  }>;
} | null> {
  const db = await getDb();

  const question = await db.collection('questions').findOne(
    { slug, is_deleted: { $ne: true } },
    { projection: { _id: 0 } }
  );

  if (!question) return null;

  // Increment view count
  await db.collection('questions').updateOne(
    { slug },
    { $inc: { view_count: 1 } }
  );

  // Get user info
  const user = await db.collection('users').findOne(
    { user_id: question.user_id },
    { projection: { _id: 0, password: 0 } }
  );

  // Get answers
  const answers = await db.collection('answers')
    .find({ question_id: question.question_id, is_deleted: { $ne: true } }, { projection: { _id: 0 } })
    .sort({ is_accepted: -1, like_count: -1, created_at: -1 })
    .toArray();

  // Get answer users
  const answerUserIds = [...new Set(answers.map(a => a.user_id))];
  const answerUsers = await db.collection('users')
    .find({ user_id: { $in: answerUserIds } }, { projection: { _id: 0, password: 0 } })
    .toArray();
  const answerUserMap = new Map(answerUsers.map(u => [u.user_id, u]));

  const answersWithUsers = answers.map(a => ({
    ...a,
    user: answerUserMap.get(a.user_id) ? {
      user_id: answerUserMap.get(a.user_id)?.user_id,
      username: answerUserMap.get(a.user_id)?.username,
      avatar_url: answerUserMap.get(a.user_id)?.avatar_url,
      reputation: answerUserMap.get(a.user_id)?.reputation
    } : null
  }));

  // Get related questions
  const relatedQuestions = await db.collection('questions')
    .find({
      slug: { $ne: slug },
      is_deleted: { $ne: true },
      $or: [
        { 'topic.slug': question.topic?.slug },
        { tags: { $in: question.tags || [] } }
      ]
    }, { projection: { _id: 0, content: 0 } })
    .limit(5)
    .toArray();

  return {
    question: {
      ...question,
      view_count: question.view_count + 1,
      user: user ? {
        user_id: user.user_id,
        username: user.username,
        full_name: user.full_name,
        avatar_url: user.avatar_url,
        reputation: user.reputation,
        bio: user.bio
      } : null
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    answers: answersWithUsers as any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    relatedQuestions: relatedQuestions as any
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getQuestionData(slug);

  if (!data) {
    return {
      title: 'Question Not Found'
    };
  }

  const { question } = data;
  const description = generateMetaDescription(question.content, 160);
  const url = `${process.env.NEXT_PUBLIC_APP_URL}/q/${slug}`;

  return {
    title: question.title,
    description,
    alternates: {
      canonical: `/q/${slug}`
    },
    openGraph: {
      title: question.title,
      description,
      url,
      type: 'article',
      publishedTime: question.created_at,
      modifiedTime: question.updated_at,
      authors: question.user?.username ? [question.user.username] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: question.title,
      description,
    },
  };
}

export default async function QuestionPage({ params }: Props) {
  const { slug } = await params;
  const data = await getQuestionData(slug);

  if (!data) {
    notFound();
  }

  const { question, answers, relatedQuestions } = data;

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://weboask.com';

  // Generate BreadcrumbList JSON-LD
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
      ...(question.topic ? [{
        '@type': 'ListItem',
        position: 2,
        name: question.topic.name,
        item: `${baseUrl}/t/${question.topic.slug}`
      }] : []),
      {
        '@type': 'ListItem',
        position: question.topic ? 3 : 2,
        name: question.title
      }
    ]
  };

  // Generate JSON-LD structured data
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'QAPage',
    mainEntity: {
      '@type': 'Question',
      name: question.title,
      text: stripHtml(question.content).slice(0, 500),
      answerCount: answers.length,
      upvoteCount: question.like_count,
      dateCreated: question.created_at,
      author: question.user ? {
        '@type': 'Person',
        name: question.user.username
      } : undefined,
      acceptedAnswer: answers.find(a => a.is_accepted) ? {
        '@type': 'Answer',
        text: stripHtml(answers.find(a => a.is_accepted)?.content || '').slice(0, 500),
        dateCreated: answers.find(a => a.is_accepted)?.created_at,
        upvoteCount: answers.find(a => a.is_accepted)?.like_count,
        author: answers.find(a => a.is_accepted)?.user ? {
          '@type': 'Person',
          name: answers.find(a => a.is_accepted)?.user?.username
        } : undefined
      } : undefined,
      suggestedAnswer: answers.filter(a => !a.is_accepted).slice(0, 5).map(a => ({
        '@type': 'Answer',
        text: stripHtml(a.content).slice(0, 500),
        dateCreated: a.created_at,
        upvoteCount: a.like_count,
        author: a.user ? {
          '@type': 'Person',
          name: a.user.username
        } : undefined
      }))
    }
  };

  return (
    <>
      {/* BreadcrumbList Schema for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {/* QAPage Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="container mx-auto px-4 py-6" data-testid="question-page">
        {/* Breadcrumb Navigation */}
        <nav 
          className="flex items-center gap-1.5 text-xs sm:text-sm text-gray-500 mb-6" 
          aria-label="Breadcrumb"
          data-testid="breadcrumb-nav"
        >
          <Link 
            href="/" 
            className="hover:text-purple-600 transition-colors flex items-center gap-1 flex-shrink-0"
          >
            <Home className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Home</span>
          </Link>
          {question.topic && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
              <Link 
                href={`/t/${question.topic.slug}`} 
                className="hover:text-purple-600 transition-colors truncate max-w-[120px] sm:max-w-none"
              >
                {question.topic.name}
              </Link>
            </>
          )}
          {/* Question title - hidden on mobile for minimal breadcrumb */}
          <span className="hidden sm:flex items-center gap-1.5">
            <ChevronRight className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
            <span className="text-gray-400 truncate max-w-[200px] lg:max-w-[400px]">
              {question.title}
            </span>
          </span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Question Card */}
            <article className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6" data-testid="question-detail">
              <header className="mb-6">
                <h1 className="text-2xl md:text-3xl font-bold mb-4 dark:text-white" data-testid="question-title">
                  {question.title}
                </h1>
                
                <div className="flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400 mb-4">
                  <span className="flex items-center gap-1">
                    <Eye className="h-4 w-4" />
                    {question.view_count} views
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageSquare className="h-4 w-4" />
                    {answers.length} answers
                  </span>
                  <span>Asked {formatDate(question.created_at)}</span>
                </div>

                {/* Vote Buttons */}
                <div className="mb-4">
                  <QuestionVoteButton 
                    questionId={question.question_id}
                    initialUpvotes={question.like_count}
                    initialDownvotes={0}
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {question.topic && (
                    <Link href={`/t/${question.topic.slug}`}>
                      <Badge variant="purple" className="cursor-pointer hover:opacity-80">
                        {question.topic.name}
                      </Badge>
                    </Link>
                  )}
                  {question.tags?.map((tag: string) => (
                    <Badge key={tag} variant="secondary">{tag}</Badge>
                  ))}
                </div>
              </header>

              {/* Question Content */}
              <div 
                className="question-content mb-6"
                dangerouslySetInnerHTML={{ __html: question.content }}
                data-testid="question-content"
              />

              {/* Author Info */}
              {question.user && (
                <footer className="flex items-center justify-between pt-6 border-t border-gray-200 dark:border-gray-700">
                  <Link 
                    href={`/u/${question.user.username}`}
                    className="flex items-center gap-3 hover:opacity-80 transition-opacity"
                  >
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={question.user.avatar_url} />
                      <AvatarFallback className="bg-gradient-to-br from-purple-500 to-pink-500 text-white">{question.user.username?.[0]?.toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium dark:text-white">{question.user.full_name || question.user.username}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        @{question.user.username} · <span className="text-purple-600 dark:text-purple-400 font-medium">{question.user.reputation} rep</span>
                      </p>
                    </div>
                  </Link>

                  <div className="flex items-center gap-2">
                    <ShareButton 
                      title={question.title}
                      description={stripHtml(question.content).slice(0, 200)}
                    />
                    <Button variant="ghost" size="sm">
                      <Bookmark className="h-4 w-4 mr-1" />
                      Save
                    </Button>
                  </div>
                </footer>
              )}
            </article>

            {/* Answers Section */}
            <QuestionPageClient 
              questionId={question.question_id}
              questionUserId={question.user?.user_id}
              initialAnswers={answers}
            />
          </div>

          {/* Sidebar */}
          <aside className="space-y-6">
            {/* Related Questions */}
            {relatedQuestions.length > 0 && (
              <div className="bg-white rounded-xl border p-6">
                <h3 className="font-semibold text-lg mb-4">Related Questions</h3>
                <div className="space-y-3">
                  {relatedQuestions.map((q) => (
                    <Link
                      key={q.question_id}
                      href={`/q/${q.slug}`}
                      className="block p-3 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <p className="font-medium text-sm line-clamp-2 hover:text-purple-600">
                        {q.title}
                      </p>
                      <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
                        <span>{q.answer_count} answers</span>
                        <span>·</span>
                        <span>{q.like_count} likes</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl border p-6">
              <h3 className="font-semibold text-lg mb-4">Need More Help?</h3>
              <p className="text-sm text-gray-600 mb-4">
                Can&apos;t find what you&apos;re looking for? Ask your own question!
              </p>
              <Link href="/ask">
                <Button className="w-full">Ask a Question</Button>
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
