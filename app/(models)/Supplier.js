import mongoose, { Schema } from "mongoose";

const SupplierSchema = new Schema(
  {
    // Basic Information
    supplierCode: {
      type: String,
      unique: true,
      required: true,
      uppercase: true,
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
    },
    tradeName: String,

    // Contact Information
    contactPerson: {
      name: {
        type: String,
        required: true,
      },
      title: String,
      email: {
        type: String,
        required: true,
        lowercase: true,
      },
      phone: {
        type: String,
        required: true,
      },
      mobile: String,
    },

    // Address Information
    address: {
      street: String,
      city: String,
      state: String,
      country: {
        type: String,
        default: "UAE",
      },
      postalCode: String,
      poBox: String,
    },

    // Business Information
    businessLicense: String,
    taxNumber: String,
    vatNumber: String,
    tradeNumber: String,
    establishmentCard: String,

    // Categories and Capabilities
    categories: [
      {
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
        ],
      },
    ],

    specializations: [String],

    // Financial Information
    paymentTerms: {
      type: String,
      enum: ["NET_15", "NET_30", "NET_45", "NET_60", "ADVANCE", "COD"],
      default: "NET_30",
    },
    currency: {
      type: String,
      default: "AED",
      enum: ["AED", "USD", "EUR", "SAR", "QAR"],
    },
    creditLimit: {
      type: Number,
      default: 0,
    },

    // Performance Metrics
    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: 3,
    },
    totalOrders: {
      type: Number,
      default: 0,
    },
    totalValue: {
      type: Number,
      default: 0,
    },
    onTimeDeliveryRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    qualityRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    // Status and Approval
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED", "SUSPENDED", "BLACKLISTED"],
      default: "PENDING",
    },

    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    approvedDate: Date,

    // Banking Information
    bankDetails: {
      bankName: String,
      accountNumber: String,
      iban: String,
      swiftCode: String,
      accountHolderName: String,
    },

    // Documents and Attachments
    documents: [
      {
        type: {
          type: String,
          enum: [
            "BUSINESS_LICENSE",
            "VAT_CERTIFICATE",
            "TRADE_LICENSE",
            "ESTABLISHMENT_CARD",
            "BANK_CERTIFICATE",
            "CATALOGUE",
            "CERTIFICATIONS",
            "OTHER",
          ],
        },
        filename: String,
        path: String,
        uploadDate: {
          type: Date,
          default: Date.now,
        },
        expiryDate: Date,
      },
    ],

    // System Fields
    active: {
      type: Boolean,
      default: true,
    },

    // Audit Information
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    lastUpdatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
    collection: "suppliers",
  }
);

// Auto-generate supplier code
SupplierSchema.pre("save", async function (next) {
  if (!this.supplierCode) {
    const count = await mongoose.model("Supplier").countDocuments();
    this.supplierCode = `SUP${String(count + 1).padStart(4, "0")}`;
  }
  next();
});

// Indexes
SupplierSchema.index({ supplierCode: 1 });
SupplierSchema.index({ companyName: 1 });
SupplierSchema.index({ categories: 1, status: 1 });
SupplierSchema.index({ "contactPerson.email": 1 });

let Supplier;
try {
  Supplier = mongoose.model("Supplier");
} catch (error) {
  Supplier = mongoose.model("Supplier", SupplierSchema);
}

export default Supplier;
