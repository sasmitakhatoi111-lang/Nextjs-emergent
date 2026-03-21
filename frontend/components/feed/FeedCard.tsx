"use client";

import { useState, memo } from 'react';
import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ThumbsUp, MessageSquare, Eye, Share2 } from 'lucide-react';
import { formatDate, stripHtml, truncateText } from '@/lib/utils';
import { ShareButton } from '@/components/ShareButton';

interface FeedItem {
  question_id: string;
  title: string;
  slug: string;
  content: string;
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

interface FeedCardProps {
  item: FeedItem;
}

export const FeedCard = memo(function FeedCard({ item }: FeedCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const author = item.author;
  const authorName = author?.username || 'Anonymous';
  const topic = item.topic;
  const plainContent = stripHtml(item.content);
  const shortContent = truncateText(plainContent, 150);
  const needsExpansion = plainContent.length > 150;

  return (
    <article 
      className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-sm hover:shadow-md transition-all duration-200"
      data-testid={`feed-card-${item.question_id}`}
    >
      <div className="p-4">
        {/* Author Header */}
        <Link 
          href={`/u/${authorName}`}
          className="flex items-center gap-3 group"
        >
          <Avatar className="h-10 w-10 ring-2 ring-transparent group-hover:ring-purple-200 dark:group-hover:ring-purple-800 transition-all">
            <AvatarImage src={author?.avatar_url} alt={authorName} />
            <AvatarFallback className="bg-gradient-to-br from-purple-500 to-pink-500 text-white font-semibold">
              {authorName.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>

          <div className="flex flex-col min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors truncate text-sm">
                {authorName}
              </span>
              {author?.total_reputation && author.total_reputation > 100 && (
                <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                  {author.total_reputation} rep
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
              {topic && (
                <>
                  <span 
                    className="font-medium truncate hover:text-purple-600 dark:hover:text-purple-400"
                    style={{ color: topic.color || '#8B5CF6' }}
                  >
                    {topic.name}
                  </span>
                  <span>•</span>
                </>
              )}
              <span>{formatDate(item.created_at)}</span>
            </div>
          </div>
        </Link>

        {/* Content */}
        <div className="mt-3 space-y-2">
          <Link href={`/q/${item.slug}`} className="block group">
            {/* Title */}
            <h3 className="text-[15px] sm:text-base font-semibold text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors leading-snug mb-1.5">
              {item.title}
            </h3>
            
            {/* Preview */}
            {item.content && (
              <div className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                <p className={isExpanded ? '' : 'line-clamp-2'}>
                  {isExpanded ? plainContent : shortContent}
                </p>
                {needsExpansion && !isExpanded && (
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      setIsExpanded(true);
                    }}
                    className="text-purple-600 dark:text-purple-400 hover:text-purple-700 font-medium text-sm mt-1"
                  >
                    Read more
                  </button>
                )}
                {isExpanded && (
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      setIsExpanded(false);
                    }}
                    className="text-purple-600 dark:text-purple-400 hover:text-purple-700 font-medium text-sm mt-1"
                  >
                    Show less
                  </button>
                )}
              </div>
            )}
          </Link>
          
          {/* Tags */}
          {item.tags && item.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {item.tags.slice(0, 3).map((tag, index) => (
                <Badge key={index} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>

        {/* Action Row */}
        <div className="flex items-center gap-1 pt-4 mt-4 border-t border-gray-100 dark:border-gray-800">
          {/* Like */}
          <div className="flex items-center gap-1.5 px-3 py-2 text-gray-600 dark:text-gray-400 rounded-lg">
            <ThumbsUp className="w-4 h-4" />
            <span className="text-sm font-medium">{item.like_count || 0}</span>
          </div>

          {/* Answers */}
          {item.answer_count > 0 && (
            <Link
              href={`/q/${item.slug}#answers`}
              className="flex items-center gap-1.5 px-3 py-2 text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-lg transition-all"
            >
              <MessageSquare className="w-4 h-4" />
              <span className="text-sm font-medium">{item.answer_count}</span>
            </Link>
          )}

          {/* Views */}
          {item.view_count > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-2 text-gray-500 dark:text-gray-500">
              <Eye className="w-4 h-4" />
              <span className="text-sm font-medium hidden sm:inline">{item.view_count}</span>
            </div>
          )}

          {/* Share */}
          <div className="ml-auto">
            <ShareButton 
              title={item.title}
              description={shortContent}
            />
          </div>
        </div>
      </div>
    </article>
  );
});
