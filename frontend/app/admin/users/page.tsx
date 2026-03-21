"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatDate } from '@/lib/utils';
import {
  LayoutDashboard,
  Users,
  MessageSquare,
  FolderOpen,
  Search,
  MoreVertical,
  Shield,
  ShieldOff,
  Ban,
  CheckCircle,
  Trash,
  Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminUsersPage() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading: authLoading } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [pagination, setPagination] = useState({ page: 1, total: 0, pages: 0 });

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push('/login');
      } else if (!user.is_admin) {
        router.push('/');
      } else {
        fetchUsers();
      }
    }
  }, [user, authLoading, router]);

  const fetchUsers = async (page = 1, searchQuery = '') => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: page.toString(), limit: '20' });
      if (searchQuery) params.append('search', searchQuery);
      
      const res = await fetch(`/api/admin/users?${params}`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
        setPagination(data.pagination || { page: 1, total: 0, pages: 0 });
      }
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchUsers(1, search);
  };

  const handleAction = async (userId: string, action: string) => {
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, action }),
        credentials: 'include'
      });

      if (!res.ok) throw new Error('Action failed');

      toast.success('User updated');
      fetchUsers(pagination.page, search);
    } catch (error) {
      toast.error('Failed to update user');
    }
  };

  if (authLoading || (loading && users.length === 0)) {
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
    { href: '/admin/questions', label: 'Questions', icon: MessageSquare },
    { href: '/admin/topics', label: 'Topics', icon: FolderOpen },
  ];

  return (
    <div className="container mx-auto px-4 py-8" data-testid="admin-users">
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
        <div className="lg:col-span-4">
          <div className="bg-white rounded-xl border">
            <div className="p-4 border-b">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Users ({pagination.total})</h2>
                <form onSubmit={handleSearch} className="flex gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      type="search"
                      placeholder="Search users..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="pl-10 w-64"
                    />
                  </div>
                  <Button type="submit">Search</Button>
                </form>
              </div>
            </div>

            <div className="divide-y">
              {users.map((u) => (
                <div key={u.user_id} className="p-4 flex items-center gap-4">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={u.avatar_url} />
                    <AvatarFallback>{u.username?.[0]?.toUpperCase()}</AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Link href={`/profile/${u.username}`} className="font-medium hover:text-purple-600">
                        {u.username}
                      </Link>
                      {u.is_admin && <Badge variant="purple">Admin</Badge>}
                      {u.is_verified && <Badge variant="green">Verified</Badge>}
                      {u.is_banned && <Badge variant="destructive">Banned</Badge>}
                    </div>
                    <p className="text-sm text-gray-500">{u.email}</p>
                  </div>

                  <div className="text-right">
                    <p className="font-medium text-purple-600">{u.reputation} rep</p>
                    <p className="text-xs text-gray-500">Joined {formatDate(u.created_at)}</p>
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {!u.is_verified ? (
                        <DropdownMenuItem onClick={() => handleAction(u.user_id, 'verify')}>
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Verify User
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem onClick={() => handleAction(u.user_id, 'unverify')}>
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Remove Verification
                        </DropdownMenuItem>
                      )}
                      
                      <DropdownMenuSeparator />
                      
                      {!u.is_admin ? (
                        <DropdownMenuItem onClick={() => handleAction(u.user_id, 'make_admin')}>
                          <Shield className="h-4 w-4 mr-2" />
                          Make Admin
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem onClick={() => handleAction(u.user_id, 'remove_admin')}>
                          <ShieldOff className="h-4 w-4 mr-2" />
                          Remove Admin
                        </DropdownMenuItem>
                      )}

                      <DropdownMenuSeparator />

                      {!u.is_banned ? (
                        <DropdownMenuItem 
                          onClick={() => handleAction(u.user_id, 'ban')}
                          className="text-red-600"
                        >
                          <Ban className="h-4 w-4 mr-2" />
                          Ban User
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem onClick={() => handleAction(u.user_id, 'unban')}>
                          <Ban className="h-4 w-4 mr-2" />
                          Unban User
                        </DropdownMenuItem>
                      )}

                      <DropdownMenuItem 
                        onClick={() => handleAction(u.user_id, 'delete')}
                        className="text-red-600"
                      >
                        <Trash className="h-4 w-4 mr-2" />
                        Delete User
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="p-4 border-t flex items-center justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.page === 1}
                  onClick={() => fetchUsers(pagination.page - 1, search)}
                >
                  Previous
                </Button>
                <span className="text-sm text-gray-600">
                  Page {pagination.page} of {pagination.pages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.page === pagination.pages}
                  onClick={() => fetchUsers(pagination.page + 1, search)}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
