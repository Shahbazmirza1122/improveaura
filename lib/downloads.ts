import { supabase } from './supabase';

export const DOWNLOADS_BUCKET = 'product-downloads';

// Time-limited links so a purchased file isn't exposed via a permanent public URL.
const DEFAULT_EXPIRY_SECONDS = 60 * 60 * 24 * 7; // 7 days, used for emailed links
export const DASHBOARD_LINK_EXPIRY_SECONDS = 60 * 60; // 1 hour, used for on-demand dashboard downloads

export const getSignedDownloadUrl = async (
  filePath: string,
  expiresInSeconds: number = DEFAULT_EXPIRY_SECONDS
): Promise<string | null> => {
  try {
    const { data, error } = await supabase.storage
      .from(DOWNLOADS_BUCKET)
      .createSignedUrl(filePath, expiresInSeconds);

    if (error || !data?.signedUrl) {
      console.warn('Failed to create signed download URL:', error);
      return null;
    }
    return data.signedUrl;
  } catch (e) {
    console.warn('Error generating signed download URL:', e);
    return null;
  }
};
