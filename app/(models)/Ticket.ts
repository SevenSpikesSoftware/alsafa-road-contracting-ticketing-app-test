import mongoose, { Schema, Document, Model } from "mongoose";
import { ITicket } from "../types";

interface ITicketDocument
  extends Omit<ITicket, "_id" | "createdAt" | "updatedAt">,
    Document {}

interface ITicketModel extends Model<ITicketDocument> {}

const TicketSchema = new Schema<ITicketDocument>(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: [
          "Hardware Problem",
          "Software Issue",
          "Network Issue",
          "Road Construction",
          "Equipment Maintenance",
          "Safety Issue",
          "Other",
        ],
        message: "Invalid category selected",
      },
    },
    priority: {
      type: Number,
      required: true,
      min: [1, "Priority must be between 1 and 5"],
      max: [5, "Priority must be between 1 and 5"],
      default: 1,
    },
    progress: {
      type: Number,
      required: true,
      min: [0, "Progress must be between 0 and 100"],
      max: [100, "Progress must be between 0 and 100"],
      default: 0,
    },
    status: {
      type: String,
      enum: {
        values: ["Not Started", "In Progress", "Completed"],
        message: "Invalid status selected",
      },
      default: "Not Started",
    },
    country: {
      type: String,
      required: [true, "Country is required"],
      default: "UAE",
    },
    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Created by is required"],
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

// Indexes
TicketSchema.index({ createdBy: 1, active: 1 });
TicketSchema.index({ assignedTo: 1, status: 1 });
TicketSchema.index({ status: 1, priority: -1 });
TicketSchema.index({ createdAt: -1 });

let Ticket: ITicketModel;

try {
  Ticket = mongoose.model<ITicketDocument, ITicketModel>("Ticket");
} catch (error) {
  Ticket = mongoose.model<ITicketDocument, ITicketModel>(
    "Ticket",
    TicketSchema
  );
}

export default Ticket;
export type { ITicketDocument, ITicketModel };
