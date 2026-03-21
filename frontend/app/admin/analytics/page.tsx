"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/AuthProvider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  MessageSquare, 
  HelpCircle,
  AlertTriangle,
  ChevronLeft,
  Loader2,
  Trophy
} from 'lucide-react';
import Link from 'next/link';

interface AnalyticsData {
  chartData: Array<{ date: string; questions: number; answers: number; users: number }>;
  topTopics: Array<{ topic_id: string; name: string; slug: string; question_count: number; followers_count: number }>;
  topContributors: Array<{ user_id: string; username: string; avatar_url?: string; reputation: number }>;
  summary: {
    questionsToday: number;
    questionsWeek: number;
    answersToday: number;
    answersWeek: number;
    usersToday: number;
    usersWeek: number;
    pendingReports: number;
  };
}

export default function AnalyticsDashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);

  useEffect(() => {
    if (!authLoading && (!user || !user.is_admin)) {
      router.push('/');
      return;
    }
    
    if (user?.is_admin) {
      fetchAnalytics();
    }
  }, [user, authLoading, days]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/admin/analytics?days=${days}`, {
        credentials: 'include',
      });
      
      if (response.ok) {
        const analyticsData = await response.json();
        setData(analyticsData);
      }
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    );
  }

  if (!user?.is_admin) {
    return null;
  }

  const StatCard = ({ title, today, week, icon: Icon, color }: { 
    title: string; 
    today: number; 
    week: number; 
    icon: React.ElementType;
    color: string;
  }) => (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">{title}</p>
            <p className="text-3xl font-bold">{today}</p>
            <p className="text-sm text-gray-500">Today</p>
          </div>
          <div className={`p-3 rounded-lg ${color}`}>
            <Icon className="h-6 w-6" />
          </div>
        </div>
        <div className="mt-4 pt-4 border-t">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-green-500" />
            <span className="text-sm text-gray-600">{week} this week</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="container mx-auto px-4 py-8" data-testid="analytics-dashboard-page">
      <div className="mb-6">
        <Link href="/admin" className="inline-flex items-center text-gray-600 hover:text-purple-600 mb-4">
          <ChevronLeft className="h-4 w-4 mr-1" />
          Back to Admin
        </Link>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <BarChart3 className="h-6 w-6 text-purple-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Analytics Dashboard</h1>
              <p className="text-gray-600">Platform performance and insights</p>
            </div>
          </div>
          <div className="flex gap-2">
            {[7, 30, 90].map((d) => (
              <Button
                key={d}
                variant={days === d ? 'default' : 'outline'}
                size="sm"
                onClick={() => setDays(d)}
              >
                {d}d
              </Button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Questions"
              today={data.summary.questionsToday}
              week={data.summary.questionsWeek}
              icon={HelpCircle}
              color="bg-blue-100 text-blue-600"
            />
            <StatCard
              title="Answers"
              today={data.summary.answersToday}
              week={data.summary.answersWeek}
              icon={MessageSquare}
              color="bg-green-100 text-green-600"
            />
            <StatCard
              title="New Users"
              today={data.summary.usersToday}
              week={data.summary.usersWeek}
              icon={Users}
              color="bg-purple-100 text-purple-600"
            />
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Pending Reports</p>
                    <p className="text-3xl font-bold">{data.summary.pendingReports}</p>
                    <p className="text-sm text-gray-500">Needs review</p>
                  </div>
                  <div className={`p-3 rounded-lg ${data.summary.pendingReports > 0 ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600'}`}>
                    <AlertTriangle className="h-6 w-6" />
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t">
                  <Link href="/admin/moderation" className="text-purple-600 text-sm hover:underline">
                    View moderation queue →
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Activity Chart - Simple Bar Visualization */}
          <Card>
            <CardHeader>
              <CardTitle>Activity Overview ({days} days)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-blue-500 rounded" />
                    <span>Questions</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-green-500 rounded" />
                    <span>Answers</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-purple-500 rounded" />
                    <span>New Users</span>
                  </div>
                </div>
                
                <div className="h-64 flex items-end gap-1 overflow-x-auto pb-4">
                  {data.chartData.slice(-30).map((day, i) => {
                    const maxVal = Math.max(
                      ...data.chartData.map(d => Math.max(d.questions, d.answers, d.users))
                    ) || 1;
                    return (
                      <div key={day.date} className="flex-1 min-w-[20px] flex flex-col items-center gap-1">
                        <div className="flex gap-0.5 items-end h-48">
                          <div 
                            className="w-2 bg-blue-500 rounded-t"
                            style={{ height: `${(day.questions / maxVal) * 100}%`, minHeight: day.questions ? '4px' : '0' }}
                            title={`Questions: ${day.questions}`}
                          />
                          <div 
                            className="w-2 bg-green-500 rounded-t"
                            style={{ height: `${(day.answers / maxVal) * 100}%`, minHeight: day.answers ? '4px' : '0' }}
                            title={`Answers: ${day.answers}`}
                          />
                          <div 
                            className="w-2 bg-purple-500 rounded-t"
                            style={{ height: `${(day.users / maxVal) * 100}%`, minHeight: day.users ? '4px' : '0' }}
                            title={`Users: ${day.users}`}
                          />
                        </div>
                        {i % 5 === 0 && (
                          <span className="text-xs text-gray-400 rotate-45 origin-left whitespace-nowrap">
                            {new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Top Topics and Contributors */}
          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Top Topics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {data.topTopics.slice(0, 5).map((topic, i) => (
                    <div key={topic.topic_id} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium text-gray-500 w-6">#{i + 1}</span>
                        <Link href={`/topics/${topic.slug}`} className="font-medium hover:text-purple-600">
                          {topic.name}
                        </Link>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span>{topic.question_count} questions</span>
                        <span>{topic.followers_count} followers</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-yellow-500" />
                  Top Contributors
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {data.topContributors.slice(0, 5).map((user, i) => (
                    <div key={user.user_id} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium text-gray-500 w-6">#{i + 1}</span>
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={user.avatar_url} />
                          <AvatarFallback>{user.username[0]?.toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <Link href={`/profile/${user.username}`} className="font-medium hover:text-purple-600">
                          @{user.username}
                        </Link>
                      </div>
                      <span className="text-sm font-medium text-purple-600">{user.reputation} rep</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <p className="text-gray-600">Failed to load analytics data</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
