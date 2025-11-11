import React from "react";
import DeleteBlock from "./DeleteBlock";
import PriorityDisplayPage from "./PriorityDisplay";
import ProgressDisplayPage from "./ProgressDisplay";
import StatusDisplayPage from "./StatusDisplay";

const TicketCard = () => {
  return (
    <div className="flex flex-col bg-card hover:bg-card-hover rounded-md shadow-lg p-3 m-2">
      <div className="flex mb-3">
        <PriorityDisplayPage />
        <div className="ml-auto">
          <DeleteBlock />
        </div>
      </div>
      <h4>Ticket Title</h4>
      <hr className="h-px border-0 bg-page mb-2" />
      <p className="whitespace-pre-wrap">
        Ticket description. Do this right now.
      </p>
      <ProgressDisplayPage />
      <StatusDisplayPage />
    </div>
  );
};

export default TicketCard;
