import type { PermissionCategory } from "@/lib/permissions";

export type TeamItem = {
  id: string;
  name: string;
  code: string;
  description: string | null;
  color: string;
  leaderId: string | null;
  leader: {
    id: string;
    name: string;
    email: string;
    avatarColor: string;
    title: string | null;
    role: string;
  } | null;
  members: {
    id: string;
    name: string;
    email: string;
    avatarColor: string;
    title: string | null;
    role: string;
  }[];
  memberCount: number;
  taskCount: number;
};

export type UserItem = {
  id: string;
  name: string;
  email: string;
  title: string | null;
  avatarColor: string;
  role: string;
  teamId: string | null;
  phone: string | null;
  zaloUserId?: string | null;
  zaloLinkedAt?: string | null;
  discordUserId?: string | null;
  discordUsername?: string | null;
  discordLinkedAt?: string | null;
  team: {
    id: string;
    name: string;
    code: string;
    color: string;
  } | null;
  createdAt: string;
  _count: {
    assignedTasks: number;
    createdTasks: number;
    memberships: number;
  };
};

export type RoleItem = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  color: string;
  isSystem: boolean;
  permissions: string[];
  userCount: number;
};

export interface UsersCacheData {
  users: UserItem[];
  teams: TeamItem[];
  roles: RoleItem[];
  categories: PermissionCategory[];
  currentUserId: string;
  currentUserRole: string;
}

export const USERS_CACHE_KEY = "kztek_users_page_data";

export const AVATAR_COLORS = [
  "#F05922",
  "#3B82F6",
  "#10B981",
  "#F59E0B",
  "#8B5CF6",
  "#EC4899",
  "#14B8A6",
  "#6366F1",
  "#06B6D4",
];
