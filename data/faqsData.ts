// "Which products" a FAQ applies to — mirrors the single-id-or-'all' pattern
// already used by ProductCountdown (data/storeSettings.ts), extended to a
// multi-select since one FAQ answer (e.g. "Is this safe during pregnancy?")
// often applies to several related products, not just one.
export type FaqProductScope = 'none' | 'all' | 'specific';

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  // Placement — a single FAQ can be shown in more than one place at once.
  showOnFaqPage: boolean; // the general public /faq page
  showOnStorePage: boolean; // the /store page
  productScope: FaqProductScope; // 'none' | 'all' (every product page) | 'specific'
  productIds: string[]; // only used when productScope === 'specific'
  order: number;
  status: 'active' | 'inactive';
  createdAt?: string;
}

export const defaultFaqs: FaqItem[] = [
  {
    id: 'faq-1',
    question: 'How long does it take to see results?',
    answer:
      'Every case is different, but most clients begin to notice a shift in clarity and calm within the first 7–14 days of consistent practice. Deeper, long-standing matters can take longer — your guide will walk you through what to expect for your specific situation.',
    showOnFaqPage: true,
    showOnStorePage: true,
    productScope: 'none',
    productIds: [],
    order: 0,
    status: 'active',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'faq-2',
    question: 'Is everything handled with privacy and discretion?',
    answer:
      'Yes. Every consultation, item, and personal detail is treated with the strictest confidentiality. Nothing is ever shared with a third party.',
    showOnFaqPage: true,
    showOnStorePage: true,
    productScope: 'none',
    productIds: [],
    order: 1,
    status: 'active',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'faq-3',
    question: 'Do you ship internationally?',
    answer:
      'Yes, we ship worldwide. Delivery times vary by destination and are shown at checkout before you confirm your order.',
    showOnFaqPage: true,
    showOnStorePage: true,
    productScope: 'all',
    productIds: [],
    order: 2,
    status: 'active',
    createdAt: new Date().toISOString(),
  },
];

const STORAGE_KEY = 'sacred_faqs';

// LocalStorage helpers mirroring data/testimonialsData.ts — the Supabase
// project this app points to is intentionally offline/mocked in some
// environments, so FAQs must be able to live entirely in local storage or
// they never persist.
export const getStoredFaqs = (): FaqItem[] => {
  if (typeof window === 'undefined') return defaultFaqs;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultFaqs));
      return defaultFaqs;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.warn('Failed reading FAQs from localStorage', e);
    return defaultFaqs;
  }
};

export const saveStoredFaqs = (faqs: FaqItem[]) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(faqs));
  } catch (e) {
    console.warn('Failed saving FAQs to localStorage', e);
  }
};

// Shared filtering helpers so every public page (FAQ page, Store page,
// Product page) and the blog editor's FAQ picker all agree on what "applies
// here" means, instead of each re-implementing the same scope checks.
export const getActiveFaqs = (faqs: FaqItem[]): FaqItem[] =>
  faqs.filter((f) => f.status === 'active').sort((a, b) => a.order - b.order);

export const getFaqsForFaqPage = (faqs: FaqItem[]): FaqItem[] =>
  getActiveFaqs(faqs).filter((f) => f.showOnFaqPage);

export const getFaqsForStorePage = (faqs: FaqItem[]): FaqItem[] =>
  getActiveFaqs(faqs).filter((f) => f.showOnStorePage);

export const getFaqsForProduct = (faqs: FaqItem[], productId: string): FaqItem[] =>
  getActiveFaqs(faqs).filter(
    (f) =>
      f.productScope === 'all' ||
      (f.productScope === 'specific' && f.productIds.some((id) => String(id) === String(productId))),
  );
