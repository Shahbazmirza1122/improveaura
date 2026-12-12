import { supabase } from '../lib/supabase';

export interface PrayCommunityPost {
  id: string;
  title: string;
  patientName?: string;
  cityOrCountry?: string;
  category: 'shifa' | 'icu_urgent' | 'nazar_jadu' | 'family_peace' | 'general';
  description: string;
  mediaType: 'video' | 'image';
  mediaUrl?: string;
  wazifaName: string;
  wazifaTarget: number;
  wazifaCompleted: number;
  ameenCount: number;
  duaDoneCount: number;
  whatsappNumbers: string[];
  isUrgent?: boolean;
  status: 'active' | 'shifa_attained' | 'completed';
  createdAt: string;
}

const STORAGE_KEY = 'lumina_pray_community_posts';
const USER_ACTIONS_KEY = 'lumina_pray_community_user_actions';

const INITIAL_POSTS: PrayCommunityPost[] = [
  {
    id: 'post-1',
    title: 'مریضہ عائشہ بی بی کے کینسر کے آپریشن کی کامیابی اور شفائے کاملہ کے لیے خصوصی دعا',
    patientName: 'عائشہ بی بی (عمر 38 سال)',
    cityOrCountry: 'لاہور، پاکستان',
    category: 'icu_urgent',
    description: 'عائشہ بی بی پچھلے 6 ماہ سے کینسر کے موذی مرض سے نبرد آزما ہیں۔ کل صبح ان کا بڑا آپریشن متوقع ہے۔ تمام مسلمان بہن بھائیوں سے درد مندانہ التماس ہے کہ ان کی شفائے کاملہ، آپریشن کی آسانی اور صحت یابی کے لیے اجتماعی دعا اور سورۃ الفاتحہ و درودِ شفا کے وظیفے میں اپنا حصہ ڈالیں۔ اللہ تعالیٰ آپ کی نیک دعاؤں کے طفیل شفائے کاملہ عطا فرمائے۔ آمین۔',
    mediaType: 'video',
    mediaUrl: 'https://www.youtube.com/embed/nF_V2bQ1k9Q',
    wazifaName: 'سورۃ الفاتحہ (شفا)',
    wazifaTarget: 100000,
    wazifaCompleted: 68430,
    ameenCount: 4820,
    duaDoneCount: 2150,
    whatsappNumbers: ['923284000000', '923001234567'],
    isUrgent: true,
    status: 'active',
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
  },
  {
    id: 'post-2',
    title: 'ننھے عبداللہ (عمر 5 سال) کے دل کے عارضے اور شفائے کاملہ کی التماسِ دعا',
    patientName: 'عبداللہ احمد (5 سال)',
    cityOrCountry: 'کراچی، پاکستان',
    category: 'shifa',
    description: 'ننھا عبداللہ پیدائشی دل کے سوراخ کے مرض میں مبتلا ہے اور ہسپتال میں زیرِ علاج ہے۔ ڈاکٹرز نے دعا کی خاص تلقین کی ہے۔ اس معصوم بچے کے والدین سخت پریشان ہیں۔ آپ سب سے اپیل ہے کہ معصوم جان کے لیے خصوصی دعا فرمائیں اور 70,000 آیتِ کریمہ کے اجتماعی وظیفے میں شمولیت اختیار کریں۔',
    mediaType: 'image',
    mediaUrl: 'https://images.unsplash.com/photo-1542810634-71277d95dcbb?auto=format&fit=crop&w=1200&q=80',
    wazifaName: 'آیتِ کریمہ (لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ)',
    wazifaTarget: 70000,
    wazifaCompleted: 51200,
    ameenCount: 3490,
    duaDoneCount: 1840,
    whatsappNumbers: ['923284000000'],
    isUrgent: true,
    status: 'active',
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
  },
  {
    id: 'post-3',
    title: 'الحمدللہ شفاء یاب: محمد رضوان بھائی کینسر کے مرض سے بفضلِ خدا رو بہ صحت',
    patientName: 'محمد رضوان',
    cityOrCountry: 'اسلام آباد',
    category: 'shifa',
    description: 'اللہ تبارک و تعالیٰ کا لاکھ لاکھ شکر ہے کہ ہماری پرے کمیونٹی کی مسلسل دعاؤں اور ایک لاکھ درودِ پاک کے ورد کے صدقے رضوان بھائی کی تمام رپورٹس کلیئر آ گئی ہیں اور ڈاکٹرز نے انہیں صحت یاب قرار دے دیا ہے۔ دعا کی برکت اور اجتماعی طاقت پر شکرانے کے نوافل ادا فرمائیں۔',
    mediaType: 'image',
    mediaUrl: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=80',
    wazifaName: 'درودِ پاک (شکرانہ)',
    wazifaTarget: 100000,
    wazifaCompleted: 100000,
    ameenCount: 8920,
    duaDoneCount: 4310,
    whatsappNumbers: ['923284000000'],
    isUrgent: false,
    status: 'shifa_attained',
    createdAt: new Date(Date.now() - 3600000 * 72).toISOString(),
  },
];

// Helper to get user action state (e.g. has user clicked Ameen or Dua for this post)
export function getUserActions(postId: string): { hasAmeen: boolean; hasDua: boolean; wazifaAdded: number } {
  try {
    const raw = localStorage.getItem(USER_ACTIONS_KEY);
    if (!raw) return { hasAmeen: false, hasDua: false, wazifaAdded: 0 };
    const parsed = JSON.parse(raw);
    return parsed[postId] || { hasAmeen: false, hasDua: false, wazifaAdded: 0 };
  } catch {
    return { hasAmeen: false, hasDua: false, wazifaAdded: 0 };
  }
}

export function saveUserAction(postId: string, patch: Partial<{ hasAmeen: boolean; hasDua: boolean; wazifaAdded: number }>) {
  try {
    const raw = localStorage.getItem(USER_ACTIONS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const existing = parsed[postId] || { hasAmeen: false, hasDua: false, wazifaAdded: 0 };
    parsed[postId] = {
      ...existing,
      ...patch,
      wazifaAdded: (existing.wazifaAdded || 0) + (patch.wazifaAdded || 0),
    };
    localStorage.setItem(USER_ACTIONS_KEY, JSON.stringify(parsed));
  } catch (err) {
    console.error('Failed saving user action:', err);
  }
}

export async function fetchPrayCommunityPosts(): Promise<PrayCommunityPost[]> {
  let localPosts: PrayCommunityPost[] = [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      localPosts = JSON.parse(raw);
    }
  } catch (e) {
    console.warn('Error reading local pray community posts:', e);
  }

  if (!localPosts || localPosts.length === 0) {
    localPosts = INITIAL_POSTS;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(localPosts));
  }

  // Try syncing with Supabase posts table where category = '_pray_community_'
  try {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .eq('category', '_pray_community_')
      .order('created_at', { ascending: false });

    if (!error && data && data.length > 0) {
      const remotePosts: PrayCommunityPost[] = data.map((item: any) => {
        let meta: any = {};
        try {
          meta = JSON.parse(item.content);
        } catch {}
        return {
          id: item.id,
          title: item.title,
          description: meta.description || item.excerpt || '',
          patientName: meta.patientName,
          cityOrCountry: meta.cityOrCountry,
          category: meta.category || 'shifa',
          mediaType: meta.mediaType || 'image',
          mediaUrl: meta.mediaUrl,
          wazifaName: meta.wazifaName || 'درودِ پاک',
          wazifaTarget: meta.wazifaTarget || 100000,
          wazifaCompleted: meta.wazifaCompleted || 0,
          ameenCount: meta.ameenCount || 0,
          duaDoneCount: meta.duaDoneCount || 0,
          whatsappNumbers: meta.whatsappNumbers || ['923284000000'],
          isUrgent: meta.isUrgent || false,
          status: meta.status || 'active',
          createdAt: item.created_at || new Date().toISOString(),
        };
      });

      // Merge remote with local ensuring no duplicate ids
      const map = new Map<string, PrayCommunityPost>();
      remotePosts.forEach(p => map.set(p.id, p));
      localPosts.forEach(p => {
        if (!map.has(p.id)) map.set(p.id, p);
      });
      const merged = Array.from(map.values());
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      return merged;
    }
  } catch (err) {
    console.debug('Supabase offline or unreachable, using local posts:', err);
  }

  return localPosts;
}

export async function savePrayCommunityPost(post: PrayCommunityPost): Promise<PrayCommunityPost> {
  const current = await fetchPrayCommunityPosts();
  const idx = current.findIndex(p => p.id === post.id);
  let updatedList: PrayCommunityPost[];
  if (idx >= 0) {
    updatedList = [...current];
    updatedList[idx] = post;
  } else {
    updatedList = [post, ...current];
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));

  // Sync with Supabase in background
  try {
    const metaPayload = {
      description: post.description,
      patientName: post.patientName,
      cityOrCountry: post.cityOrCountry,
      category: post.category,
      mediaType: post.mediaType,
      mediaUrl: post.mediaUrl,
      wazifaName: post.wazifaName,
      wazifaTarget: post.wazifaTarget,
      wazifaCompleted: post.wazifaCompleted,
      ameenCount: post.ameenCount,
      duaDoneCount: post.duaDoneCount,
      whatsappNumbers: post.whatsappNumbers,
      isUrgent: post.isUrgent,
      status: post.status,
    };

    await supabase.from('posts').upsert({
      id: post.id,
      title: post.title,
      excerpt: post.patientName || post.title,
      category: '_pray_community_',
      content: JSON.stringify(metaPayload),
      created_at: post.createdAt,
    });
  } catch (e) {
    console.warn('Supabase post sync notice:', e);
  }

  return post;
}

export async function deletePrayCommunityPost(id: string): Promise<void> {
  const current = await fetchPrayCommunityPosts();
  const updated = current.filter(p => p.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

  try {
    await supabase.from('posts').delete().eq('id', id);
  } catch (e) {
    console.warn('Supabase post delete notice:', e);
  }
}

// User Action: Increment Ameen
export async function interactAmeen(postId: string): Promise<number> {
  const current = await fetchPrayCommunityPosts();
  const post = current.find(p => p.id === postId);
  if (!post) return 0;
  post.ameenCount = (post.ameenCount || 0) + 1;
  saveUserAction(postId, { hasAmeen: true });
  await savePrayCommunityPost(post);
  return post.ameenCount;
}

// User Action: Mark Dua Done
export async function interactDuaDone(postId: string): Promise<number> {
  const current = await fetchPrayCommunityPosts();
  const post = current.find(p => p.id === postId);
  if (!post) return 0;
  post.duaDoneCount = (post.duaDoneCount || 0) + 1;
  saveUserAction(postId, { hasDua: true });
  await savePrayCommunityPost(post);
  return post.duaDoneCount;
}

// User Action: Contribute Wazifa count
export async function interactContributeWazifa(postId: string, count: number): Promise<number> {
  const current = await fetchPrayCommunityPosts();
  const post = current.find(p => p.id === postId);
  if (!post || count <= 0) return 0;
  post.wazifaCompleted = (post.wazifaCompleted || 0) + count;
  saveUserAction(postId, { wazifaAdded: count });
  await savePrayCommunityPost(post);
  return post.wazifaCompleted;
}

// Global Live Dua Participant Counter
const LIVE_COUNTER_KEY = 'lumina_live_dua_global_count';
const LIVE_COUNTER_UUID = 'd0a00000-0000-0000-0000-000000000001';

export async function fetchLiveDuaCounter(): Promise<number> {
  let count = 0;
  try {
    const raw = localStorage.getItem(LIVE_COUNTER_KEY);
    if (raw !== null) {
      count = parseInt(raw) || 0;
    }
  } catch {}

  try {
    const { data, error } = await supabase
      .from('posts')
      .select('content')
      .eq('id', LIVE_COUNTER_UUID)
      .maybeSingle();

    if (!error && data?.content) {
      const parsed = JSON.parse(data.content);
      if (typeof parsed.count === 'number') {
        count = parsed.count;
        localStorage.setItem(LIVE_COUNTER_KEY, String(count));
      }
    }
  } catch {}

  return count;
}

export async function incrementLiveDuaCounter(): Promise<number> {
  let count = 0;
  try {
    const raw = localStorage.getItem(LIVE_COUNTER_KEY);
    count = (raw !== null ? parseInt(raw) || 0 : 0) + 1;
    localStorage.setItem(LIVE_COUNTER_KEY, String(count));
  } catch {
    count = 1;
  }

  try {
    // First read from Supabase to ensure accurate atomic-like count
    const { data } = await supabase
      .from('posts')
      .select('content')
      .eq('id', LIVE_COUNTER_UUID)
      .maybeSingle();

    if (data?.content) {
      const parsed = JSON.parse(data.content);
      if (typeof parsed.count === 'number') {
        count = Math.max(count, parsed.count + 1);
      }
    }

    localStorage.setItem(LIVE_COUNTER_KEY, String(count));

    await supabase.from('posts').upsert({
      id: LIVE_COUNTER_UUID,
      title: 'Live Dua Global Counter',
      category: '_pray_community_',
      content: JSON.stringify({ count }),
      created_at: new Date().toISOString(),
    });
  } catch (err) {
    console.debug('Supabase counter sync notice:', err);
  }

  return count;
}
