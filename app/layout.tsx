"use client";

import { useState, useEffect, useRef } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Link from "next/link";
import Image from "next/image";
import { useRouter, usePathname } from "next/navigation";
import {
  LogOut, User, LogIn, Menu, X, Sun, Moon,
  LayoutGrid, BookOpen, Library, Hash, Heading as HeadingIcon,
  FileText, ArrowUpDown, ChevronDown,
} from "lucide-react";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Runs before React hydrates so the page never flashes the wrong theme
// on load. Reads a saved choice first, falls back to OS preference.
const THEME_INIT_SCRIPT = `
(function () {
  try {
    var stored = localStorage.getItem("theme");
    var theme = stored
      ? stored
      : window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
    document.documentElement.setAttribute("data-theme", theme);
  } catch (e) {}
})();
`;

const workspaceLinks = [
  { label: "Books", href: "/workspace/books", icon: BookOpen },
  { label: "Series", href: "/workspace/series", icon: Library },
  { label: "Chapters", href: "/workspace/chapters", icon: Hash },
  { label: "Headings", href: "/workspace/headings", icon: HeadingIcon },
  { label: "Contents", href: "/workspace/contents", icon: FileText },
];

const sortLinks = [
  { label: "Sort Books", href: "/workspace/books/sort" },
  { label: "Sort Chapters", href: "/workspace/chapters/sort" },
  { label: "Sort Headings", href: "/workspace/headings/sort" },
  { label: "Sort Contents", href: "/workspace/contents/sort" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<{ name: string } | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false); // Mobile drawer state
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isWorkspace = pathname.startsWith("/workspace");

  // Pick up whatever the init script already applied to <html>, so React
  // state matches the DOM instead of overwriting it back to "light".
  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    if (current === "dark" || current === "light") {
      setTheme(current);
    }
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem("theme", next);
      } catch {
        // ignore (e.g. private browsing)
      }
      return next;
    });
  };

  // Automatically close mobile drawer and workspace drawer when route changes
  useEffect(() => {
    setMobileMenuOpen(false);
    setWorkspaceOpen(false);
  }, [pathname]);

  // Close workspace drawer with Esc key
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setWorkspaceOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Check auth status dynamically
  useEffect(() => {
    let isMounted = true;

    fetch("/api/me")
      .then((res) => {
        if (!res.ok) throw new Error("Unauthorized");
        return res.json();
      })
      .then((data) => {
        if (isMounted) {
          setUser({ name: data.name || data.username || "User Name" });
        }
      })
      .catch(() => {
        if (isMounted) setUser(null);
      })
      .finally(() => {
        if (isMounted) setLoadingAuth(false);
      });

    return () => {
      isMounted = false;
    };
  }, [pathname]);

  // Close dropdown if clicked outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      setDropdownOpen(false);
      await fetch("/api/logout", { method: "POST" });
      setUser(null);
      router.push("/login");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const navLinks: { label: string; href: string; disabled?: boolean }[] = [
    { label: "Home", href: "/" },
    { label: "Books", href: "/books" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
    { label: "Workspace", href: "/workspace/contents" },
  ];

  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        className="min-h-screen flex flex-col antialiased selection:bg-blue-500/10"
        style={{ background: "var(--color-paper)", color: "var(--color-ink)" }}
        suppressHydrationWarning
      >
        {/* ─── MODERN DESIGN NAVBAR — token-driven, light/dark aware ─────── */}
        <nav
          className="sticky top-0 z-50 w-full px-4 sm:px-6 py-3.5 flex flex-col"
          style={{
            background: "var(--color-surface)",
            borderBottom: "1.5px solid var(--color-border)",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          {/* Main Top Navbar Row */}
          <div className="w-full flex justify-between items-center">
            {/* Left Side: Workspace Icon, Brand Logo and Title */}
            <div className="flex items-center gap-x-3 sm:gap-x-4">
              {isWorkspace && (
                <button
                  type="button"
                  onClick={() => {
                    setSortOpen(pathname.endsWith("/sort"));
                    setWorkspaceOpen(true);
                  }}
                  aria-label="Open workspace menu"
                  title="Workspace menu"
                  className="flex items-center justify-center w-9 h-9 rounded-[var(--radius-md)] transition-all active:scale-95 shrink-0 cursor-pointer"
                  style={{
                    background: "var(--color-primary-tint)",
                    color: "var(--color-primary-dark)",
                    border: "1.5px solid var(--color-border)",
                  }}
                >
                  <LayoutGrid size={18} />
                </button>
              )}

              <Link href="/" className="hover:scale-105 transition-transform duration-200 shrink-0">
                <div
                  className="flex items-center justify-center rounded-[var(--radius-md)] w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] overflow-hidden"
                  style={{ background: "var(--color-primary-tint)" }}
                >
                  <Image
                    src="/pics/Logo.png"
                    alt="Pulsar Logo"
                    width={38}
                    height={38}
                    className="object-contain"
                  />
                </div>
              </Link>
              <div className={`${isWorkspace ? "hidden sm:flex" : "flex"} flex-col`}>
                <h4
                  className="text-lg sm:text-xl font-black tracking-tight leading-tight"
                  style={{ color: "var(--color-ink)" }}
                >
                  Pulsar Library
                </h4>
                <span
                  className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest leading-none"
                  style={{ color: "var(--color-ink-faint)" }}
                >
                  Digital Archive
                </span>
              </div>
            </div>

            {/* Right Side: Links, Theme Toggle, and User Account Section */}
            <div className="flex items-center gap-x-4 lg:gap-x-8">
              {/* Desktop Menu Navigation */}
              <ul className="hidden md:flex items-center gap-x-6 list-none m-0 p-0">
                {navLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      className="relative text-sm font-semibold pb-1 transition-colors duration-200"
                      href={link.href}
                      style={{
                        color: link.disabled
                          ? "var(--color-ink-faint)"
                          : pathname === link.href
                          ? "var(--color-ink)"
                          : "var(--color-ink-soft)",
                        pointerEvents: link.disabled ? "none" : "auto",
                      }}
                    >
                      {link.label}
                      {pathname === link.href && !link.disabled && (
                        <span
                          className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full"
                          style={{ background: "var(--nav-active)" }}
                        />
                      )}
                    </Link>
                  </li>
                ))}
              </ul>

              {/* Theme Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
                title={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
                className="relative flex items-center justify-center w-9 h-9 rounded-full transition-all active:scale-95 focus:outline-none"
                style={{
                  background: "var(--color-primary-tint)",
                  color: "var(--color-primary-dark)",
                }}
              >
                {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
              </button>

              <div
                className="md:pl-6 py-1 flex justify-end items-center gap-x-3"
                style={{ borderLeft: "1.5px solid var(--color-border)" }}
              >
                {loadingAuth ? (
                  <div
                    className="w-20 sm:w-24 h-8 rounded-xl animate-pulse"
                    style={{ background: "var(--color-surface-raised)" }}
                  />
                ) : user ? (
                  /* USER LOGGED IN STATE */
                  <div ref={dropdownRef} className="relative flex items-center gap-x-2 sm:gap-x-3">
                    <div className="text-right hidden sm:block select-none">
                      <h5
                        className="text-xs font-bold leading-tight"
                        style={{ color: "var(--color-ink)" }}
                      >
                        {user.name}
                      </h5>
                      <p
                        className="text-[10px] font-semibold uppercase tracking-wide leading-none mt-0.5"
                        style={{ color: "var(--color-accent-dark)" }}
                      >
                        Authorized Creator
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDropdownOpen(!dropdownOpen)}
                      className="rounded-full overflow-hidden cursor-pointer focus:outline-none transition-all active:scale-95 flex items-center justify-center shrink-0"
                      style={{
                        boxShadow: "0 0 0 2px var(--color-primary-tint), 0 0 0 1px var(--color-border)",
                      }}
                    >
                      <Image
                        src="/pics/Default.png"
                        alt="Profile Image"
                        width={32}
                        height={32}
                        className="object-cover sm:w-[36px] sm:h-[36px]"
                      />
                    </button>

                    {/* Dropdown Options Box Menu */}
                    {dropdownOpen && (
                      <div
                        className="absolute right-0 top-full mt-2 w-48 rounded-2xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150 origin-top-right"
                        style={{
                          background: "var(--color-surface)",
                          border: "1.5px solid var(--color-border)",
                          boxShadow: "var(--shadow-lg)",
                        }}
                      >
                        <Link
                          href="/profile"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors"
                          style={{ color: "var(--color-ink-soft)" }}
                        >
                          <User size={15} />
                          My Profile
                        </Link>

                        <hr style={{ border: "none", borderTop: "1px solid var(--color-border)", margin: "4px 0" }} />

                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2 px-4 py-2.5 text-sm font-semibold transition-colors text-left"
                          style={{ color: "var(--color-ink-soft)" }}
                        >
                          <LogOut size={15} />
                          Logout Account
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  /* NOT LOGGED IN STATE */
                  <button
                    type="button"
                    onClick={() => {
                      const currentPath = window.location.pathname;
                      router.push(`/login?callbackUrl=${encodeURIComponent(currentPath)}`);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-bold rounded-xl transition-all duration-200 active:scale-95 whitespace-nowrap"
                    style={{
                      color: "var(--color-primary)",
                      background: "var(--color-primary-tint)",
                      border: "1.5px solid var(--color-primary-tint)",
                    }}
                  >
                    <LogIn size={14} />
                    Sign in
                  </button>
                )}

                {/* Hamburger Toggle (Visible only on mobile screen widths) */}
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="p-1.5 rounded-xl md:hidden transition-colors focus:outline-none"
                  style={{ color: "var(--color-ink-soft)", border: "1.5px solid var(--color-border)" }}
                >
                  {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
              </div>
            </div>
          </div>

          {/* 📱 Mobile Dynamic Dropdown Nav Links Panel */}
          {mobileMenuOpen && (
            <div
              className="w-full md:hidden mt-3 pt-2 animate-in fade-in slide-in-from-top-4 duration-200"
              style={{ borderTop: "1px solid var(--color-border)" }}
            >
              <ul className="flex flex-col gap-y-1 list-none p-0 m-0 pb-2">
                {navLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      className="block px-3 py-2.5 rounded-xl text-sm font-bold transition-all"
                      href={link.href}
                      style={{
                        color: link.disabled ? "var(--color-ink-faint)" : "var(--color-ink-soft)",
                        pointerEvents: link.disabled ? "none" : "auto",
                      }}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </nav>

        {/* ─── WORKSPACE DRAWER (overlay, does not resize the page) ─────── */}
        {isWorkspace && (
          <>
            <div
              onClick={() => setWorkspaceOpen(false)}
              className="fixed inset-x-0 bottom-0 top-[74px] z-40 transition-opacity duration-200"
              style={{
                background: "rgba(0,0,0,0.45)",
                opacity: workspaceOpen ? 1 : 0,
                pointerEvents: workspaceOpen ? "auto" : "none",
              }}
            />
            <aside
              aria-hidden={!workspaceOpen}
              className="fixed left-0 bottom-0 top-[74px] z-40 w-72 max-w-[85vw] overflow-y-auto transition-transform duration-200"
              style={{
                background: "var(--color-surface)",
                borderRight: "1.5px solid var(--color-border)",
                boxShadow: "var(--shadow-lg)",
                transform: workspaceOpen ? "translateX(0)" : "translateX(-100%)",
                visibility: workspaceOpen ? "visible" : "hidden",
              }}
            >
              <div
                className="flex items-center justify-between px-5 py-4"
                style={{ borderBottom: "1.5px solid var(--color-border)" }}
              >
                <span
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  Workspace
                </span>
                <button
                  type="button"
                  onClick={() => setWorkspaceOpen(false)}
                  aria-label="Close workspace menu"
                  className="p-1 rounded-lg cursor-pointer"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-3 flex flex-col gap-1">
                {workspaceLinks.map((item) => {
                  const active = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setWorkspaceOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-[var(--radius-md)] text-sm font-semibold transition-colors"
                      style={{
                        background: active ? "var(--color-primary-tint)" : "transparent",
                        color: active ? "var(--color-primary-dark)" : "var(--color-ink-soft)",
                      }}
                    >
                      <Icon size={16} />
                      {item.label}
                    </Link>
                  );
                })}

                {/* Sort: one item that opens a second menu */}
                <button
                  type="button"
                  onClick={() => setSortOpen((v) => !v)}
                  aria-expanded={sortOpen}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-[var(--radius-md)] text-sm font-semibold transition-colors cursor-pointer text-left"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  <span className="flex items-center gap-3">
                    <ArrowUpDown size={16} />
                    Sort
                  </span>
                  <ChevronDown
                    size={16}
                    style={{
                      transform: sortOpen ? "rotate(180deg)" : "rotate(0deg)",
                      transition: "transform 150ms ease",
                    }}
                  />
                </button>

                {sortOpen && (
                  <div
                    className="ml-5 pl-3 flex flex-col gap-1"
                    style={{ borderLeft: "1.5px solid var(--color-border)" }}
                  >
                    {sortLinks.map((item) => {
                      const active = pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setWorkspaceOpen(false)}
                          className="px-3 py-2 rounded-[var(--radius-md)] text-sm font-medium transition-colors"
                          style={{
                            background: active ? "var(--color-primary-tint)" : "transparent",
                            color: active ? "var(--color-primary-dark)" : "var(--color-ink-soft)",
                          }}
                        >
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </aside>
          </>
        )}

        {/* ─── APP PAGE LAYOUT INJECTION CONTENT ─────────────────────────── */}
        <main className="flex-1 w-full flex flex-col">{children}</main>
      </body>
    </html>
  );
}