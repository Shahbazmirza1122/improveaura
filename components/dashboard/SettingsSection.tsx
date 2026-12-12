import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { User as UserIcon, Mail, Lock, Loader2, CheckCircle2, AlertCircle, Eye, EyeOff } from 'lucide-react';

/** Read-only account info (name/email come from Supabase auth, not editable here) plus a change-password form. */
export const SettingsSection: React.FC = () => {
  const { user, updatePassword } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setStatus('error');
      setMessage('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatus('error');
      setMessage('Passwords do not match.');
      return;
    }

    setStatus('saving');
    const { error } = await updatePassword(newPassword);
    if (error) {
      setStatus('error');
      setMessage(error.message || 'Could not update your password. Please try again.');
    } else {
      setStatus('success');
      setMessage('Your password has been updated.');
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h3 className="font-sans font-extrabold text-sm uppercase tracking-wide text-spirit-900 mb-4">Account Info</h3>
        <div className="space-y-3">
          <div className="flex items-center gap-3 bg-slate-50 rounded-xl px-4 py-3">
            <UserIcon size={18} className="text-accent-600 shrink-0" />
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Name</p>
              <p className="text-sm font-bold text-spirit-900">{user?.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-slate-50 rounded-xl px-4 py-3">
            <Mail size={18} className="text-accent-600 shrink-0" />
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Email</p>
              <p className="text-sm font-bold text-spirit-900">{user?.email}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h3 className="font-sans font-extrabold text-sm uppercase tracking-wide text-spirit-900 mb-4">Change Password</h3>

        {status === 'success' && (
          <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0" />
            <span>{message}</span>
          </div>
        )}
        {status === 'error' && (
          <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full pl-11 pr-11 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-spirit-600"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={status === 'saving'}
            className="inline-flex items-center justify-center gap-2 bg-spirit-900 hover:bg-accent-600 text-white font-sans font-extrabold text-sm py-3 px-6 rounded-xl transition disabled:opacity-60"
          >
            {status === 'saving' ? <Loader2 size={16} className="animate-spin" /> : null}
            {status === 'saving' ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default SettingsSection;
