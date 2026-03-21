"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/components/providers/AuthProvider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatDate } from '@/lib/utils';
import {
  LayoutDashboard,
  Users,
  MessageSquare,
  FolderOpen,
  Flag,
  BarChart3,
  Settings,
  Loader2,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';

interface Stats {
  totalUsers: number;
  totalQuestions: number;
  totalAnswers: number;
  totalTopics: number;
  newUsers: number;
  newQuestions: number;
  newAnswers: number;
  flaggedCount: number;
}

export default function AdminDashboard() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading: authLoading } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [topUsers, setTopUsers] = useState<any[]>([]);
  const [recentQuestions, setRecentQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push('/login');
      } else if (!user.is_admin) {
        router.push('/');
      } else {
        fetchData();
      }
    }
  }, [user, authLoading, router]);

  const fetchData = async () => {
    try {
      const res = await fetch('/api/admin/stats', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
        setTopUsers(data.topUsers || []);
        setRecentQuestions(data.recentQuestions || []);
      }
    } catch (error) {
      console.error('Failed to fetch admin data:', error);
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

  if (!user?.is_admin) return null;

  const navItems = [
    { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/admin/users', label: 'Users', icon: Users },
    { href: '/admin/topics', label: 'Topics', icon: FolderOpen },
    { href: '/admin/moderation', label: 'Moderation', icon: Flag },
    { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  ];

  return (
    <div className="container mx-auto px-4 py-8" data-testid="admin-dashboard">
      <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Sidebar */}
        <nav className="lg:col-span-1 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                pathname === item.href
                  ? 'bg-purple-100 text-purple-700'
                  : 'hover:bg-gray-100'
              }`}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Main Content */}
        <div className="lg:col-span-4 space-y-6">
          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Users</p>
                    <p className="text-2xl font-bold">{stats?.totalUsers || 0}</p>
                  </div>
                  <Users className="h-8 w-8 text-blue-500" />
                </div>
                {stats?.newUsers ? (
                  <p className="text-xs text-green-600 mt-2 flex items-center">
                    <ArrowUpRight className="h-3 w-3 mr-1" />
                    +{stats.newUsers} this week
                  </p>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Questions</p>
                    <p className="text-2xl font-bold">{stats?.totalQuestions || 0}</p>
                  </div>
                  <MessageSquare className="h-8 w-8 text-purple-500" />
                </div>
                {stats?.newQuestions ? (
                  <p className="text-xs text-green-600 mt-2 flex items-center">
                    <ArrowUpRight className="h-3 w-3 mr-1" />
                    +{stats.newQuestions} this week
                  </p>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Answers</p>
                    <p className="text-2xl font-bold">{stats?.totalAnswers || 0}</p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-green-500" />
                </div>
                {stats?.newAnswers ? (
                  <p className="text-xs text-green-600 mt-2 flex items-center">
                    <ArrowUpRight className="h-3 w-3 mr-1" />
                    +{stats.newAnswers} this week
                  </p>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Topics</p>
                    <p className="text-2xl font-bold">{stats?.totalTopics || 0}</p>
                  </div>
                  <FolderOpen className="h-8 w-8 text-amber-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Top Users */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Top Users</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {topUsers.slice(0, 5).map((u, index) => (
                    <div key={u.user_id} className="flex items-center gap-3">
                      <span className="text-sm font-medium text-gray-400 w-4">{index + 1}</span>
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={u.avatar_url} />
                        <AvatarFallback className="text-xs">{u.username?.[0]?.toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{u.username}</p>
                      </div>
                      <span className="text-purple-600 font-medium">{u.reputation}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Recent Questions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Questions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {recentQuestions.slice(0, 5).map((q) => (
                    <Link 
                      key={q.question_id}
                      href={`/questions/${q.slug}`}
                      className="block hover:bg-gray-50 p-2 rounded -mx-2"
                    >
                      <p className="font-medium text-sm line-clamp-1">{q.title}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {q.answer_count} answers · {formatDate(q.created_at)}
                      </p>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
