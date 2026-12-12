import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { submitToGoogleSheet } from '../services/sheetService';
import { PhoneInput, isPhoneNumberValid } from '../components/PhoneInput';
import { CountrySelect } from '../components/CountrySelect';
import { CitySelect } from '../components/CitySelect';
import { DEFAULT_COUNTRY, CountryCode } from '../data/countryCodes';

interface DobSection {
  date: string;
  dontKnow: boolean;
  approximate: boolean;
  approximateText: string;
}

interface ExtraPersonIsm {
  id: number;
  name: string;
  mothersName: string;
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

const DobBlock: React.FC<{
  dob: DobSection;
  onChange: (dob: DobSection) => void;
}> = ({ dob, onChange }) => (
  <div className="space-y-3 bg-gray-50 border border-gray-200 rounded-xl p-5">
    <label className="block text-sm font-semibold text-gray-700">Date of Birth</label>
    <input
      type="date"
      value={dob.date}
      onChange={(e) => onChange({ ...dob, date: e.target.value })}
      className="w-full md:w-1/2 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#d4a017] text-gray-700 bg-white"
    />
    <div className="flex flex-col sm:flex-row gap-4 pt-1">
      <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
        <input
          type="checkbox"
          checked={dob.dontKnow}
          onChange={(e) => onChange({ ...dob, dontKnow: e.target.checked })}
          className="accent-[#d4a017] w-4 h-4 cursor-pointer"
        />
        Date of Birth Yad Nahi (I don’t know date of birth)
      </label>
      <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
        <input
          type="checkbox"
          checked={dob.approximate}
          onChange={(e) => onChange({ ...dob, approximate: e.target.checked })}
          className="accent-[#d4a017] w-4 h-4 cursor-pointer"
        />
        Andazan umar likhen (Approximate Age)
      </label>
    </div>
    {dob.approximate && (
      <input
        type="text"
        placeholder="maslan: 28 Saal (ya 1995 ke aas-paas)"
        value={dob.approximateText}
        onChange={(e) => onChange({ ...dob, approximateText: e.target.value })}
        className="w-full md:w-1/2 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#d4a017] text-gray-700 bg-white mt-2"
      />
    )}
  </div>
);

const IsmEAzamPage: React.FC = () => {
  const [name, setName] = useState('');
  const [mothersName, setMothersName] = useState('');
  const [dob, setDob] = useState<DobSection>(emptyDob());

  // Extra persons (up to 5 family members)
  const [extraPersons, setExtraPersons] = useState<ExtraPersonIsm[]>([]);
  const nextId = React.useRef(1);

  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneCountry, setPhoneCountry] = useState<CountryCode>(DEFAULT_COUNTRY);
  const [phoneError, setPhoneError] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [whatsappCountry, setWhatsappCountry] = useState<CountryCode>(DEFAULT_COUNTRY);
  const [whatsappError, setWhatsappError] = useState('');
  const [countryObj, setCountryObj] = useState<CountryCode | null>(null);
  const [city, setCity] = useState('');
  const [purpose, setPurpose] = useState('');
  const [privacy, setPrivacy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addPerson = () => {
    if (extraPersons.length >= 5) return;
    setExtraPersons(prev => [
      ...prev,
      {
        id: nextId.current++,
        name: '',
        mothersName: '',
        dob: emptyDob(),
      },
    ]);
  };

  const removePerson = (id: number) => {
    setExtraPersons(prev => prev.filter(p => p.id !== id));
  };

  const updatePerson = (id: number, patch: Partial<ExtraPersonIsm>) => {
    setExtraPersons(prev =>
      prev.map(p => (p.id === id ? { ...p, ...patch } : p))
    );
  };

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
        if (p.mothersName) parts.push(`Mother's Name: ${p.mothersName}`);
        parts.push(`DOB: ${formatDob(p.dob)}`);
        return parts.join(' | ');
      })
      .join('; ');

    try {
      await submitToGoogleSheet('IsmeAzam', {
        'Full Name': name,
        "Mother's Name": mothersName,
        'Date of Birth': formatDob(dob),
        'Email Address': email,
        'WhatsApp Number': `+${whatsappCountry.dialCode}${whatsapp}`,
        'Phone Number': phone ? `+${phoneCountry.dialCode}${phone}` : '',
        Country: countryObj?.name || '',
        City: city,
        Purpose: purpose,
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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Header */}
      <section
        className="relative bg-[#0a1428] text-white overflow-hidden"
        style={{ minHeight: '340px' }}
      >
        <svg
          className="absolute inset-0 w-full h-full opacity-10 pointer-events-none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="geo-ism" width="60" height="60" patternUnits="userSpaceOnUse">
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
          <rect width="100%" height="100%" fill="url(#geo-ism)" />
        </svg>

        <div className="relative z-10 w-full max-w-[1700px] 2xl:max-w-[1850px] mx-auto px-4 sm:px-8 lg:px-12 py-16 flex flex-col items-center text-center">
          <Link
            to="/"
            className="self-start text-[#d4a017] hover:text-yellow-300 text-sm font-medium mb-8 flex items-center gap-1 transition-colors"
          >
            ← Back to Home
          </Link>

          <div className="text-5xl mb-4">✨</div>
          <h1 className="text-4xl md:text-6xl font-bold mb-4 tracking-wide font-serif">
            Get Isme Azam
          </h1>
          <div className="w-24 h-1 bg-[#d4a017] rounded-full mb-6" />
          <p className="text-lg text-blue-200 max-w-2xl">
            Allah Ta'ala ke Ism-e-Azam ki barkat, makhsoos hisab aur jayaz hajat ke liye rohani wazaif
          </p>
        </div>
      </section>

      <div className="w-full max-w-[1700px] 2xl:max-w-[1850px] mx-auto px-4 sm:px-8 lg:px-12 py-12 space-y-12">
        {/* Fazilat Card - Full Width */}
        <div className="w-full bg-white rounded-2xl shadow-xl border border-gray-100 p-6 sm:p-10 lg:p-12">
          <h2 className="text-2xl font-bold text-[#0a1428] mb-6 flex items-center gap-3">
            <span className="text-[#d4a017]">✦</span> Ism-e-Azam ki Roohani Azmat
          </h2>

          <div className="space-y-4 text-gray-700 leading-relaxed text-base">
            <p>
              <strong className="text-[#0a1428]">Ism-e-Azam</strong> Allah Ta'ala ka woh azeem tareen naam-e-mubarak hai jis ke waseelay se jab bhi koi dua mangi jaye, Allah Ta'ala use radd nahi farmata. Hadees-e-Nabwi ﷺ mein aaya hai ke:
              <em className="text-[#d4a017]"> "Allah ka woh Ism-e-Azam jis ke zariye mangne par ata farmaya jata hai aur pukarne par qubool farmaya jata hai." </em>
            </p>
            <p>
              Ulema aur auliya-e-karam ke nazdeek har shakhs ke naam aur walida ke naam ke adaad (Ilm-ul-Adad / Abjad) ke mutabiq Asma-ul-Husna mein se ek khas Ism-e-Azam banta hai jo us shakhs ki zaat aur sitaray se mutabiqat rakhta hai. Is zikr ki mudawamat se zindagi ke tamam band darwaze khul jate hain.
            </p>
            <p>
              Ism-e-Azam ke zikr se:
            </p>
            <ul className="list-disc pl-6 space-y-1 text-gray-700">
              <li>Jaadu, aasaib aur bandish ka jarr se khatma hota hai.</li>
              <li>Rizq mein aisi kushaadgi aati hai jis ka gumaan bhi na ho.</li>
              <li>Mushkil tareen masail aur adalti/qanooni uljhanon se nijaat milti hai.</li>
              <li>Dil ko sakoon aur roohani itminan naseeb hota hai.</li>
            </ul>
            <p>
              Neeche diye gaye form mein apni sahih maloomat darj karein taake aap ke aur aap ke 5 family members ke naam ka hisab nikal kar aap ka makhsoos Ism-e-Azam aur parhne ka tareeqa aap ko faraham kiya jaye.
            </p>
          </div>
        </div>

        {/* Calculator Notice Banner */}
        <div className="w-full bg-gradient-to-r from-amber-500/10 via-yellow-500/15 to-amber-500/10 border-2 border-[#d4a017]/40 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-4">
            <span className="text-4xl">🧮</span>
            <div>
              <h3 className="text-xl font-bold text-[#0a1428] font-serif">Isme Azam & Abjad Calculator</h3>
              <p className="text-sm text-gray-700 mt-1">
                Is mein calculator ka feature jald activate kiya ja raha hai (details call par discuss hon gi). Filhal form submit karein taake rohani ulema aap ka hisab manual tayyar karein.
              </p>
            </div>
          </div>
          <span className="shrink-0 bg-[#d4a017] text-white text-xs uppercase tracking-wider font-bold px-4 py-2 rounded-full shadow">
            Direct Consultation
          </span>
        </div>

        {/* Get Isme Azam Form - Centered & Compact */}
        <div className="w-full max-w-3xl mx-auto bg-white rounded-2xl shadow-xl border border-gray-100 p-6 sm:p-10 lg:p-12">
          <h2 className="text-2xl font-bold text-[#0a1428] mb-8 flex items-center gap-3 font-serif">
            <span className="text-[#d4a017]">✦</span> Get Isme Azam Form
          </h2>

          {submitted ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-6">✨</div>
              <div className="bg-green-50 border border-green-200 rounded-2xl p-8 max-w-md mx-auto">
                <h3 className="text-xl font-bold text-green-800 mb-3">JazakAllah Khair!</h3>
                <p className="text-green-700 leading-relaxed">
                  Aap ki request receive ho gayi hai. Aap ke aur aap ke family members ke hisab ke mutabiq Ism-e-Azam tayyar kar ke jald hi WhatsApp par rabta kiya jaye ga.
                  {email.trim() && (
                    <>
                      {' '}Hum ne aap ke email par bhi ek confirmation bhej di hai — agar yeh
                      chand minute mein nazar na aaye to meharbani farma kar apna Spam ya Junk
                      folder check karein, aur usay "Not Spam" mark kar dein taake hamare agle
                      messages seedha aap tak pohanch sakein.
                    </>
                  )}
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
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Apna asal naam likhein"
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
                    onChange={(e) => setMothersName(e.target.value)}
                    placeholder="Walida ka asal naam likhein"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#d4a017] text-gray-700"
                  />
                </div>
              </div>

              {/* Primary DOB */}
              <DobBlock dob={dob} onChange={setDob} />

              {/* Additional Persons (up to 5) */}
              {extraPersons.map((person, idx) => (
                <div
                  key={person.id}
                  className="relative border-2 border-dashed border-gray-200 rounded-xl p-6 space-y-4 bg-gray-50"
                >
                  <button
                    type="button"
                    onClick={() => removePerson(person.id)}
                    className="absolute top-3 right-3 bg-red-500 text-white rounded-full w-7 h-7 flex items-center justify-center hover:bg-red-600 transition-colors text-sm font-bold shadow-md cursor-pointer"
                    title="Remove person"
                  >
                    ✕
                  </button>
                  <h4 className="font-semibold text-[#0a1428] text-base">
                    Additional Person {idx + 1}
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">
                        Name
                      </label>
                      <input
                        type="text"
                        value={person.name}
                        onChange={(e) => updatePerson(person.id, { name: e.target.value })}
                        placeholder="Family member ka naam"
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#d4a017] text-gray-700 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">
                        Mother's Name
                      </label>
                      <input
                        type="text"
                        value={person.mothersName}
                        onChange={(e) => updatePerson(person.id, { mothersName: e.target.value })}
                        placeholder="Walida ka naam"
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#d4a017] text-gray-700 bg-white"
                      />
                    </div>
                  </div>

                  {/* Additional Person DOB */}
                  <DobBlock
                    dob={person.dob}
                    onChange={(d) => updatePerson(person.id, { dob: d })}
                  />
                </div>
              ))}

              {/* Add person button */}
              {extraPersons.length < 5 && (
                <button
                  type="button"
                  onClick={addPerson}
                  className="flex items-center gap-2 text-sm font-semibold text-[#0a1428] border-2 border-dashed border-[#d4a017] rounded-xl px-5 py-3 hover:bg-yellow-50 transition-colors cursor-pointer"
                >
                  <span className="bg-[#d4a017] text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">+</span>
                  Add Another Person
                </button>
              )}

              <hr className="border-gray-200" />

              {/* Contact info: Email, Phone, WhatsApp, City/Country */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@mail.com"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#d4a017] text-gray-700"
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
                    Country
                  </label>
                  <CountrySelect value={countryObj} onChange={setCountryObj} />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    City <span className="text-red-500">*</span>
                  </label>
                  <CitySelect
                    countryIso2={countryObj?.iso2}
                    value={city}
                    onChange={setCity}
                    required
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="text-red-600 text-sm -mt-2">{errorMsg}</p>
              )}

              {/* Apko Isme Azam Kis Jayaz Hajat K Liye Chahiye? */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Apko Isme Azam Kis Jayaz Hajat K Liye Chahiye? <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="Apni jayaz hajat, maqsad ya jis pareshani ke hal ke liye Ism-e-Azam chahiye yahan tafseel se likhein..."
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#d4a017] text-gray-700"
                />
              </div>

              {/* Privacy */}
              <div className="bg-yellow-50/60 border border-yellow-200/80 rounded-xl p-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={privacy}
                    onChange={(e) => setPrivacy(e.target.checked)}
                    className="accent-[#0055d4] w-5 h-5 mt-0.5 cursor-pointer"
                  />
                  <span className="text-sm font-medium text-gray-800">
                    Meri maloomat aur masla mukammal raaz (confidential) rakha jaye.
                  </span>
                </label>
              </div>

              {/* Submit */}
              <div className="text-center pt-4">
                {errorMsg && (
                  <p className="text-red-600 text-sm mb-3">{errorMsg}</p>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-[#0055d4] hover:bg-[#0042a6] disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold px-10 py-3.5 rounded-full shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                >
                  {isSubmitting ? 'Sending…' : 'Send Isme Azam Request'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default IsmEAzamPage;
