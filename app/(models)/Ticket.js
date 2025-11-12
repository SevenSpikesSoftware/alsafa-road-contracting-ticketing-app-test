import mongoose, { Schema } from "mongoose";

const TicketSchema = new Schema(
  {
    title: String,
    description: String,
    category: String,
    priority: String,
    progress: String,
    status: String,
    active: Boolean,
  },
  {
    timestamps: true,
    collection: "Tickets", // Explicitly specify the collection name
  }
);

const Ticket = mongoose.models.Ticket || mongoose.model("Ticket", TicketSchema);
export default Ticket;
