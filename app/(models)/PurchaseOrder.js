import mongoose, { Schema } from "mongoose";

const PurchaseOrderSchema = new Schema(
  {
    // PO Information
    poNumber: {
      type: String,
      unique: true,
      required: true,
    },

    // Related Documents
    requisition: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Requisition",
      required: true,
    },

    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
      required: true,
    },

    // PO Details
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
          required: true,
          min: 0,
        },
        totalPrice: {
          type: Number,
          required: true,
          min: 0,
        },
        deliveredQuantity: {
          type: Number,
          default: 0,
          min: 0,
        },
        remainingQuantity: {
          type: Number,
          default: function () {
            return this.quantity - this.deliveredQuantity;
          },
        },
        specifications: String,
        partNumber: String,
      },
    ],

    // Financial Information
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    vatRate: {
      type: Number,
      default: 5,
      min: 0,
      max: 100,
    },
    vatAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: "AED",
      enum: ["AED", "USD", "EUR", "SAR", "QAR"],
    },

    // Terms and Conditions
    paymentTerms: {
      type: String,
      enum: ["NET_15", "NET_30", "NET_45", "NET_60", "ADVANCE", "COD"],
      default: "NET_30",
    },
    deliveryTerms: String,
    warrantyPeriod: String,

    // Dates
    poDate: {
      type: Date,
      default: Date.now,
    },
    expectedDeliveryDate: Date,
    actualDeliveryDate: Date,

    // Delivery Information
    deliveryAddress: {
      office: String,
      street: String,
      city: String,
      contactPerson: String,
      phone: String,
    },

    // Status Tracking
    status: {
      type: String,
      enum: [
        "DRAFT",
        "SENT_TO_SUPPLIER",
        "ACKNOWLEDGED",
        "IN_PRODUCTION",
        "SHIPPED",
        "PARTIALLY_DELIVERED",
        "DELIVERED",
        "COMPLETED",
        "CANCELLED",
      ],
      default: "DRAFT",
    },

    // Approvals
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    approvalDate: Date,

    // Delivery Tracking
    deliveries: [
      {
        deliveryDate: {
          type: Date,
          default: Date.now,
        },
        items: [
          {
            description: String,
            quantityDelivered: Number,
            condition: {
              type: String,
              enum: ["GOOD", "DAMAGED", "INCOMPLETE"],
              default: "GOOD",
            },
            notes: String,
          },
        ],
        receivedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        deliveryNote: String,
        signature: String, // Base64 encoded signature
      },
    ],

    // Invoice Information
    invoices: [
      {
        invoiceNumber: String,
        invoiceDate: Date,
        amount: Number,
        status: {
          type: String,
          enum: ["PENDING", "PAID", "OVERDUE"],
          default: "PENDING",
        },
        paidDate: Date,
      },
    ],

    // Comments and Notes
    comments: String,
    internalNotes: String,
    supplierNotes: String,

    // Attachments
    attachments: [
      {
        filename: String,
        path: String,
        type: {
          type: String,
          enum: [
            "PO_DOCUMENT",
            "QUOTATION",
            "DELIVERY_NOTE",
            "INVOICE",
            "OTHER",
          ],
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
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
    collection: "purchase_orders",
  }
);

// Auto-generate PO number
PurchaseOrderSchema.pre("save", async function (next) {
  if (!this.poNumber) {
    const count = await mongoose.model("PurchaseOrder").countDocuments();
    const year = new Date().getFullYear();
    this.poNumber = `PO-${year}-${String(count + 1).padStart(6, "0")}`;
  }

  // Calculate totals
  if (this.items && this.items.length > 0) {
    this.subtotal = this.items.reduce((sum, item) => sum + item.totalPrice, 0);
    this.vatAmount = (this.subtotal * this.vatRate) / 100;
    this.totalAmount = this.subtotal + this.vatAmount;
  }

  next();
});

// Indexes
PurchaseOrderSchema.index({ poNumber: 1 });
PurchaseOrderSchema.index({ requisition: 1 });
PurchaseOrderSchema.index({ supplier: 1, status: 1 });
PurchaseOrderSchema.index({ poDate: -1 });

let PurchaseOrder;
try {
  PurchaseOrder = mongoose.model("PurchaseOrder");
} catch (error) {
  PurchaseOrder = mongoose.model("PurchaseOrder", PurchaseOrderSchema);
}

export default PurchaseOrder;
