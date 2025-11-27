import mongoose, { Schema } from "mongoose";

const SupplierSchema = new Schema(
  {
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

    businessLicense: String,
    taxNumber: String,
    vatNumber: String,
    tradeNumber: String,
    establishmentCard: String,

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

    bankDetails: {
      bankName: String,
      accountNumber: String,
      iban: String,
      swiftCode: String,
      accountHolderName: String,
    },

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

    active: {
      type: Boolean,
      default: true,
    },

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

SupplierSchema.pre("save", async function (next) {
  if (!this.supplierCode) {
    const count = await mongoose.model("Supplier").countDocuments();
    this.supplierCode = `SUP${String(count + 1).padStart(4, "0")}`;
  }
  next();
});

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
