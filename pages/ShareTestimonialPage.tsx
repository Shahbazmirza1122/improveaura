import React, { useEffect, useRef, useState } from 'react';
import {
  Star,
  Send,
  CheckCircle2,
  Loader2,
  Sparkles,
  AlertCircle,
  MessageSquareQuote,
  HeartHandshake,
  Globe2,
  Clock3,
  Quote,
  Upload,
  X,
  Image as ImageIcon,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { TestimonialItem, getStoredTestimonials } from '../data/testimonialsData';

const emptyForm = {
  name: '',
  role: '',
  location: '',
  service: '',
  quote: '',
  imageUrl: '',
  rating: 5,
};

const MAX_IMAGE_SIZE = 4 * 1024 * 1024; // 4MB

const reasons = [
  {
    icon: HeartHandshake,
    title: 'Help Someone Else Heal',
    description:
      "Someone searching for the same guidance you once needed might find comfort simply by reading your words.",
  },
  {
    icon: Globe2,
    title: 'Join Our Global Community',
    description:
      'Your story stands alongside hundreds of others from across the world who found clarity and peace with us.',
  },
  {
    icon: Clock3,
    title: 'Takes Less Than 2 Minutes',
    description:
      'A short, honest note about your experience is all it takes — no account, no hassle.',
  },
];

export const ShareTestimonialPage: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const [formData, setFormData] = useState(emptyForm);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [sampleTestimonials, setSampleTestimonials] = useState<TestimonialItem[]>([]);
  const [imageError, setImageError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isUploadedImage = formData.imageUrl.startsWith('data:');

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setImageError('Please choose an image file.');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setImageError('That image is too large. Please choose a file under 4MB.');
      return;
    }

    setImageError('');
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      if (base64) setFormData((prev) => ({ ...prev, imageUrl: base64 }));
    };
    reader.onerror = () => setImageError('Could not read that file. Please try again.');
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    const loadSamples = async () => {
      try {
        const { data, error } = await supabase
          .from('testimonials')
          .select('*')
          .eq('status', 'active')
          .order('created_at', { ascending: false })
          .limit(3);

        if (!error && data && data.length > 0) {
          setSampleTestimonials(
            data.map((t: any) => ({
              id: t.id,
              name: t.name,
              role: t.role || '',
              location: t.location || '',
              imageUrl: t.image_url || '',
              service: t.service || '',
              quote: t.quote || '',
              rating: t.rating ?? 5,
              status: 'active' as const,
            }))
          );
        } else {
          setSampleTestimonials(getStoredTestimonials().filter((t) => t.status === 'active').slice(0, 3));
        }
      } catch {
        setSampleTestimonials(getStoredTestimonials().filter((t) => t.status === 'active').slice(0, 3));
      }
    };
    loadSamples();
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.quote.trim()) {
      setErrorMessage('Please share your name and your experience with us.');
      setStatus('error');
      return;
    }

    setStatus('loading');
    setErrorMessage('');

    const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(
      formData.name.trim()
    )}&background=0d9488&color=fff&size=256`;

    try {
      const { error } = await supabase.from('testimonials').insert([
        {
          name: formData.name.trim(),
          role: formData.role.trim(),
          location: formData.location.trim(),
          service: formData.service.trim(),
          image_url: formData.imageUrl.trim() || fallbackAvatar,
          quote: formData.quote.trim(),
          rating: formData.rating,
          // Customer submissions always start hidden — an admin has to
          // approve them from "Manage Happy Clients" before they go live.
          status: 'pending',
        },
      ]);

      if (error) throw error;

      setStatus('success');
      setFormData(emptyForm);
      setImageError('');
    } catch (err: any) {
      console.error('Testimonial submission error:', err);
      setStatus('error');
      setErrorMessage(
        'We could not submit your testimonial right now. Please try again in a moment.'
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Hero */}
      <div
        className="relative bg-spirit-900 text-white pt-16 sm:pt-20 pb-28 sm:pb-36 overflow-hidden"
        style={{ clipPath: 'polygon(0 0, 100% 0, 100% 50%, 0 100%)' }}
      >
        <div className="absolute top-0 right-0 w-[550px] h-[550px] bg-accent-500/15 rounded-full blur-[130px] -translate-y-1/2 translate-x-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-emerald-600/10 rounded-full blur-[100px] translate-y-1/3 -translate-x-1/4 pointer-events-none" />

        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 pb-8">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 text-emerald-300 text-xs sm:text-sm font-medium mb-6 backdrop-blur-sm border border-white/10">
            <Sparkles className="w-3.5 h-3.5 text-accent-400" />
            <span>Share Your Experience</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-serif font-bold tracking-tight text-white mb-6">
            Tell Us Your Story
          </h1>

          <p className="text-slate-300 text-base sm:text-lg leading-relaxed font-light">
            Alhamdulillah for your trust. A few words from you could bring hope to someone
            else searching for guidance. Your testimonial will appear on our website after
            a quick review.
          </p>
        </div>
      </div>

      {/* Why Share Your Story */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 sm:-mt-20 relative z-20 mb-14 sm:mb-16">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {reasons.map((reason) => {
            const Icon = reason.icon;
            return (
              <div
                key={reason.title}
                className="bg-white rounded-2xl p-6 shadow-xl border border-slate-100/80 text-center"
              >
                <div className="w-12 h-12 rounded-xl bg-spirit-100 text-spirit-900 flex items-center justify-center mx-auto mb-4">
                  <Icon className="w-6 h-6 text-spirit-700" />
                </div>
                <h3 className="font-serif font-bold text-base text-spirit-900 mb-1.5">
                  {reason.title}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">{reason.description}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Social Proof: a few real stories for inspiration */}
      {sampleTestimonials.length > 0 && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mb-14 sm:mb-16">
          <h2 className="text-center text-xs font-bold uppercase tracking-[0.3em] text-accent-700 mb-6">
            What Others Have Shared
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {sampleTestimonials.map((t) => (
              <div
                key={t.id}
                className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex flex-col"
              >
                <Quote className="w-5 h-5 text-accent-300 mb-2" />
                <p className="text-xs text-slate-600 leading-relaxed italic flex-grow line-clamp-4">
                  "{t.quote}"
                </p>
                <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-100">
                  <div className="w-8 h-8 rounded-full overflow-hidden bg-spirit-50 border border-spirit-200 shrink-0">
                    {t.imageUrl && (
                      <img src={t.imageUrl} alt={t.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800">{t.name}</p>
                    <p className="text-[10px] text-slate-400">{t.location}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Form Card */}
      <div className="max-w-2xl w-full mx-auto px-4 sm:px-6 lg:px-8 mb-16 relative z-20">
        <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-2xl border border-slate-100/80">
          {status === 'success' ? (
            <div className="text-center py-6">
              <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>
              <h2 className="text-2xl font-serif font-bold text-spirit-900 mb-2">
                JazakAllah Khair!
              </h2>
              <p className="text-slate-500 text-sm max-w-sm mx-auto leading-relaxed">
                Your testimonial has been submitted and will appear on our website once
                it's been reviewed by our team.
              </p>
              <button
                type="button"
                onClick={() => setStatus('idle')}
                className="mt-6 inline-flex items-center gap-2 bg-spirit-900 hover:bg-spirit-800 text-white font-bold text-sm py-3 px-6 rounded-xl transition"
              >
                Submit Another Testimonial
              </button>
            </div>
          ) : (
            <>
              <div className="mb-6 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-spirit-100 text-spirit-900 flex items-center justify-center shrink-0">
                  <MessageSquareQuote className="w-5 h-5 text-spirit-700" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-serif font-bold text-spirit-900 tracking-tight">
                    Your Testimonial
                  </h2>
                  <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
                    Fields marked * are required.
                  </p>
                </div>
              </div>

              {status === 'error' && (
                <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="name" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Your Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="name"
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="e.g. Tariq Al-Mansoor"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="location" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Location
                    </label>
                    <input
                      id="location"
                      type="text"
                      name="location"
                      value={formData.location}
                      onChange={handleChange}
                      placeholder="e.g. Birmingham, UK"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="role" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Role / Title
                    </label>
                    <input
                      id="role"
                      type="text"
                      name="role"
                      value={formData.role}
                      onChange={handleChange}
                      placeholder="e.g. Business Owner"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="service" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Service You Used
                    </label>
                    <input
                      id="service"
                      type="text"
                      name="service"
                      value={formData.service}
                      onChange={handleChange}
                      placeholder="e.g. Istikhara & Guidance"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Your Photo (optional)
                  </label>
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-16 rounded-full overflow-hidden border border-slate-200 bg-slate-50 shrink-0 flex items-center justify-center">
                      {formData.imageUrl ? (
                        <img src={formData.imageUrl} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon className="w-6 h-6 text-slate-300" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-spirit-900 bg-spirit-100 hover:bg-spirit-200 px-3.5 py-2 rounded-lg transition"
                        >
                          <Upload size={14} />
                          Upload from Computer
                        </button>
                        {formData.imageUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setFormData((prev) => ({ ...prev, imageUrl: '' }));
                              setImageError('');
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-red-500 hover:text-red-600 px-2 py-2 transition"
                          >
                            <X size={14} />
                            Remove
                          </button>
                        )}
                      </div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleFileSelect}
                      />

                      {!isUploadedImage && (
                        <input
                          id="imageUrl"
                          type="text"
                          name="imageUrl"
                          value={formData.imageUrl}
                          onChange={handleChange}
                          placeholder="...or paste a link to your photo"
                          className="w-full mt-2 px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none text-sm"
                        />
                      )}

                      {imageError && (
                        <p className="text-red-500 text-xs mt-1.5">{imageError}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Your Rating
                  </label>
                  <div className="flex items-center gap-1.5 px-4 py-3 rounded-xl border border-slate-200 bg-white w-fit">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, rating: n }))}
                        className="p-0.5"
                        aria-label={`${n} star${n > 1 ? 's' : ''}`}
                      >
                        <Star
                          size={22}
                          className={n <= formData.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="quote" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Your Experience <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="quote"
                    name="quote"
                    rows={5}
                    value={formData.quote}
                    onChange={handleChange}
                    placeholder="Tell us how we helped you..."
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none text-sm resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={status === 'loading'}
                  className="w-full inline-flex items-center justify-center gap-2 bg-spirit-900 hover:bg-spirit-800 text-white font-bold text-sm py-3.5 rounded-xl shadow-lg transition disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {status === 'loading' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Submit Testimonial</span>
                    </>
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShareTestimonialPage;
