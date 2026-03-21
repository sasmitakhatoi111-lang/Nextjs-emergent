"use client";

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FollowTopicButton } from '@/components/topics/FollowTopicButton';
import { Users, MessageSquare } from 'lucide-react';

interface TopicHeaderProps {
  topic: {
    slug: string;
    name: string;
    description?: string;
    icon?: string;
    color?: string;
    question_count?: number;
    follower_count?: number;
    is_featured?: boolean;
    [key: string]: unknown; // Allow additional properties from MongoDB
  };
}

export function TopicHeader({ topic }: TopicHeaderProps) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border dark:border-gray-700 p-6 mb-6" data-testid="topic-header">
      <div className="flex flex-col sm:flex-row items-start gap-4">
        <div 
          className="h-16 w-16 rounded-xl flex items-center justify-center text-3xl flex-shrink-0"
          style={{ backgroundColor: topic.color || '#f3e8ff' }}
        >
          {topic.icon || '💬'}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <h1 className="text-2xl md:text-3xl font-bold dark:text-white">{topic.name}</h1>
            {topic.is_featured && <Badge variant="purple">Featured</Badge>}
          </div>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            {topic.description || `Questions about ${topic.name}`}
          </p>
          <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-sm">
            <span className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
              <MessageSquare className="h-4 w-4 text-purple-600" />
              <strong className="text-gray-900 dark:text-white">{topic.question_count || 0}</strong> questions
            </span>
            <span className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
              <Users className="h-4 w-4 text-blue-600" />
              <strong className="text-gray-900 dark:text-white">{topic.follower_count || 0}</strong> followers
            </span>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <FollowTopicButton 
            topicSlug={topic.slug} 
            topicName={topic.name}
            size="default"
          />
          <Link href={`/ask?topic=${topic.slug}`}>
            <Button className="w-full sm:w-auto">Ask Question</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
