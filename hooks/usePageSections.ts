import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { PageSection } from '../types';

export function usePageSections(pageTarget: string) {
  const [sections, setSections] = useState<PageSection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    
    const loadSections = async () => {
      let combinedSections: PageSection[] = [];

      // 1. First check local storage cache for immediate offline or newly saved sections
      try {
        const localData = localStorage.getItem('lumina_page_sections');
        if (localData) {
          const parsed = JSON.parse(localData);
          if (Array.isArray(parsed)) {
            combinedSections = parsed.map((s: any) => {
              if (s?.config?.elements && Array.isArray(s.config.elements)) {
                const deduped = s.config.elements.filter((el: any, idx: number, arr: any[]) => {
                  if (el.type === 'button') {
                    const prev = arr[idx - 1];
                    if (
                      prev &&
                      prev.type === 'button' &&
                      (prev.data?.buttonText || '').trim() === (el.data?.buttonText || '').trim() &&
                      (prev.data?.buttonLink || '').trim() === (el.data?.buttonLink || '').trim()
                    ) {
                      return false;
                    }
                  }
                  return true;
                });
                return { ...s, config: { ...s.config, elements: deduped } };
              }
              return s;
            });
          }
        }
      } catch (err) {
        console.warn('Failed reading localStorage page sections:', err);
      }

      // 2. Fetch from Supabase
      try {
        const { data, error } = await supabase
          .from("posts")
          .select("*")
          .eq("category", "_page_section_")
          .order("created_at", { ascending: false });

        if (!error && data && data.length > 0) {
          const mapped: PageSection[] = data.map((post: any) => {
            let config: any = {};
            try {
              config = JSON.parse(post.content);
            } catch(e) {}
            
            return {
              id: post.id,
              title: post.title,
              pageTarget: post.excerpt,
              created_at: post.created_at,
              status: post.status || 'published',
              isPage: config.isPage || false,
              slug: config.slug,
              config
            } as PageSection;
          });

          // Merge Supabase with localStorage. Supabase is the source of truth: its rows
          // go in first, and once it has ANY row for a given pageTarget, that pageTarget
          // is considered fully "owned" by the server — a leftover local-cache entry for
          // the SAME pageTarget is dropped even if its id/title/content no longer match
          // (e.g. the admin deleted and republished a page under a new id/title — the old
          // cached copy would otherwise keep rendering a second, stale version stacked
          // below the real one). A local entry is only kept as a genuine offline fallback
          // when the server has no row at all yet for that pageTarget.
          const map = new Map<string, PageSection>();
          const pageTargetsFromServer = new Set(mapped.map(s => (s.pageTarget || '').trim().toLowerCase()));

          mapped.forEach(s => {
            map.set(s.id, s);
          });
          combinedSections.forEach(s => {
            if (map.has(s.id)) return;
            const target = (s.pageTarget || '').trim().toLowerCase();
            if (pageTargetsFromServer.has(target)) return;
            map.set(s.id, s);
          });
          combinedSections = Array.from(map.values());

          // Keep localStorage up to date
          try {
            localStorage.setItem('lumina_page_sections', JSON.stringify(combinedSections));
          } catch (e) {}
        }
      } catch (e) {
        console.warn("Failed to fetch page sections from supabase:", e);
      }

      if (mounted) {
        // Filter by page target
        const normTarget = pageTarget.trim().toLowerCase();
        const filtered = combinedSections.filter((sec) => {
          if (!sec || sec.status === 'draft') return false;
          // Trashed (soft-deleted, Admin > Sections) — never shows on the
          // live site, restorable from Admin > Trash.
          if (sec.config?.trashedAt) return false;
          const target = (sec.pageTarget || '').trim().toLowerCase();

          if (target === 'all') return true;
          if (target === normTarget) return true;
          if (normTarget.startsWith('/') && target === normTarget.substring(1)) return true;
          if (!normTarget.startsWith('/') && target === `/${normTarget}`) return true;
          return false;
        });

        // Admin drag-reorder (PageSectionBuilder) sets config.order; sections
        // that have never been reordered (undefined) sort after any that
        // have, keeping the prior created_at-desc order among themselves —
        // Array#sort is stable, so that relative order survives this sort.
        filtered.sort((a, b) => {
          const orderA = typeof a.config?.order === 'number' ? a.config.order : Infinity;
          const orderB = typeof b.config?.order === 'number' ? b.config.order : Infinity;
          return orderA - orderB;
        });

        setSections(filtered);
        setLoading(false);
      }
    };
    
    loadSections();

    // Listen for live updates when an admin publishes in Elementor builder
    const handleUpdate = () => {
      loadSections();
    };

    window.addEventListener('lumina_page_sections_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    
    return () => {
      mounted = false;
      window.removeEventListener('lumina_page_sections_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, [pageTarget]);

  return { sections, loading };
}
