"use client";

import { AuthProvider } from "../contexts/AuthContext";
import Nav from "./Nav";

export default function ClientLayout({ children }) {
  return (
    <AuthProvider>
      <div className="flex flex-col h-screen max-h-screen">
        <Nav />
        <div className="flex-grow overflow-y-auto bg-page text-default-text">
          {children}
        </div>
      </div>
    </AuthProvider>
  );
}
