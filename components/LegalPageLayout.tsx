import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

interface LegalPageLayoutProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  children: React.ReactNode;
}

const LegalPageLayout: React.FC<LegalPageLayoutProps> = ({ eyebrow, title, subtitle, lastUpdated, children }) => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Hero */}
      <div
        className="relative bg-spirit-900 text-white pt-16 sm:pt-20 pb-20 sm:pb-24 overflow-hidden"
        style={{ clipPath: 'polygon(0 0, 100% 0, 100% 85%, 0 100%)' }}
      >
        <div className="absolute top-0 right-0 w-[550px] h-[550px] bg-accent-500/15 rounded-full blur-[130px] -translate-y-1/2 translate-x-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-emerald-600/10 rounded-full blur-[100px] translate-y-1/3 -translate-x-1/4 pointer-events-none" />

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 text-emerald-300 text-xs sm:text-sm font-medium mb-6 backdrop-blur-sm border border-white/10">
            <Sparkles className="w-3.5 h-3.5 text-accent-400" />
            <span>{eyebrow}</span>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-bold tracking-tight text-white mb-6">
            {title}
          </h1>
          <p className="text-slate-300 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed font-light">
            {subtitle}
          </p>
          <p className="text-slate-400 text-xs sm:text-sm mt-6">Last updated: {lastUpdated}</p>
        </div>
      </div>

      {/* Content: full width, no max-w cap */}
      <div className="w-full px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-8">
          {children}
        </div>

        <div className="mt-10 p-6 rounded-2xl bg-white border border-slate-200 text-center">
          <p className="text-sm text-slate-600">
            Questions about this page?{' '}
            <Link to="/contact" className="text-spirit-700 font-bold underline">
              Contact us
            </Link>{' '}
            and we'll respond as soon as possible.
          </p>
        </div>
      </div>
    </div>
  );
};

export const LegalSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section>
    <h2 className="text-lg sm:text-xl font-serif font-bold text-spirit-900 mb-3">{title}</h2>
    <div className="text-slate-600 text-sm sm:text-base leading-relaxed space-y-3">{children}</div>
  </section>
);

export const LegalList: React.FC<{ items: React.ReactNode[] }> = ({ items }) => (
  <ul className="list-disc pl-5 space-y-1.5">
    {items.map((item, i) => (
      <li key={i}>{item}</li>
    ))}
  </ul>
);

export default LegalPageLayout;
