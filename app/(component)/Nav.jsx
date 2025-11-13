"use client";

import {
  faHome,
  faTicket,
  faSignOutAlt,
  faSignInAlt,
  faUserShield,
  faTools,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import React from "react";
import { useAuth } from "../contexts/AuthContext";

const Nav = () => {
  const { user, logout, isAuthenticated, loading } = useAuth();

  const handleLogout = () => {
    logout();
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case "admin":
        return faUserShield;
      case "engineer":
        return faTools;
      default:
        return faHome;
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case "admin":
        return "text-red-400";
      case "engineer":
        return "text-blue-400";
      default:
        return "text-green-400";
    }
  };

  if (loading) {
    return (
      <nav className="flex justify-between items-center bg-nav p-4">
        <div className="flex-1 flex justify-center">
          <h1 className="text-default-text text-xl font-bold text-center">
            AlSafa Road Contracting Ticketing
          </h1>
        </div>
      </nav>
    );
  }

  return (
    <nav className="flex justify-between items-center bg-nav p-4">
      <div className="flex items-center space-x-4">
        {isAuthenticated ? (
          <>
            <Link
              href="/"
              className="text-default-text hover:text-blue-accent transition-colors"
            >
              <FontAwesomeIcon icon={faHome} className="text-xl" />
            </Link>
            <Link
              href="/TicketPage/new"
              className="text-default-text hover:text-blue-accent transition-colors"
            >
              <FontAwesomeIcon icon={faTicket} className="text-xl" />
            </Link>
          </>
        ) : (
          <Link
            href="/login"
            className="text-default-text hover:text-blue-accent transition-colors"
          >
            <FontAwesomeIcon icon={faSignInAlt} className="text-xl" />
          </Link>
        )}
      </div>

      {/* Center Title */}
      <div className="flex-1 flex justify-center">
        <h1 className="text-default-text text-xl font-bold text-center">
          AlSafa Road Contracting Ticketing
        </h1>
      </div>

      <div className="flex items-center space-x-4">
        {isAuthenticated ? (
          <>
            <div className="flex items-center space-x-2">
              <FontAwesomeIcon
                icon={getRoleIcon(user?.role)}
                className={`${getRoleColor(user?.role)} text-sm`}
              />
              <div className="text-right">
                <p className="text-default-text text-sm font-medium">
                  {user?.name}
                </p>
                <p className="text-gray-400 text-xs capitalize">{user?.role}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="text-default-text hover:text-red-400 transition-colors ml-4"
              title="Logout"
            >
              <FontAwesomeIcon icon={faSignOutAlt} className="text-lg" />
            </button>
          </>
        ) : (
          <Link
            href="/login"
            className="text-default-text hover:text-blue-accent transition-colors text-sm"
          >
            Login
          </Link>
        )}
      </div>
    </nav>
  );
};

export default Nav;
