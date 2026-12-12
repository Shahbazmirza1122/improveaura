import React, { useEffect, useState } from "react";
import { Facebook, Instagram, Youtube, Linkedin, Loader2, Check, Eye, EyeOff } from "lucide-react";
import {
  DEFAULT_SOCIAL_LINKS,
  SocialLinks,
  getSocialLinks,
  saveSocialLinks,
  isValidSocialUrl,
} from "../services/socialLinksService";

const TiktokIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} xmlns="http://www.w3.org/2000/svg"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 1 0 1 7.6 6.83 6.83 0 0 0 6-6.8V6.69z" /></svg>
);
const PinterestIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} xmlns="http://www.w3.org/2000/svg"><path d="M9.04 21.54c.96.29 1.93.46 2.96.46a10 10 0 0 0 10-10A10 10 0 0 0 12 2 10 10 0 0 0 2 12c0 4.25 2.67 7.9 6.44 9.34-.09-.8-.16-2.02.03-2.88l1.1-4.63s-.28-.56-.28-1.39c0-1.3.75-2.27 1.69-2.27.8 0 1.18.6 1.18 1.32 0 .8-.51 2-0.77 3.11-.22.93.47 1.51 1.4 1.51 1.68 0 2.97-1.78 2.97-4.35 0-2.27-1.63-3.86-3.96-3.86-2.88 0-4.57 2.16-4.57 4.41 0 .87.33 1.8.76 2.31.08.1.09.18.06.28l-.29 1.17c-.05.19-.17.23-.39.14-1.46-.68-2.37-2.82-2.37-4.54 0-3.7 2.69-7.09 7.76-7.09 4.08 0 7.24 2.91 7.24 6.8 0 4.05-2.55 7.31-6.09 7.31-1.19 0-2.31-.62-2.7-1.35l-.73 2.77c-.26 1.01-.97 2.27-1.44 3.04z" /></svg>
);

const FIELDS: { key: keyof SocialLinks; label: string; icon: React.ReactNode; placeholder: string }[] = [
  { key: "facebook", label: "Facebook", icon: <Facebook size={16} />, placeholder: "https://facebook.com/yourpage" },
  { key: "instagram", label: "Instagram", icon: <Instagram size={16} />, placeholder: "https://instagram.com/yourhandle" },
  { key: "youtube", label: "YouTube", icon: <Youtube size={16} />, placeholder: "https://youtube.com/@yourchannel" },
  { key: "tiktok", label: "TikTok", icon: <TiktokIcon className="w-4 h-4" />, placeholder: "https://tiktok.com/@yourhandle" },
  { key: "pinterest", label: "Pinterest", icon: <PinterestIcon className="w-4 h-4" />, placeholder: "https://pinterest.com/yourhandle" },
  { key: "linkedin", label: "LinkedIn", icon: <Linkedin size={16} />, placeholder: "https://linkedin.com/company/yourpage" },
];

interface SocialLinksManagerProps {
  onNotification?: (msg: string) => void;
}

export const SocialLinksManager: React.FC<SocialLinksManagerProps> = ({ onNotification }) => {
  const [links, setLinks] = useState<SocialLinks>(DEFAULT_SOCIAL_LINKS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const fetched = await getSocialLinks();
      setLinks(fetched);
      setIsLoading(false);
    })();
  }, []);

  const handleChange = (key: keyof SocialLinks, value: string) => {
    setLinks((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    const normalized: SocialLinks = { ...links };
    (Object.keys(normalized) as (keyof SocialLinks)[]).forEach((key) => {
      const trimmed = normalized[key].trim();
      normalized[key] = trimmed || "#";
    });
    const success = await saveSocialLinks(normalized);
    setLinks(normalized);
    setIsSaving(false);
    onNotification && onNotification(success ? "Social links updated successfully!" : "Failed to save social links.");
  };

  if (isLoading) {
    return (
      <div className="p-10 flex items-center justify-center text-gray-400">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-5 max-w-xl">
      <p className="text-sm text-gray-500">
        Only a platform with a valid link (starting with http:// or https://) shows up as an icon
        in your site's footer — leave a field empty, or anything else invalid, to keep it hidden.
      </p>

      {FIELDS.map((field) => {
        const rawValue = links[field.key] === "#" ? "" : links[field.key];
        const isVisible = isValidSocialUrl(rawValue);
        return (
          <div key={field.key}>
            <label className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-slate-700 uppercase flex items-center gap-1.5">
                <span className="text-spirit-700">{field.icon}</span>
                {field.label}
              </span>
              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full flex items-center gap-1 ${
                  isVisible ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-gray-100 text-gray-400 border border-gray-200"
                }`}
              >
                {isVisible ? <Eye size={11} /> : <EyeOff size={11} />}
                {isVisible ? "Visible" : "Hidden"}
              </span>
            </label>
            <input
              type="url"
              value={rawValue}
              onChange={(e) => handleChange(field.key, e.target.value)}
              placeholder={field.placeholder}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
            />
          </div>
        );
      })}

      <button
        type="button"
        onClick={handleSave}
        disabled={isSaving}
        className="bg-spirit-900 hover:bg-spirit-800 text-white font-bold text-sm py-3 px-6 rounded-xl shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50"
      >
        {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
        <span>{isSaving ? "Saving..." : "Save Social Links"}</span>
      </button>
    </div>
  );
};

export default SocialLinksManager;
