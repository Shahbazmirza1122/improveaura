import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, CheckCircle, Sparkles, X, Quote, ArrowRight, PenLine } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { TestimonialItem, getStoredTestimonials, TESTIMONIAL_SHARE_PATH } from '../data/testimonialsData';

const stats = [
  {
    value: '1,500+',
    label: 'Successful Consultations',
    sublabel: 'Across 45+ Countries',
  },
  {
    value: '100+',
    label: 'Authentic Quranic Duas',
    sublabel: 'Grounded in Sunnah',
  },
  {
    value: '98%',
    label: 'Satisfied Client Reviews',
    sublabel: 'Verified Community Trust',
  },
];

interface OurHappyClientsProps {
  onOpenConsult?: (subject?: string) => void;
}

// Counts up from 0 to the stat's target number once its box scrolls into view.
const AnimatedStatValue: React.FC<{ value: string }> = ({ value }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const hasAnimated = useRef(false);
  const match = value.match(/^([\d,]+)(.*)$/);
  const target = match ? parseInt(match[1].replace(/,/g, ''), 10) : 0;
  const suffix = match ? match[2] : '';
  const [display, setDisplay] = useState(match ? `0${suffix}` : value);

  useEffect(() => {
    if (!match) return;
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true;
          const duration = 3200;
          const start = performance.now();

          const tick = (now: number) => {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = Math.round(eased * target);
            setDisplay(`${current.toLocaleString()}${suffix}`);
            if (progress < 1) {
              requestAnimationFrame(tick);
            }
          };
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.4 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [match, target, suffix]);

  return (
    <div
      ref={ref}
      className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-1.5 tracking-tight drop-shadow-[0_0_10px_rgba(255,255,255,0.45)]"
    >
      {display}
    </div>
  );
};

export const OurHappyClients: React.FC<OurHappyClientsProps> = ({ onOpenConsult }) => {
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [activeClient, setActiveClient] = useState<TestimonialItem | null>(null);

  useEffect(() => {
    const loadTestimonials = async () => {
      try {
        const { data, error } = await supabase
          .from('testimonials')
          .select('*')
          .order('created_at', { ascending: false });

        if (!error && data && data.length > 0) {
          const mapped: TestimonialItem[] = data.map((t: any) => ({
            id: t.id,
            name: t.name,
            role: t.role || '',
            location: t.location || '',
            imageUrl: t.image_url || '',
            service: t.service || '',
            quote: t.quote || '',
            rating: t.rating ?? 5,
            status: t.status === 'pending' ? 'pending' : t.status === 'inactive' ? 'inactive' : 'active',
            createdAt: t.created_at,
          }));
          setTestimonials(mapped);
        } else {
          setTestimonials(getStoredTestimonials());
        }
      } catch {
        setTestimonials(getStoredTestimonials());
      }
    };

    loadTestimonials();

    const handleUpdate = () => loadTestimonials();
    window.addEventListener('testimonials-updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('testimonials-updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const visibleClients = useMemo(
    () => testimonials.filter((t) => t.status === 'active').slice(0, 10),
    [testimonials]
  );

  if (visibleClients.length === 0) return null;

  return (
    <section className="pt-14 sm:pt-16 pb-16 md:pb-20 bg-white relative overflow-hidden">

      {/* Full-width Card Container with Website's Sanctuary Color Scheme.
          Breaks out of the normal content max-width so the photo sweep below
          can travel the full browser width. */}
      <div className="relative left-1/2 right-1/2 -mx-[50vw] w-screen bg-spirit-50/95 border-y border-spirit-200/80 pt-10 sm:pt-14 md:pt-16 pb-16 sm:pb-20 md:pb-24 shadow-xl overflow-hidden">

        {/* Subtle Islamic Ambient Glows */}
        <div className="absolute -top-24 right-[8%] w-80 h-80 bg-accent-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-[8%] w-80 h-80 bg-spirit-900/5 rounded-full blur-3xl pointer-events-none" />

        {/* Section Header (badge, heading, subtext, CTA) */}
        <div className="relative z-10 text-center max-w-4xl mx-auto px-6 sm:px-10 mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-spirit-900/10 text-spirit-900 text-xs sm:text-sm font-semibold mb-4">
            <Sparkles className="w-3.5 h-3.5 text-accent-600" />
            <span>Testimonials</span>
          </div>
          <h2 className="text-2xl sm:text-4xl md:text-5xl font-serif font-bold tracking-tight mb-3 leading-tight whitespace-nowrap bg-gradient-to-b from-black via-neutral-800 to-black bg-clip-text text-transparent drop-shadow-sm">
            Trusted by Souls Across the World
          </h2>
          <p className="text-slate-600 text-sm sm:text-base md:text-lg leading-relaxed font-sans">
            Alhamdulillah, brothers and sisters around the world have found clarity, spiritual solace, and genuine protection through our dedicated counsel and sacred Quranic prayers.
          </p>
        </div>

        {/* Testimonial Cards: photo with a diagonal cut, name + underline, short quote, star rating */}
        <div className="relative z-10 w-full max-w-[1700px] 2xl:max-w-[1850px] mx-auto px-4 sm:px-8 lg:px-12 2xl:px-16">
          <div className="flex justify-end mb-5">
            <button
              type="button"
              onClick={() => (onOpenConsult ? onOpenConsult('Client Consultation') : setActiveClient(visibleClients[0]))}
              className="inline-flex items-center gap-2 bg-black hover:bg-neutral-800 text-white font-bold text-sm py-3 px-6 rounded-full shadow-lg transition transform hover:scale-105"
            >
              <span>View All</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-7">
            {visibleClients.slice(0, 4).map((client) => (
              <button
                key={client.id}
                type="button"
                onClick={() => setActiveClient(client)}
                className="group text-left bg-white rounded-2xl shadow-lg border border-slate-100 overflow-hidden hover:-translate-y-1.5 hover:shadow-2xl transition-all duration-300"
              >
                <div
                  className="relative h-52 sm:h-56 overflow-hidden bg-spirit-100"
                  style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 78%)' }}
                >
                  <img
                    src={client.imageUrl}
                    alt={client.name}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="px-5 pt-4 pb-6 text-center">
                  <h3 className="font-serif font-bold text-lg text-spirit-900">{client.name}</h3>
                  <div className="w-10 h-0.5 bg-black mx-auto my-2.5 rounded-full"></div>
                  <p className="text-slate-500 text-xs leading-relaxed line-clamp-2 mb-4">
                    {client.quote}
                  </p>
                  <div className="flex items-center justify-center gap-1 text-amber-400">
                    {[...Array(client.rating)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="w-full max-w-[1700px] 2xl:max-w-[1850px] mx-auto px-4 sm:px-8 lg:px-12 2xl:px-16">
        {/* 3 Overlapping Stat Boxes: Half on the div, half below the div */}
        <div className="max-w-5xl 2xl:max-w-6xl mx-auto px-4 sm:px-6 relative z-20 -mt-14 sm:-mt-16 md:-mt-20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {stats.map((stat, idx) => (
              <div
                key={idx}
                className="bg-black hover:bg-neutral-900 border-2 border-white/15 hover:border-white/40 rounded-2xl py-6 px-6 sm:px-8 text-center shadow-2xl transition-all duration-300 hover:-translate-y-1 group backdrop-blur-sm"
              >
                <AnimatedStatValue value={stat.value} />
                <div className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
                  {stat.label}
                </div>
                <div className="text-[11px] sm:text-xs text-white/70 font-medium mt-1">
                  {stat.sublabel}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Optional Direct Action Link Below the Floating Stat Boxes */}
        {onOpenConsult && (
          <div className="mt-10 text-center relative z-20">
            <button
              onClick={() => onOpenConsult('Client Consultation')}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-spirit-900 hover:text-accent-700 transition-colors underline underline-offset-4"
            >
              <span>Share your experience or request consultation</span>
              <CheckCircle className="w-4 h-4 text-accent-600" />
            </button>
          </div>
        )}

        <div className="mt-3 text-center relative z-20">
          <Link
            to={TESTIMONIAL_SHARE_PATH}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-500 hover:text-accent-700 transition-colors"
          >
            <PenLine className="w-3.5 h-3.5" />
            <span>Are you a happy client? Leave a testimonial</span>
          </Link>
        </div>
      </div>

      {/* Client Testimonial Popup */}
      {activeClient && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center px-4 animate-fade-in">
          <div
            className="absolute inset-0 bg-spirit-950/70 backdrop-blur-sm"
            onClick={() => setActiveClient(null)}
          />
          <div className="relative bg-white rounded-3xl w-full max-w-lg shadow-2xl z-10 overflow-hidden animate-fade-in-up border border-spirit-100 max-h-[90vh] flex flex-col">
            <button
              type="button"
              onClick={() => setActiveClient(null)}
              className="absolute top-4 right-4 z-20 p-1.5 rounded-full bg-white/90 text-spirit-900 hover:bg-white shadow-md transition"
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <div className="relative h-56 sm:h-64 w-full shrink-0 bg-spirit-100">
              <img
                src={activeClient.imageUrl}
                alt={activeClient.name}
                className="w-full h-full object-cover object-center"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-spirit-950/80 via-spirit-950/10 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 text-white">
                <h3 className="font-serif font-bold text-xl sm:text-2xl drop-shadow-sm">{activeClient.name}</h3>
                <p className="text-xs sm:text-sm text-white/85 font-medium">
                  {activeClient.role}
                  {activeClient.location ? ` · ${activeClient.location}` : ''}
                </p>
              </div>
            </div>

            <div className="p-6 sm:p-7 overflow-y-auto custom-scrollbar">
              <div className="flex items-center gap-1 text-amber-400 mb-4">
                {[...Array(activeClient.rating)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                ))}
              </div>

              <Quote className="w-7 h-7 text-accent-300 mb-2" />
              <p className="text-spirit-900 text-sm sm:text-base leading-relaxed font-sans">
                {activeClient.quote}
              </p>

              {activeClient.service && (
                <span className="inline-block mt-5 text-[11px] font-bold text-accent-700 bg-accent-500/10 px-3 py-1 rounded-full">
                  {activeClient.service}
                </span>
              )}

              {onOpenConsult && (
                <button
                  type="button"
                  onClick={() => {
                    const subject = activeClient.service || 'Client Consultation';
                    setActiveClient(null);
                    onOpenConsult(subject);
                  }}
                  className="mt-6 w-full inline-flex items-center justify-center gap-2 bg-spirit-900 hover:bg-spirit-800 text-white font-bold text-sm py-3 rounded-xl transition"
                >
                  <span>Request a Similar Consultation</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
