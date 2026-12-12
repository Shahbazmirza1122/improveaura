import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, CheckCircle2, Loader2, Sparkles, ArrowRight } from "lucide-react";
import { submitSpiritualRequest } from "../services/spiritualRequestService";

interface SpiritualRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SpiritualRequestModal: React.FC<SpiritualRequestModalProps> = ({ isOpen, onClose }) => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [motherName, setMotherName] = useState("");
  const [dob, setDob] = useState("");
  const [purpose, setPurpose] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (isOpen) {
      setIsSuccess(false);
      setErrorMsg("");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!fullName.trim()) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if (!email.trim()) {
      setErrorMsg("Please enter your email address.");
      return;
    }
    if (!motherName.trim()) {
      setErrorMsg("Please enter your mother's name.");
      return;
    }
    if (!dob) {
      setErrorMsg("Please select your date of birth.");
      return;
    }
    if (!purpose.trim()) {
      setErrorMsg("Please enter your spiritual solution purpose.");
      return;
    }
    if (!message.trim()) {
      setErrorMsg("Please write a brief message describing your request.");
      return;
    }

    setIsSubmitting(true);

    try {
      await submitSpiritualRequest({ fullName, email, motherName, dob, purpose, message });
      setIsSubmitting(false);
      setIsSuccess(true);
    } catch (err) {
      console.error(err);
      setIsSubmitting(false);
      setErrorMsg("Failed to submit your request. Please try again.");
    }
  };

  const handleClose = () => {
    setIsSuccess(false);
    setErrorMsg("");
    setFullName("");
    setEmail("");
    setMotherName("");
    setDob("");
    setPurpose("");
    setMessage("");
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/85 backdrop-blur-md transition-opacity"
        onClick={handleClose}
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-lg max-h-[92vh] flex flex-col">
        <div className="bg-white rounded-xl shadow-2xl overflow-hidden animate-fade-in-up border border-slate-100 flex flex-col max-h-full">
          {/* Header — same style as Donation Modal */}
          <div className="shrink-0 bg-gradient-to-r from-spirit-900 via-spirit-700 to-spirit-600 px-4 sm:px-6 py-3 grid grid-cols-3 items-center gap-2 text-white">
            <div />
            <div className="flex justify-center min-w-0">
              <img src="/logo.png" alt="Improveaura" className="h-9 sm:h-10 w-auto shrink-0" />
            </div>
            <div />
          </div>

          {/* Content */}
          <div className="p-5 sm:p-6 overflow-y-auto flex-1 min-h-0">
            {isSuccess ? (
              <div className="py-6 px-3 text-center space-y-4">
                <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-600 shadow-inner">
                  <CheckCircle2 size={40} />
                </div>
                <h4 className="text-2xl font-serif font-bold text-slate-800">
                  Request Received!
                </h4>
                <p className="text-sm font-semibold text-emerald-700">
                  Your request for <span className="font-bold">{purpose}</span> has been
                  successfully submitted and recorded in admin records.
                </p>
                <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                  Our spiritual team will review your request and reach out to you soon, In Sha Allah.
                </p>
                <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                  We have also sent a confirmation email to your inbox. If you don't see it
                  within a few minutes, please check your Spam or Junk folder and kindly mark
                  it as "Not Spam" so our messages reach you directly.
                </p>
                <div className="pt-2 flex justify-center">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="bg-spirit-700 hover:bg-spirit-800 text-white font-bold py-2.5 px-6 rounded-full text-xs shadow-md transition"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="text-center mb-1">
                  <h4 className="text-lg font-serif font-bold text-slate-800 flex items-center justify-center gap-2">
                    <Sparkles size={16} className="text-spirit-700" />
                    Personalized Spiritual Solution
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Share a few details below and our team will guide you with a tailored solution.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Muhammad Ahmed"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-spirit-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. you@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-spirit-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                      Mother's Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Fatima Begum"
                      value={motherName}
                      onChange={(e) => setMotherName(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-spirit-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                      Date of Birth <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-spirit-600 text-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                      Spiritual Solution Purpose <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Health, Marriage, Protection"
                      value={purpose}
                      onChange={(e) => setPurpose(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-spirit-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Your Message <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Describe your situation or specific request in detail..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-spirit-600 resize-none"
                  ></textarea>
                </div>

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
                      <span>Sending Request...</span>
                    </>
                  ) : (
                    <>
                      <span>Send Request</span>
                      <ArrowRight size={14} />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Floating Close Button */}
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

export default SpiritualRequestModal;
