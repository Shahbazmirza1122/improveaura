import { supabase } from '../lib/supabase';

export interface SocialLinks {
  facebook: string;
  instagram: string;
  youtube: string;
  tiktok: string;
  pinterest: string;
  linkedin: string;
}

const SETTINGS_UUID = 'd0a00000-0000-0000-0000-000000000003';
const STORAGE_KEY = 'lumina_social_links';

export const DEFAULT_SOCIAL_LINKS: SocialLinks = {
  facebook: '#',
  instagram: '#',
  youtube: '#',
  tiktok: '#',
  pinterest: '#',
  linkedin: '#',
};

// A link only counts as "set" when it's a real http(s) URL — plain text,
// a bare handle, or the placeholder '#' should all stay hidden rather than
// render as a dead/broken link on the live site.
export const isValidSocialUrl = (value: string | undefined | null): boolean => {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

export async function getSocialLinks(): Promise<SocialLinks> {
  let links: SocialLinks = { ...DEFAULT_SOCIAL_LINKS };

  try {
    const local = localStorage.getItem(STORAGE_KEY);
    if (local) {
      links = { ...links, ...JSON.parse(local) };
    }
  } catch {}

  try {
    const { data, error } = await supabase
      .from('posts')
      .select('content')
      .eq('id', SETTINGS_UUID)
      .maybeSingle();

    if (!error && data?.content) {
      const parsed = JSON.parse(data.content);
      links = { ...links, ...parsed };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(links));
    }
  } catch (err) {
    console.debug('Error fetching social links from supabase:', err);
  }

  return links;
}

export async function saveSocialLinks(links: SocialLinks): Promise<boolean> {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(links));

    const { error } = await supabase.from('posts').upsert({
      id: SETTINGS_UUID,
      title: 'Social Links Configuration',
      category: '_social_links_',
      content: JSON.stringify(links),
      created_at: new Date().toISOString(),
      status: 'published',
    });

    if (error) throw error;
    return true;
  } catch (err) {
    console.error('Failed to save social links:', err);
    return false;
  }
}
