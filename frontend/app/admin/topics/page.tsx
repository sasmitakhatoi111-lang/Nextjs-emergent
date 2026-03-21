"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  LayoutDashboard,
  Users,
  MessageSquare,
  FolderOpen,
  Plus,
  Edit,
  Trash,
  Loader2,
  Star,
  StarOff
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminTopicsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading: authLoading } = useAuth();
  const [topics, setTopics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editingTopic, setEditingTopic] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    icon: '💬',
    color: '#f3e8ff',
    is_featured: false
  });

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push('/login');
      } else if (!user.is_admin) {
        router.push('/');
      } else {
        fetchTopics();
      }
    }
  }, [user, authLoading, router]);

  const fetchTopics = async () => {
    try {
      const res = await fetch('/api/admin/topics', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setTopics(data.topics || []);
      }
    } catch (error) {
      console.error('Failed to fetch topics:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingTopic) {
        // Update
        const res = await fetch('/api/admin/topics', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic_id: editingTopic.topic_id, ...formData }),
          credentials: 'include'
        });
        if (!res.ok) throw new Error('Update failed');
        toast.success('Topic updated');
      } else {
        // Create
        const res = await fetch('/api/admin/topics', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
          credentials: 'include'
        });
        if (!res.ok) throw new Error('Create failed');
        toast.success('Topic created');
      }

      setShowDialog(false);
      setEditingTopic(null);
      setFormData({ name: '', slug: '', description: '', icon: '💬', color: '#f3e8ff', is_featured: false });
      fetchTopics();
    } catch (error) {
      toast.error(editingTopic ? 'Failed to update topic' : 'Failed to create topic');
    }
  };

  const handleEdit = (topic: any) => {
    setEditingTopic(topic);
    setFormData({
      name: topic.name,
      slug: topic.slug,
      description: topic.description || '',
      icon: topic.icon || '💬',
      color: topic.color || '#f3e8ff',
      is_featured: topic.is_featured || false
    });
    setShowDialog(true);
  };

  const handleDelete = async (topicId: string) => {
    if (!confirm('Are you sure you want to delete this topic?')) return;

    try {
      const res = await fetch(`/api/admin/topics?topic_id=${topicId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (!res.ok) throw new Error('Delete failed');
      toast.success('Topic deleted');
      fetchTopics();
    } catch (error) {
      toast.error('Failed to delete topic');
    }
  };

  const toggleFeatured = async (topic: any) => {
    try {
      const res = await fetch('/api/admin/topics', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic_id: topic.topic_id, is_featured: !topic.is_featured }),
        credentials: 'include'
      });
      if (!res.ok) throw new Error('Update failed');
      fetchTopics();
    } catch (error) {
      toast.error('Failed to update topic');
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
    { href: '/admin/questions', label: 'Questions', icon: MessageSquare },
    { href: '/admin/topics', label: 'Topics', icon: FolderOpen },
  ];

  return (
    <div className="container mx-auto px-4 py-8" data-testid="admin-topics">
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
            <div className="p-4 border-b flex items-center justify-between">
              <h2 className="text-lg font-semibold">Topics ({topics.length})</h2>
              <Dialog open={showDialog} onOpenChange={setShowDialog}>
                <DialogTrigger asChild>
                  <Button onClick={() => {
                    setEditingTopic(null);
                    setFormData({ name: '', slug: '', description: '', icon: '💬', color: '#f3e8ff', is_featured: false });
                  }}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Topic
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{editingTopic ? 'Edit Topic' : 'Create Topic'}</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="text-sm font-medium">Name</label>
                      <Input
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Topic name"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Slug</label>
                      <Input
                        value={formData.slug}
                        onChange={(e) => setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })}
                        placeholder="topic-slug"
                        required
                        disabled={!!editingTopic}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Description</label>
                      <textarea
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Topic description"
                        className="w-full p-3 border rounded-lg resize-none h-20"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium">Icon (emoji)</label>
                        <Input
                          value={formData.icon}
                          onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                          placeholder="💬"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Color</label>
                        <Input
                          type="color"
                          value={formData.color}
                          onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="is_featured"
                        checked={formData.is_featured}
                        onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
                        className="rounded"
                      />
                      <label htmlFor="is_featured" className="text-sm">Featured topic</label>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="outline" onClick={() => setShowDialog(false)}>
                        Cancel
                      </Button>
                      <Button type="submit">
                        {editingTopic ? 'Update' : 'Create'}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="divide-y">
              {topics.map((topic) => (
                <div key={topic.topic_id} className="p-4 flex items-center gap-4">
                  <div 
                    className="h-12 w-12 rounded-lg flex items-center justify-center text-2xl"
                    style={{ backgroundColor: topic.color || '#f3e8ff' }}
                  >
                    {topic.icon || '💬'}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Link href={`/topics/${topic.slug}`} className="font-medium hover:text-purple-600">
                        {topic.name}
                      </Link>
                      {topic.is_featured && <Badge variant="purple">Featured</Badge>}
                    </div>
                    <p className="text-sm text-gray-500">{topic.description || 'No description'}</p>
                  </div>

                  <div className="text-right">
                    <p className="font-medium">{topic.question_count} questions</p>
                    <p className="text-sm text-gray-500">{topic.follower_count} followers</p>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => toggleFeatured(topic)}
                      title={topic.is_featured ? 'Remove from featured' : 'Add to featured'}
                    >
                      {topic.is_featured ? (
                        <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                      ) : (
                        <StarOff className="h-4 w-4 text-gray-400" />
                      )}
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleEdit(topic)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => handleDelete(topic.topic_id)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
