import React from "react";
import DeleteBlock from "./DeleteBlock";
import PriorityDisplayPage from "./PriorityDisplay";
import ProgressDisplayPage from "./ProgressDisplay";

const TicketCard = () => {
  return (
    <div>
      <DeleteBlock />
      <PriorityDisplayPage />
      <ProgressDisplayPage />
    </div>
  );
};

export default TicketCard;
