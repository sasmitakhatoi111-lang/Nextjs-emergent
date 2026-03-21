"use client";

import { useState, useEffect, Suspense, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { RichTextEditor } from '@/components/editor/RichTextEditor';
import { useDraft } from '@/hooks/useDraft';
import { HelpCircle, Tag, FolderOpen, X, Save, Clock, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface Topic {
  topic_id: string;
  name: string;
  slug: string;
}

function AskQuestionForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading } = useAuth();
  
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [topics, setTopics] = useState<Topic[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingDraft, setLoadingDraft] = useState(false);

  // Draft auto-save hook
  const { 
    draftId, 
    isSaving, 
    lastSaved, 
    autoSave, 
    deleteDraft, 
    loadDraft,
    clearDraft,
    setDraftId 
  } = useDraft({
    type: 'question',
    autoSaveDelay: 3000,
    onSaved: () => {},
    onError: (error) => console.error('Draft save error:', error)
  });

  // Load draft if specified in URL
  useEffect(() => {
    const draftIdParam = searchParams.get('draft');
    if (draftIdParam && user) {
      setLoadingDraft(true);
      loadDraft(draftIdParam).then(draft => {
        if (draft) {
          setTitle(draft.title);
          setContent(draft.content);
          setTags(draft.tags || []);
          if (draft.topic_id && topics.length > 0) {
            const topic = topics.find(t => t.topic_id === draft.topic_id);
            if (topic) setSelectedTopic(topic);
          }
          setDraftId(draftIdParam);
        }
        setLoadingDraft(false);
      });
    }
  }, [searchParams, user, topics, loadDraft, setDraftId]);

  // Auto-save when content changes
  useEffect(() => {
    if (user && (title || content)) {
      autoSave({
        title,
        content,
        topic_id: selectedTopic?.topic_id || null,
        tags
      });
    }
  }, [title, content, selectedTopic, tags, user, autoSave]);

  useEffect(() => {
    // Fetch topics
    fetch('/api/topics')
      .then(res => res.json())
      .then(data => {
        setTopics(data.topics || []);
        // Check for topic from URL
        const topicSlug = searchParams.get('topic');
        if (topicSlug) {
          const topic = (data.topics || []).find((t: Topic) => t.slug === topicSlug);
          if (topic) setSelectedTopic(topic);
        }
      })
      .catch(console.error);
  }, [searchParams]);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  const handleAddTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !tags.includes(tag) && tags.length < 3) {
      setTags([...tags, tag]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (title.length < 15 || title.length > 120) {
      toast.error('Title must be between 15 and 120 characters');
      return;
    }

    // Strip HTML tags for character count
    const plainTextContent = content.replace(/<[^>]*>/g, '');
    if (plainTextContent.length < 30) {
      toast.error('Content must be at least 30 characters');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch('/api/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          content,
          topic_id: selectedTopic?.topic_id,
          tags
        }),
        credentials: 'include'
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to create question');
      }

      const data = await res.json();
      
      // Delete draft after successful submission
      if (draftId) {
        await deleteDraft();
      }
      clearDraft();
      
      toast.success('Question posted successfully!');
      router.push(`/questions/${data.question.slug}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to post question');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-12 flex justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-purple-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="container mx-auto px-4 py-8" data-testid="ask-question-page">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-3xl font-bold">Ask a Question</h1>
          {/* Draft Status */}
          {(draftId || isSaving || lastSaved) && (
            <div className="flex items-center gap-2 text-sm text-gray-500" data-testid="draft-status">
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : lastSaved ? (
                <>
                  <Save className="h-4 w-4 text-green-500" />
                  <span>Draft saved</span>
                </>
              ) : null}
            </div>
          )}
        </div>
        <p className="text-gray-600 mb-8">Get help from the community by asking a clear, detailed question.</p>

        {loadingDraft && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
            <span className="ml-2">Loading draft...</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <HelpCircle className="h-5 w-5 text-purple-600" />
                Question Title
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What's your question? Be specific."
                className="text-lg"
                data-testid="question-title-input"
              />
              <p className="text-sm text-gray-500 mt-2">
                {title.length}/120 characters (minimum 15)
              </p>
            </CardContent>
          </Card>

          {/* Content */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div data-testid="question-content-input">
                <RichTextEditor
                  content={content}
                  onChange={setContent}
                  placeholder="Describe your problem in detail. Include what you've tried, error messages, or code snippets if relevant."
                  minHeight="200px"
                  imageFolder="questions"
                />
              </div>
              <p className="text-sm text-gray-500 mt-2">
                {content.replace(/<[^>]*>/g, '').length} characters (minimum 30)
              </p>
            </CardContent>
          </Card>

          {/* Topic */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <FolderOpen className="h-5 w-5 text-purple-600" />
                Topic
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {topics.map((topic) => (
                  <button
                    key={topic.topic_id}
                    type="button"
                    onClick={() => setSelectedTopic(selectedTopic?.topic_id === topic.topic_id ? null : topic)}
                    className={`px-4 py-2 rounded-lg border transition-all ${
                      selectedTopic?.topic_id === topic.topic_id
                        ? 'bg-purple-100 border-purple-500 text-purple-700'
                        : 'hover:bg-gray-50'
                    }`}
                    data-testid={`topic-${topic.slug}`}
                  >
                    {topic.name}
                  </button>
                ))}
              </div>
              {topics.length === 0 && (
                <p className="text-gray-500">No topics available</p>
              )}
            </CardContent>
          </Card>

          {/* Tags */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Tag className="h-5 w-5 text-purple-600" />
                Tags (up to 3)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2 mb-3">
                {tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="px-3 py-1">
                    {tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="ml-2 hover:text-red-500"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              {tags.length < 3 && (
                <div className="flex gap-2">
                  <Input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                    placeholder="Add a tag"
                    className="max-w-xs"
                    data-testid="tag-input"
                  />
                  <Button type="button" variant="outline" onClick={handleAddTag}>
                    Add
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Submit */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600">
              By posting, you agree to our community guidelines.
            </p>
            <Button 
              type="submit" 
              size="lg"
              disabled={isSubmitting || title.length < 15 || content.replace(/<[^>]*>/g, '').length < 30}
              data-testid="submit-question-btn"
            >
              {isSubmitting ? 'Posting...' : 'Post Question'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AskQuestionPage() {
  return (
    <Suspense fallback={
      <div className="container mx-auto px-4 py-12 flex justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-purple-600 border-t-transparent rounded-full" />
      </div>
    }>
      <AskQuestionForm />
    </Suspense>
  );
}
