import React from "react";

interface SeoSnippetPreviewProps {
  title: string;
  description: string;
  url: string;
}

// Mimics a Google search result so the admin can see how a post will look
// in search results before publishing, with live length guidance underneath.
const SeoSnippetPreview: React.FC<SeoSnippetPreviewProps> = ({ title, description, url }) => {
  const displayTitle = title || "Untitled Post";
  const displayDescription = description || "Add a meta description so Google has something to show searchers.";

  return (
    <div className="border border-gray-200 rounded-xl p-4 bg-white">
      <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-3">
        Google Search Preview
      </p>
      <div className="font-sans max-w-xl">
        <p className="text-sm text-gray-700 truncate">{url}</p>
        <p className="text-[#1a0dab] text-lg leading-snug truncate hover:underline cursor-default">
          {displayTitle}
        </p>
        <p className="text-sm text-gray-600 leading-snug line-clamp-2">{displayDescription}</p>
      </div>
    </div>
  );
};

export default SeoSnippetPreview;
