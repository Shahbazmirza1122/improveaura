import React from 'react';
import CategoryPageTemplate, { type CategoryGridItem } from '../components/CategoryPageTemplate';
import { type CategoryPageExtras } from '../lib/categoryPageExtras';
import { type BlogPost } from '../types';

// Static preview of the new category-page UI (components/CategoryPageTemplate.tsx)
// using raw, hardcoded sample data — no Supabase/admin wiring. Visit at /category-demo.
const DEMO_GRID_ITEMS: CategoryGridItem[] = [
  { id: '1', title: 'Quranic Healing', iconName: 'ScrollText' },
  { id: '2', title: 'Dream Interpretation', iconName: 'Moon' },
  { id: '3', title: 'Istikhara Guidance', iconName: 'Compass' },
  { id: '4', title: 'Black Magic Removal', iconName: 'ShieldCheck' },
  { id: '5', title: 'Evil Eye Protection', iconName: 'Eye' },
  { id: '6', title: 'Spiritual Consultation', iconName: 'MessageCircle' },
  { id: '7', title: 'Dua & Wazaif', iconName: 'HandHeart' },
  { id: '8', title: 'Aura Cleansing', iconName: 'Wind' },
];

const DEMO_CATEGORIES: CategoryGridItem[] = [
  { id: 'cat-1', title: 'Healing Talismans', iconName: 'HeartPulse', href: '/category-demo' },
  { id: 'cat-2', title: 'Love Talismans', iconName: 'HeartHandshake', href: '/category-demo' },
  { id: 'cat-3', title: 'Success Talismans', iconName: 'TrendingUp', href: '/category-demo' },
  { id: 'cat-4', title: 'Wealth Talismans', iconName: 'Landmark', href: '/category-demo' },
  { id: 'cat-5', title: 'Protection Talismans', iconName: 'ShieldCheck', href: '/category-demo' },
];

const DEMO_ARTICLES: BlogPost[] = [
  {
    id: 'art-1',
    title: 'Understanding Evil Eye & How to Protect Yourself',
    excerpt: 'A practical guide to recognizing the signs of nazar and the Quranic remedies that guard against it.',
    content: '',
    author: 'Scholar Team',
    date: new Date().toISOString(),
    imageUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e',
    category: 'Protection',
  },
  {
    id: 'art-2',
    title: 'The Etiquette of Making Dua',
    excerpt: 'Learn the conditions and manners the Prophet (PBUH) taught us for a dua that is more likely to be answered.',
    content: '',
    author: 'Scholar Team',
    date: new Date().toISOString(),
    imageUrl: 'https://images.unsplash.com/photo-1507692049790-de58290a4334',
    category: 'Wisdom',
  },
  {
    id: 'art-3',
    title: 'Signs of Black Magic and Authentic Remedies',
    excerpt: 'Separating myth from authentic guidance on identifying and treating the effects of sihr.',
    content: '',
    author: 'Scholar Team',
    date: new Date().toISOString(),
    imageUrl: 'https://images.unsplash.com/photo-1519817650390-64a93db51149',
    category: 'Healing',
  },
];

const DEMO_EXTRAS: CategoryPageExtras = {
  cta: {
    enabled: true,
    phone: '987 233 0000',
    heading: 'Get a Free Consultation',
    description: 'Speak directly with one of our verified scholars about your situation, in full confidence.',
    buttonText: 'Make Appointment',
    buttonLink: '/contact',
  },
  process: {
    enabled: true,
    badge: 'Our Process',
    heading: 'Process We Follow',
    subheading: 'A simple, guided path from your first message to a lasting remedy.',
    steps: [
      { title: 'Share Your Concern', description: 'Tell us what you are going through, in your own words, over chat or call.' },
      { title: 'Scholar Reviews Your Case', description: 'A verified scholar studies your situation and prepares the right remedy.' },
      { title: 'Receive Your Remedy', description: 'Your taweez, dua, or guidance is prepared and delivered to you securely.' },
    ],
  },
  articles: {
    enabled: true,
    columns: 3,
    rows: 1,
  },
  hero: {
    imageTransition: 'zoom',
    headingAnimation: 'fade-in-up',
    textAnimation: 'fade-in-up',
    typewriterSpeed: 'normal',
  },
};

export const CategoryDemoPage: React.FC = () => (
  <CategoryPageTemplate
    title="Spiritual Services"
    description="Authentic, scholar-guided remedies for healing, protection, and peace of mind."
    heroBgColor="#1a0a12"
    gridItems={DEMO_GRID_ITEMS}
    extras={DEMO_EXTRAS}
    categories={DEMO_CATEGORIES}
    categoriesLabel="Spiritual Services"
    currentCategoryId="cat-1"
    articles={DEMO_ARTICLES}
  />
);

export default CategoryDemoPage;
