
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Instagram, Youtube, Linkedin, Mail, ArrowRight, Sparkles } from 'lucide-react';
import { TESTIMONIAL_SHARE_PATH } from '../data/testimonialsData';
import { DEFAULT_SOCIAL_LINKS, getSocialLinks, isValidSocialUrl } from '../services/socialLinksService';

// Custom SVGs
const TiktokIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} xmlns="http://www.w3.org/2000/svg"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 1 0 1 7.6 6.83 6.83 0 0 0 6-6.8V6.69z"/></svg>
);
const PinterestIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} xmlns="http://www.w3.org/2000/svg"><path d="M9.04 21.54c.96.29 1.93.46 2.96.46a10 10 0 0 0 10-10A10 10 0 0 0 12 2 10 10 0 0 0 2 12c0 4.25 2.67 7.9 6.44 9.34-.09-.8-.16-2.02.03-2.88l1.1-4.63s-.28-.56-.28-1.39c0-1.3.75-2.27 1.69-2.27.8 0 1.18.6 1.18 1.32 0 .8-.51 2-0.77 3.11-.22.93.47 1.51 1.4 1.51 1.68 0 2.97-1.78 2.97-4.35 0-2.27-1.63-3.86-3.96-3.86-2.88 0-4.57 2.16-4.57 4.41 0 .87.33 1.8.76 2.31.08.1.09.18.06.28l-.29 1.17c-.05.19-.17.23-.39.14-1.46-.68-2.37-2.82-2.37-4.54 0-3.7 2.69-7.09 7.76-7.09 4.08 0 7.24 2.91 7.24 6.8 0 4.05-2.55 7.31-6.09 7.31-1.19 0-2.31-.62-2.7-1.35l-.73 2.77c-.26 1.01-.97 2.27-1.44 3.04z"/></svg>
);

const buildSocialLinks = (links: typeof DEFAULT_SOCIAL_LINKS) => [
  { label: 'TikTok', href: links.tiktok, icon: <TiktokIcon className="w-5 h-5" /> },
  { label: 'Facebook', href: links.facebook, icon: <Facebook size={18} /> },
  { label: 'Instagram', href: links.instagram, icon: <Instagram size={18} /> },
  { label: 'YouTube', href: links.youtube, icon: <Youtube size={18} /> },
  { label: 'Pinterest', href: links.pinterest, icon: <PinterestIcon className="w-5 h-5" /> },
  { label: 'LinkedIn', href: links.linkedin, icon: <Linkedin size={18} /> },
];

const BOTTOM_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/#services', label: 'Services' },
  { to: '/store', label: 'Store' },
  { to: '/blog', label: 'Blog' },
  { to: TESTIMONIAL_SHARE_PATH, label: 'Testimonials' },
  { to: '/contact', label: 'Contact Us' },
];

const Footer: React.FC = () => {
  const [socialLinks, setSocialLinks] = useState(DEFAULT_SOCIAL_LINKS);

  useEffect(() => {
    getSocialLinks().then(setSocialLinks);
  }, []);

  const resolvedSocialLinks = buildSocialLinks(socialLinks).filter((social) => isValidSocialUrl(social.href));

  return (
    <footer className="bg-black text-white pt-16 pb-8 relative overflow-hidden w-full border-t border-white/10">
      {/* Decorative faceted shapes */}
      <div className="absolute -top-16 -right-16 w-64 h-64 bg-white/[0.04] rotate-45 pointer-events-none"></div>
      <div className="absolute top-10 right-24 w-28 h-28 bg-[#9e164a]/[0.05] rotate-12 pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-[#9e164a]/[0.04] rounded-full blur-[100px] translate-y-1/2 -translate-x-1/4 pointer-events-none"></div>

      <div className="w-full max-w-[1700px] 2xl:max-w-[1850px] mx-auto px-4 sm:px-8 lg:px-12 2xl:px-16 relative z-10">

        {/* Top: Logo + Socials (left) and 3 link columns (right) */}
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-12 pb-14">

          {/* Logo + Socials */}
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left gap-5 lg:max-w-md">
            <Link to="/" className="inline-block">
              <img src="/logo.png" alt="Improveaura Logo" className="h-14 md:h-16 transition-transform hover:scale-105" />
            </Link>

            {/* Blue Brand Tag Label */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#9e164a]/15 border border-[#9e164a]/30 text-[#9e164a] text-xs font-bold uppercase tracking-wider">
              <Sparkles size={13} className="text-[#9e164a]" />
              <span>Spiritual Sanctuary & Shifa</span>
            </div>

            <p className="text-slate-300 text-[15px] sm:text-base leading-relaxed font-normal max-w-sm">
              A sacred sanctuary for spiritual healing, offering genuine guidance through Quranic wisdom, prophetic duas, and holistic care.
            </p>

            <div className="flex items-center gap-3 pt-2">
              {resolvedSocialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-300 hover:bg-[#9e164a] hover:text-white hover:border-[#9e164a] transition-all duration-300 shadow-sm"
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          {/* 3 Link Columns */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-10 sm:gap-8 w-full lg:max-w-3xl xl:max-w-4xl">
            <FooterColumn title="Quick Links" blueLabel="NAVIGATION">
              <DesktopFooterLink to="/contact" label="Contact Us" />
              <DesktopFooterLink to={TESTIMONIAL_SHARE_PATH} label="Share Your Story" badge="New" badgeColor="bg-purple-500/20 text-purple-400 border-purple-500/30" />
              <DesktopFooterLink to="/faq" label="Frequently Asked Questions" />
              <DesktopFooterLink to="/disclaimer" label="Disclaimer & Guidance" />
            </FooterColumn>

            <FooterColumn title="Our Services" blueLabel="ROHANI SHIFA">
              <DesktopFooterLink to="/#services" label="Rohani Ilaj" badge="Popular" badgeColor="bg-[#9e164a]/20 text-accent-300 border-accent-500/30" />
              <DesktopFooterLink to="/istikhara" label="Online Istikhara Service" badge="Free" badgeColor="bg-emerald-500/20 text-emerald-400 border-emerald-500/30" />
              <DesktopFooterLink to="/store" label="Spiritual Store Catalog" badge="Store" badgeColor="bg-amber-500/20 text-amber-400 border-amber-500/30" />
              <DesktopFooterLink to="/blog" label="Islamic Wisdom Blog" />
            </FooterColumn>

            <FooterColumn title="Legal & Contact" blueLabel="HELP & SUPPORT">
              <DesktopFooterLink to="/privacy" label="Privacy Policy" />
              <DesktopFooterLink to="/terms" label="Terms & Conditions" />
              <li className="pt-2">
                <a
                  href="mailto:Info@improveaura.com"
                  className="text-slate-200 hover:text-[#9e164a] transition-colors duration-300 inline-flex items-center gap-2.5 text-[15px] sm:text-base font-semibold group bg-white/5 px-3.5 py-2.5 rounded-xl border border-white/10 hover:border-[#9e164a]/50"
                >
                  <Mail size={16} className="text-[#9e164a]" />
                  <span>Info@improveaura.com</span>
                </a>
              </li>
            </FooterColumn>
          </div>
        </div>

        {/* Divider */}
        <div className="h-px bg-white/10"></div>

        {/* Copyright (left) + Menu links (center, wide) */}
        <div className="pt-6 flex flex-col md:flex-row items-center text-slate-400 text-sm gap-4">
          <p className="font-medium tracking-wide text-center md:text-left shrink-0">
            &copy; {new Date().getFullYear()} Improveaura. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 flex-1 text-sm font-bold uppercase tracking-wider text-slate-200">
            {BOTTOM_LINKS.map((link) => (
              <Link key={link.label} to={link.to} className="whitespace-nowrap hover:text-[#9e164a] transition-colors">
                {link.label}
              </Link>
            ))}
          </div>
        </div>

      </div>
    </footer>
  );
};

// --- Footer Column Component with Blue Label & Larger Typography ---
const FooterColumn = ({
  title,
  blueLabel,
  children
}: {
  title: string;
  blueLabel?: string;
  children: React.ReactNode;
}) => (
  <div>
    {blueLabel && (
      <span className="text-[#9e164a] text-xs font-sans font-extrabold tracking-[0.25em] uppercase block mb-1.5">
        {blueLabel}
      </span>
    )}
    <h3 className="text-lg sm:text-xl font-sans font-bold text-white mb-2">{title}</h3>
    <div className="w-9 h-0.5 bg-[#9e164a] rounded-full mb-5"></div>
    <ul className="space-y-3.5">{children}</ul>
  </div>
);

const DesktopFooterLink = ({
  to,
  label,
  badge,
  badgeColor
}: {
  to: string;
  label: string;
  badge?: string;
  badgeColor?: string;
}) => (
  <li>
    <Link
      to={to}
      className="text-slate-300 hover:text-white hover:translate-x-1 transition-all duration-300 inline-flex items-center gap-2 text-[15px] sm:text-base font-medium group"
    >
      <ArrowRight size={14} className="opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all text-[#9e164a]" />
      <span>{label}</span>
      {badge && (
        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border shadow-sm ${badgeColor || 'bg-[#9e164a]/20 text-[#9e164a] border-[#9e164a]/30'}`}>
          {badge}
        </span>
      )}
    </Link>
  </li>
);

export default Footer;
