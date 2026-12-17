"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { User, Lock, Save, Library, Eye, EyeOff } from "lucide-react";

type UserInfo = {
  id: number;
  username: string;
  email: string;
  contact: string | null;
  role: string;
};

export default function ProfilePage() {
  const router = useRouter();

  const [user, setUser] = useState<UserInfo | null>(null);
  const [profileForm, setProfileForm] = useState({ username: "", email: "", contact: "" });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  const [profileMessage, setProfileMessage] = useState({ type: "", text: "" });
  const [passwordMessage, setPasswordMessage] = useState({ type: "", text: "" });

  // Style helpers matching design tokens
  const fieldStyle: React.CSSProperties = {
    background: "var(--color-surface-raised)",
    border: "1.5px solid var(--color-border)",
    color: "var(--color-ink)",
  };

  const focusField = (e: React.FocusEvent<HTMLInputElement>) => {
    e.currentTarget.style.borderColor = "var(--color-primary)";
    e.currentTarget.style.boxShadow = "0 0 0 3px var(--color-primary-tint)";
  };

  const blurField = (e: React.FocusEvent<HTMLInputElement>) => {
    e.currentTarget.style.borderColor = "var(--color-border)";
    e.currentTarget.style.boxShadow = "none";
  };

  // Load current user info
  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/profile", { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Not logged in");
        return res.json();
      })
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
          setProfileForm({
            username: data.user.username || "",
            email: data.user.email || "",
            contact: data.user.contact || "",
          });
        }
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          router.push("/login");
        }
      });

    return () => controller.abort();
  }, [router]);

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setProfileForm({ ...profileForm, [e.target.name]: e.target.value });
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPasswordForm({ ...passwordForm, [e.target.name]: e.target.value });
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileMessage({ type: "", text: "" });

    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileForm),
      });

      const data = await res.json();

      if (!res.ok) {
        setProfileMessage({ type: "error", text: data.error || "Failed to update profile" });
      } else {
        setUser(data.user);
        setProfileMessage({ type: "success", text: "Profile updated successfully!" });
      }
    } catch {
      setProfileMessage({ type: "error", text: "Network error. Try again." });
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMessage({ type: "", text: "" });

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordMessage({ type: "error", text: "New passwords do not match" });
      return;
    }

    setPasswordLoading(true);

    try {
      const res = await fetch("/api/change-password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setPasswordMessage({ type: "error", text: data.error || "Failed to change password" });
      } else {
        setPasswordMessage({ type: "success", text: "Password changed successfully!" });
        setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      }
    } catch {
      setPasswordMessage({ type: "error", text: "Network error. Try again." });
    } finally {
      setPasswordLoading(false);
    }
  };

  if (!user) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: "var(--color-paper)" }}
      >
        <p className="text-sm font-medium" style={{ color: "var(--color-ink-faint)" }}>
          Loading profile...
        </p>
      </div>
    );
  }

  return (
    <div
      className="min-h-[calc(100vh-74px)] p-4 md:p-6 transition-colors duration-200"
      style={{ background: "var(--color-paper)" }}
    >
      <div className="max-w-2xl mx-auto">

        {/* Page Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-1">
            <div
              className="w-10 h-10 rounded-[var(--radius-md)] flex items-center justify-center transition-colors shadow-sm"
              style={{
                background: "var(--color-primary-tint)",
                color: "var(--color-primary-dark)",
              }}
            >
              <Library size={20} />
            </div>
            <h1
              className="text-2xl font-black tracking-tight"
              style={{ color: "var(--color-ink)" }}
            >
              My Profile
            </h1>
          </div>
          <p
            className="text-sm ml-13 font-medium"
            style={{ color: "var(--color-ink-soft)" }}
          >
            Manage your account information
          </p>
        </div>

        {/* Profile Info Section */}
        <div
          className="rounded-[var(--radius-lg)] overflow-hidden transition-all mb-6"
          style={{
            background: "var(--color-surface)",
            border: "1.5px solid var(--color-border)",
            boxShadow: "var(--shadow-md)",
          }}
        >
          <div
            className="px-5 py-4 flex items-center gap-2"
            style={{ borderBottom: "1.5px solid var(--color-border)" }}
          >
            <User size={16} style={{ color: "var(--color-primary)" }} />
            <span className="text-sm font-bold" style={{ color: "var(--color-ink)" }}>
              Profile Information
            </span>
          </div>

          <form onSubmit={handleProfileSubmit} className="p-5 space-y-4">
            <div>
              <label
                className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                style={{ color: "var(--color-ink-soft)" }}
              >
                Username
              </label>
              <input
                name="username"
                type="text"
                value={profileForm.username}
                onChange={handleProfileChange}
                required
                className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 focus:outline-none transition-all"
                style={fieldStyle}
                onFocus={focusField}
                onBlur={blurField}
              />
            </div>

            <div>
              <label
                className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                style={{ color: "var(--color-ink-soft)" }}
              >
                Email
              </label>
              <input
                name="email"
                type="email"
                value={profileForm.email}
                onChange={handleProfileChange}
                required
                className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 focus:outline-none transition-all"
                style={fieldStyle}
                onFocus={focusField}
                onBlur={blurField}
              />
            </div>

            <div>
              <label
                className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                style={{ color: "var(--color-ink-soft)" }}
              >
                Contact
              </label>
              <input
                name="contact"
                type="text"
                value={profileForm.contact}
                onChange={handleProfileChange}
                placeholder="+92 300 0000000"
                className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 focus:outline-none transition-all"
                style={fieldStyle}
                onFocus={focusField}
                onBlur={blurField}
              />
            </div>

            {profileMessage.text && (
              <p
                className="text-xs font-bold"
                style={{
                  color: profileMessage.type === "error" ? "#DC2626" : "var(--color-accent-dark)",
                }}
              >
                {profileMessage.text}
              </p>
            )}

            <button
              type="submit"
              disabled={profileLoading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-[var(--radius-pill)] text-sm font-bold transition-all cursor-pointer disabled:opacity-50 mt-2"
              style={{
                background: "var(--color-ink)",
                color: "var(--color-surface)",
              }}
              onMouseEnter={(e) => {
                if (!profileLoading) e.currentTarget.style.background = "var(--color-primary-dark)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "var(--color-ink)";
              }}
            >
              <Save size={14} />
              {profileLoading ? "Saving..." : "Save profile"}
            </button>
          </form>
        </div>

        {/* Change Password Section */}
        <div
          className="rounded-[var(--radius-lg)] overflow-hidden transition-all"
          style={{
            background: "var(--color-surface)",
            border: "1.5px solid var(--color-border)",
            boxShadow: "var(--shadow-md)",
          }}
        >
          <div
            className="px-5 py-4 flex items-center gap-2"
            style={{ borderBottom: "1.5px solid var(--color-border)" }}
          >
            <Lock size={16} style={{ color: "var(--color-accent)" }} />
            <span className="text-sm font-bold" style={{ color: "var(--color-ink)" }}>
              Change Password
            </span>
          </div>

          <form onSubmit={handlePasswordSubmit} className="p-5 space-y-4">
            <div>
              <label
                className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                style={{ color: "var(--color-ink-soft)" }}
              >
                Current Password
              </label>
              <div className="relative">
                <input
                  name="currentPassword"
                  type={showCurrentPassword ? "text" : "password"}
                  value={passwordForm.currentPassword}
                  onChange={handlePasswordChange}
                  required
                  className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 pr-10 focus:outline-none transition-all"
                  style={fieldStyle}
                  onFocus={focusField}
                  onBlur={blurField}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer transition-colors"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label
                className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                style={{ color: "var(--color-ink-soft)" }}
              >
                New Password
              </label>
              <div className="relative">
                <input
                  name="newPassword"
                  type={showNewPassword ? "text" : "password"}
                  value={passwordForm.newPassword}
                  onChange={handlePasswordChange}
                  required
                  minLength={6}
                  className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 pr-10 focus:outline-none transition-all"
                  style={fieldStyle}
                  onFocus={focusField}
                  onBlur={blurField}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer transition-colors"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label
                className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                style={{ color: "var(--color-ink-soft)" }}
              >
                Confirm New Password
              </label>
              <input
                name="confirmPassword"
                type="password"
                value={passwordForm.confirmPassword}
                onChange={handlePasswordChange}
                required
                minLength={6}
                className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 focus:outline-none transition-all"
                style={fieldStyle}
                onFocus={focusField}
                onBlur={blurField}
              />
            </div>

            {passwordMessage.text && (
              <p
                className="text-xs font-bold"
                style={{
                  color: passwordMessage.type === "error" ? "#DC2626" : "var(--color-accent-dark)",
                }}
              >
                {passwordMessage.text}
              </p>
            )}

            <button
              type="submit"
              disabled={passwordLoading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-[var(--radius-pill)] text-sm font-bold transition-all cursor-pointer disabled:opacity-50 mt-2"
              style={{
                background: "var(--color-accent-dark)",
                color: "var(--color-surface)",
              }}
              onMouseEnter={(e) => {
                if (!passwordLoading) e.currentTarget.style.background = "var(--color-primary-dark)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "var(--color-accent-dark)";
              }}
            >
              <Lock size={14} />
              {passwordLoading ? "Updating..." : "Update password"}
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}