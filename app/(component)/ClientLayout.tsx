"use client";

import { AuthProvider } from "../contexts/AuthContext";
import Nav from "./Nav";

interface ClientLayoutProps {
  children: React.ReactNode;
}

export default function ClientLayout({ children }: ClientLayoutProps) {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-gray-50">
        <Nav />
        <main>{children}</main>
      </div>
    </AuthProvider>
  );
}