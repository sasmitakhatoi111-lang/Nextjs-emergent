"use client";

import { Sparkles, Users, Compass, Flame } from 'lucide-react';

export type FeedTab = 'for-you' | 'following' | 'explore' | 'community';

interface FeedTabsProps {
  activeTab: FeedTab;
  onTabChange: (tab: FeedTab) => void;
}

const tabs: { id: FeedTab; label: string; icon: React.ReactNode }[] = [
  { id: 'for-you', label: 'For You', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'following', label: 'Following', icon: <Users className="w-4 h-4" /> },
  { id: 'explore', label: 'Explore', icon: <Compass className="w-4 h-4" /> },
  { id: 'community', label: 'Trending', icon: <Flame className="w-4 h-4" /> }
];

export function FeedTabs({ activeTab, onTabChange }: FeedTabsProps) {
  return (
    <div className="sticky top-16 z-30 bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm border-b border-gray-200 dark:border-gray-800 shadow-sm">
      <div className="max-w-4xl mx-auto">
        <div 
          className="flex overflow-x-auto hide-scrollbar snap-x snap-mandatory"
          data-testid="feed-tabs"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              data-testid={`feed-tab-${tab.id}`}
              className={`flex-shrink-0 snap-start py-3 px-5 sm:px-6 text-sm font-medium transition-all duration-200 relative whitespace-nowrap ${
                activeTab === tab.id
                  ? 'text-purple-600 dark:text-purple-400'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <span className="flex items-center justify-center gap-2">
                {tab.icon}
                <span>{tab.label}</span>
              </span>
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-2 right-2 h-0.5 bg-gradient-to-r from-purple-600 to-pink-500 rounded-full" />
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
