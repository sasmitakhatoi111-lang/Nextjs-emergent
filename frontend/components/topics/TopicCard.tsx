"use client";

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { formatNumber } from '@/lib/utils';

interface Topic {
  topic_id: string;
  name: string;
  slug: string;
  description?: string;
  question_count: number;
  followers_count: number;
  icon?: string;
  color?: string;
  is_featured?: boolean;
}

interface TopicCardProps {
  topic: Topic;
}

export function TopicCard({ topic }: TopicCardProps) {
  return (
    <Link
      href={`/topics/${topic.slug}`}
      className="block"
      data-testid={`topic-card-${topic.topic_id}`}
    >
      <div className="bg-white rounded-xl border p-4 hover:shadow-md hover:border-purple-200 transition-all h-full">
        <div className="flex items-start justify-between mb-3">
          <div 
            className="h-10 w-10 rounded-lg flex items-center justify-center text-xl"
            style={{ backgroundColor: topic.color || '#f3e8ff' }}
          >
            {topic.icon || '💬'}
          </div>
          {topic.is_featured && (
            <Badge variant="purple">Featured</Badge>
          )}
        </div>
        <h3 className="font-semibold text-lg mb-1 line-clamp-1">{topic.name}</h3>
        <p className="text-sm text-gray-600 mb-3 line-clamp-2">{topic.description || 'Explore questions in this topic'}</p>
        <div className="flex items-center gap-4 text-sm text-gray-500">
          <span>{formatNumber(topic.question_count || 0)} questions</span>
          <span>{formatNumber(topic.followers_count || 0)} followers</span>
        </div>
      </div>
    </Link>
  );
}

interface TopicsGridProps {
  topics: Topic[];
}

export function TopicsGrid({ topics }: TopicsGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {topics.map((topic) => (
        <TopicCard key={topic.topic_id} topic={topic} />
      ))}
    </div>
  );
}
