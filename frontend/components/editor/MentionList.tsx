"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useState,
} from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

interface User {
  user_id: string;
  username: string;
  full_name?: string;
  avatar_url?: string;
  reputation?: number;
}

interface MentionListProps {
  items: User[];
  command: (item: { id: string; label: string }) => void;
}

export interface MentionListRef {
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
}

export const MentionList = forwardRef<MentionListRef, MentionListProps>(
  ({ items, command }, ref) => {
    const [selectedIndex, setSelectedIndex] = useState(0);

    const selectItem = (index: number) => {
      const item = items[index];
      if (item) {
        command({ id: item.user_id, label: item.username });
      }
    };

    const upHandler = () => {
      setSelectedIndex((selectedIndex + items.length - 1) % items.length);
    };

    const downHandler = () => {
      setSelectedIndex((selectedIndex + 1) % items.length);
    };

    const enterHandler = () => {
      selectItem(selectedIndex);
    };

    useEffect(() => setSelectedIndex(0), [items]);

    useImperativeHandle(ref, () => ({
      onKeyDown: ({ event }: { event: KeyboardEvent }) => {
        if (event.key === 'ArrowUp') {
          upHandler();
          return true;
        }

        if (event.key === 'ArrowDown') {
          downHandler();
          return true;
        }

        if (event.key === 'Enter') {
          enterHandler();
          return true;
        }

        return false;
      },
    }));

    if (items.length === 0) {
      return (
        <div className="bg-white border rounded-lg shadow-lg p-3 text-sm text-gray-500">
          No users found
        </div>
      );
    }

    return (
      <div 
        className="bg-white border rounded-lg shadow-lg overflow-hidden max-h-60 overflow-y-auto"
        data-testid="mention-dropdown"
      >
        {items.map((item, index) => (
          <button
            key={item.user_id}
            className={`flex items-center gap-3 w-full px-3 py-2 text-left hover:bg-gray-50 ${
              index === selectedIndex ? 'bg-purple-50' : ''
            }`}
            onClick={() => selectItem(index)}
            data-testid={`mention-item-${item.username}`}
          >
            <Avatar className="h-8 w-8">
              <AvatarImage src={item.avatar_url} alt={item.username} />
              <AvatarFallback className="bg-purple-100 text-purple-600 text-sm">
                {item.username.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate">{item.username}</p>
              {item.full_name && (
                <p className="text-xs text-gray-500 truncate">{item.full_name}</p>
              )}
            </div>
            {item.reputation !== undefined && (
              <span className="text-xs text-gray-400">{item.reputation} rep</span>
            )}
          </button>
        ))}
      </div>
    );
  }
);

MentionList.displayName = 'MentionList';
