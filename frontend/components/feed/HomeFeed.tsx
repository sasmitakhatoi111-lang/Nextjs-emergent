"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
import { FeedTabs, FeedTab } from './FeedTabs';
import { FeedCard } from './FeedCard';
import { useAuth } from '@/components/providers/AuthProvider';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

interface FeedItem {
  question_id: string;
  id: string;
  title: string;
  slug: string;
  content: string;
  content_type: string;
  topic?: { name: string; slug: string; color?: string };
  tags?: string[];
  view_count: number;
  like_count: number;
  answer_count: number;
  has_accepted_answer?: boolean;
  created_at: string;
  author?: {
    username: string;
    avatar_url?: string;
    total_reputation?: number;
  } | null;
}

interface FeedState {
  items: FeedItem[];
  hasMore: boolean;
  page: number;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  message: string | null;
}

export function HomeFeed() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<FeedTab>('explore');
  const [feedState, setFeedState] = useState<FeedState>({
    items: [],
    hasMore: true,
    page: 1,
    loading: true,
    loadingMore: false,
    error: null,
    message: null
  });
  const [isTransitioning, setIsTransitioning] = useState(false);
  
  const observerTarget = useRef<HTMLDivElement>(null);
  const fetchingRef = useRef(false);

  // Fetch feed data
  const fetchFeed = useCallback(async (pageNum: number = 1, append: boolean = false) => {
    if (fetchingRef.current) return;
    
    try {
      fetchingRef.current = true;
      
      if (pageNum === 1) {
        setFeedState(prev => ({ ...prev, loading: true, error: null }));
      } else {
        setFeedState(prev => ({ ...prev, loadingMore: true }));
      }

      const response = await fetch(`/api/feed?type=${activeTab}&page=${pageNum}&limit=20`);
      const data = await response.json();

      if (!response.ok) throw new Error(data.error || 'Failed to fetch feed');

      const newItems = data.items || [];
      
      setFeedState(prev => ({
        ...prev,
        items: append ? [...prev.items, ...newItems.filter(
          (item: FeedItem) => !prev.items.find(i => i.question_id === item.question_id)
        )] : newItems,
        hasMore: data.has_more || false,
        page: pageNum,
        loading: false,
        loadingMore: false,
        error: newItems.length === 0 && pageNum === 1 ? getEmptyStateMessage(activeTab, !!user) : null,
        message: data.message || null
      }));

    } catch (err) {
      console.error('Error fetching feed:', err);
      setFeedState(prev => ({
        ...prev,
        loading: false,
        loadingMore: false,
        error: pageNum === 1 ? 'Failed to load feed. Please try again.' : prev.error,
        hasMore: false
      }));
    } finally {
      fetchingRef.current = false;
    }
  }, [activeTab, user]);

  // Empty state messages
  const getEmptyStateMessage = (tab: FeedTab, isLoggedIn: boolean): string => {
    const messages: Record<FeedTab, string> = {
      'for-you': isLoggedIn 
        ? 'Follow topics to personalize your feed!' 
        : 'Sign in to personalize your feed',
      'following': isLoggedIn
        ? 'Follow topics to see content here'
        : 'Please login to see content from topics you follow',
      'explore': 'No content available yet. Check back soon!',
      'community': 'No trending content right now. Check back later!'
    };
    return messages[tab];
  };

  // Load feed when tab changes
  useEffect(() => {
    fetchFeed(1, false);
  }, [activeTab, fetchFeed]);

  // Infinite scroll observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && feedState.hasMore && !feedState.loading && !feedState.loadingMore) {
          fetchFeed(feedState.page + 1, true);
        }
      },
      { threshold: 0.5 }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [feedState.hasMore, feedState.loading, feedState.loadingMore, feedState.page, fetchFeed]);

  // Handle tab change with transition
  const handleTabChange = (tab: FeedTab) => {
    if (tab === activeTab || isTransitioning) return;
    
    setIsTransitioning(true);
    setTimeout(() => {
      setActiveTab(tab);
      setTimeout(() => setIsTransitioning(false), 50);
    }, 150);
  };

  return (
    <div className="min-h-[400px]">
      {/* Feed Tabs */}
      <FeedTabs activeTab={activeTab} onTabChange={handleTabChange} />

      {/* Feed Content */}
      <div 
        className={`max-w-4xl mx-auto px-4 py-6 space-y-4 transition-opacity duration-150 ${
          isTransitioning ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {/* Info message */}
        {feedState.message && !feedState.loading && (
          <div className="bg-purple-50 border border-purple-100 rounded-lg p-3 text-sm text-purple-700 text-center">
            {feedState.message}
          </div>
        )}

        {/* Loading State */}
        {feedState.loading && (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <FeedCardSkeleton key={i} />
            ))}
          </div>
        )}

        {/* Error/Empty State */}
        {!feedState.loading && feedState.error && (
          <div className="bg-white border border-gray-200 rounded-xl p-8 text-center space-y-4">
            <div className="text-6xl mb-2">
              {activeTab === 'following' ? '👥' : activeTab === 'community' ? '🔥' : '💭'}
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-gray-900">
                {activeTab === 'following' ? 'No content yet' : activeTab === 'community' ? 'No trending content' : 'Nothing to show'}
              </h3>
              <p className="text-gray-600 text-sm max-w-md mx-auto">
                {feedState.error}
              </p>
            </div>
            
            <div className="flex flex-wrap justify-center gap-3 pt-4">
              {!user && (activeTab === 'for-you' || activeTab === 'following') ? (
                <Link href="/login">
                  <Button>Sign In</Button>
                </Link>
              ) : (
                <Link href="/topics">
                  <Button>Browse Topics</Button>
                </Link>
              )}
              {feedState.error.includes('Failed') && (
                <Button variant="outline" onClick={() => fetchFeed(1, false)}>
                  Try Again
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Feed Items */}
        {!feedState.loading && feedState.items.length > 0 && (
          <>
            {feedState.items.map((item) => (
              <FeedCard key={item.question_id} item={item} />
            ))}
          </>
        )}

        {/* Loading More Indicator */}
        {feedState.loadingMore && (
          <div className="flex justify-center py-8">
            <Loader2 className="w-6 h-6 text-purple-600 animate-spin" />
          </div>
        )}

        {/* Infinite Scroll Trigger */}
        {feedState.hasMore && !feedState.loading && (
          <div ref={observerTarget} className="h-20" />
        )}

        {/* End of Feed */}
        {!feedState.loading && !feedState.hasMore && feedState.items.length > 0 && (
          <div className="text-center py-8 space-y-2">
            <p className="text-gray-500 text-sm">You&apos;ve reached the end</p>
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-purple-600 hover:text-purple-700 font-medium text-sm"
            >
              Back to top
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// Skeleton loading component
function FeedCardSkeleton() {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 animate-pulse space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-gray-200" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-gray-200 rounded w-32" />
          <div className="h-3 bg-gray-200 rounded w-24" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-4 bg-gray-200 rounded w-full" />
        <div className="h-4 bg-gray-200 rounded w-5/6" />
        <div className="h-4 bg-gray-200 rounded w-4/6" />
      </div>
      <div className="flex items-center gap-4 pt-3 border-t border-gray-100">
        <div className="h-8 bg-gray-200 rounded w-16" />
        <div className="h-8 bg-gray-200 rounded w-16" />
        <div className="h-8 bg-gray-200 rounded w-16" />
      </div>
    </div>
  );
}
