"use client";

import { useState, useEffect } from 'react';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { UserPlus, UserMinus, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface FollowTopicButtonProps {
  topicSlug: string;
  topicName: string;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
  className?: string;
}

export function FollowTopicButton({ 
  topicSlug, 
  topicName,
  variant = 'default',
  size = 'default',
  className = ''
}: FollowTopicButtonProps) {
  const { user } = useAuth();
  const [following, setFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  // Check initial follow status
  useEffect(() => {
    const checkFollowStatus = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(`/api/topics/follow?topic=${topicSlug}`, {
          credentials: 'include'
        });
        if (res.ok) {
          const data = await res.json();
          setFollowing(data.following);
        }
      } catch (error) {
        console.error('Failed to check follow status:', error);
      } finally {
        setLoading(false);
      }
    };

    checkFollowStatus();
  }, [user, topicSlug]);

  const handleFollow = async () => {
    if (!user) {
      toast.error('Please login to follow topics');
      return;
    }

    setUpdating(true);
    try {
      const action = following ? 'unfollow' : 'follow';
      const res = await fetch('/api/topics/follow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic_slug: topicSlug, action }),
        credentials: 'include'
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to update');
      }

      const data = await res.json();
      setFollowing(data.following);
      toast.success(data.following ? `Following ${topicName}` : `Unfollowed ${topicName}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <Button variant={variant} size={size} disabled className={className}>
        <Loader2 className="h-4 w-4 animate-spin" />
      </Button>
    );
  }

  if (!user) {
    return (
      <Button 
        variant="outline" 
        size={size} 
        onClick={() => toast.error('Please login to follow topics')}
        className={className}
        data-testid="follow-topic-btn-guest"
      >
        <UserPlus className="h-4 w-4 mr-2" />
        Follow
      </Button>
    );
  }

  return (
    <Button
      variant={following ? 'outline' : variant}
      size={size}
      onClick={handleFollow}
      disabled={updating}
      className={`transition-all ${following ? 'hover:bg-red-50 hover:text-red-600 hover:border-red-200' : ''} ${className}`}
      data-testid="follow-topic-btn"
    >
      {updating ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : following ? (
        <>
          <UserMinus className="h-4 w-4 mr-2" />
          Following
        </>
      ) : (
        <>
          <UserPlus className="h-4 w-4 mr-2" />
          Follow
        </>
      )}
    </Button>
  );
}
