import { supabase } from '../lib/supabase';
import { sendFormConfirmationEmail } from './sheetService';

export interface SpiritualSolutionRequest {
  id: string;
  fullName: string;
  email: string;
  motherName: string;
  dob: string;
  purpose: string;
  message: string;
  status: 'pending' | 'in_progress' | 'resolved';
  createdAt: string;
}

const STORAGE_KEY = 'lumina_spiritual_requests';

// ── 1. Fetch Spiritual Solution Requests List (Admin) ──
export async function getSpiritualRequestsList(): Promise<SpiritualSolutionRequest[]> {
  let list: SpiritualSolutionRequest[] = [];

  try {
    const local = localStorage.getItem(STORAGE_KEY);
    if (local) {
      list = JSON.parse(local);
    }
  } catch {}

  try {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .eq('category', '_spiritual_request_')
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      const parsedList: SpiritualSolutionRequest[] = data.map((row) => {
        let details: any = {};
        try {
          details = JSON.parse(row.content);
        } catch {}

        return {
          id: row.id,
          fullName: details.fullName || row.author || 'Anonymous',
          email: details.email || '',
          motherName: details.motherName || '',
          dob: details.dob || '',
          purpose: details.purpose || '',
          message: details.message || '',
          status: (details.status || row.status || 'pending') as any,
          createdAt: row.created_at,
        };
      });

      if (parsedList.length > 0) {
        list = parsedList;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      }
    }
  } catch (err) {
    console.debug('Error fetching spiritual requests list:', err);
  }

  return list;
}

// ── 2. Submit New Spiritual Solution Request (Visitor) ──
export async function submitSpiritualRequest(
  data: Omit<SpiritualSolutionRequest, 'id' | 'createdAt' | 'status'>
): Promise<SpiritualSolutionRequest> {
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const newRequest: SpiritualSolutionRequest = {
    ...data,
    id,
    createdAt,
    status: 'pending',
  };

  // 1. Save locally
  try {
    const local = localStorage.getItem(STORAGE_KEY);
    const curr = local ? JSON.parse(local) : [];
    localStorage.setItem(STORAGE_KEY, JSON.stringify([newRequest, ...curr]));
  } catch {}

  // 2. Save to Supabase
  try {
    await supabase.from('posts').insert([
      {
        id,
        title: `Spiritual Solution Request: ${data.fullName}`,
        category: '_spiritual_request_',
        author: data.fullName,
        status: 'pending',
        excerpt: `Email: ${data.email} | Mother's Name: ${data.motherName} | DOB: ${data.dob} | Purpose: ${data.purpose}`,
        content: JSON.stringify(newRequest),
        created_at: createdAt,
      },
    ]);
  } catch (err) {
    console.warn('Supabase spiritual request sync notice:', err);
  }

  // 3. Send confirmation email to the requester
  if (data.email && data.email.trim()) {
    try {
      await sendFormConfirmationEmail(data.email.trim(), data.fullName, {
        'Full Name': data.fullName,
        "Mother's Name": data.motherName,
        'Date of Birth': data.dob,
        'Email Address': data.email,
        Purpose: data.purpose,
        Message: data.message,
      });
    } catch (err) {
      console.warn('Failed to send spiritual request confirmation email:', err);
    }
  }

  return newRequest;
}

// ── 3. Update Request Status (Admin) ──
export async function updateSpiritualRequestStatus(
  id: string,
  status: 'pending' | 'in_progress' | 'resolved'
): Promise<boolean> {
  try {
    const local = localStorage.getItem(STORAGE_KEY);
    if (local) {
      const curr: SpiritualSolutionRequest[] = JSON.parse(local);
      const updated = curr.map((r) => (r.id === id ? { ...r, status } : r));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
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

    await supabase.from('posts').update({
      status,
      content: JSON.stringify(details),
    }).eq('id', id);

    return true;
  } catch (err) {
    console.error('Failed to update spiritual request status:', err);
    return false;
  }
}

// ── 4. Delete Request (Admin) ──
export async function deleteSpiritualRequest(id: string): Promise<boolean> {
  try {
    const local = localStorage.getItem(STORAGE_KEY);
    if (local) {
      const curr: SpiritualSolutionRequest[] = JSON.parse(local);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(curr.filter((r) => r.id !== id)));
    }

    await supabase.from('posts').delete().eq('id', id);
    return true;
  } catch (err) {
    console.error('Failed to delete spiritual request:', err);
    return false;
  }
}
