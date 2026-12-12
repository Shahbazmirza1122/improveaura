import React, { createContext, useContext } from "react";
import { AdminSession } from "../lib/adminAuth";

// Gives deeply-nested admin components (e.g. MenuDisplayPicker, buried
// inside the page builder tree) access to the logged-in admin's session
// token for /api/admin/db/* writes, without threading it through every
// intermediate component that doesn't otherwise care about it.
const AdminSessionContext = createContext<AdminSession | null>(null);

export const AdminSessionProvider: React.FC<{ session: AdminSession | null; children: React.ReactNode }> = ({
  session,
  children,
}) => <AdminSessionContext.Provider value={session}>{children}</AdminSessionContext.Provider>;

export function useAdminSession(): AdminSession | null {
  return useContext(AdminSessionContext);
}
