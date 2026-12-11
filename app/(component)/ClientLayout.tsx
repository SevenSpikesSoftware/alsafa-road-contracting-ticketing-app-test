"use client";

import { AuthProvider } from "../contexts/AuthContext";
import Nav from "./Nav";
import ChatSidebar from "./chat/ChatSidebar";

interface ClientLayoutProps {
  children: React.ReactNode;
}

export default function ClientLayout({ children }: ClientLayoutProps) {
  return (
    <AuthProvider>
      <div className="app-shell min-h-screen bg-gray-50">
        <Nav />
        <main>{children}</main>
      </div>
      <ChatSidebar />
    </AuthProvider>
  );
}