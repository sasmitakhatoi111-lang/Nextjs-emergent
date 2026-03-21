import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getDb } from '@/lib/db';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDate } from '@/lib/utils';
import { ProfileContent } from './ProfileContent';
import { AnswersContent } from './AnswersContent';
import { 
  MapPin, 
  Briefcase, 
  GraduationCap, 
  Globe, 
  Calendar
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

  return {
    user,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    questions: questions as any as Question[],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    answers: answersWithQuestions as any as Answer[],
    stats
  };
}

interface Question {
  question_id: string;
  title: string;
  slug: string;
  content: string;
  topic?: { name: string; slug: string };
  tags?: string[];
  view_count: number;
  like_count: number;
  answer_count: number;
  created_at: string;
  user?: {
    username: string;
    avatar_url?: string;
    reputation: number;
  };
}

interface Answer {
  answer_id: string;
  content: string;
  like_count: number;
  is_accepted: boolean;
  created_at: string;
  question?: {
    title: string;
    slug: string;
    question_id: string;
  };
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
      canonical: `/u/${username}`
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
    url: `${process.env.NEXT_PUBLIC_APP_URL}/u/${username}`,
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
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-6">
            <Avatar className="h-24 w-24 md:h-32 md:w-32">
              <AvatarImage src={user.avatar_url} />
              <AvatarFallback className="text-3xl bg-gradient-to-br from-purple-500 to-pink-500 text-white">
                {user.username?.[0]?.toUpperCase()}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold dark:text-white">{user.full_name || user.username}</h1>
                  <p className="text-gray-600 dark:text-gray-400">@{user.username}</p>
                  {user.bio && <p className="mt-2 text-gray-700 dark:text-gray-300">{user.bio}</p>}
                </div>
                <div className="text-center md:text-right">
                  <div className="text-3xl font-bold text-gradient">{user.reputation}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">reputation</div>
                </div>
              </div>

              {/* Meta info */}
              <div className="flex flex-wrap gap-4 mt-4 text-sm text-gray-600 dark:text-gray-400">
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
                  <a href={user.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-purple-600 dark:text-purple-400 hover:underline">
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
                  <div className="text-xl font-bold dark:text-white">{stats.questions}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">questions</div>
                </div>
                <div className="text-center">
                  <div className="text-xl font-bold dark:text-white">{stats.answers}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">answers</div>
                </div>
                <div className="text-center">
                  <div className="text-xl font-bold text-green-600 dark:text-green-400">{stats.accepted}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">accepted</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Activity Tabs with Edit/Delete functionality */}
        <Tabs defaultValue="questions">
          <TabsList>
            <TabsTrigger value="questions">Questions ({stats.questions})</TabsTrigger>
            <TabsTrigger value="answers">Answers ({stats.answers})</TabsTrigger>
          </TabsList>

          <TabsContent value="questions" className="mt-6">
            <ProfileContent
              profileUserId={user.user_id}
              questions={questions}
            />
          </TabsContent>

          <TabsContent value="answers" className="mt-6">
            <AnswersContent
              profileUserId={user.user_id}
              answers={answers}
            />
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}
