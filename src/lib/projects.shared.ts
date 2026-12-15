// Client-safe project constants/types (no DB imports).
export const PROJECT_COLORS = [
  "#6366f1",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#0ea5e9",
  "#8b5cf6",
  "#ef4444",
  "#14b8a6",
] as const;

export interface SocialProjectItem {
  id: string;
  name: string;
  slug: string;
  color: string;
  description: string;
  accountCount?: number;
  platforms?: string[];
  createdAt: string;
  updatedAt: string;
}
