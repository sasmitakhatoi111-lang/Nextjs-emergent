"use client";

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/components/providers/AuthProvider';
import debounce from 'lodash/debounce';

interface DraftData {
  draft_id?: string;
  title: string;
  content: string;
  topic_id?: string | null;
  tags: string[];
  type?: 'question' | 'answer';
}

interface UseDraftOptions {
  type?: 'question' | 'answer';
  autoSaveDelay?: number;
  onSaved?: () => void;
  onError?: (error: string) => void;
}

export function useDraft(options: UseDraftOptions = {}) {
  const { type = 'question', autoSaveDelay = 3000, onSaved, onError } = options;
  const { user } = useAuth();
  
  const [draftId, setDraftId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Save draft to server
  const saveDraft = useCallback(async (data: DraftData) => {
    if (!user) return null;

    setIsSaving(true);
    try {
      const response = await fetch('/api/drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          draft_id: draftId,
          ...data,
          type
        }),
      });

      if (response.ok) {
        const result = await response.json();
        if (!draftId && result.draft_id) {
          setDraftId(result.draft_id);
        }
        setLastSaved(new Date());
        setHasUnsavedChanges(false);
        onSaved?.();
        return result.draft_id || draftId;
      } else {
        const error = await response.json();
        onError?.(error.error || 'Failed to save draft');
        return null;
      }
    } catch (error) {
      onError?.('Failed to save draft');
      return null;
    } finally {
      setIsSaving(false);
    }
  }, [user, draftId, type, onSaved, onError]);

  // Debounced auto-save
  const debouncedSave = useCallback(
    debounce((data: DraftData) => {
      saveDraft(data);
    }, autoSaveDelay),
    [saveDraft, autoSaveDelay]
  );

  // Auto-save handler
  const autoSave = useCallback((data: DraftData) => {
    if (!user) return;
    setHasUnsavedChanges(true);
    debouncedSave(data);
  }, [user, debouncedSave]);

  // Delete draft
  const deleteDraft = useCallback(async () => {
    if (!draftId || !user) return false;

    try {
      const response = await fetch(`/api/drafts?draft_id=${draftId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (response.ok) {
        setDraftId(null);
        setLastSaved(null);
        setHasUnsavedChanges(false);
        return true;
      }
      return false;
    } catch (error) {
      return false;
    }
  }, [draftId, user]);

  // Load existing draft
  const loadDraft = useCallback(async (id: string): Promise<DraftData | null> => {
    if (!user) return null;

    try {
      const response = await fetch('/api/drafts', {
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        const draft = data.drafts?.find((d: any) => d.draft_id === id);
        if (draft) {
          setDraftId(draft.draft_id);
          setLastSaved(new Date(draft.updated_at));
          return {
            draft_id: draft.draft_id,
            title: draft.title,
            content: draft.content,
            topic_id: draft.topic_id,
            tags: draft.tags || [],
            type: draft.type
          };
        }
      }
      return null;
    } catch (error) {
      return null;
    }
  }, [user]);

  // Clear draft state
  const clearDraft = useCallback(() => {
    debouncedSave.cancel();
    setDraftId(null);
    setLastSaved(null);
    setHasUnsavedChanges(false);
  }, [debouncedSave]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      debouncedSave.cancel();
    };
  }, [debouncedSave]);

  return {
    draftId,
    isSaving,
    lastSaved,
    hasUnsavedChanges,
    saveDraft,
    autoSave,
    deleteDraft,
    loadDraft,
    clearDraft,
    setDraftId
  };
}
