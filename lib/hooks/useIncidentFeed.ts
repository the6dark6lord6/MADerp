import { useCallback, useEffect, useState } from 'react';
import { useRef } from 'react';

export interface FeedEntry {
  id: string;
  incidentId: string;
  authorId: string | null;
  authorName: string | null; // Nom de l'utilisateur
  authorRole: 'tech' | 'dispatcher' | 'admin' | 'client' | 'system';
  entryType:
    | 'note'
    | 'state_change'
    | 'media'
    | 'system_alert'
    | 'question'
    | 'answer'
    | 'ai_summary';
  contentText?: string | null;
  contentJson?: any;
  attachments?: any;
  createdAt: number;
}

export function useIncidentFeed(incidentId: string, pollInterval: number = 5000) {
  const [entries, setEntries] = useState<FeedEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initialLoadRef = useRef(true);

  const fetchFeed = useCallback(async () => {
    try {
      // Ne pas afficher loading après le premier fetch (évite flash)
      if (initialLoadRef.current) {
        setLoading(true);
      }
      setError(null);
      const response = await fetch(`/api/intervention/${incidentId}/feed`);
      if (!response.ok) {
        throw new Error(`Failed to fetch feed: ${response.status}`);
      }
      const data = await response.json();
      setEntries(data.entries || []);
      initialLoadRef.current = false;
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [incidentId]);

  // Fetch initial
  useEffect(() => {
    fetchFeed();
  }, [fetchFeed]);

  // Auto-refresh polling (5 secondes par défaut)
  useEffect(() => {
    if (pollInterval > 0) {
      const interval = setInterval(() => {
        fetchFeed();
      }, pollInterval);

      return () => clearInterval(interval);
    }
  }, [pollInterval, fetchFeed]);

  return {
    entries,
    loading,
    error,
    refresh: fetchFeed,
  };
}

