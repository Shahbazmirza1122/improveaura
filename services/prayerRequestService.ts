import { supabase } from '../lib/supabase';

export type PrayerRequestType = 'self' | 'deceased';
export type PrayerRequestStatus = 'pending' | 'in_progress' | 'resolved';

export interface PrayerRequest {
  id: string;
  type: PrayerRequestType;
  fullName: string;
  motherName: string;
  // Only populated when type === 'self'
  dob: string;
  purpose: string;
  // Only populated when type === 'deceased'
  deceasedName: string;
  deceasedParentName: string;
  whatsapp: string;
  email: string;
  city: string;
  country: string;
  status: PrayerRequestStatus;
  createdAt: string;
}

const STORAGE_KEY = 'sacred_prayer_requests';
const CATEGORY = '_prayer_request_';

// ── 1. Submit New Prayer Request (Visitor) ──
export async function submitPrayerRequest(
  data: Omit<PrayerRequest, 'id' | 'createdAt' | 'status'>
): Promise<PrayerRequest> {
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const newRequest: PrayerRequest = {
    ...data,
    id,
    createdAt,
    status: 'pending',
  };

  // 1. Save locally so it's never lost even if Supabase is unreachable
  try {
    const local = localStorage.getItem(STORAGE_KEY);
    const curr = local ? JSON.parse(local) : [];
    localStorage.setItem(STORAGE_KEY, JSON.stringify([newRequest, ...curr]));
  } catch {}

  // 2. Save to Supabase so it shows up for Admin review
  try {
    await supabase.from('posts').insert([
      {
        id,
        title:
          data.type === 'deceased'
            ? `Prayer Request (Deceased): ${data.fullName}`
            : `Prayer Request: ${data.fullName}`,
        category: CATEGORY,
        author: data.fullName,
        status: 'pending',
        excerpt:
          data.type === 'deceased'
            ? `Marhoom/Marhooma: ${data.deceasedName} | Requested by: ${data.fullName} | ${data.city}, ${data.country}`
            : `Purpose: ${data.purpose} | ${data.city}, ${data.country}`,
        content: JSON.stringify(newRequest),
        created_at: createdAt,
      },
    ]);
  } catch (err) {
    console.warn('Supabase prayer request sync notice:', err);
  }

  return newRequest;
}

// ── 2. Fetch Prayer Requests List (Admin) ──
export async function getPrayerRequestsList(): Promise<PrayerRequest[]> {
  let list: PrayerRequest[] = [];

  try {
    const local = localStorage.getItem(STORAGE_KEY);
    if (local) list = JSON.parse(local);
  } catch {}

  try {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .eq('category', CATEGORY)
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      const parsed: PrayerRequest[] = data.map((row) => {
        let details: any = {};
        try {
          details = JSON.parse(row.content);
        } catch {}

        return {
          id: row.id,
          type: (details.type === 'deceased' ? 'deceased' : 'self') as PrayerRequestType,
          fullName: details.fullName || row.author || 'Anonymous',
          motherName: details.motherName || '',
          dob: details.dob || '',
          purpose: details.purpose || '',
          deceasedName: details.deceasedName || '',
          deceasedParentName: details.deceasedParentName || '',
          whatsapp: details.whatsapp || '',
          email: details.email || '',
          city: details.city || '',
          country: details.country || '',
          status: (details.status || row.status || 'pending') as PrayerRequestStatus,
          createdAt: row.created_at,
        };
      });

      if (parsed.length > 0) {
        list = parsed;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      }
    }
  } catch (err) {
    console.debug('Error fetching prayer requests list:', err);
  }

  return list;
}

// ── 3. Update Request Status (Admin) ──
export async function updatePrayerRequestStatus(
  id: string,
  status: PrayerRequestStatus
): Promise<boolean> {
  try {
    const local = localStorage.getItem(STORAGE_KEY);
    if (local) {
      const curr: PrayerRequest[] = JSON.parse(local);
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(curr.map((r) => (r.id === id ? { ...r, status } : r)))
      );
    }

    const { data } = await supabase
      .from('posts')
      .select('content')
      .eq('id', id)
      .maybeSingle();

    let details: any = {};
    if (data?.content) {
      try {
        details = JSON.parse(data.content);
      } catch {}
    }
    details.status = status;

    await supabase
      .from('posts')
      .update({ status, content: JSON.stringify(details) })
      .eq('id', id);

    return true;
  } catch (err) {
    console.error('Failed to update prayer request status:', err);
    return false;
  }
}

// ── 4. Delete Request (Admin) ──
export async function deletePrayerRequest(id: string): Promise<boolean> {
  try {
    const local = localStorage.getItem(STORAGE_KEY);
    if (local) {
      const curr: PrayerRequest[] = JSON.parse(local);
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(curr.filter((r) => r.id !== id))
      );
    }

    await supabase.from('posts').delete().eq('id', id);
    return true;
  } catch (err) {
    console.error('Failed to delete prayer request:', err);
    return false;
  }
}
