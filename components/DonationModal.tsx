import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Heart,
  X,
  Copy,
  Check,
  UploadCloud,
  CheckCircle2,
  Loader2,
  Lock,
  ArrowRight,
  ArrowLeft,
  Landmark,
  MessageCircle,
  HeartHandshake,
  BookMarked,
  Sparkles,
  Droplet,
  Pill,
  ShoppingBasket,
  GraduationCap,
  Flower2,
} from "lucide-react";
import {
  getDonationSettings,
  submitDonation,
  DonationSettings,
  DEFAULT_DONATION_SETTINGS,
} from "../services/donationService";
import { PhoneInput, isPhoneNumberValid } from "./PhoneInput";
import { DEFAULT_COUNTRY, CountryCode } from "../data/countryCodes";

interface DonationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface DonationPurpose {
  id: string;
  title: string;
  tagline: string;
  icon: React.ElementType;
  color: string;
}

const DONATION_PURPOSES: DonationPurpose[] = [
  {
    id: "General Charity",
    title: "General Charity",
    tagline: "Wherever the need is greatest",
    icon: HeartHandshake,
    color: "rose",
  },
  {
    id: "Quran Preservation",
    title: "Quran Preservation",
    tagline: "Protect sacred Quranic pages",
    icon: BookMarked,
    color: "emerald",
  },
  {
    id: "Spiritual Guidance",
    title: "Spiritual Guidance",
    tagline: "Free consultations & Istikhara support",
    icon: Sparkles,
    color: "indigo",
  },
  {
    id: "Medical Emergency",
    title: "Medical Emergency",
    tagline: "Blood & patient assistance",
    icon: Droplet,
    color: "red",
  },
  {
    id: "Herbal Medicine",
    title: "Herbal Medicine",
    tagline: "Free Hikmat remedies for patients",
    icon: Pill,
    color: "teal",
  },
  {
    id: "Food & Ration",
    title: "Food & Ration",
    tagline: "Monthly support for needy families",
    icon: ShoppingBasket,
    color: "amber",
  },
  {
    id: "Education Outreach",
    title: "Education Outreach",
    tagline: "Sponsor spiritual & educational learning",
    icon: GraduationCap,
    color: "sky",
  },
  {
    id: "In Loving Memory",
    title: "In Loving Memory",
    tagline: "Sadaqah Jariya for a departed loved one",
    icon: Flower2,
    color: "violet",
  },
];

const PURPOSE_COLOR_STYLES: Record<string, { ring: string; iconBg: string; iconText: string }> = {
  rose: { ring: "border-rose-400 bg-rose-50 ring-1 ring-rose-300", iconBg: "bg-rose-100", iconText: "text-rose-600" },
  emerald: { ring: "border-emerald-400 bg-emerald-50 ring-1 ring-emerald-300", iconBg: "bg-emerald-100", iconText: "text-emerald-600" },
  indigo: { ring: "border-indigo-400 bg-indigo-50 ring-1 ring-indigo-300", iconBg: "bg-indigo-100", iconText: "text-indigo-600" },
  red: { ring: "border-red-400 bg-red-50 ring-1 ring-red-300", iconBg: "bg-red-100", iconText: "text-red-600" },
  teal: { ring: "border-teal-400 bg-teal-50 ring-1 ring-teal-300", iconBg: "bg-teal-100", iconText: "text-teal-600" },
  amber: { ring: "border-amber-400 bg-amber-50 ring-1 ring-amber-300", iconBg: "bg-amber-100", iconText: "text-amber-600" },
  sky: { ring: "border-sky-400 bg-sky-50 ring-1 ring-sky-300", iconBg: "bg-sky-100", iconText: "text-sky-600" },
  violet: { ring: "border-violet-400 bg-violet-50 ring-1 ring-violet-300", iconBg: "bg-violet-100", iconText: "text-violet-600" },
};

export const DonationModal: React.FC<DonationModalProps> = ({ isOpen, onClose }) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [purpose, setPurpose] = useState<DonationPurpose | null>(null);
  const [settings, setSettings] = useState<DonationSettings>(DEFAULT_DONATION_SETTINGS);
  const [selectedMethod, setSelectedMethod] = useState<"jazzcash" | "easypaisa" | "bank" | "card">("jazzcash");
  const [donorName, setDonorName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneCountry, setPhoneCountry] = useState<CountryCode>(DEFAULT_COUNTRY);
  const [phoneError, setPhoneError] = useState("");
  const [amount, setAmount] = useState<string>("1000");
  const [transactionId, setTransactionId] = useState("");
  const [notes, setNotes] = useState("");
  const [proofScreenshot, setProofScreenshot] = useState<string | null>(null);
  const [proofFileName, setProofFileName] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Card specific state (for overseas)
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvc, setCardCvc] = useState("");

  useEffect(() => {
    if (isOpen) {
      getDonationSettings().then((s) => setSettings(s));
      setIsSuccess(false);
      setErrorMsg("");
      setStep(1);
      setPurpose(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSelectPurpose = (p: DonationPurpose) => {
    setPurpose(p);
    setStep(2);
  };

  const handleCopy = (text: string, key: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleScreenshotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMsg("Please upload an image file (screenshot of your payment receipt).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("Image size must be less than 5MB.");
      return;
    }

    setErrorMsg("");
    setProofFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setProofScreenshot(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!donorName.trim()) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if (!phone.trim()) {
      setErrorMsg("Please enter your phone / WhatsApp number.");
      return;
    }
    if (!isPhoneNumberValid(phoneCountry, phone)) {
      const expected = phoneCountry.lengths.join(" or ");
      setPhoneError(`Enter a valid ${expected}-digit number for ${phoneCountry.name}.`);
      setErrorMsg("Please correct your phone / WhatsApp number before submitting.");
      return;
    }
    setPhoneError("");
    if (!amount || parseFloat(amount) <= 0) {
      setErrorMsg("Please enter a valid donation amount.");
      return;
    }

    // For manual transfer methods, require proof screenshot
    if (selectedMethod !== "card" && !proofScreenshot) {
      setErrorMsg("Please upload your payment receipt / screenshot.");
      return;
    }

    setIsSubmitting(true);

    try {
      await submitDonation({
        donorName,
        email: email.trim() || undefined,
        phone: `+${phoneCountry.dialCode}${phone}`,
        amount,
        currency: selectedMethod === "card" ? "USD" : "PKR",
        paymentMethod: selectedMethod,
        purpose: purpose?.title || "General Charity",
        proofScreenshot: proofScreenshot || undefined,
        transactionId: transactionId.trim() || undefined,
        notes: notes.trim() || (selectedMethod === "card" ? `Card ending: ${cardNumber.slice(-4)}` : undefined),
      });

      setIsSubmitting(false);
      setIsSuccess(true);
    } catch (err) {
      console.error(err);
      setIsSubmitting(false);
      setErrorMsg("Failed to submit donation. Please try again.");
    }
  };

  const handleClose = () => {
    setIsSuccess(false);
    setErrorMsg("");
    setProofScreenshot(null);
    setProofFileName("");
    setTransactionId("");
    setDonorName("");
    setEmail("");
    setPhone("");
    setPhoneCountry(DEFAULT_COUNTRY);
    setPhoneError("");
    setStep(1);
    setPurpose(null);
    onClose();
  };

  const activeNumber =
    selectedMethod === "jazzcash"
      ? settings.jazzcashNumber
      : selectedMethod === "easypaisa"
      ? settings.easypaisaNumber
      : settings.bankIban;

  const activeTitle =
    selectedMethod === "jazzcash"
      ? settings.jazzcashTitle
      : selectedMethod === "easypaisa"
      ? settings.easypaisaTitle
      : settings.bankAccountTitle;

  const whatsappShareUrl = `https://wa.me/${settings.whatsappNumber.replace(
    /\D/g,
    ""
  )}?text=${encodeURIComponent(
    `Assalam o Alaikum!\nI have made a donation on the Improveaura platform.\nName: ${donorName}\nPurpose: ${
      purpose?.title || "General Charity"
    }\nAmount: ${amount} ${
      selectedMethod === "card" ? "USD" : "PKR"
    }\nPayment Method: ${selectedMethod.toUpperCase()}\nTransaction ID: ${transactionId || "N/A"}`
  )}`;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/85 backdrop-blur-md transition-opacity"
        onClick={handleClose}
      />

      {/* Modal Container (positioning wrapper — left un-clipped so the close button can float half-outside) */}
      <div className="relative w-full max-w-3xl max-h-[92vh] flex flex-col">
        <div className="bg-white rounded-xl shadow-2xl overflow-hidden animate-fade-in-up border border-slate-100 flex flex-col max-h-full">
          {/* Header — logo centered, subtitle right, single line */}
          <div className="shrink-0 bg-gradient-to-r from-spirit-900 via-spirit-700 to-spirit-600 px-4 sm:px-6 py-3 grid grid-cols-3 items-center gap-2 text-white">
            <div />
            <div className="flex justify-center min-w-0">
              <img src="/logo.png" alt="Improveaura" className="h-9 sm:h-10 w-auto shrink-0" />
            </div>
            <p className="hidden sm:block text-[11px] text-spirit-100 text-right truncate min-w-0">
              Support Free Consultations &amp; Spiritual Sanctuary
            </p>
          </div>

          {/* Content */}
          <div className="p-5 sm:p-6 overflow-y-auto flex-1 min-h-0">
          {isSuccess ? (
            <div className="py-6 px-3 text-center space-y-4">
              <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-600 shadow-inner">
                <CheckCircle2 size={40} />
              </div>
              <h4 className="text-2xl font-serif font-bold text-slate-800">
                JazakAllah Khayran!
              </h4>
              <p className="text-sm font-semibold text-emerald-700">
                Your donation of ({amount} {selectedMethod === "card" ? "USD" : "PKR"}) for{" "}
                <span className="font-bold">{purpose?.title || "General Charity"}</span> has been
                successfully received and recorded in admin records.
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                May Allah accept your Sadaqah, and shower His blessings upon your wealth, health, and family. Ameen.
              </p>
              {email.trim() && (
                <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                  We have also sent a confirmation email to your inbox. If you don't see it
                  within a few minutes, please check your Spam or Junk folder and kindly mark
                  it as "Not Spam" so our messages reach you directly.
                </p>
              )}

              {/* WhatsApp direct confirmation button */}
              <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
                <a
                  href={whatsappShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1fb855] text-white font-bold py-2.5 px-5 rounded-full text-xs shadow-md transition"
                >
                  <MessageCircle size={16} />
                  <span>Send Receipt via WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={handleClose}
                  className="bg-spirit-700 hover:bg-spirit-800 text-white font-bold py-2.5 px-6 rounded-full text-xs shadow-md transition"
                >
                  Done
                </button>
              </div>
            </div>
          ) : step === 1 ? (
            <div className="space-y-4">
              <div className="text-center">
                <h4 className="text-lg font-serif font-bold text-slate-800">
                  Choose Your Purpose of Donation
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Select a cause below and your contribution will go directly towards it, In Sha Allah.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {DONATION_PURPOSES.map((p) => {
                  const Icon = p.icon;
                  const colorStyle = PURPOSE_COLOR_STYLES[p.color];
                  const isSelected = purpose?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectPurpose(p)}
                      className={`group text-left p-3 rounded-xl border-2 transition-all flex items-start gap-3 cursor-pointer hover:shadow-md hover:-translate-y-0.5 ${
                        isSelected ? colorStyle.ring : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${colorStyle.iconBg} ${colorStyle.iconText}`}
                      >
                        <Icon size={18} />
                      </div>
                      <div className="min-w-0">
                        <span className="block text-xs font-bold text-slate-800 leading-tight">
                          {p.title}
                        </span>
                        <span className="block text-[11px] text-slate-500 leading-snug mt-0.5">
                          {p.tagline}
                        </span>
                      </div>
                      <ArrowRight
                        size={14}
                        className="ml-auto mt-1 shrink-0 text-slate-300 group-hover:text-slate-500 transition-colors"
                      />
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-center gap-2 text-[10px] text-slate-400 font-semibold pt-1">
                <Lock size={12} className="text-emerald-600" />
                <span>100% Confidential &amp; Secure • Admin Verifiable</span>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-2.5">
              {/* Selected Purpose Chip */}
              {purpose && (
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="w-full flex items-center justify-between gap-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl px-3 py-1.5 transition cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <ArrowLeft size={13} className="text-slate-400 shrink-0" />
                    <span
                      className={`w-6 h-6 rounded-xl flex items-center justify-center shrink-0 ${PURPOSE_COLOR_STYLES[purpose.color].iconBg} ${PURPOSE_COLOR_STYLES[purpose.color].iconText}`}
                    >
                      <purpose.icon size={13} />
                    </span>
                    <span className="text-xs font-bold text-slate-700 truncate">{purpose.title}</span>
                  </span>
                  <span className="text-[11px] font-bold text-spirit-700 shrink-0">Change</span>
                </button>
              )}

              {/* Payment Methods — single line */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Select Donation Method:
                </label>
                <div className="grid grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedMethod("jazzcash")}
                    className={`py-2 px-1 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
                      selectedMethod === "jazzcash"
                        ? "bg-red-50 border-red-500 shadow-sm ring-1 ring-red-400"
                        : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                    }`}
                  >
                    <img src="/payment-logos/jazzcash.png" alt="JazzCash" className="h-8 w-auto object-contain" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedMethod("easypaisa")}
                    className={`py-2 px-1 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
                      selectedMethod === "easypaisa"
                        ? "bg-emerald-50 border-emerald-500 shadow-sm ring-1 ring-emerald-400"
                        : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                    }`}
                  >
                    <img src="/payment-logos/easypaisa.png" alt="EasyPaisa" className="h-8 w-auto object-contain" />
                  </button>

                  {settings.cardEnabled && (
                    <button
                      type="button"
                      onClick={() => setSelectedMethod("card")}
                      className={`py-2 px-1 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
                        selectedMethod === "card"
                          ? "bg-indigo-50 border-indigo-500 shadow-sm ring-1 ring-indigo-400"
                          : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                      }`}
                    >
                      <img src="/payment-logos/card.png" alt="Overseas Card" className="h-8 w-auto object-contain" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedMethod("bank")}
                    className={`py-2 px-1 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
                      selectedMethod === "bank"
                        ? "bg-blue-50 border-blue-500 text-blue-700 font-bold shadow-sm ring-1 ring-blue-400"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 text-xs"
                    }`}
                  >
                    <Landmark size={22} className={selectedMethod === "bank" ? "text-blue-600" : ""} />
                    <span className="text-[11px]">Bank</span>
                  </button>
                </div>
              </div>

              {/* Donor Details — single line */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Muhammad Ahmed"
                    value={donorName}
                    onChange={(e) => setDonorName(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-spirit-600"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="Optional — for a confirmation"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-spirit-600"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    WhatsApp <span className="text-red-500">*</span>
                  </label>
                  <PhoneInput
                    country={phoneCountry}
                    value={phone}
                    onCountryChange={(c) => {
                      setPhoneCountry(c);
                      setPhoneError("");
                    }}
                    onValueChange={(digits) => {
                      setPhone(digits);
                      setPhoneError("");
                    }}
                    onBlurValidate={() => {
                      if (phone && !isPhoneNumberValid(phoneCountry, phone)) {
                        const expected = phoneCountry.lengths.join(" or ");
                        setPhoneError(`Enter a valid ${expected}-digit number for ${phoneCountry.name}.`);
                      }
                    }}
                    placeholder="0300 1234567"
                    required
                    error={phoneError}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Amount ({selectedMethod === "card" ? "USD $" : "PKR"}) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder={selectedMethod === "card" ? "50" : "1000"}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-spirit-600"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Transaction ID
                  </label>
                  <input
                    type="text"
                    placeholder="Optional"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono outline-none focus:border-spirit-600"
                  />
                </div>
              </div>

              {/* Payment Screenshot + Account Details */}
              {selectedMethod !== "card" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Payment Receipt Screenshot */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                      Payment Receipt Screenshot <span className="text-red-500">*</span>
                    </label>
                    <label
                      htmlFor="donation-screenshot-input"
                      className="border-2 border-dashed border-slate-300 hover:border-spirit-600 rounded-xl p-2 h-[calc(100%-16px)] flex flex-col items-center justify-center gap-1 cursor-pointer bg-slate-50 transition"
                    >
                      {proofScreenshot ? (
                        <div className="flex items-center gap-3 w-full">
                          <img
                            src={proofScreenshot}
                            alt="Receipt Preview"
                            className="w-10 h-10 object-cover rounded-xl border border-slate-200 shrink-0"
                          />
                          <div className="text-left overflow-hidden flex-1">
                            <span className="text-xs font-bold text-slate-800 block truncate">
                              {proofFileName}
                            </span>
                            <span className="text-[11px] text-emerald-600 font-semibold block">
                              ✓ Image attached (click to change)
                            </span>
                          </div>
                        </div>
                      ) : (
                        <>
                          <UploadCloud size={20} className="text-slate-400" />
                          <span className="text-xs font-bold text-slate-700">
                            Upload Receipt Screenshot Here
                          </span>
                          <span className="text-[10px] text-slate-400">
                            (PNG, JPG, JPEG — Max 5MB)
                          </span>
                        </>
                      )}
                      <input
                        id="donation-screenshot-input"
                        type="file"
                        accept="image/*"
                        onChange={handleScreenshotChange}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {/* Account Details Box */}
                  <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl p-2.5 space-y-1 relative">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-500 pb-1 border-b border-slate-200">
                      <span className="uppercase tracking-wider">
                        {selectedMethod === "jazzcash"
                          ? "JazzCash Account"
                          : selectedMethod === "easypaisa"
                          ? "EasyPaisa Account"
                          : `${settings.bankName}`}
                      </span>
                      <span className="text-[10px] text-emerald-600 font-semibold">Active</span>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-500 font-medium">Account Title:</span>
                      <span className="font-bold text-slate-800">{activeTitle}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2 bg-white p-1.5 rounded-xl border border-slate-200">
                      <div className="min-w-0">
                        <span className="block text-[10px] text-slate-400 uppercase font-semibold">
                          {selectedMethod === "bank" ? "IBAN / Account Number" : "Mobile / Account Number"}
                        </span>
                        <span className="font-mono font-bold text-sm text-slate-900 select-all truncate block">
                          {activeNumber}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(activeNumber, "acc_num")}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-spirit-700 hover:bg-spirit-800 text-white text-xs font-bold transition cursor-pointer shrink-0"
                      >
                        {copiedKey === "acc_num" ? (
                          <>
                            <Check size={13} className="text-emerald-300" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy size={13} />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>

                    {selectedMethod === "jazzcash" && settings.jazzcashTillId && (
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-500">Till ID (if required):</span>
                        <span className="font-mono font-bold text-slate-700">{settings.jazzcashTillId}</span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Overseas Card Info */
                <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3 space-y-2.5 text-xs text-indigo-950">
                  <p className="font-semibold text-indigo-900">
                    Overseas / International Card Details:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Name on Card"
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl text-xs outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Card Number"
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl text-xs font-mono outline-none"
                    />
                    <input
                      type="text"
                      placeholder="MM/YY"
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl text-xs font-mono outline-none"
                    />
                    <input
                      type="text"
                      placeholder="CVC"
                      maxLength={4}
                      value={cardCvc}
                      onChange={(e) => setCardCvc(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl text-xs font-mono outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Error Message */}
              {errorMsg && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-2.5 rounded-xl font-medium">
                  {errorMsg}
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-gradient-to-r from-spirit-600 via-spirit-700 to-spirit-800 hover:from-spirit-700 hover:to-spirit-900 text-white font-bold py-2.5 px-4 rounded-xl shadow-lg transition-all transform active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="animate-spin w-4 h-4" />
                    <span>Submitting Donation...</span>
                  </>
                ) : (
                  <>
                    <Heart size={16} className="fill-current text-white" />
                    <span>Confirm &amp; Submit Donation</span>
                    <ArrowRight size={14} />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
        </div>

        {/* Floating Close Button — half on the card, half outside it */}
        <button
          onClick={handleClose}
          aria-label="Close"
          className="absolute -top-3.5 -right-3.5 w-9 h-9 rounded-full bg-white border border-slate-200 shadow-lg flex items-center justify-center text-slate-500 hover:text-red-600 hover:border-red-300 transition cursor-pointer z-20"
        >
          <X size={17} />
        </button>
      </div>
    </div>,
    document.body
  );
};

export default DonationModal;
