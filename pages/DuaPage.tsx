import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { incrementLiveDuaCounter } from '../services/prayCommunityService';
import { submitToGoogleSheet } from '../services/sheetService';
import { PhoneInput, isPhoneNumberValid } from '../components/PhoneInput';
import { CountrySelect } from '../components/CountrySelect';
import { CitySelect } from '../components/CitySelect';
import { DEFAULT_COUNTRY, CountryCode } from '../data/countryCodes';

interface ExtraPersonDua {
  id: number;
  name: string;
  mothersName: string;
}

const DuaPage: React.FC = () => {
  const [name, setName] = useState('');
  const [mothersName, setMothersName] = useState('');

  // Extra persons (up to 5 family members)
  const [extraPersons, setExtraPersons] = useState<ExtraPersonDua[]>([]);
  const nextId = React.useRef(1);

  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [whatsappCountry, setWhatsappCountry] = useState<CountryCode>(DEFAULT_COUNTRY);
  const [whatsappError, setWhatsappError] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneCountry, setPhoneCountry] = useState<CountryCode>(DEFAULT_COUNTRY);
  const [phoneError, setPhoneError] = useState('');
  const [countryObj, setCountryObj] = useState<CountryCode | null>(null);
  const [city, setCity] = useState('');
  const [duaText, setDuaText] = useState('');
  const [privacy, setPrivacy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const addPerson = () => {
    if (extraPersons.length >= 5) return;
    setExtraPersons(prev => [
      ...prev,
      {
        id: nextId.current++,
        name: '',
        mothersName: '',
      },
    ]);
  };

  const removePerson = (id: number) => {
    setExtraPersons(prev => prev.filter(p => p.id !== id));
  };

  const updatePerson = (id: number, patch: Partial<ExtraPersonDua>) => {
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

    const payload = {
      "Full Name": name,
      "Mother's Name": mothersName,
      "Email Address": email,
      "WhatsApp Number": `+${whatsappCountry.dialCode}${whatsapp}`,
      "Phone Number": phone ? `+${phoneCountry.dialCode}${phone}` : '',
      Country: countryObj?.name || '',
      "City": city,
      "Dua Text": duaText,
      "Extra Persons": JSON.stringify(extraPersons),
      "Requesting Service": "Dua Program"
    };

    try {
      await submitToGoogleSheet("Prayer Requests", payload);
    } catch (err) {
      console.warn("Dua submit sheet notice:", err);
    }

    try {
      await incrementLiveDuaCounter();
    } catch (err) {
      console.warn("Live dua counter notice:", err);
    }

    setSubmitted(true);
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
            <pattern id="geo-dua" width="60" height="60" patternUnits="userSpaceOnUse">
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
          <rect width="100%" height="100%" fill="url(#geo-dua)" />
        </svg>

        <div className="relative z-10 w-full max-w-[1700px] 2xl:max-w-[1850px] mx-auto px-4 sm:px-8 lg:px-12 py-16 flex flex-col items-center text-center">
          <Link
            to="/"
            className="self-start text-[#d4a017] hover:text-yellow-300 text-sm font-medium mb-8 flex items-center gap-1 transition-colors"
          >
            ← Back to Home
          </Link>

          <div className="text-5xl mb-4">🤲</div>
          <h1 className="text-4xl md:text-6xl font-bold mb-4 tracking-wide font-serif">
            Dua Program
          </h1>
          <div className="w-24 h-1 bg-[#d4a017] rounded-full mb-6" />
          <p className="text-lg text-blue-200 max-w-2xl">
            Bargah-e-Ilahi mein khas dua ki qubooliyat aur rohani shifa ka waseela
          </p>
        </div>
      </section>

      <div className="w-full max-w-[1700px] 2xl:max-w-[1850px] mx-auto px-4 sm:px-8 lg:px-12 py-12 space-y-12">
        {/* Fazilat Card - Full Width */}
        <div className="w-full bg-white rounded-2xl shadow-xl border border-gray-100 p-6 sm:p-10 lg:p-12">
          <h2 className="text-2xl font-bold text-[#0a1428] mb-6 flex items-center gap-3">
            <span className="text-[#d4a017]">✦</span> Dua ki Azmat aur Fazilat
          </h2>

          <div className="space-y-4 text-gray-700 leading-relaxed text-base">
            <p>
              <strong className="text-[#0a1428]">Dua momin ka hathyar hai.</strong> Quran-e-Pak mein Allah Ta'ala irshad farmata hai:
              <em className="text-[#d4a017]"> "Aur tumhare Rabb ne farmaya ke Mujhe pukaro, Main tumhari dua qubool karunga" </em> (Surah Ghafir: 60).
              Dua sirf alfaz ka majmua nahi, balke dil ki aah aur bande ki apne Khaliq ke samne be-basi ka izhar hai.
            </p>
            <p>
              Hadees-e-Mubaraka mein farmaya gaya: <em className="text-[#d4a017]">"Dua ibadat ka maghz (rooh) hai."</em> Jab banda har taraf se mayus ho kar apne Rabb ke aagay hath phailata hai to Rehmat-e-Khudaandi josh mein aati hai aur mushkilaat ke band darwaze khul jate hain.
            </p>
            <p>
              Buzurgan-e-Deen aur ahl-e-ilm ki duaon mein khas taseer hoti hai. Hamari bazm-e-dua mein har jummah aur khas auqat mein rohani wazaif aur masail ke hal ke liye bargaining ki jati hai. Bimari, pareshani, rizq ki tangi ya gharelu larai jhagray — har maslay ka hal Allah ke zikr aur dua mein pinhan hai.
            </p>
            <p>
              Aap apne sath sath apne 5 family members ka naam bhi is dua program mein shamil karwa sakte hain. Aap ki tamam maloomat mukammal raaz mein rakhi jayengi.
            </p>
          </div>
        </div>

        {/* Dua Program Form - Centered & Compact */}
        <div className="w-full max-w-3xl mx-auto bg-white rounded-2xl shadow-xl border border-gray-100 p-6 sm:p-10 lg:p-12">
          <h2 className="text-2xl font-bold text-[#0a1428] mb-8 flex items-center gap-3 font-serif">
            <span className="text-[#d4a017]">✦</span> Dua Program Form
          </h2>

          {submitted ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-6">🤲</div>
              <div className="bg-green-50 border border-green-200 rounded-2xl p-8 max-w-md mx-auto">
                <h3 className="text-xl font-bold text-green-800 mb-3">JazakAllah Khair!</h3>
                <p className="text-green-700 leading-relaxed">
                  Aap ki dua request receive ho gayi hai. Hamare khas dua session mein aap ke aur aap ke azeezon ke naam shamil kiye jayenge aur jald hi rabta kiya jaye ga.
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
                    onChange={(e) => setMothersName(e.target.value)}
                    placeholder="Walida ka naam likhein"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#d4a017] text-gray-700"
                  />
                </div>
              </div>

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
                    Additional Family Member {idx + 1}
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
                        placeholder="Unki walida ka naam"
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#d4a017] text-gray-700 bg-white"
                      />
                    </div>
                  </div>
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

              {/* Contact info: Email, WhatsApp, Phone, City/Country */}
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

              {/* Write your Dua/Pray Here */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Write your Dua/Pray Here <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  value={duaText}
                  onChange={(e) => setDuaText(e.target.value)}
                  placeholder="Apni dua, maqsad ya jo hajat hai yahan tafseel se likhein..."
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
                    className="accent-[#0055d4] w-5 h-5 mt-0.5"
                  />
                  <span className="text-sm font-medium text-gray-800">
                    Meri maloomat aur masla mukammal raaz (confidential) rakha jaye.
                  </span>
                </label>
              </div>

              {/* Submit */}
              <div className="text-center pt-4">
                <button
                  type="submit"
                  className="bg-[#0055d4] hover:bg-[#0042a6] text-white font-bold px-10 py-3.5 rounded-full shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                >
                  Send Pray Request
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default DuaPage;
