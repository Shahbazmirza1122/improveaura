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
      let gotLiveData = false;

      // Supabase is the only source of truth once it's actually reachable —
      // a successful response (even an empty one) always wins outright. The
      // localStorage cache below is a genuine last-resort fallback for when
      // Supabase couldn't be reached at all (offline/network error), never
      // a way to keep edited/deleted content alive after the server has
      // moved on — that's exactly how a deleted section used to keep
      // reappearing (the old per-pageTarget merge only dropped a cached
      // entry if some *other* row still shared its pageTarget, so deleting
      // the last section for a page left the stale local copy unopposed).
      try {
        const { data, error } = await supabase
          .from("posts")
          .select("*")
          .eq("category", "_page_section_")
          .order("created_at", { ascending: false });

        if (!error) {
          gotLiveData = true;
          combinedSections = (data || []).map((post: any) => {
            let config: any = {};
            try {
              config = JSON.parse(post.content);
            } catch (e) {}

            return {
              id: post.id,
              title: post.title,
              pageTarget: post.excerpt,
              created_at: post.created_at,
              status: post.status || 'published',
              isPage: config.isPage || false,
              slug: config.slug,
              config,
            } as PageSection;
          });

          try {
            localStorage.setItem('lumina_page_sections', JSON.stringify(combinedSections));
          } catch (e) {}
        }
      } catch (e) {
        console.warn("Failed to fetch page sections from supabase:", e);
      }

      if (!gotLiveData) {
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
