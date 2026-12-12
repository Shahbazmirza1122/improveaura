import React, { useState } from "react";
import { Settings, KeyRound, UserPlus, LogOut, Crown, Share2 } from "lucide-react";
import { AdminSession } from "../lib/adminAuth";
import { AdminAccessManager } from "./AdminAccessManager";
import { ChangePasswordForm } from "./ChangePasswordForm";
import { SocialLinksManager } from "./SocialLinksManager";

interface SettingsTabProps {
  session: AdminSession;
  onLogout: () => void;
  onNotification?: (msg: string) => void;
}

type SettingsSubTab = "password" | "invite" | "social";

export const SettingsTab: React.FC<SettingsTabProps> = ({ session, onLogout, onNotification }) => {
  const [subTab, setSubTab] = useState<SettingsSubTab>("password");

  const tabs: { key: SettingsSubTab; label: string; icon: React.ElementType }[] = [
    { key: "password", label: "Change Password", icon: KeyRound },
    { key: "social", label: "Social Links", icon: Share2 },
    ...(session.isOwner ? [{ key: "invite" as SettingsSubTab, label: "Invite Users", icon: UserPlus }] : []),
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center gap-2.5">
        <span className="w-9 h-9 rounded-xl bg-spirit-100 text-spirit-900 flex items-center justify-center shadow-xs">
          <Settings className="w-5 h-5 text-spirit-700" />
        </span>
        <div>
          <h1 className="text-2xl font-serif font-bold text-gray-900">Settings</h1>
          <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
            <span className="truncate">{session.email}</span>
            {session.isOwner && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                <Crown size={10} /> Owner
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Horizontal tab bar */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center overflow-x-auto border-b border-gray-100">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSubTab(tab.key)}
              className={`flex items-center gap-2 px-5 py-4 text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${
                subTab === tab.key
                  ? "border-spirit-900 text-spirit-900"
                  : "border-transparent text-gray-400 hover:text-gray-600"
              }`}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          ))}
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-2 px-5 py-4 text-sm font-bold whitespace-nowrap border-b-2 border-transparent text-red-500 hover:text-red-700 hover:bg-red-50 transition-colors ml-auto"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>

        <div className={subTab === "password" ? "p-6" : ""}>
          {subTab === "password" && (
            <ChangePasswordForm session={session} onNotification={onNotification} />
          )}
          {subTab === "social" && (
            <SocialLinksManager onNotification={onNotification} />
          )}
          {subTab === "invite" && session.isOwner && (
            <AdminAccessManager session={session} onNotification={onNotification} />
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsTab;
