import React, { useEffect } from 'react';
import { PartyPopper, X } from 'lucide-react';

interface EmailSentPopupProps {
  // The sent-to person's name, or null to hide the popup. Driving visibility
  // off this (rather than a separate boolean) means the caller never has to
  // juggle two pieces of state that could fall out of sync.
  recipientName: string | null;
  onClose: () => void;
}

// The "Congratulations! Your email has been sent to X" confirmation shown
// right after RequestEmailModal closes on a successful send. Kept as its
// own component/overlay (rather than a view inside the composer) because
// the composer is meant to be gone by the time this appears.
export const EmailSentPopup: React.FC<EmailSentPopupProps> = ({ recipientName, onClose }) => {
  useEffect(() => {
    if (!recipientName) return;
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [recipientName, onClose]);

  if (!recipientName) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-xs z-[60] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 text-center relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition cursor-pointer"
        >
          <X size={16} />
        </button>
        <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
          <PartyPopper size={26} />
        </div>
        <h3 className="text-lg font-bold text-gray-900 mb-1">Congratulations!</h3>
        <p className="text-sm text-gray-600">
          Your email has been sent to <span className="font-bold text-gray-900">{recipientName}</span>.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full px-4 py-2.5 rounded-lg text-sm font-bold bg-spirit-800 text-white hover:bg-spirit-700 transition cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
};

export default EmailSentPopup;
