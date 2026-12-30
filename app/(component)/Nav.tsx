"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import { LogOut, Menu, Plus, X } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { initials } from "../libs/format";

const LINKS: { href: string; label: string; staffOnly?: boolean }[] = [
  { href: "/", label: "Tickets" },
  { href: "/assets", label: "Assets" },
  { href: "/employees", label: "Employees", staffOnly: true },
  { href: "/reports", label: "Reports", staffOnly: true },
];

const ROLE_LABEL: Record<string, string> = {
  admin: "Administrator",
  engineer: "Engineer",
  user: "Staff member",
};

/** A road-sign mark: a lane line running into the distance. */
function Mark() {
  return (
    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
        <path
          d="M8 21 11 3h2l3 18"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M12 6.5v2.5M12 12v3M12 18v2.5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

function isActive(pathname: string, href: string) {
  if (href === "/")
    return pathname === "/" || pathname.startsWith("/TicketPage");
  return pathname === href || pathname.startsWith(href + "/");
}

const Nav: React.FC = () => {
  const { user, logout, isAuthenticated, loading } = useAuth();
  const pathname = usePathname() || "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menus on navigation, outside click and Escape.
  useEffect(() => {
    setMenuOpen(false);
    setSheetOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen && !sheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setSheetOpen(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node))
        setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [menuOpen, sheetOpen]);

  const isStaff = user?.role === "admin" || user?.role === "engineer";
  const links = LINKS.filter((l) => !l.staffOnly || isStaff);

  // Sign-in and sign-up pages carry their own brand.
  if (pathname === "/login" || pathname === "/register") return null;

  const handleLogout = () => {
    setMenuOpen(false);
    setSheetOpen(false);
    logout();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-3"
          aria-label="Seven Spikes IT Ticketing, home"
        >
          <Mark />
          <span className="leading-tight">
            <span
              className="block text-[15px] font-semibold text-gray-900"
              style={{ fontStretch: "112%" }}
            >
              Seven Spikes
            </span>
            <span className="block text-xs text-gray-500">IT Ticketing</span>
          </span>
        </Link>

        {isAuthenticated && (
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {links.map((l) => {
              const active = isActive(pathname, l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "text-gray-900"
                      : "text-gray-500 hover:text-gray-900"
                  }`}
                >
                  {l.label}
                  {active && (
                    <span
                      className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-blue-600"
                      aria-hidden
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="ml-auto flex items-center gap-2">
          {loading ? (
            <span className="h-9 w-9 animate-pulse rounded-full bg-gray-100" />
          ) : isAuthenticated ? (
            <>
              <Link
                href="/TicketPage/new"
                className="btn hidden h-10 sm:inline-flex"
              >
                <Plus className="h-4 w-4" aria-hidden />
                New ticket
              </Link>

              {/* Account menu, desktop */}
              <div className="relative hidden md:block" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-200"
                >
                  {initials(user?.name)}
                  <span className="sr-only">Account menu for {user?.name}</span>
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-72 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-[0_16px_40px_-16px_rgba(17,24,39,0.25)]"
                  >
                    <div className="px-4 py-4">
                      <p className="text-sm font-semibold text-gray-900">
                        {user?.name}
                      </p>
                      <p className="truncate text-sm text-gray-500">
                        {user?.email}
                      </p>
                      <p className="mt-2 text-xs text-gray-500">
                        {ROLE_LABEL[user?.role || "user"]}
                        {user?.department
                          ? `, ${user.department
                              .replace(/_/g, " ")
                              .toLowerCase()
                              .replace(/\b(it|hr)\b/g, (m) => m.toUpperCase())}`
                          : ""}
                      </p>
                    </div>
                    <div className="border-t border-gray-100 p-1.5">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-gray-700 transition-colors hover:bg-gray-50"
                      >
                        <LogOut className="h-4 w-4" aria-hidden />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Menu button, phones and small tablets */}
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                aria-expanded={sheetOpen}
                aria-controls="mobile-menu"
                className="flex h-11 w-11 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 md:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden />
                <span className="sr-only">Open menu</span>
              </button>
            </>
          ) : (
            <Link href="/login" className="btn h-10">
              Sign in
            </Link>
          )}
        </div>
      </div>

      {/* Mobile sheet */}
      {sheetOpen && isAuthenticated && (
        <div className="fixed inset-0 z-50 md:hidden" id="mobile-menu">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-gray-900/30"
            onClick={() => setSheetOpen(false)}
          />
          <div className="absolute inset-x-0 top-0 rounded-b-2xl bg-white px-4 pb-6 pt-3 shadow-xl">
            <div className="flex h-12 items-center justify-between">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-gray-900">
                  {user?.name}
                </p>
                <p className="truncate text-xs text-gray-500">
                  {ROLE_LABEL[user?.role || "user"]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100"
              >
                <X className="h-5 w-5" aria-hidden />
                <span className="sr-only">Close menu</span>
              </button>
            </div>

            <nav className="mt-3 flex flex-col" aria-label="Main">
              {links.map((l) => {
                const active = isActive(pathname, l.href);
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex h-12 items-center rounded-lg px-3 text-base font-medium ${
                      active
                        ? "bg-blue-50 text-blue-700"
                        : "text-gray-800 hover:bg-gray-50"
                    }`}
                  >
                    {l.label}
                  </Link>
                );
              })}
            </nav>

            <Link
              href="/TicketPage/new"
              className="btn mt-4 h-12 w-full text-base"
            >
              <Plus className="h-5 w-5" aria-hidden />
              New ticket
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="btn-ghost mt-2 h-12 w-full text-base"
            >
              <LogOut className="h-4 w-4" aria-hidden />
              Sign out
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default Nav;
