"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/providers/AuthProvider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Trash2, Edit, Loader2, Clock } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';

interface Draft {
  draft_id: string;
  title: string;
  content: string;
  topic_id?: string;
  tags: string[];
  type: string;
  created_at: string;
  updated_at: string;
}

export default function DraftsPage() {
  const { user, loading: authLoading } = useAuth();
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchDrafts();
    }
  }, [user]);

  const fetchDrafts = async () => {
    try {
      const response = await fetch('/api/drafts', {
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        setDrafts(data.drafts || []);
      }
    } catch (error) {
      console.error('Failed to fetch drafts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (draftId: string) => {
    setDeletingId(draftId);
    try {
      const response = await fetch(`/api/drafts?draft_id=${draftId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (response.ok) {
        setDrafts(prev => prev.filter(d => d.draft_id !== draftId));
        toast.success('Draft deleted');
      } else {
        toast.error('Failed to delete draft');
      }
    } catch (error) {
      toast.error('Failed to delete draft');
    } finally {
      setDeletingId(null);
    }
  };

  const stripHtml = (html: string) => {
    return html.replace(/<[^>]*>/g, '').slice(0, 150);
  };

  if (authLoading) {
    return (
      <div className="container mx-auto px-4 py-12 flex justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <p className="text-gray-600">Please log in to view your drafts.</p>
        <Link href="/login">
          <Button className="mt-4">Log In</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl" data-testid="drafts-page">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-100 rounded-lg">
            <FileText className="h-6 w-6 text-purple-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">My Drafts</h1>
            <p className="text-gray-600">Questions you've started but haven't posted yet</p>
          </div>
        </div>
        <Link href="/ask">
          <Button>Ask New Question</Button>
        </Link>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
        </div>
      ) : drafts.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No drafts yet</h3>
            <p className="text-gray-600 mb-4">
              When you start writing a question and leave the page, it will be auto-saved here.
            </p>
            <Link href="/ask">
              <Button>Ask a Question</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {drafts.map((draft) => (
            <Card key={draft.draft_id} data-testid={`draft-${draft.draft_id}`}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-lg mb-1 truncate">
                      {draft.title || 'Untitled Draft'}
                    </h3>
                    <p className="text-gray-600 text-sm line-clamp-2 mb-3">
                      {stripHtml(draft.content) || 'No content yet...'}
                    </p>
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        Last edited {formatDate(draft.updated_at)}
                      </div>
                      {draft.tags && draft.tags.length > 0 && (
                        <div className="flex gap-1">
                          {draft.tags.slice(0, 3).map(tag => (
                            <span key={tag} className="bg-gray-100 px-2 py-0.5 rounded text-xs">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/ask?draft=${draft.draft_id}`}>
                      <Button variant="outline" size="sm">
                        <Edit className="h-4 w-4 mr-1" />
                        Continue
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(draft.draft_id)}
                      disabled={deletingId === draft.draft_id}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      {deletingId === draft.draft_id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
