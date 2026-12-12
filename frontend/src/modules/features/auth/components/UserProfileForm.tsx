import { useState, useEffect } from "react";
import { Input } from "@/ui/input";
import { Button } from "@/ui/button";
import {
  User,
  Mail,
  Phone,
  UserCircle,
  Eye,
  EyeOff,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { authConfig, userConfig } from "@/config";

function UserProfile() {
  // Profile information states
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  // Password states
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // UI states
  const [loading, setLoading] = useState(false);
  const [activeSection, setActiveSection] = useState("profile");
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Fetch current user data
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const token = localStorage.getItem(authConfig.TOKEN_KEY);
        if (!token) {
          toast.error("Please sign in");
          return;
        }
        const res = await fetch(authConfig.ME_URL, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setUsername(data.username || "");
          setEmail(data.email || "");
          setPhone(data.phone_number || "");
        } else {
          toast.error("Unable to load user profile");
        }
      } catch {
        toast.error("Connection error");
      }
    };
    fetchUserData();
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem(authConfig.TOKEN_KEY);
      const res = await fetch(userConfig.PROFILE_URL, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          username,
          email,
          phone_number: phone,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("Profile updated successfully!");
      } else {
        toast.error(data.detail || "Failed to update profile!");
      }
    } catch {
      toast.error("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match!");
      return;
    }
    setLoading(true);
    try {
      const token = localStorage.getItem(authConfig.TOKEN_KEY);
      const res = await fetch(userConfig.PASSWORD_URL, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          old_password: oldPassword,
          new_password: newPassword,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
        toast.success("Password updated successfully!");
      } else {
        toast.error(data.detail || "Failed to update password!");
      }
    } catch {
      toast.error("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1.5 border-b border-border pb-5">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
          Account Settings
        </span>
        <h2 className="text-2xl font-bold text-foreground">
          Account Settings
        </h2>
        <p className="text-sm text-muted-foreground">
          Manage your personal profile and account security
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Navigation Sidebar */}
        <aside className="lg:col-span-1 space-y-4">
          <div className="rounded-2xl border border-border bg-card/90 backdrop-blur-md p-2.5 shadow-sm">
            <nav className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => setActiveSection("profile")}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                  activeSection === "profile"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                }`}
              >
                <UserCircle className="h-4 w-4" />
                Profile
              </button>
              <button
                type="button"
                onClick={() => setActiveSection("password")}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                  activeSection === "password"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                }`}
              >
                <Lock className="h-4 w-4" />
                Change Password
              </button>
            </nav>
          </div>

          <div className="rounded-2xl border border-border bg-card/90 p-5 text-center backdrop-blur-md shadow-sm">
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-xl bg-primary/12 text-primary mb-3">
              <UserCircle className="h-8 w-8" />
            </div>
            <p className="text-sm font-bold text-foreground truncate">
              {username || "User"}
            </p>
            <p className="font-mono text-xs text-muted-foreground truncate mt-0.5">
              {email}
            </p>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="lg:col-span-3">
          <div className="rounded-2xl border border-border bg-card/90 backdrop-blur-md p-6 sm:p-8 shadow-sm">
            {activeSection === "profile" && (
              <form onSubmit={handleUpdateProfile} className="space-y-6">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground ml-0.5 block">
                      Display Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="pl-10 h-11 rounded-xl border-input bg-background/60"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground ml-0.5 block">
                      Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="pl-10 h-11 rounded-xl border-input bg-background/60"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground ml-0.5 block">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="pl-10 h-11 rounded-xl border-input bg-background/60"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    disabled={loading}
                    className="rounded-xl px-8 h-11 font-bold shadow-[0_6px_20px_rgba(0,229,153,0.2)] transition-all active:scale-95"
                  >
                    {loading ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            )}

            {activeSection === "password" && (
              <form onSubmit={handleUpdatePassword} className="space-y-6">
                <div className="space-y-5 max-w-md">
                  <div className="space-y-1.5">
                    <label className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground ml-0.5 block">
                      Current Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type={showOld ? "text" : "password"}
                        value={oldPassword}
                        onChange={(e) => setOldPassword(e.target.value)}
                        className="pl-10 pr-10 h-11 rounded-xl border-input bg-background/60"
                      />
                      <button
                        type="button"
                        onClick={() => setShowOld(!showOld)}
                        aria-label={showOld ? "Hide password" : "Show password"}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                      >
                        {showOld ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground ml-0.5 block">
                      New Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type={showNew ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="pl-10 pr-10 h-11 rounded-xl border-input bg-background/60"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNew(!showNew)}
                        aria-label={showNew ? "Hide password" : "Show password"}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                      >
                        {showNew ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground ml-0.5 block">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type={showConfirm ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="pl-10 pr-10 h-11 rounded-xl border-input bg-background/60"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm(!showConfirm)}
                        aria-label={
                          showConfirm ? "Hide password" : "Show password"
                        }
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                      >
                        {showConfirm ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    disabled={loading}
                    className="rounded-xl px-8 h-11 font-bold shadow-[0_6px_20px_rgba(0,229,153,0.2)] transition-all active:scale-95"
                  >
                    {loading ? "Updating..." : "Update Password"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default UserProfile;
