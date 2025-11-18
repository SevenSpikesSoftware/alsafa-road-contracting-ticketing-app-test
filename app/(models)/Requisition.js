import mongoose, { Schema } from "mongoose";

const RequisitionSchema = new Schema(
  {
    // Basic Information
    requisitionNumber: {
      type: String,
      unique: true,
      required: true,
      // Auto-generate: REQ-2025-000001
    },
    lpoNumber: {
      type: String,
      sparse: true, // Allows multiple null values
      index: true,
    },

    // Request Details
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

    // Items Array - Multiple items per requisition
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

    // Financial Information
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

    // Staff and Department Information
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    staffName: String, // For display purposes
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

    // Location Information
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

    // Status and Workflow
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

    // Comments and Notes
    comments: String,
    justification: String,
    internalNotes: String,

    // Approval Workflow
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
        level: Number, // 1: Supervisor, 2: Manager, 3: Finance, etc.
      },
    ],

    // Dates
    requestedDate: {
      type: Date,
      default: Date.now,
    },
    requiredDate: Date,
    approvedDate: Date,
    completedDate: Date,

    // Procurement Information
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
    },
    purchaseOrderNumber: String,
    invoiceNumber: String,
    deliveryDate: Date,

    // Attachments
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

    // System Fields
    active: {
      type: Boolean,
      default: true,
    },

    // Audit Trail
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

// Auto-generate requisition number
RequisitionSchema.pre("save", async function (next) {
  if (!this.requisitionNumber) {
    const count = await mongoose.model("Requisition").countDocuments();
    const year = new Date().getFullYear();
    this.requisitionNumber = `REQ-${year}-${String(count + 1).padStart(
      6,
      "0"
    )}`;
  }

  // Calculate total amount
  if (this.items && this.items.length > 0) {
    this.totalAmount = this.items.reduce((total, item) => {
      return total + (item.totalPrice || item.quantity * item.unitPrice);
    }, 0);
  }

  next();
});

// Indexes for performance
RequisitionSchema.index({ requisitionNumber: 1 });
RequisitionSchema.index({ status: 1, department: 1 });
RequisitionSchema.index({ requestedBy: 1, createdAt: -1 });
RequisitionSchema.index({ category: 1, subCategory: 1 });
RequisitionSchema.index({ office: 1, status: 1 });

let Requisition;
try {
  Requisition = mongoose.model("Requisition");
} catch (error) {
  Requisition = mongoose.model("Requisition", RequisitionSchema);
}

export default Requisition;
