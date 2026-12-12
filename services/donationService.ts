import { supabase } from '../lib/supabase';
import { submitToGoogleSheet } from './sheetService';

export interface DonationSettings {
  jazzcashNumber: string;
  jazzcashTitle: string;
  jazzcashTillId?: string;
  easypaisaNumber: string;
  easypaisaTitle: string;
  bankName: string;
  bankAccountTitle: string;
  bankIban: string;
  whatsappNumber: string;
  cardEnabled: boolean;
  instructionsUrdu: string;
}

export interface DonationSubmission {
  id: string;
  donorName: string;
  phone: string;
  email?: string;
  amount: number | string;
  currency: 'PKR' | 'USD';
  paymentMethod: 'jazzcash' | 'easypaisa' | 'bank' | 'card';
  purpose?: string;
  proofScreenshot?: string;
  transactionId?: string;
  status: 'pending' | 'verified' | 'rejected';
  createdAt: string;
  notes?: string;
}

const SETTINGS_UUID = 'd0a00000-0000-0000-0000-000000000002';
const SETTINGS_STORAGE_KEY = 'lumina_donation_settings';
const SUBMISSIONS_STORAGE_KEY = 'lumina_donation_submissions';

export const DEFAULT_DONATION_SETTINGS: DonationSettings = {
  jazzcashNumber: '03001234567',
  jazzcashTitle: 'Improveaura',
  jazzcashTillId: '982408323',
  easypaisaNumber: '03007654321',
  easypaisaTitle: 'Improveaura',
  bankName: 'Meezan Bank Limited',
  bankAccountTitle: 'Improveaura Trust',
  bankIban: 'PK00MEZN0000001234567890',
  whatsappNumber: '923001234567',
  cardEnabled: true,
  instructionsUrdu: 'اپنے صدقہ یا عطیہ کی رقم اوپر دیے گئے نمبر پر بھیجیں اور نیچے رسید کا اسکرین شاٹ اپلوڈ کر کے فارم جمع کروائیں۔ جزاک اللہ خیراً۔',
};

// ── 1. Fetch Donation Settings ──
export async function getDonationSettings(): Promise<DonationSettings> {
  let settings: DonationSettings = { ...DEFAULT_DONATION_SETTINGS };

  try {
    const local = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (local) {
      settings = { ...settings, ...JSON.parse(local) };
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
      settings = { ...settings, ...parsed };
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    }
  } catch (err) {
    console.debug('Error fetching donation settings from supabase:', err);
  }

  return settings;
}

// ── 2. Save Donation Settings (Admin) ──
export async function saveDonationSettings(settings: DonationSettings): Promise<boolean> {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));

    await supabase.from('posts').upsert({
      id: SETTINGS_UUID,
      title: 'Donation Settings Configuration',
      category: '_donation_settings_',
      content: JSON.stringify(settings),
      created_at: new Date().toISOString(),
      status: 'published',
    });

    return true;
  } catch (err) {
    console.error('Failed to save donation settings:', err);
    return false;
  }
}

// ── 3. Fetch Donations List (Admin) ──
export async function getDonationsList(): Promise<DonationSubmission[]> {
  let list: DonationSubmission[] = [];

  try {
    const local = localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
    if (local) {
      list = JSON.parse(local);
    }
  } catch {}

  try {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .eq('category', '_donation_record_')
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      const parsedList: DonationSubmission[] = data.map((row) => {
        let details: any = {};
        try {
          details = JSON.parse(row.content);
        } catch {}

        return {
          id: row.id,
          donorName: details.donorName || row.author || 'Anonymous Donor',
          phone: details.phone || '',
          email: details.email || '',
          amount: details.amount || 0,
          currency: details.currency || 'PKR',
          paymentMethod: details.paymentMethod || 'jazzcash',
          proofScreenshot: row.image_url || details.proofScreenshot,
          transactionId: details.transactionId || '',
          status: (details.status || row.status || 'pending') as any,
          createdAt: row.created_at,
          notes: details.notes || '',
        };
      });

      if (parsedList.length > 0) {
        list = parsedList;
        localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(list));
      }
    }
  } catch (err) {
    console.debug('Error fetching donations list:', err);
  }

  return list;
}

// ── 4. Submit New Donation (Donor) ──
export async function submitDonation(
  data: Omit<DonationSubmission, 'id' | 'createdAt' | 'status'>
): Promise<DonationSubmission> {
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const newSubmission: DonationSubmission = {
    ...data,
    id,
    createdAt,
    status: 'pending',
  };

  // 1. Save locally
  try {
    const local = localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
    const curr = local ? JSON.parse(local) : [];
    localStorage.setItem(
      SUBMISSIONS_STORAGE_KEY,
      JSON.stringify([newSubmission, ...curr])
    );
  } catch {}

  // 2. Save to Supabase
  try {
    await supabase.from('posts').insert([
      {
        id,
        title: `Donation: ${data.donorName} (${data.amount} ${data.currency})`,
        category: '_donation_record_',
        author: data.donorName,
        image_url: data.proofScreenshot ? data.proofScreenshot.substring(0, 1000) : null,
        status: 'pending',
        excerpt: `Phone: ${data.phone} | Method: ${data.paymentMethod} | Amount: ${data.amount} ${data.currency}${
          data.purpose ? ` | Purpose: ${data.purpose}` : ''
        }`,
        content: JSON.stringify(newSubmission),
        created_at: createdAt,
      },
    ]);
  } catch (err) {
    console.warn('Supabase donation record sync notice:', err);
  }

  // 3. Send to Google Sheets
  try {
    await submitToGoogleSheet('Donations', {
      'Submission ID': id,
      'Full Name': data.donorName,
      'Phone Number': data.phone,
      'Email Address': data.email || 'N/A',
      'Donation Amount': `${data.amount} ${data.currency}`,
      'Donation Purpose': data.purpose || 'General Charity',
      'Payment Method': data.paymentMethod,
      'Transaction ID': data.transactionId || 'N/A',
      'Proof Screenshot Provided': data.proofScreenshot ? 'Yes' : 'No',
      Status: 'Pending Verification',
      Timestamp: new Date().toLocaleString(),
    });
  } catch (err) {
    console.warn('Sheet submission notice:', err);
  }

  return newSubmission;
}

// ── 5. Update Donation Status (Admin) ──
export async function updateDonationStatus(
  id: string,
  status: 'pending' | 'verified' | 'rejected'
): Promise<boolean> {
  try {
    // Local
    const local = localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
    if (local) {
      const curr: DonationSubmission[] = JSON.parse(local);
      const updated = curr.map((d) => (d.id === id ? { ...d, status } : d));
      localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(updated));
    }

    // Supabase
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
    console.error('Failed to update donation status:', err);
    return false;
  }
}

// ── 6. Delete Donation (Admin) ──
export async function deleteDonation(id: string): Promise<boolean> {
  try {
    const local = localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
    if (local) {
      const curr: DonationSubmission[] = JSON.parse(local);
      localStorage.setItem(
        SUBMISSIONS_STORAGE_KEY,
        JSON.stringify(curr.filter((d) => d.id !== id))
      );
    }

    await supabase.from('posts').delete().eq('id', id);
    return true;
  } catch (err) {
    console.error('Failed to delete donation:', err);
    return false;
  }
}
