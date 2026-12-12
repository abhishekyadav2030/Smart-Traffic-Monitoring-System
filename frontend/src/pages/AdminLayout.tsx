import { NavLink } from "react-router-dom";
import {
  Server,
  Route,
  Shield,
  type LucideIcon,
} from "lucide-react";

type AdminNavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
};

const adminNavItems: AdminNavItem[] = [
  { to: "/admin/resources", label: "System Resources", icon: Server },
  { to: "/admin/roads", label: "Route Processes", icon: Route },
];

type AdminLayoutProps = {
  /** Tiêu đề phụ hiển thị trên header (ví dụ: "Quản lý tài nguyên") */
  subtitle: string;
  /** Tiêu đề chính hiển thị trên header */
  title: string;
  /** Các nút hành động bên phải header */
  headerActions?: React.ReactNode;
  /** Nội dung chính */
  children: React.ReactNode;
};

export default function AdminLayout({
  subtitle,
  title,
  headerActions,
  children,
}: AdminLayoutProps) {
  return (
    <div className="space-y-6">
      {/* ── Header ────────────────────────────────────────── */}
      <div className="border-b border-border pb-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#00e599] to-[#22d3ee] text-[#04120c] shadow-[0_0_20px_rgba(0,229,153,0.22)]">
              <Shield className="h-6 w-6" />
            </div>
            <div className="space-y-0.5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                {subtitle}
              </p>
              <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
                {title}
              </h1>
            </div>
          </div>

          {headerActions && (
            <div className="flex flex-wrap items-center gap-3">
              {headerActions}
            </div>
          )}
        </div>
      </div>

      {/* ── Body (Sidebar + Content) ──────────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        {/* Sidebar */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl bg-card/90 backdrop-blur-md border border-border p-2.5 shadow-sm">
            <h3 className="mb-2 px-3 pt-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Admin Menu
            </h3>
            <nav className="space-y-1">
              {adminNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                        isActive
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main content */}
        <div className="min-h-0 min-w-0">{children}</div>
      </div>
    </div>
  );
}
