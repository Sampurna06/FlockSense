import { useCallback, useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { alertApi } from "../../api/alertApi";
import {
  Activity,
  BarChart3,
  ClipboardList,
  IndianRupee,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  Warehouse,
  X,
} from "lucide-react";
import StatusBadge from "../ui/StatusBadge";

const NAV_ITEMS = [
  { to: "/", label: "Farm Dashboard", icon: LayoutDashboard, end: true },
  { to: "/batches", label: "Sheds & Batches", icon: Warehouse },
  { to: "/daily-records", label: "Daily Records", icon: ClipboardList },
  {
    to: "/flock-pulse",
    label: "Flock Pulse",
    icon: Activity,
    highlight: true,
  },
  { to: "/expenses", label: "Expenses (INR)", icon: IndianRupee },
  { to: "/reports", label: "Analytics & Reports", icon: BarChart3 },
];

const PAGE_TITLES = {
  "/": "Farm Dashboard",
  "/batches": "Sheds & Broiler Batches",
  "/daily-records": "Daily Farm Records",
  "/flock-pulse": "Flock Pulse — Operational Intelligence",
  "/expenses": "Farm Expenses (INR)",
  "/reports": "Analytics & Reports",
};

export default function AppShell() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeAlertCount, setActiveAlertCount] = useState(0);
  const location = useLocation();
  const pageTitle = PAGE_TITLES[location.pathname] || "FlockSense";

  const refreshAlertBadge = useCallback(async () => {
    try {
      const res = await alertApi.getAll({ status: "active" });
      setActiveAlertCount(res?.data?.counts?.active ?? 0);
    } catch {
      // Keep badge non-blocking if server is unreachable
    }
  }, []);

  useEffect(() => {
    refreshAlertBadge();
    const handleUpdate = () => refreshAlertBadge();
    window.addEventListener("flocksense:alerts-updated", handleUpdate);
    return () =>
      window.removeEventListener("flocksense:alerts-updated", handleUpdate);
  }, [refreshAlertBadge, location.pathname]);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between px-2 pb-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#14532D] text-white font-bold text-sm">
              FS
            </div>
            <div>
              <span className="block font-['Plus_Jakarta_Sans'] text-base font-bold text-[#18221B]">
                FlockSense
              </span>
              <span className="block text-[11px] font-medium text-[#6E7D72]">
                Poultry Operations
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="rounded-lg p-1 text-[#5C6B60] hover:bg-[#F1F3EE] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end, highlight }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMobileNavOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[#ECFDF5] text-[#14532D]"
                    : "text-[#48564C] hover:bg-[#F6F7F4] hover:text-[#18221B]"
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </span>
              {highlight && activeAlertCount > 0 && (
                <span className="rounded-full bg-[#FEF2F2] px-2 py-0.5 text-xs font-semibold text-[#DC2626] tabular-nums">
                  {activeAlertCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Operational & Non-Diagnostic Guardrail Notice */}
      <div className="rounded-xl border border-[#E4E7E2] bg-[#F6F7F4] p-3.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#14532D]">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>Operational Monitoring</span>
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-[#5C6B60]">
          Flock Pulse highlights farm log patterns using configurable rules. It
          does not diagnose poultry diseases.
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F7F4] text-[#18221B]">
      {/* Desktop Fixed Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-[#E4E7E2] lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#18221B]/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-72 border-r border-[#E4E7E2] bg-white">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#E4E7E2] bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-lg border border-[#E4E7E2] p-2 text-[#48564C] hover:bg-[#F6F7F4] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base font-semibold text-[#18221B] sm:text-lg">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <StatusBadge tone="demo">Demo Farm Workspace</StatusBadge>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
