export type ShareRole = "viewer" | "editor";
export type AccessRole = "owner" | ShareRole;

export type UserSummary = {
  id: string;
  email: string;
  name: string;
  avatar: string | null;
};

export type DocumentShareSummary = {
  id: string;
  role: ShareRole;
  user: UserSummary;
};

export type DocumentListItem = {
  id: string;
  title: string;
  updatedAt: string;
  createdAt: string;
  owner: UserSummary;
  role: AccessRole;
  /** Present on "Shared with Me" items */
  shareId?: string;
  /** DocumentShare.createdAt — when access was granted */
  sharedAt?: string;
};

export type DocumentDetail = {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
  createdAt: string;
  owner: UserSummary;
  role: AccessRole;
  shares: DocumentShareSummary[];
  canEdit: boolean;
  canShare: boolean;
};

export type CommentItem = {
  id: string;
  text: string;
  createdAt: string;
  user: UserSummary;
};
