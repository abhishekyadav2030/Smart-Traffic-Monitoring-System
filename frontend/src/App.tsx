import { useState, useRef, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
  NavLink,
  Link,
} from "react-router-dom";
import { ThemeProvider, useTheme } from "next-themes";
import { Toaster } from "sonner";
import { Button } from "@/ui/button";
import {
  Car,
  LogOut,
  Settings,
  UserCircle,
  Sun,
  Moon,
  Home,
  BarChart3,
  Bot,
  ShieldCheck,
} from "lucide-react";
import { clearAllChatData } from "@/utils/chatStorage";
import LoginPage from "./pages/LoginPage";
import TrafficDashboard from "@/modules/features/traffic/components/TrafficDashboard";
import AnalyticsPage from "./pages/AnalyticsPage";
import ChatPage from "./pages/ChatPage";
import ProfilePage from "./pages/ProfilePage";
import ProtectedRoute from "@/modules/features/auth/guards/ProtectedRoute";
import AdminResourcesPage from "@/pages/AdminResourcesPage";
import AdminRoadsPage from "@/pages/AdminRoadsPage";
import { authConfig } from "@/config";
import "./App.css";
import { TrafficProvider } from "@/hooks/useTrafficStore";

type NavItem = {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

const navItems: NavItem[] = [
  { to: "/home", label: "Dashboard", icon: Home },
  { to: "/analys", label: "Analytics", icon: BarChart3 },
  { to: "/chat", label: "AI Assistant", icon: Bot },
];

export default function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </ThemeProvider>
  );
}

function AppContent() {
  const [showRegister, setShowRegister] = useState(false);
  const [authed, setAuthed] = useState(() => {
    const token = localStorage.getItem("access_token");
    if (token && token.length < 10) {
      localStorage.removeItem("access_token");
      return false;
    }
    return !!token;
  });
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { theme, setTheme } = useTheme();
  const location = useLocation();
  const isLoginPage = location.pathname === "/login";
  const isChatPage = location.pathname === "/chat";
  const hideDropdownTimeout = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const navigate = useNavigate();

  const handleLoginSuccess = () => setAuthed(true);
  const handleRegisterSuccess = () => setShowRegister(false);
  const handleLogout = () => {
    // Clear authentication
    localStorage.removeItem("access_token");
    // Clear chat data when user logs out
    clearAllChatData();
    setAuthed(false);
    setIsAdmin(false);
    setShowUserDropdown(false);
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setShowUserDropdown(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowUserDropdown(false);
      }
    };
    if (showUserDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleEscape);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showUserDropdown]);

  // Fetch current user to determine admin role
  useEffect(() => {
    const fetchMe = async () => {
      try {
        if (!authed) {
          setIsAdmin(false);
          return;
        }
        const token = localStorage.getItem("access_token");
        if (!token) {
          setIsAdmin(false);
          return;
        }
        const res = await fetch(`${authConfig.ME_URL}`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: "include",
        });
        if (!res.ok) {
          setIsAdmin(false);
          return;
        }
        const data = await res.json();
        setIsAdmin(data?.role_id === 0);
      } catch {
        setIsAdmin(false);
      }
    };
    fetchMe();
  }, [authed]);

  return (
    <div
      className={`app-shell ${isLoginPage ? "app-shell--login" : ""} ${isChatPage ? "app-shell--chat" : ""}`}
    >
      {isLoginPage ? (
        <div className="fixed top-4 right-4 z-50">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="app-theme-toggle"
            aria-label={theme === "dark" ? "Light mode" : "Dark mode"}
            title={theme === "dark" ? "Light mode" : "Dark mode"}
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </Button>
        </div>
      ) : (
        <header className="app-header">
          <Link to="/home" className="app-brand" title="Home">
            <span className="app-logo">
              <Car className="h-5 w-5" />
            </span>
            <span className="app-brand-copy">
              <strong>Smart Traffic System</strong>
              <small>Realtime AI Telemetry</small>
            </span>
          </Link>

          <nav className="app-nav" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `app-nav-link ${isActive ? "app-nav-link--active" : ""}`
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="app-actions" ref={dropdownRef}>
            {authed && (
              <>
                <button
                  className="app-account-trigger"
                  onClick={() => setShowUserDropdown((v) => !v)}
                  onMouseEnter={() => {
                    if (hideDropdownTimeout.current)
                      clearTimeout(hideDropdownTimeout.current);
                    setShowUserDropdown(true);
                  }}
                  onMouseLeave={() => {
                    hideDropdownTimeout.current = setTimeout(
                      () => setShowUserDropdown(false),
                      200,
                    );
                  }}
                  aria-expanded={showUserDropdown}
                  aria-haspopup="menu"
                  type="button"
                >
                  <UserCircle className="h-4 w-4" />
                  <span>Account</span>
                </button>
                <div
                  role="menu"
                  className={`app-account-dropdown ${
                    showUserDropdown
                      ? "opacity-100 scale-100 pointer-events-auto"
                      : "opacity-0 scale-95 pointer-events-none"
                  }`}
                  onMouseEnter={() => {
                    if (hideDropdownTimeout.current)
                      clearTimeout(hideDropdownTimeout.current);
                    setShowUserDropdown(true);
                  }}
                  onMouseLeave={() => {
                    hideDropdownTimeout.current = setTimeout(
                      () => setShowUserDropdown(false),
                      200,
                    );
                  }}
                >
                  {isAdmin && (
                    <NavLink
                      to="/admin/resources"
                      className="app-account-item"
                      onClick={() => setShowUserDropdown(false)}
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Admin Panel
                    </NavLink>
                  )}
                  <NavLink
                    to="/profile"
                    className="app-account-item"
                    onClick={() => setShowUserDropdown(false)}
                  >
                    <Settings className="h-4 w-4" />
                    Account Settings
                  </NavLink>
                  <button
                    className="app-account-item app-account-item--danger"
                    onClick={() => {
                      handleLogout();
                      setShowUserDropdown(false);
                    }}
                    type="button"
                  >
                    <LogOut className="h-4 w-4" /> Sign Out
                  </button>
                </div>
              </>
            )}

            <Button
              variant="outline"
              size="icon"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="app-theme-toggle"
              aria-label={theme === "dark" ? "Light mode" : "Dark mode"}
              title={theme === "dark" ? "Light mode" : "Dark mode"}
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
          </div>
        </header>
      )}

      <TrafficProvider>
        <main className={`app-main ${isLoginPage ? "app-main--login" : ""} ${isChatPage ? "app-main--chat" : ""}`}>
          <div className={isChatPage ? "h-full" : "app-page-shell"}>
            <Routes>
              <Route
                path="/login"
                element={
                  <LoginPage
                    onLoginSuccess={handleLoginSuccess}
                    onRegisterSuccess={handleRegisterSuccess}
                    showRegister={showRegister}
                    setShowRegister={setShowRegister}
                  />
                }
              />
              <Route element={<ProtectedRoute />}>
                <Route path="/home" element={<TrafficDashboard />} />
                <Route path="/analys" element={<AnalyticsPage />} />
                <Route path="/chat" element={<ChatPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route
                  path="/admin"
                  element={<Navigate to="/admin/resources" replace />}
                />
                <Route
                  path="/admin/resources"
                  element={<AdminResourcesPage />}
                />
                <Route path="/admin/roads" element={<AdminRoadsPage />} />
              </Route>
              <Route
                path="*"
                element={<Navigate to={authed ? "/home" : "/login"} replace />}
              />
            </Routes>
          </div>
        </main>
      </TrafficProvider>
      <Toaster position="top-right" richColors />
    </div>
  );
}
