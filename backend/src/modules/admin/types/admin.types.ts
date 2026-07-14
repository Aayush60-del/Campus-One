export interface AdminDashboardMetrics {
  users: Record<string, number>;
  content: Record<string, number>;
  moderation: Record<string, number>;
}
