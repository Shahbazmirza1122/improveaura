import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { submitToGoogleSheet } from '../services/sheetService';
import { PhoneInput, isPhoneNumberValid } from '../components/PhoneInput';
import { CountrySelect } from '../components/CountrySelect';
import { CitySelect } from '../components/CitySelect';
import { DEFAULT_COUNTRY, CountryCode } from '../data/countryCodes';

// ─── Types ───────────────────────────────────────────────────────────────────

interface DobSection {
  date: string;
  dontKnow: boolean;
  approximate: boolean;
  approximateText: string;
}

interface ExtraPerson {
  id: number;
  name: string;
  showMothersName: boolean;
  mothersName: string;
  showDob: boolean;
  dob: DobSection;
}

const emptyDob = (): DobSection => ({
  date: '',
  dontKnow: false,
  approximate: false,
  approximateText: '',
});

const formatDob = (d: DobSection): string => {
  if (d.dontKnow) return "Don't know";
  if (d.approximate) return d.approximateText ? `Approx: ${d.approximateText}` : 'Approximate (not specified)';
  return d.date || '';
};

// ─── Sub-components ──────────────────────────────────────────────────────────

const DobBlock: React.FC<{
  dob: DobSection;
  onChange: (dob: DobSection) => void;
}> = ({ dob, onChange }) => (
  <div className="space-y-2">
    <label className="block text-sm font-semibold text-gray-700">Date of Birth</label>
    <input
      type="date"
      value={dob.date}
      onChange={e => onChange({ ...dob, date: e.target.value })}
      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#d4a017] text-gray-700"
    />
    <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
      <input
        type="checkbox"
        checked={dob.dontKnow}
        onChange={e => onChange({ ...dob, dontKnow: e.target.checked })}
        className="accent-[#d4a017] w-4 h-4"
      />
      Date of Birth Yaad Nahi (I don't know my date of birth)
    </label>
    <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
      <input
        type="checkbox"
        checked={dob.approximate}
        onChange={e => onChange({ ...dob, approximate: e.target.checked })}
        className="accent-[#d4a017] w-4 h-4"
      />
      Andazan Umar Likhen (Approximate Age)
    </label>
    {dob.approximate && (
      <input
        type="text"
        placeholder='e.g. 28 Saal (ya 1995 ke aas-paas)'
        value={dob.approximateText}
        onChange={e => onChange({ ...dob, approximateText: e.target.value })}
        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#d4a017] text-gray-700"
      />
    )}
  </div>
);

// ─── Main Page ────────────────────────────────────────────────────────────────

const IstikharaPage: React.FC = () => {
  // Primary person state
  const [name, setName] = useState('');
  const [mothersName, setMothersName] = useState('');
  const [dob, setDob] = useState<DobSection>(emptyDob());

  // Extra persons
  const [extraPersons, setExtraPersons] = useState<ExtraPerson[]>([]);
  const nextId = React.useRef(1);

  // Contact / problem
  const [email, setEmail] = useState('');
  const [countryObj, setCountryObj] = useState<CountryCode | null>(null);
  const [city, setCity] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [whatsappCountry, setWhatsappCountry] = useState<CountryCode>(DEFAULT_COUNTRY);
  const [whatsappError, setWhatsappError] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneCountry, setPhoneCountry] = useState<CountryCode>(DEFAULT_COUNTRY);
  const [phoneError, setPhoneError] = useState('');
  const [problem, setProblem] = useState('');
  const [privacy, setPrivacy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // ── Extra persons helpers ──────────────────────────────────────────────────
  const addPerson = () => {
    if (extraPersons.length >= 5) return;
    setExtraPersons(prev => [
      ...prev,
      {
        id: nextId.current++,
        name: '',
        showMothersName: false,
        mothersName: '',
        showDob: false,
        dob: emptyDob(),
      },
    ]);
  };

  const removePerson = (id: number) =>
    setExtraPersons(prev => prev.filter(p => p.id !== id));

  const updatePerson = (id: number, patch: Partial<ExtraPerson>) =>
    setExtraPersons(prev =>
      prev.map(p => (p.id === id ? { ...p, ...patch } : p))
    );

  const updatePersonDob = (id: number, dobPatch: DobSection) =>
    updatePerson(id, { dob: dobPatch });

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isPhoneNumberValid(whatsappCountry, whatsapp)) {
      const expected = whatsappCountry.lengths.join(' or ');
      setWhatsappError(`Enter a valid ${expected}-digit number for ${whatsappCountry.name}.`);
      setErrorMsg('Please correct your WhatsApp number before submitting.');
      return;
    }
    setWhatsappError('');

    if (phone && !isPhoneNumberValid(phoneCountry, phone)) {
      const expected = phoneCountry.lengths.join(' or ');
      setPhoneError(`Enter a valid ${expected}-digit number for ${phoneCountry.name}.`);
      setErrorMsg('Please correct your phone number before submitting.');
      return;
    }
    setPhoneError('');

    setIsSubmitting(true);

    const additionalPersons = extraPersons
      .map((p, idx) => {
        const parts = [`#${idx + 1} ${p.name || '(no name)'}`];
        if (p.showMothersName && p.mothersName) parts.push(`Mother's Name: ${p.mothersName}`);
        if (p.showDob) parts.push(`DOB: ${formatDob(p.dob)}`);
        return parts.join(' | ');
      })
      .join('; ');

    try {
      await submitToGoogleSheet('Istikhara', {
        'Full Name': name,
        "Mother's Name": mothersName,
        'Date of Birth': formatDob(dob),
        'Email Address': email,
        Country: countryObj?.name || '',
        City: city,
        'WhatsApp Number': `+${whatsappCountry.dialCode}${whatsapp}`,
        'Phone Number': phone ? `+${phoneCountry.dialCode}${phone}` : '',
        Problem: problem,
        'Additional Persons': additionalPersons || 'None',
      });
      setSubmitted(true);
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to submit your request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50">
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section
        className="relative bg-[#0a1428] text-white overflow-hidden"
        style={{ minHeight: '340px' }}
      >
        {/* Geometric SVG pattern overlay */}
        <svg
          className="absolute inset-0 w-full h-full opacity-10 pointer-events-none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="geo" width="60" height="60" patternUnits="userSpaceOnUse">
              <polygon
                points="30,2 58,15 58,45 30,58 2,45 2,15"
                fill="none"
                stroke="#d4a017"
                strokeWidth="1"
              />
              <line x1="30" y1="2" x2="30" y2="58" stroke="#d4a017" strokeWidth="0.5" />
              <line x1="2" y1="15" x2="58" y2="45" stroke="#d4a017" strokeWidth="0.5" />
              <line x1="58" y1="15" x2="2" y2="45" stroke="#d4a017" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#geo)" />
        </svg>

        <div className="relative z-10 w-full max-w-[1700px] 2xl:max-w-[1850px] mx-auto px-4 sm:px-8 lg:px-12 py-16 flex flex-col items-center text-center">
          <Link
            to="/"
            className="self-start text-[#d4a017] hover:text-yellow-300 text-sm font-medium mb-8 flex items-center gap-1 transition-colors"
          >
            ← Back to Home
          </Link>

          <div className="text-5xl mb-4">🌙</div>
          <h1 className="text-4xl md:text-6xl font-bold mb-4 tracking-wide font-serif">
            Istikhara
          </h1>
          <div className="w-24 h-1 bg-[#d4a017] rounded-full mb-6" />
          <p className="text-lg text-blue-200 max-w-2xl">
            Ilahi Hidayat aur Rohani Rahbarri — Divine Guidance through Prayer
          </p>
        </div>
      </section>

      <div className="w-full max-w-[1700px] 2xl:max-w-[1850px] mx-auto px-4 sm:px-8 lg:px-12 py-12 space-y-12">
        {/* ── Fazilat Card - Full Width ───────────────────────────────────── */}
        <div className="w-full bg-white rounded-2xl shadow-xl border border-gray-100 p-6 sm:p-10 lg:p-12">
          <h2 className="text-2xl font-bold text-[#0a1428] mb-6 flex items-center gap-3">
            <span className="text-[#d4a017]">✦</span> Istikhara ki Fazilat
          </h2>

          <div className="space-y-4 text-gray-700 leading-relaxed">
            <p>
              <strong className="text-[#0a1428]">Istikhara</strong> — derived from the Arabic root
              meaning "to seek goodness" — is a blessed Sunnah of our beloved Prophet Muhammad ﷺ.
              Jab bhi koi banda do raston mein khud ko phansa paye, toh Allah Ta'ala se directly
              hidayat maangna Istikhara kehlata hai. Yeh ek roohani dua hai jo insaan ko Allah ki
              marzi ke mutabiq faisla karne mein madad deti hai.
            </p>
            <p>
              Hazrat Jabir ibn Abdullah رضی اللہ عنہ se riwayat hai ke Nabi Kareem ﷺ ne farmaya:
              <em className="text-[#d4a017]">
                " Jab tum mein se koi kisi kaam ka irada kare, toh farzi namaz ke ilawa do rakat
                namaz padhe, phir yeh dua padhe…"
              </em>{' '}
              (Sahih Bukhari). Yeh dua sirf ek nafl namaz nahi, balke ek banda ka apne Rabb ke
              saamne mukammal surrender hai — "Ya Allah! Tujhe sab kuch pata hai, mujhe nahi — toh
              Tu faisla kar."
            </p>
            <p>
              Istikhara ka asar sirf khwab tak mahdood nahi hota. Kai baar Allah Ta'ala dil mein
              itminan ya bechain daal kar, ya haalaat ko muwafiq ya namuafiq bana kar, apne bande
              ko raah dikhata hai. Zaruri nahi ke foran koi alamat mile — kabhi kabhi Allah Ta'ala
              kuch din baad raasta khol deta hai ya band kar deta hai.
            </p>
            <p>
              Hamare rohani guide ke zariye ki gayi Istikhara service mein aap ki details poori
              <strong className="text-[#0a1428]"> confidentiality</strong> ke saath rakhi jati hain.
              Aap ki niyyat, aap ka masla aur aap ki tamam maloomat sirf Allah ke saamne pesh ki
              jati hai. Yeh ek amanat hai jise hum poori zimmedari ke saath nibhate hain. InShaAllah,
              Allah Ta'ala aap ko sirat-e-mustaqeem par chalaye. Ameen.
            </p>
          </div>
        </div>

        {/* ── Form (left) + Guidance Image (right) ────────────────────────── */}
        <div className="w-full grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
        <div className="lg:col-span-3 bg-white rounded-2xl shadow-xl border border-gray-100 p-6 sm:p-10 lg:p-12">
          <h2 className="text-2xl font-bold text-[#0a1428] mb-8 flex items-center gap-3">
            <span className="text-[#d4a017]">✦</span> Istikhara Request Form
          </h2>

          {submitted ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-6">🤲</div>
              <div className="bg-green-50 border border-green-200 rounded-2xl p-8 max-w-md mx-auto">
                <h3 className="text-xl font-bold text-green-800 mb-3">JazakAllah!</h3>
                <p className="text-green-700 leading-relaxed">
                  Aap ki request receive ho gayi. Jald hi aap se rabta kiya jaye ga. Hum ne aap ke
                  email par bhi ek confirmation bhej di hai — agar yeh chand minute mein nazar
                  na aaye to meharbani farma kar apna Spam ya Junk folder check karein, aur
                  usay "Not Spam" mark kar dein taake hamare agle messages seedha aap tak
                  pohanch sakein.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Primary person */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Apna naam likhein"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#d4a017] text-gray-700"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Mother's Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={mothersName}
                    onChange={e => setMothersName(e.target.value)}
                    placeholder="Walida ka naam likhein"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#d4a017] text-gray-700"
                  />
                </div>
              </div>

              {/* Primary DOB */}
              <DobBlock dob={dob} onChange={setDob} />

              {/* Extra persons */}
              {extraPersons.map((person, idx) => (
                <div
                  key={person.id}
                  className="relative border-2 border-dashed border-gray-200 rounded-xl p-6 space-y-4 bg-gray-50"
                >
                  <button
                    type="button"
                    onClick={() => removePerson(person.id)}
                    className="absolute top-3 right-3 bg-red-500 text-white rounded-full w-7 h-7 flex items-center justify-center hover:bg-red-600 transition-colors text-sm font-bold"
                    title="Remove person"
                  >
                    ✕
                  </button>
                  <h4 className="font-semibold text-[#0a1428]">
                    Additional Person {idx + 1}
                  </h4>

                  {/* Name */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      Name
                    </label>
                    <input
                      type="text"
                      value={person.name}
                      onChange={e => updatePerson(person.id, { name: e.target.value })}
                      placeholder="Is shaks ka naam"
                      className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#d4a017] text-gray-700"
                    />
                  </div>

                  {/* Mother's Name toggle */}
                  {!person.showMothersName ? (
                    <button
                      type="button"
                      onClick={() => updatePerson(person.id, { showMothersName: true })}
                      className="flex items-center gap-2 text-sm text-[#d4a017] font-semibold hover:text-[#b8860b] transition-colors"
                    >
                      <span className="bg-[#d4a017] text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">+</span>
                      Add Mother's Name
                    </button>
                  ) : (
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">
                        Mother's Name
                      </label>
                      <input
                        type="text"
                        value={person.mothersName}
                        onChange={e => updatePerson(person.id, { mothersName: e.target.value })}
                        placeholder="Walida ka naam"
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#d4a017] text-gray-700"
                      />
                    </div>
                  )}

                  {/* DOB toggle */}
                  {!person.showDob ? (
                    <button
                      type="button"
                      onClick={() => updatePerson(person.id, { showDob: true })}
                      className="flex items-center gap-2 text-sm text-[#d4a017] font-semibold hover:text-[#b8860b] transition-colors"
                    >
                      <span className="bg-[#d4a017] text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">+</span>
                      Add Date of Birth
                    </button>
                  ) : (
                    <DobBlock
                      dob={person.dob}
                      onChange={d => updatePersonDob(person.id, d)}
                    />
                  )}
                </div>
              ))}

              {/* Add person button */}
              {extraPersons.length < 5 && (
                <button
                  type="button"
                  onClick={addPerson}
                  className="flex items-center gap-2 text-sm font-semibold text-[#0a1428] border-2 border-dashed border-[#d4a017] rounded-xl px-5 py-3 hover:bg-yellow-50 transition-colors"
                >
                  <span className="bg-[#d4a017] text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">+</span>
                  Add Another Person
                </button>
              )}

              <hr className="border-gray-200" />

              {/* Contact fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="yourname@email.com"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#d4a017] text-gray-700"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    WhatsApp Number <span className="text-red-500">*</span>
                  </label>
                  <PhoneInput
                    country={whatsappCountry}
                    value={whatsapp}
                    onCountryChange={c => { setWhatsappCountry(c); setWhatsappError(''); }}
                    onValueChange={digits => { setWhatsapp(digits); setWhatsappError(''); }}
                    onBlurValidate={() => {
                      if (whatsapp && !isPhoneNumberValid(whatsappCountry, whatsapp)) {
                        const expected = whatsappCountry.lengths.join(' or ');
                        setWhatsappError(`Enter a valid ${expected}-digit number for ${whatsappCountry.name}.`);
                      }
                    }}
                    required
                    error={whatsappError}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Phone Number
                  </label>
                  <PhoneInput
                    country={phoneCountry}
                    value={phone}
                    onCountryChange={c => { setPhoneCountry(c); setPhoneError(''); }}
                    onValueChange={digits => { setPhone(digits); setPhoneError(''); }}
                    onBlurValidate={() => {
                      if (phone && !isPhoneNumberValid(phoneCountry, phone)) {
                        const expected = phoneCountry.lengths.join(' or ');
                        setPhoneError(`Enter a valid ${expected}-digit number for ${phoneCountry.name}.`);
                      }
                    }}
                    error={phoneError}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Country
                  </label>
                  <CountrySelect value={countryObj} onChange={setCountryObj} />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    City
                  </label>
                  <CitySelect
                    countryIso2={countryObj?.iso2}
                    value={city}
                    onChange={setCity}
                  />
                </div>
              </div>

              {/* Problem */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Write your Problem here <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={5}
                  value={problem}
                  onChange={e => setProblem(e.target.value)}
                  placeholder="Apna masla ya sawal yahan tafseel se likhein…"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#d4a017] text-gray-700 resize-y"
                />
              </div>

              {/* Privacy */}
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={privacy}
                  onChange={e => setPrivacy(e.target.checked)}
                  className="mt-1 accent-[#d4a017] w-4 h-4 flex-shrink-0"
                />
                <span className="text-sm text-gray-600 leading-relaxed">
                  Meri maloomat aur masla mukammal raaz (confidential) rakha jaye.
                </span>
              </label>

              {/* Submit */}
              <div className="text-center pt-2">
                {errorMsg && (
                  <p className="text-red-600 text-sm mb-3">{errorMsg}</p>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-[#0055d4] hover:bg-[#0042a6] disabled:opacity-60 disabled:cursor-not-allowed text-white px-10 py-3 rounded-full text-base font-bold transition-colors shadow-lg shadow-blue-500/20"
                >
                  {isSubmitting ? 'Sending…' : 'Send Istikhara Request'}
                </button>
              </div>
            </form>
          )}
        </div>

          {/* Guidance image panel */}
          <div className="lg:col-span-2 lg:sticky lg:top-24">
            <div className="relative rounded-2xl overflow-hidden shadow-xl min-h-[360px] lg:min-h-[640px]">
              <img
                src="https://images.unsplash.com/photo-1519817650390-64a93db51149?auto=format&fit=crop&w=1200&q=80"
                alt="A mosque at sunset, a place of prayer and seeking Allah's guidance through Istikhara"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a1428]/95 via-[#0a1428]/40 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 text-white">
                <div className="text-3xl mb-3">🌙</div>
                <h3 className="text-xl font-bold font-serif mb-2">"Ya Allah, Tu Faisla Kar"</h3>
                <p className="text-blue-100 text-sm leading-relaxed">
                  Trust in Allah's plan. Every sincere Istikhara is answered in His perfect time
                  and wisdom — whether through a dream, a feeling of ease, or the way circumstances
                  unfold.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IstikharaPage;
