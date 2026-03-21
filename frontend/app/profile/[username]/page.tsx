import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getDb } from '@/lib/db';
import { QuestionCard } from '@/components/questions/QuestionCard';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDate } from '@/lib/utils';
import { 
  MapPin, 
  Briefcase, 
  GraduationCap, 
  Globe, 
  Calendar,
  MessageSquare,
  CheckCircle
} from 'lucide-react';

interface Props {
  params: Promise<{ username: string }>;
}

async function getUserData(username: string) {
  const db = await getDb();

  const user = await db.collection('users').findOne(
    { username: username.toLowerCase(), is_deleted: { $ne: true } },
    { projection: { _id: 0, password: 0 } }
  );

  if (!user) return null;

  // Get user's questions
  const questions = await db.collection('questions')
    .find({ user_id: user.user_id, is_deleted: { $ne: true } }, { projection: { _id: 0 } })
    .sort({ created_at: -1 })
    .limit(10)
    .toArray();

  // Get user's answers
  const answers = await db.collection('answers')
    .find({ user_id: user.user_id, is_deleted: { $ne: true } }, { projection: { _id: 0 } })
    .sort({ created_at: -1 })
    .limit(10)
    .toArray();

  // Get questions for answers
  const questionIds = answers.map(a => a.question_id);
  const answerQuestions = await db.collection('questions')
    .find({ question_id: { $in: questionIds } }, { projection: { _id: 0, title: 1, slug: 1, question_id: 1 } })
    .toArray();
  const questionMap = new Map(answerQuestions.map(q => [q.question_id, q]));

  const answersWithQuestions = answers.map(a => ({
    ...a,
    question: questionMap.get(a.question_id)
  }));

  // Get stats
  const stats = {
    questions: await db.collection('questions').countDocuments({ user_id: user.user_id, is_deleted: { $ne: true } }),
    answers: await db.collection('answers').countDocuments({ user_id: user.user_id, is_deleted: { $ne: true } }),
    accepted: await db.collection('answers').countDocuments({ user_id: user.user_id, is_accepted: true, is_deleted: { $ne: true } })
  };

  return { user, questions, answers: answersWithQuestions, stats };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const data = await getUserData(username);

  if (!data) {
    return { title: 'User Not Found' };
  }

  const { user } = data;
  return {
    title: `${user.full_name || user.username} (@${user.username})`,
    description: user.bio || `View ${user.username}'s profile, questions, and answers on WeboAsk.`,
    alternates: {
      canonical: `/profile/${username}`
    },
    openGraph: {
      title: `${user.full_name || user.username} - WeboAsk`,
      description: user.bio || `${user.username}'s profile on WeboAsk`,
      type: 'profile',
    }
  };
}

export default async function ProfilePage({ params }: Props) {
  const { username } = await params;
  const data = await getUserData(username);

  if (!data) {
    notFound();
  }

  const { user, questions, answers, stats } = data;

  // JSON-LD for Person schema
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: user.full_name || user.username,
    alternateName: user.username,
    description: user.bio,
    url: `${process.env.NEXT_PUBLIC_APP_URL}/profile/${username}`,
    image: user.avatar_url
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="container mx-auto px-4 py-8" data-testid="profile-page">
        {/* Profile Header */}
        <div className="bg-white rounded-xl border p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-6">
            <Avatar className="h-24 w-24 md:h-32 md:w-32">
              <AvatarImage src={user.avatar_url} />
              <AvatarFallback className="text-3xl">{user.username?.[0]?.toUpperCase()}</AvatarFallback>
            </Avatar>

            <div className="flex-1">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold">{user.full_name || user.username}</h1>
                  <p className="text-gray-600">@{user.username}</p>
                  {user.bio && <p className="mt-2 text-gray-700">{user.bio}</p>}
                </div>
                <div className="text-center md:text-right">
                  <div className="text-3xl font-bold text-gradient">{user.reputation}</div>
                  <div className="text-sm text-gray-600">reputation</div>
                </div>
              </div>

              {/* Meta info */}
              <div className="flex flex-wrap gap-4 mt-4 text-sm text-gray-600">
                {user.current_city && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {user.current_city}
                  </span>
                )}
                {user.employment && (
                  <span className="flex items-center gap-1">
                    <Briefcase className="h-4 w-4" />
                    {user.employment}
                  </span>
                )}
                {user.education && (
                  <span className="flex items-center gap-1">
                    <GraduationCap className="h-4 w-4" />
                    {user.education}
                  </span>
                )}
                {user.website && (
                  <a href={user.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-purple-600 hover:underline">
                    <Globe className="h-4 w-4" />
                    Website
                  </a>
                )}
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  Joined {formatDate(user.created_at)}
                </span>
              </div>

              {/* Stats */}
              <div className="flex gap-6 mt-4">
                <div className="text-center">
                  <div className="text-xl font-bold">{stats.questions}</div>
                  <div className="text-sm text-gray-600">questions</div>
                </div>
                <div className="text-center">
                  <div className="text-xl font-bold">{stats.answers}</div>
                  <div className="text-sm text-gray-600">answers</div>
                </div>
                <div className="text-center">
                  <div className="text-xl font-bold text-green-600">{stats.accepted}</div>
                  <div className="text-sm text-gray-600">accepted</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Activity Tabs */}
        <Tabs defaultValue="questions">
          <TabsList>
            <TabsTrigger value="questions">Questions ({stats.questions})</TabsTrigger>
            <TabsTrigger value="answers">Answers ({stats.answers})</TabsTrigger>
          </TabsList>

          <TabsContent value="questions" className="mt-6">
            {questions.length > 0 ? (
              <div className="space-y-4">
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {questions.map((question: any) => (
                  <QuestionCard 
                    key={question.question_id} 
                    question={{
                      ...question,
                      user: {
                        username: user.username,
                        avatar_url: user.avatar_url,
                        reputation: user.reputation
                      }
                    }} 
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-white rounded-xl border">
                <MessageSquare className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <p className="text-gray-600">No questions yet</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="answers" className="mt-6">
            {answers.length > 0 ? (
              <div className="space-y-4">
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {answers.map((answer: any) => (
                  <div key={answer.answer_id} className="bg-white rounded-xl border p-4">
                    <div className="flex items-start gap-3">
                      {answer.is_accepted && (
                        <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1">
                        {answer.question && (
                          <Link 
                            href={`/questions/${answer.question.slug}`}
                            className="font-medium hover:text-purple-600 line-clamp-1"
                          >
                            {answer.question.title}
                          </Link>
                        )}
                        <div 
                          className="text-sm text-gray-600 mt-2 line-clamp-2"
                          dangerouslySetInnerHTML={{ __html: answer.content }}
                        />
                        <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                          <span>{answer.like_count} likes</span>
                          <span>{formatDate(answer.created_at)}</span>
                          {answer.is_accepted && (
                            <Badge variant="green">Accepted</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-white rounded-xl border">
                <CheckCircle className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <p className="text-gray-600">No answers yet</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}
