import mongoose, { Schema } from "mongoose";

const TicketSchema = new Schema(
  {
    title: String,
    description: String,
    category: String,
    priority: String,
    progress: String,
    status: String,
    active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: "tickets", // Use lowercase for consistency
  }
);

// Check if the model already exists to avoid re-compilation errors
let Ticket;
try {
  Ticket = mongoose.model("Ticket");
} catch (error) {
  Ticket = mongoose.model("Ticket", TicketSchema);
}

export default Ticket;
