import mongoose, { Schema } from "mongoose";

const TicketSchema = new Schema(
  {
    title: String,
    description: String,
    category: String,
    priority: String,
    progress: String,
    status: String,
    country: {
      type: String,
      required: true,
      default: "UAE",
    },
    location: {
      type: String,
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: "tickets",
  }
);

let Ticket;
try {
  Ticket = mongoose.model("Ticket");
} catch (error) {
  Ticket = mongoose.model("Ticket", TicketSchema);
}

export default Ticket;
