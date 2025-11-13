import { faHome, faTicket } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import React from "react";

const Nav = () => {
  return (
    <nav className="flex justify-between items-center bg-nav p-4">
      <div className="flex items-center space-x-4">
        <Link href="/">
          <FontAwesomeIcon icon={faHome} className="icon" />
        </Link>
        <Link href="/TicketPage/new">
          <FontAwesomeIcon icon={faTicket} className="icon" />
        </Link>
      </div>

      {/* Center Title */}
      <div className="flex-1 flex justify-center">
        <h1 className="text-default-text text-xl font-bold text-center">
          AlSafa Road Contracting Ticketing
        </h1>
      </div>

      <div>
        <p className="text-default-text">emman_lim_98@yahoo.com</p>
      </div>
    </nav>
  );
};

export default Nav;
