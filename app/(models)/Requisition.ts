import mongoose, { Schema, Document, Model } from "mongoose";
import { IRequisition, IRequisitionItem } from "../types";

interface IRequisitionDocument extends Document {
  requisitionNumber: string;
  lpoNumber?: string;
  category: string;
  subCategory?: string;
  items: any[];
  totalAmount: number;
  status: string;
  priority: string;
  office: string;
  justification: string;
  requiredDate: string;
  [key: string]: any; // Allow additional fields
}

interface IRequisitionModel extends Model<IRequisitionDocument> {}

const RequisitionSchema = new Schema<IRequisitionDocument>(
  {
    requisitionNumber: {
      type: String,
      unique: true,
      required: true,
    },
    lpoNumber: {
      type: String,
      sparse: true,
      index: true,
    },

    category: {
      type: String,
      enum: [
        "HARDWARE",
        "ACCESSORIES",
        "SOFTWARE",
        "SERVICES",
        "EQUIPMENT",
        "SUPPLIES",
        "MAINTENANCE",
        "CONSTRUCTION_MATERIALS",
        "SAFETY_EQUIPMENT",
        "OFFICE_SUPPLIES",
        "VEHICLES",
        "OTHER",
      ],
      required: true,
    },

    subCategory: {
      type: String,
      enum: [
        "MONITOR",
        "CABLES",
        "KEYBOARDS",
        "MOUSE",
        "COMPUTERS",
        "NETWORK_EQUIPMENT",
        "TOOLS",
        "CONSUMABLES",
        "SPARE_PARTS",
        "OTHER",
      ],
    },

    items: [
      {
        description: {
          type: String,
          required: true,
        },
        quantity: {
          type: Number,
          required: true,
          min: 1,
        },
        unitPrice: {
          type: Number,
          default: 0,
          min: 0,
        },
        totalPrice: {
          type: Number,
          default: 0,
          min: 0,
        },
        specifications: String,
        brand: String,
        model: String,
        partNumber: String,
      },
    ],

    totalAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    currency: {
      type: String,
      default: "AED",
      enum: ["AED", "USD", "EUR", "SAR", "QAR"],
    },
    budgetCode: String,
    costCenter: String,
    maintenanceCost: {
      type: Number,
      default: 0,
      min: 0,
    },

    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    staffName: String,
    emailId: String,
    department: {
      type: String,
      enum: [
        "ADMINISTRATION",
        "ENGINEERING",
        "OPERATIONS",
        "FINANCE",
        "HR",
        "IT",
        "PROCUREMENT",
        "PROJECT_MANAGEMENT",
        "QUALITY_CONTROL",
        "SAFETY",
        "MAINTENANCE",
      ],
      required: true,
    },

    office: {
      type: String,
      enum: [
        "WARSAN_3_SITE_OFFICE",
        "JORDAN_OFFICE",
        "MAIN_OFFICE",
        "SITE_OFFICE_1",
        "SITE_OFFICE_2",
        "WAREHOUSE",
        "OTHER",
      ],
      required: true,
    },
    deliveryLocation: String,

    status: {
      type: String,
      enum: [
        "DRAFT",
        "SUBMITTED",
        "PENDING_SUPERVISOR_APPROVAL",
        "PENDING_MANAGER_APPROVAL",
        "PENDING_FINANCE_APPROVAL",
        "APPROVED",
        "REJECTED",
        "PROCUREMENT_IN_PROGRESS",
        "PO_ISSUED",
        "DELIVERED",
        "PARTIALLY_DELIVERED",
        "COMPLETED",
        "CANCELLED",
      ],
      default: "DRAFT",
    },

    priority: {
      type: String,
      enum: ["LOW", "NORMAL", "HIGH", "URGENT", "EMERGENCY"],
      default: "NORMAL",
    },

    comments: String,
    justification: String,
    internalNotes: String,

    approvals: [
      {
        approvedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        role: String,
        approvalDate: Date,
        comments: String,
        action: {
          type: String,
          enum: ["APPROVED", "REJECTED", "REQUEST_CHANGES"],
        },
        level: Number,
      },
    ],

    requestedDate: {
      type: Date,
      default: Date.now,
    },
    requiredDate: Date,
    approvedDate: Date,
    completedDate: Date,

    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
    },
    purchaseOrderNumber: String,
    invoiceNumber: String,
    deliveryDate: Date,

    attachments: [
      {
        filename: String,
        originalName: String,
        path: String,
        mimetype: String,
        size: Number,
        uploadedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        uploadDate: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    active: {
      type: Boolean,
      default: true,
    },

    history: [
      {
        action: String,
        performedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        timestamp: {
          type: Date,
          default: Date.now,
        },
        details: String,
        oldValues: mongoose.Schema.Types.Mixed,
        newValues: mongoose.Schema.Types.Mixed,
      },
    ],
  },
  {
    timestamps: true,
    collection: "requisitions",
  }
);

RequisitionSchema.pre("save", async function (next) {
  if (!this.requisitionNumber) {
    const count = await mongoose.model("Requisition").countDocuments();
    const year = new Date().getFullYear();
    this.requisitionNumber = `REQ-${year}-${String(count + 1).padStart(
      6,
      "0"
    )}`;
  }

  if (this.items && this.items.length > 0) {
    this.totalAmount = this.items.reduce((total, item) => {
      return total + (item.totalPrice || item.quantity * item.unitPrice);
    }, 0);
  }

  next();
});

RequisitionSchema.index({ requisitionNumber: 1 });
RequisitionSchema.index({ status: 1, department: 1 });
RequisitionSchema.index({ requestedBy: 1, createdAt: -1 });
RequisitionSchema.index({ category: 1, subCategory: 1 });
RequisitionSchema.index({ office: 1, status: 1 });

let Requisition: IRequisitionModel;
try {
  Requisition = mongoose.model<IRequisitionDocument, IRequisitionModel>(
    "Requisition"
  );
} catch (error) {
  Requisition = mongoose.model<IRequisitionDocument, IRequisitionModel>(
    "Requisition",
    RequisitionSchema
  );
}

export default Requisition;
export type { IRequisitionDocument, IRequisitionModel };
