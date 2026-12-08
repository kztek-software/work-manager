"use client";

import type { LucideIcon } from "lucide-react";
import { prefetchTab } from "@/lib/tab-cache";
import type { UserLite } from "@/lib/types";

export type ProjectLite = {
  id: string;
  name: string;
  key: string;
  status?: string;
};

export type ProjectInfo = {
  id: string;
  name: string;
  key: string;
  status?: string;
  members: {
    id: string;
    role: string;
    user: UserLite & { team?: { name: string; color: string } | null };
  }[];
};

export type NavItemDef = {
  href: string;
  label: string;
  icon: LucideIcon;
  visible?: boolean;
};

export type TeamData = {
  id: string;
  name: string;
  code: string;
  color: string;
  members: {
    id: string;
    name: string;
    email: string;
    avatarColor: string;
    title: string | null;
  }[];
};

export type UserData = {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  title: string | null;
  teamId: string | null;
  team?: { id: string; name: string; code: string; color: string } | null;
};

const PROJECT_GRADIENTS = [
  "from-orange-500 to-amber-600",
  "from-blue-600 to-indigo-600",
  "from-emerald-500 to-teal-600",
  "from-purple-600 to-pink-600",
  "from-[#F05922] to-[#251C53]",
  "from-cyan-500 to-blue-600",
];

export const LEGACY_BOARD_HREF = /^\/projects\/[^/]+\/board$/;

export function pinKeyOf(href: string): string {
  if (LEGACY_BOARD_HREF.test(href) || href.startsWith("/board")) return "/board";
  if (href.startsWith("/my-work")) return "/my-work";
  if (href.endsWith("/my-stats")) return "workspace:my-stats";
  const match = href.match(/^\/projects\/[^/]+\/([a-z0-9-]+)$/);
  if (match) return `project:${match[1]}`;
  return href;
}

export function getProjectGradient(key: string): string {
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = key.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PROJECT_GRADIENTS[Math.abs(hash) % PROJECT_GRADIENTS.length];
}

export function getCurrentPageLabel(pathname: string, projectId: string): string {
  if (pathname.startsWith("/my-work")) return "Việc Của Tôi";
  if (pathname === "/board" || pathname.startsWith("/board")) return "Board Công Việc";
  if (pathname === "/timesheet") return "Bảng Giờ Công (Timesheet)";
  if (pathname === "/portfolio") return "Tổng Quan Dự Án & Mục Tiêu";
  if (pathname === "/automations") return "Tự Động Hóa (Automation)";
  if (pathname === "/security") return "Bảo Mật Doanh Nghiệp";
  if (pathname.endsWith("/sprints")) return "Sprints & Kế Hoạch";
  if (pathname.endsWith("/reports")) return "Báo Cáo & KPI";
  if (pathname.endsWith("/my-stats")) return "Thống Kê Công Việc";
  if (pathname.endsWith("/tickets")) return "Tickets Khách Hàng";
  if (pathname.endsWith("/notion")) return "Tích Hợp Notion Hub";
  if (pathname.endsWith("/users")) return "Người Dùng & Phân Quyền";
  if (pathname.endsWith("/settings")) return "Cấu Hình Hệ Thống";
  if (pathname.endsWith("/all-projects")) return "Tất Cả Dự Án";
  if (pathname.endsWith("/dashboard") || pathname === `/projects/${projectId}`) {
    return "Tổng Quan";
  }
  return "";
}

export function prefetchNavHref(href: string, projectId: string): void {
  if (href.startsWith("/my-work")) {
    prefetchTab("/api/my-work");
  } else if (href.startsWith("/board")) {
    prefetchTab(`/api/board?projects=${projectId}`);
  } else if (href.endsWith("/dashboard")) {
    prefetchTab(`/api/projects/${projectId}/dashboard`);
  } else if (href.endsWith("/sprints")) {
    prefetchTab(`/api/projects/${projectId}/tasks`);
    prefetchTab(`/api/projects/${projectId}/sprints`);
  } else if (href.endsWith("/reports")) {
    prefetchTab(`/api/projects/${projectId}/reports`);
  } else if (href.endsWith("/users")) {
    prefetchTab("/api/users");
    prefetchTab("/api/teams");
    prefetchTab("/api/roles");
  } else if (href.endsWith("/all-projects")) {
    prefetchTab("/api/projects");
  } else if (href.endsWith("/tickets")) {
    prefetchTab(`/api/projects/${projectId}/tickets`);
  }
}
