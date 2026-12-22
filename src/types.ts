export interface AdminUserProfile {
  email: string;
  displayName: string | null;
  isAdmin: boolean;
}

export interface SurpriseLinkItem {
  id: string;
  uniqueCode: string;
  message: string;
  createdAt: string;
  isActive: boolean;
  isLocked: boolean;
  lockHint: string | null;
  recipientName: string | null;
  senderName: string | null;
}

export interface PublicSurpriseData {
  uniqueCode: string;
  isLocked: boolean;
  message?: string;
  lockHint?: string | null;
  recipientName?: string | null;
  senderName?: string | null;
  createdAt: string;
}
