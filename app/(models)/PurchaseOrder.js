import mongoose, { Schema } from "mongoose";

const PurchaseOrderSchema = new Schema(
  {
    poNumber: {
      type: String,
      unique: true,
      required: true,
    },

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

    paymentTerms: {
      type: String,
      enum: ["NET_15", "NET_30", "NET_45", "NET_60", "ADVANCE", "COD"],
      default: "NET_30",
    },
    deliveryTerms: String,
    warrantyPeriod: String,

    poDate: {
      type: Date,
      default: Date.now,
    },
    expectedDeliveryDate: Date,
    actualDeliveryDate: Date,

    deliveryAddress: {
      office: String,
      street: String,
      city: String,
      contactPerson: String,
      phone: String,
    },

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

    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    approvalDate: Date,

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
        signature: String,
      },
    ],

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

    comments: String,
    internalNotes: String,
    supplierNotes: String,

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

    active: {
      type: Boolean,
      default: true,
    },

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

PurchaseOrderSchema.pre("save", async function (next) {
  if (!this.poNumber) {
    const count = await mongoose.model("PurchaseOrder").countDocuments();
    const year = new Date().getFullYear();
    this.poNumber = `PO-${year}-${String(count + 1).padStart(6, "0")}`;
  }

  if (this.items && this.items.length > 0) {
    this.subtotal = this.items.reduce((sum, item) => sum + item.totalPrice, 0);
    this.vatAmount = (this.subtotal * this.vatRate) / 100;
    this.totalAmount = this.subtotal + this.vatAmount;
  }

  next();
});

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
