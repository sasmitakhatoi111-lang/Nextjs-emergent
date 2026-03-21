"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/AuthProvider';
import { Badge } from '@/components/ui/badge';
import { Trophy, Lock, Loader2 } from 'lucide-react';

interface Achievement {
  achievement_id: string;
  name: string;
  description: string;
  icon: string;
  points: number;
  earned: boolean;
  earned_at: string | null;
}

export default function AchievementsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [stats, setStats] = useState({ total: 0, earned: 0, totalPoints: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }

    if (user) {
      fetchAchievements();
    }
  }, [user, authLoading, router]);

  const fetchAchievements = async () => {
    try {
      // First check for new achievements
      await fetch('/api/achievements', { 
        method: 'POST',
        credentials: 'include' 
      });

      // Then get all achievements
      const res = await fetch('/api/achievements', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setAchievements(data.achievements || []);
        setStats(data.stats || { total: 0, earned: 0, totalPoints: 0 });
      }
    } catch (error) {
      console.error('Failed to fetch achievements:', error);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="container mx-auto px-4 py-12 flex justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    );
  }

  if (!user) return null;

  const earnedAchievements = achievements.filter(a => a.earned);
  const lockedAchievements = achievements.filter(a => !a.earned);

  return (
    <div className="container mx-auto px-4 py-8" data-testid="achievements-page">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <Trophy className="h-16 w-16 mx-auto text-yellow-500 mb-4" />
          <h1 className="text-3xl font-bold mb-2">Your Achievements</h1>
          <p className="text-gray-600">Track your progress and unlock badges</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-xl border p-6 text-center">
            <div className="text-3xl font-bold text-purple-600">{stats.earned}</div>
            <div className="text-sm text-gray-600">Earned</div>
          </div>
          <div className="bg-white rounded-xl border p-6 text-center">
            <div className="text-3xl font-bold text-gray-400">{stats.total - stats.earned}</div>
            <div className="text-sm text-gray-600">Locked</div>
          </div>
          <div className="bg-white rounded-xl border p-6 text-center">
            <div className="text-3xl font-bold text-yellow-500">{stats.totalPoints}</div>
            <div className="text-sm text-gray-600">Points</div>
          </div>
        </div>

        {/* Progress */}
        <div className="bg-white rounded-xl border p-6 mb-8">
          <div className="flex items-center justify-between mb-2">
            <span className="font-medium">Overall Progress</span>
            <span className="text-sm text-gray-600">{stats.earned} / {stats.total}</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div 
              className="bg-gradient-to-r from-purple-600 to-pink-600 h-3 rounded-full transition-all duration-500"
              style={{ width: `${(stats.earned / stats.total) * 100}%` }}
            />
          </div>
        </div>

        {/* Earned Achievements */}
        {earnedAchievements.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Trophy className="h-5 w-5 text-yellow-500" />
              Earned ({earnedAchievements.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {earnedAchievements.map((achievement) => (
                <div 
                  key={achievement.achievement_id}
                  className="bg-white rounded-xl border p-4 flex items-center gap-4"
                >
                  <div className="text-4xl">{achievement.icon}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">{achievement.name}</h3>
                      <Badge variant="purple">{achievement.points} pts</Badge>
                    </div>
                    <p className="text-sm text-gray-600">{achievement.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Locked Achievements */}
        {lockedAchievements.length > 0 && (
          <div>
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Lock className="h-5 w-5 text-gray-400" />
              Locked ({lockedAchievements.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {lockedAchievements.map((achievement) => (
                <div 
                  key={achievement.achievement_id}
                  className="bg-gray-50 rounded-xl border border-dashed p-4 flex items-center gap-4 opacity-60"
                >
                  <div className="text-4xl grayscale">{achievement.icon}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-gray-500">{achievement.name}</h3>
                      <Badge variant="secondary">{achievement.points} pts</Badge>
                    </div>
                    <p className="text-sm text-gray-500">{achievement.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
