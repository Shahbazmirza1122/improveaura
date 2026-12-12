import React, { useState } from 'react';
import { ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';

export interface FaqAccordionItem {
  id: string;
  question: string;
  answer: string;
}

interface FaqAccordionProps {
  items: FaqAccordionItem[];
  title?: string;
  className?: string;
  // The FAQ page opens the first item by default so visitors immediately see
  // the accordion is interactive; smaller inline sections (product/store
  // pages) start fully collapsed so they don't push other content down.
  openFirstByDefault?: boolean;
}

// Reuses the exact accordion look from components/elementor/ElementorRenderer.tsx
// (rounded white card, serif bold question, Chevron toggle, border-top divider
// on the answer) so this reads as the same established pattern site-wide,
// rather than introducing new chrome just for FAQs.
const FaqAccordion: React.FC<FaqAccordionProps> = ({
  items,
  title,
  className = '',
  openFirstByDefault = false,
}) => {
  const [openId, setOpenId] = useState<string | null>(
    openFirstByDefault && items.length > 0 ? items[0].id : null,
  );

  if (items.length === 0) return null;

  return (
    <div className={className}>
      {title && (
        <h2 className="text-2xl sm:text-3xl font-serif font-bold text-spirit-900 mb-6 flex items-center gap-2.5">
          <HelpCircle className="w-6 h-6 text-accent-600" />
          {title}
        </h2>
      )}
      <div className="space-y-3">
        {items.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div
              key={item.id}
              className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-sm transition-all"
            >
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : item.id)}
                className="w-full p-5 sm:p-6 text-left font-serif font-bold text-base sm:text-lg text-spirit-900 flex items-center justify-between gap-4 hover:bg-slate-50 transition"
              >
                <span>{item.question}</span>
                {isOpen ? (
                  <ChevronUp className="w-5 h-5 text-accent-600 shrink-0" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                )}
              </button>
              {isOpen && (
                <div className="px-5 sm:px-6 pb-6 text-slate-600 text-sm sm:text-base leading-relaxed border-t border-slate-100 pt-4 whitespace-pre-line">
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default FaqAccordion;
