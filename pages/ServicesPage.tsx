import React, { useState, useEffect, useMemo } from 'react';
import { 
  Brain, ShieldAlert, Activity, Zap, HeartCrack, Wind, Mountain, 
  Cloud, Heart, Lock, CircleX, FileSignature, Image, TriangleAlert, Frown, Sparkles, ArrowRight,
  Moon, BookOpen, Compass, ShieldCheck, Briefcase, FileText, X, CheckCircle2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { submitToGoogleSheet } from "../services/sheetService";
import { usePageSections } from '../hooks/usePageSections';
import DynamicSection from '../components/DynamicSection';
import { supabase } from '../lib/supabase';
import { getStoredServices, ServiceItem } from '../data/servicesData';
import { ICON_MAP } from '../components/ServicesManager';
import { PhoneInput, isPhoneNumberValid } from '../components/PhoneInput';
import { CountrySelect } from '../components/CountrySelect';
import { CitySelect } from '../components/CitySelect';
import { DEFAULT_COUNTRY, CountryCode } from '../data/countryCodes';
import { SiteLogo } from '../components/SiteLogo';

const ServicesPage: React.FC = () => {
  const { sections: pageSections } = usePageSections('/services');
  const [dynamicServices, setDynamicServices] = useState<ServiceItem[]>([]);

  useEffect(() => {
    window.scrollTo(0, 0);

    const loadServices = async () => {
      try {
        const { data, error } = await supabase
          .from("services")
          .select("*")
          .order("created_at", { ascending: false });
        if (!error && data && data.length > 0) {
          setDynamicServices(data);
        } else {
          setDynamicServices(getStoredServices());
        }
      } catch {
        setDynamicServices(getStoredServices());
      }
    };
    loadServices();

    const handleServicesUpdate = () => {
      loadServices();
    };

    window.addEventListener('services-updated', handleServicesUpdate);
    window.addEventListener('storage', handleServicesUpdate);

    return () => {
      window.removeEventListener('services-updated', handleServicesUpdate);
      window.removeEventListener('storage', handleServicesUpdate);
    };
  }, []);

  const [isConsultModalOpen, setIsConsultModalOpen] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [consultService, setConsultService] = useState("");

  const [consultName, setConsultName] = useState("");
  const [consultMotherName, setConsultMotherName] = useState("");
  const [consultDob, setConsultDob] = useState("");
  const [consultPhone, setConsultPhone] = useState("");
  const [consultPhoneCountry, setConsultPhoneCountry] = useState<CountryCode>(DEFAULT_COUNTRY);
  const [consultPhoneError, setConsultPhoneError] = useState("");
  const [consultPhoneConfirm, setConsultPhoneConfirm] = useState("");
  const [consultPhoneConfirmError, setConsultPhoneConfirmError] = useState("");
  const [consultEmail, setConsultEmail] = useState("");
  const [consultEmailConfirm, setConsultEmailConfirm] = useState("");
  const [consultEmailConfirmError, setConsultEmailConfirmError] = useState("");
  const [consultCity, setConsultCity] = useState("");
  const [consultCountryObj, setConsultCountryObj] = useState<CountryCode | null>(null);
  const [consultPurpose, setConsultPurpose] = useState("");
  const [consultMessage, setConsultMessage] = useState("");
  const [isConsultSubmitting, setIsConsultSubmitting] = useState(false);

  const openConsultModal = (serviceName: string) => {
    setConsultService(serviceName);
    setIsConsultModalOpen(true);
  };

  // Blank-slate the form every time it's opened, so leftover text from a
  // previous visit (or one the user abandoned without submitting) never
  // shows up looking like it "auto-filled" itself.
  const resetConsultFields = () => {
    setConsultName("");
    setConsultMotherName("");
    setConsultDob("");
    setConsultPhone("");
    setConsultPhoneCountry(DEFAULT_COUNTRY);
    setConsultPhoneError("");
    setConsultPhoneConfirm("");
    setConsultPhoneConfirmError("");
    setConsultEmail("");
    setConsultEmailConfirm("");
    setConsultEmailConfirmError("");
    setConsultCity("");
    setConsultCountryObj(null);
    setConsultPurpose("");
    setConsultMessage("");
  };

  useEffect(() => {
    if (isConsultModalOpen) resetConsultFields();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConsultModalOpen]);

  const handleConsultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isPhoneNumberValid(consultPhoneCountry, consultPhone)) {
      const expected = consultPhoneCountry.lengths.join(" or ");
      setConsultPhoneError(`Enter a valid ${expected}-digit number for ${consultPhoneCountry.name}.`);
      return;
    }
    setConsultPhoneError("");

    if (consultPhone !== consultPhoneConfirm) {
      setConsultPhoneConfirmError("Phone numbers do not match.");
      return;
    }
    setConsultPhoneConfirmError("");

    if (consultEmail.trim().toLowerCase() !== consultEmailConfirm.trim().toLowerCase()) {
      setConsultEmailConfirmError("Email addresses do not match.");
      return;
    }
    setConsultEmailConfirmError("");

    setIsConsultSubmitting(true);

    const payload = {
      "Full Name": consultName,
      "Mother's Name": consultMotherName,
      "Date of Birth": consultDob,
      "Phone Number": `+${consultPhoneCountry.dialCode}${consultPhone}`,
      "Email Address": consultEmail,
      City: consultCity,
      Country: consultCountryObj?.name || "",
      Purpose: consultPurpose,
      "Requesting Service": consultService,
      Message: consultMessage,
    };

    const targetSheet = consultService || "Consultations";
    await submitToGoogleSheet(targetSheet, payload);

    setIsConsultSubmitting(false);
    setIsConsultModalOpen(false);
    setIsSuccessModalOpen(true);

    resetConsultFields();
  };

  const services = [
    { title: "Dua", desc: "Personalized supplications to connect with the Divine and seek fulfillment of your deepest needs.", icon: Moon },
    { title: "Wazaif", desc: "Powerful spiritual recitations and litanies aimed at resolving specific life challenges.", icon: BookOpen },
    { title: "Istikhara", desc: "Divine guidance for crucial life decisions, providing clarity on marriage, business, and future paths.", icon: Compass },
    { title: "Rohani Ilaaj", desc: "Holistic spiritual healing for ailments of the heart, mind, and soul using ancient Quranic wisdom.", icon: Sparkles },
    { title: "Jadu Ki Kaat", desc: "Complete removal of black magic, evil eye, and spiritual blockages affecting your progress and peace.", icon: ShieldCheck },
    { title: "Job Success", desc: "Spiritual remedies to open doors of opportunity, career growth, and financial stability.", icon: Briefcase },
    { title: "Relief from Whispers", desc: "Removing intrusive whispers and doubts from the mind to restore mental peace.", icon: Brain },
    { title: "Protection from Fear", desc: "Spiritual protection against irrational fear, nightmares, and phobias.", icon: ShieldAlert },
    { title: "Healing Sickness", desc: "Healing from spiritual sickness and unexplained physical ailments.", icon: Activity },
    { title: "Mind Protection", desc: "Breaking spells designed to control the mind or manipulate thoughts.", icon: Zap },
    { title: "Resolving Hatred", desc: "Removing supernatural causes of hatred and restoring harmony between people.", icon: HeartCrack },
    { title: "Curing Restlessness", desc: "Curing chronic restlessness, anxiety, and lack of sleep caused by spiritual factors.", icon: Wind },
    { title: "Earth Magic Removal", desc: "Neutralizing magic buried in earth or graves designed to ground your progress.", icon: Mountain },
    { title: "Air Magic Clearing", desc: "Clearing airborne spiritual afflictions that affect your environment.", icon: Cloud },
    { title: "Restoring Love", desc: "Restoring lost love and fixing relationship bonds broken by negative energy.", icon: Heart },
    { title: "Removing Blockages", desc: "Opening blocked paths (Bandish) in career, marriage, or financial life.", icon: Lock },
    { title: "Overcoming Failure", desc: "Reversing spells designed to cause persistent failure and bad luck.", icon: CircleX },
    { title: "Name Spell Breaking", desc: "Breaking specific spells that were cast using your name or personal details.", icon: FileSignature },
    { title: "Photo Magic Removal", desc: "Neutralizing the effects of black magic performed on your photographs.", icon: Image },
    { title: "Mental Healing", desc: "Healing spiritual causes of mental instability or unexplained insanity.", icon: TriangleAlert },
    { title: "Pain Relief", desc: "Spiritual relief from chronic, unexplained physical pain that doctors cannot cure.", icon: Frown },
  ];

  const combinedServices = useMemo(() => {
    const list = [...services];
    dynamicServices.forEach((ds) => {
      const existingIdx = list.findIndex(
        (s) => s.title.toLowerCase() === ds.title.toLowerCase()
      );
      const IconComp = (ds.icon && ICON_MAP[ds.icon]) ? ICON_MAP[ds.icon] : Sparkles;
      const formatted = {
        title: ds.title,
        desc: ds.description || "Comprehensive spiritual remedy crafted by authentic spiritual scholars.",
        icon: IconComp,
        imageUrl: ds.imageUrl,
        price: ds.price,
        duration: ds.duration,
        category: ds.category,
      };

      if (existingIdx >= 0) {
        list[existingIdx] = { ...list[existingIdx], ...formatted };
      } else {
        list.unshift(formatted);
      }
    });
    return list;
  }, [dynamicServices]);

  return (
    <div className="bg-white min-h-screen  pb-20 relative overflow-hidden">
      {/* Decorative circle on left */}
      <div className="absolute left-0 top-1/3 w-48 h-96 bg-[#9e164a]/10 rounded-r-full z-0"></div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Header */}
        <div className="text-center mb-24 animate-fade-in pt-12">
          <span className="text-[#9e164a] font-bold tracking-[0.4em] uppercase text-xs mb-4 block">Our Services</span>
          <div className="inline-block relative mb-8">
            <h1 className="text-5xl md:text-7xl font-serif font-bold text-spirit-900 relative z-10">
              Spiritual Solutions
            </h1>
            {/* Decorative underline aligned perfectly under the word "Spiritual" */}
            <div className="absolute -bottom-4 left-2 w-[4.5em] h-2 bg-[#9e164a] rounded-full shadow-lg"></div>
          </div>
          <p className="text-xl text-slate-600 max-w-3xl mx-auto leading-relaxed mt-4 font-light">
            We provide specialized spiritual remedies (Rohani Ilaj) for a wide spectrum of afflictions. 
            Whatever burden your soul carries, we have a guided path to restoration.
          </p>
        </div>

        {/* Services Grid (Matches Home design) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12 gap-y-16 mb-24">
          {combinedServices.map((service, index) => (
            <div
              key={index}
              onClick={() => openConsultModal(service.title)}
              className="flex flex-col items-center text-center group cursor-pointer"
            >
              <div className="relative w-28 h-28 flex items-center justify-center mb-6">
                {/* Outer Rotating Solid Border */}
                <div className="absolute -inset-2 rounded-full border-[3px] border-transparent group-hover:border-[#9e164a] group-hover:border-t-transparent opacity-0 group-hover:opacity-100 transition-all duration-500 group-hover:animate-[spin_2s_linear_infinite] pointer-events-none"></div>

                {/* Scalable Inner Section */}
                <div className="absolute inset-0 transition-transform duration-500 group-hover:scale-90 flex items-center justify-center">
                  {/* Middle Static Circle */}
                  <div className="absolute inset-0 rounded-full border-[3px] border-[#9e164a]/30 pointer-events-none transition-colors duration-500 group-hover:border-transparent"></div>

                  {/* Inner Circle (Image if provided, otherwise icon; fills on hover) */}
                  <div className="absolute inset-[3px] rounded-full overflow-hidden flex items-center justify-center bg-transparent group-hover:bg-[#9e164a] transition-colors duration-500">
                    {(service as any).imageUrl ? (
                      <img
                        src={(service as any).imageUrl}
                        alt={service.title}
                        className="w-full h-full object-cover relative z-10"
                      />
                    ) : (
                      <service.icon className="w-10 h-10 text-spirit-900 group-hover:text-white transition-colors duration-500 relative z-10" strokeWidth={1.5} />
                    )}
                  </div>
                </div>
              </div>

              {/* Title */}
              <h3 className="text-xl font-bold text-spirit-900 mb-3 group-hover:text-[#9e164a] transition-colors">
                {service.title}
              </h3>
              
              {/* Description */}
              <p className="text-slate-500 text-sm leading-relaxed max-w-[220px] mb-6 flex-grow">
                {service.desc}
              </p>

              {/* Request Button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  openConsultModal(service.title);
                }}
                className="mt-auto px-6 py-2.5 rounded-full border border-[#9e164a]/30 text-spirit-900 font-semibold text-sm transition-all duration-300 hover:bg-[#9e164a] hover:text-white hover:border-[#9e164a] group-hover:border-[#9e164a]"
              >
                Request For {service.title}
              </button>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="bg-spirit-900 rounded-[4rem] p-12 md:p-20 text-center text-white relative overflow-hidden shadow-2xl mx-auto max-w-6xl border border-white/5">
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#9e164a] opacity-10 rounded-full blur-[100px] transform translate-x-1/2 -translate-y-1/2"></div>
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#9e164a] opacity-10 rounded-full blur-[100px] transform -translate-x-1/2 translate-y-1/2"></div>

          <div className="relative z-10">
            <h2 className="text-4xl md:text-5xl font-serif font-bold mb-8">Unsure which path to choose?</h2>
            <p className="text-slate-300 text-xl mb-12 max-w-2xl mx-auto leading-relaxed font-light">
              Spiritual matters are nuanced and personal. Contact us for a free analysis, and we will listen to your situation with absolute compassion.
            </p>
            <button onClick={() => openConsultModal("General Inquiry")} className="inline-flex items-center bg-[#9e164a] text-white font-bold py-5 px-12 rounded-full hover:bg-[#7d1139] transition transform hover:scale-105 shadow-[0_20px_50px_rgba(158,22,74,0.4)] text-lg group">
              <Sparkles className="w-6 h-6 mr-3 text-white group-hover:rotate-12 transition-transform" />
              Book Free Consultation
            </button>
          </div>
        </div>
      </div>

      {/* Dynamic Sections from Elementor Builder */}
      {pageSections.map((sec) => (
        <DynamicSection key={sec.id} section={sec} />
      ))}

      {/* Consultation Modal */}
      {isConsultModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4 py-6 animate-fade-in overflow-hidden">
          <div
            className="absolute inset-0 bg-spirit-900/90 backdrop-blur-sm"
            onClick={() => setIsConsultModalOpen(false)}
          ></div>
          <div className="bg-white rounded-3xl w-full max-w-2xl relative z-10 shadow-2xl overflow-hidden animate-fade-in-up border border-slate-100 max-h-[85vh] flex flex-col">
            <div className="bg-spirit-900 px-6 py-4 flex items-center justify-center relative shrink-0">
              <div className="flex items-center gap-3">
                <img
                  src="/logo.png"
                  alt="Site Logo"
                  className="h-9 w-auto shrink-0"
                />
                <div className="text-center">
                  <h3 className="text-lg font-serif font-bold text-white flex items-center justify-center">
                    <FileText className="w-4 h-4 mr-2 text-[#9e164a]" />{" "}
                    Consultation Request
                  </h3>
                  {consultService && (
                    <p className="text-xs text-slate-300 mt-1">
                      Service: {consultService}
                    </p>
                  )}
                </div>
              </div>
              <button
                onClick={() => setIsConsultModalOpen(false)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors bg-white/10 hover:bg-white/20 p-1.5 rounded-full"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto custom-scrollbar">
              <form onSubmit={handleConsultSubmit} className="space-y-3" autoComplete="off">
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Full Name"
                    value={consultName}
                    onChange={(e) => setConsultName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Mother's Name"
                    value={consultMotherName}
                    onChange={(e) => setConsultMotherName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <PhoneInput
                    country={consultPhoneCountry}
                    value={consultPhone}
                    onCountryChange={(c) => {
                      setConsultPhoneCountry(c);
                      setConsultPhoneError("");
                    }}
                    onValueChange={(digits) => {
                      setConsultPhone(digits);
                      setConsultPhoneError("");
                    }}
                    onBlurValidate={() => {
                      if (consultPhone && !isPhoneNumberValid(consultPhoneCountry, consultPhone)) {
                        const expected = consultPhoneCountry.lengths.join(" or ");
                        setConsultPhoneError(`Enter a valid ${expected}-digit number for ${consultPhoneCountry.name}.`);
                      }
                    }}
                    placeholder="Phone Number"
                    required
                    dense
                    error={consultPhoneError}
                  />
                  <div>
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      autoComplete="off"
                      placeholder="Re-enter Phone Number"
                      value={consultPhoneConfirm}
                      onChange={(e) => { setConsultPhoneConfirm(e.target.value.replace(/\D/g, '')); setConsultPhoneConfirmError(""); }}
                      onPaste={(e) => { e.preventDefault(); setConsultPhoneConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onCopy={(e) => { e.preventDefault(); setConsultPhoneConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onCut={(e) => { e.preventDefault(); setConsultPhoneConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onDrop={(e) => { e.preventDefault(); setConsultPhoneConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      className={`w-full px-4 py-2.5 bg-slate-50 border ${consultPhoneConfirmError ? 'border-red-400' : 'border-slate-200'} rounded-xl outline-none`}
                    />
                    {consultPhoneConfirmError && <p className="mt-1.5 text-xs text-red-500 font-medium">{consultPhoneConfirmError}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="email"
                    required
                    placeholder="Email Address"
                    value={consultEmail}
                    onChange={(e) => setConsultEmail(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                  />
                  <div>
                    <input
                      type="email"
                      required
                      autoComplete="off"
                      placeholder="Re-enter Email Address"
                      value={consultEmailConfirm}
                      onChange={(e) => { setConsultEmailConfirm(e.target.value); setConsultEmailConfirmError(""); }}
                      onPaste={(e) => { e.preventDefault(); setConsultEmailConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onCopy={(e) => { e.preventDefault(); setConsultEmailConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onCut={(e) => { e.preventDefault(); setConsultEmailConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onDrop={(e) => { e.preventDefault(); setConsultEmailConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      className={`w-full px-4 py-2.5 bg-slate-50 border ${consultEmailConfirmError ? 'border-red-400' : 'border-slate-200'} rounded-xl outline-none`}
                    />
                    {consultEmailConfirmError && <p className="mt-1.5 text-xs text-red-500 font-medium">{consultEmailConfirmError}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <CountrySelect
                    value={consultCountryObj}
                    onChange={setConsultCountryObj}
                    placeholder="Country"
                    required
                    dense
                  />
                  <CitySelect
                    countryIso2={consultCountryObj?.iso2}
                    value={consultCity}
                    onChange={setConsultCity}
                    placeholder="City"
                    required
                    dense
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="date"
                    required
                    placeholder="Date of Birth"
                    value={consultDob}
                    onChange={(e) => setConsultDob(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-slate-600"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Purpose of Consultation"
                    value={consultPurpose}
                    onChange={(e) => setConsultPurpose(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                  />
                </div>

                <textarea
                  required
                  rows={3}
                  placeholder="Briefly describe your situation..."
                  value={consultMessage}
                  onChange={(e) => setConsultMessage(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none resize-none"
                ></textarea>

                <button
                  type="submit"
                  disabled={isConsultSubmitting}
                  className="w-full bg-[#9e164a] text-white font-bold py-4 rounded-xl hover:bg-[#7d1139] transition-colors flex items-center justify-center disabled:opacity-70 disabled:cursor-not-allowed mt-2 shadow-lg"
                >
                  {isConsultSubmitting ? (
                    <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <>
                      Submit Request <ArrowRight className="ml-2 w-5 h-5" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {isSuccessModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 animate-fade-in">
          <div
            className="absolute inset-0 bg-spirit-900/60 backdrop-blur-sm"
            onClick={() => setIsSuccessModalOpen(false)}
          ></div>
          <div
            className="bg-white rounded-3xl p-8 max-w-lg w-full relative z-10 shadow-2xl text-center animate-fade-in-up"
            style={{ animationDuration: '1.4s' }}
          >
            <SiteLogo className="h-16 w-56 mx-auto mb-5" />
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10 text-green-500" />
            </div>
            <h3 className="text-2xl font-bold text-spirit-900 mb-2">
              Request Received
            </h3>
            <p className="text-black mb-8">
              Thank you for reaching out. We have received your request, and a spiritual
              advisor will contact you soon. We have also sent a confirmation email to your
              inbox — if you don't see it within a few minutes, please check your Spam or
              Junk folder and kindly mark it as "Not Spam" so our messages reach you directly.
            </p>
            <button
              onClick={() => setIsSuccessModalOpen(false)}
              className="w-full bg-[#9e164a] text-white font-bold py-4 rounded-xl hover:bg-[#7d1139] transition-colors"
            >
              Continue
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ServicesPage;
