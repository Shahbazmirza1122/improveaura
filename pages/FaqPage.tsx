import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, Sparkles, Globe } from 'lucide-react';
import { FaqItem, getStoredFaqs, saveStoredFaqs, getFaqsForFaqPage } from '../data/faqsData';
import { supabase } from '../lib/supabase';
import FaqAccordion from '../components/FaqAccordion';

const loadFaqs = async (): Promise<FaqItem[]> => {
  try {
    const { data, error } = await supabase.from('faqs').select('*').order('order_index', { ascending: true });
    if (!error && data && data.length > 0) {
      const mapped: FaqItem[] = data.map((f: any) => ({
        id: f.id,
        question: f.question,
        answer: f.answer || '',
        showOnFaqPage: f.show_on_faq_page ?? true,
        showOnStorePage: f.show_on_store_page ?? false,
        productScope: f.product_scope || 'none',
        productIds: f.product_ids || [],
        order: f.order_index ?? 0,
        status: f.status === 'inactive' ? 'inactive' : 'active',
        createdAt: f.created_at,
      }));
      saveStoredFaqs(mapped);
      return mapped;
    }
  } catch (e) {
    console.warn('Error loading FAQs from Supabase, using local:', e);
  }
  return getStoredFaqs();
};

const FaqPage: React.FC = () => {
  const [faqs, setFaqs] = useState<FaqItem[]>(getStoredFaqs());

  useEffect(() => {
    window.scrollTo(0, 0);
    loadFaqs().then(setFaqs);

    // Live-refresh if an admin updates FAQs in another tab (matches
    // components/OurHappyClients.tsx's pattern for the same reason).
    const onUpdate = (e: Event) => setFaqs((e as CustomEvent<FaqItem[]>).detail || getStoredFaqs());
    const onStorage = () => setFaqs(getStoredFaqs());
    window.addEventListener('faqs-updated', onUpdate);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('faqs-updated', onUpdate);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const items = getFaqsForFaqPage(faqs).map((f) => ({ id: f.id, question: f.question, answer: f.answer }));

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
            <span>Common Questions, Answered</span>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-bold tracking-tight text-white mb-6">
            Frequently Asked Questions
          </h1>
          <p className="text-slate-300 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed font-light">
            Everything you need to know before reaching out or placing an order. Can't find your answer?{' '}
            <Link to="/contact" className="text-white underline hover:text-accent-300 font-bold">
              Get in touch
            </Link>{' '}
            and we'll help directly.
          </p>
        </div>
      </div>

      {/* FAQ List */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 w-full">
        {items.length === 0 ? (
          <div className="text-center text-slate-400 py-16">
            <HelpCircle className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p>No FAQs have been added yet.</p>
          </div>
        ) : (
          <FaqAccordion items={items} openFirstByDefault />
        )}

        <div className="mt-10 p-6 rounded-2xl bg-white border border-slate-200 text-center">
          <Globe className="w-6 h-6 text-accent-600 mx-auto mb-2" />
          <p className="text-sm text-slate-600">
            Still have a question?{' '}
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

export default FaqPage;
