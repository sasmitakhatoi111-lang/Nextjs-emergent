import { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/lib/db';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Trophy, Medal, Award } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Leaderboard',
  description: 'Top contributors on WeboAsk ranked by reputation.',
  alternates: {
    canonical: '/leaderboard'
  }
};

async function getLeaderboard() {
  try {
    const db = await getDb();
    
    const users = await db.collection('users')
      .find({ is_deleted: { $ne: true } }, { projection: { _id: 0, password: 0 } })
      .sort({ reputation: -1 })
      .limit(50)
      .toArray();

    return users;
  } catch (error) {
    console.error('Leaderboard fetch error:', error);
    return [];
  }
}

export default async function LeaderboardPage() {
  const users = await getLeaderboard();

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="h-6 w-6 text-yellow-500" />;
    if (rank === 2) return <Medal className="h-6 w-6 text-gray-400" />;
    if (rank === 3) return <Award className="h-6 w-6 text-amber-600" />;
    return <span className="text-lg font-bold text-gray-400">{rank}</span>;
  };

  return (
    <div className="container mx-auto px-4 py-8" data-testid="leaderboard-page">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <Trophy className="h-12 w-12 mx-auto text-yellow-500 mb-4" />
          <h1 className="text-3xl font-bold mb-2">Leaderboard</h1>
          <p className="text-gray-600">Top contributors ranked by reputation</p>
        </div>

        {users.length > 0 ? (
          <div className="bg-white rounded-xl border overflow-hidden">
            {users.map((user, index) => (
              <Link
                key={user.user_id}
                href={`/profile/${user.username}`}
                className={`flex items-center gap-4 p-4 hover:bg-gray-50 transition-colors ${
                  index !== users.length - 1 ? 'border-b' : ''
                } ${index < 3 ? 'bg-gradient-to-r from-yellow-50/50 to-transparent' : ''}`}
              >
                <div className="w-10 flex items-center justify-center">
                  {getRankIcon(index + 1)}
                </div>
                
                <Avatar className="h-12 w-12">
                  <AvatarImage src={user.avatar_url} />
                  <AvatarFallback>{user.username?.[0]?.toUpperCase()}</AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0">
                  <p className="font-medium">{user.full_name || user.username}</p>
                  <p className="text-sm text-gray-500">@{user.username}</p>
                </div>

                <div className="text-right">
                  <p className="text-xl font-bold text-gradient">{user.reputation}</p>
                  <p className="text-xs text-gray-500">reputation</p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-xl border">
            <Trophy className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600">No users yet. Be the first to join!</p>
          </div>
        )}
      </div>
    </div>
  );
}
