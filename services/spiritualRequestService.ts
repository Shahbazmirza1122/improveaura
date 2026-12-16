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

// ── 1. Fetch Spiritual Solution Requests List (Admin) ──
// Supabase is the only source of truth here — this used to also cache the
// last-seen list in localStorage and silently fall back to it whenever the
// live query came back empty, which meant Admin > Spiritual Requests could
// show a stale snapshot from some earlier browser session (or nothing at
// all, if it had never cached anything yet) instead of what's actually in
// the database right now. Always return exactly what Supabase has.
export async function getSpiritualRequestsList(): Promise<SpiritualSolutionRequest[]> {
  // One-time cleanup of the old cache key this function used to read from —
  // nothing reads it anymore, so leaving it sitting in a browser's
  // localStorage would just be dead weight.
  try {
    localStorage.removeItem('lumina_spiritual_requests');
  } catch {}

  try {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .eq('category', '_spiritual_request_')
      .order('created_at', { ascending: false });

    if (error || !Array.isArray(data)) {
      console.debug('Error fetching spiritual requests list:', error);
      return [];
    }

    return data.map((row) => {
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
        status: (details.status || row.status || 'pending') as SpiritualSolutionRequest['status'],
        createdAt: row.created_at,
      };
    });
  } catch (err) {
    console.debug('Error fetching spiritual requests list:', err);
    return [];
  }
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

  try {
    const { error } = await supabase.from('posts').insert([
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
    if (error) {
      console.error('Failed to save spiritual request to Supabase:', error.message);
    }
  } catch (err) {
    console.error('Failed to save spiritual request to Supabase:', err);
  }

  // Send confirmation email to the requester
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
    const { data } = await supabase.from('posts').select('content').eq('id', id).maybeSingle();

    let details: any = {};
    if (data?.content) {
      try {
        details = JSON.parse(data.content);
      } catch {}
    }
    details.status = status;

    const { error } = await supabase
      .from('posts')
      .update({ status, content: JSON.stringify(details) })
      .eq('id', id);
    if (error) throw error;

    return true;
  } catch (err) {
    console.error('Failed to update spiritual request status:', err);
    return false;
  }
}

// Deleting a request is just removing its `posts` row by id — identical
// regardless of which form it came from, so Admin > Spiritual Requests >
// Overview does this with a plain supabase.from('posts').delete() call
// directly rather than a dedicated wrapper here.
