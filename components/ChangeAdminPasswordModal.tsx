import React from "react";
import { X, KeyRound } from "lucide-react";
import { AdminSession } from "../lib/adminAuth";
import { ChangePasswordForm } from "./ChangePasswordForm";

interface ChangeAdminPasswordModalProps {
  session: AdminSession;
  forced?: boolean;
  onClose: () => void;
  onNotification?: (msg: string) => void;
}

export const ChangeAdminPasswordModal: React.FC<ChangeAdminPasswordModalProps> = ({
  session,
  forced,
  onClose,
  onNotification,
}) => {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={forced ? undefined : onClose} />
      <div className="relative bg-white rounded-3xl max-w-sm w-full shadow-2xl border border-spirit-200 z-10 p-6 sm:p-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-spirit-100 text-spirit-900 flex items-center justify-center">
              <KeyRound size={18} className="text-spirit-700" />
            </span>
            <h3 className="font-serif font-bold text-lg text-spirit-950">Change Password</h3>
          </div>
          {!forced && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {forced && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3 mb-5">
            You're using a temporary password. Please set a new one to continue.
          </p>
        )}

        <ChangePasswordForm session={session} onSuccess={onClose} onNotification={onNotification} />
      </div>
    </div>
  );
};

export default ChangeAdminPasswordModal;
