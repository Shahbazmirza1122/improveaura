import React, { useMemo } from "react";
import { Check, X } from "lucide-react";

interface SeoChecklistProps {
  title: string;
  metaTitle: string;
  metaDescription: string;
  slug: string;
  focusKeyword: string; // first term of the comma-separated SEO keywords field
  tags: string[];
  contentText: string; // plain text extracted from the post body
}

interface ChecklistItem {
  label: string;
  passed: boolean;
}

const SeoChecklist: React.FC<SeoChecklistProps> = ({
  title,
  metaTitle,
  metaDescription,
  slug,
  focusKeyword,
  tags,
  contentText,
}) => {
  const effectiveTitle = metaTitle || title;
  const keyword = focusKeyword.trim().toLowerCase();
  const wordCount = contentText ? contentText.split(/\s+/).filter(Boolean).length : 0;

  const items: ChecklistItem[] = useMemo(() => {
    const checks: ChecklistItem[] = [
      {
        label: "SEO title is set and 50–60 characters",
        passed: effectiveTitle.length >= 30 && effectiveTitle.length <= 60,
      },
      {
        label: "Meta description is set and 120–160 characters",
        passed: metaDescription.length >= 120 && metaDescription.length <= 160,
      },
      {
        label: "URL slug is set",
        passed: slug.trim().length > 0,
      },
      {
        label: "At least one focus keyword is set",
        passed: keyword.length > 0,
      },
      {
        label: "At least one tag is added",
        passed: tags.length > 0,
      },
      {
        label: "Content is at least 300 words (avoids thin content)",
        passed: wordCount >= 300,
      },
    ];

    if (keyword) {
      checks.push(
        { label: "Focus keyword appears in the SEO title", passed: effectiveTitle.toLowerCase().includes(keyword) },
        { label: "Focus keyword appears in the meta description", passed: metaDescription.toLowerCase().includes(keyword) },
        { label: "Focus keyword appears in the URL slug", passed: slug.toLowerCase().includes(keyword.replace(/\s+/g, "-")) },
        { label: "Focus keyword appears in the content", passed: contentText.toLowerCase().includes(keyword) },
      );
    }

    return checks;
  }, [effectiveTitle, metaDescription, slug, keyword, tags.length, wordCount, contentText]);

  const passedCount = items.filter((i) => i.passed).length;
  const score = items.length > 0 ? Math.round((passedCount / items.length) * 100) : 0;
  const scoreColor = score >= 80 ? "text-green-600" : score >= 50 ? "text-amber-500" : "text-red-500";
  const barColor = score >= 80 ? "bg-green-500" : score >= 50 ? "bg-amber-500" : "bg-red-500";

  return (
    <div className="border border-gray-200 rounded-xl p-4 bg-white">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">SEO Checklist</p>
        <span className={`text-sm font-extrabold ${scoreColor}`}>{score}%</span>
      </div>
      <div className="w-full h-1.5 bg-gray-100 rounded-full mb-4 overflow-hidden">
        <div className={`h-full ${barColor} transition-all`} style={{ width: `${score}%` }} />
      </div>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.label} className="flex items-start gap-2 text-sm">
            {item.passed ? (
              <Check className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
            ) : (
              <X className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            )}
            <span className={item.passed ? "text-gray-600" : "text-gray-500"}>{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default SeoChecklist;
