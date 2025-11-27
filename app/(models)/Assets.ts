import mongoose, { Schema, Document, Model } from "mongoose";
import { AssetCategory, AssetStatus, Department } from "../types";

interface IAssetDocument extends Document {
  assetNumber: string;
  category: AssetCategory;
  subCategory?: string;
  requisitionNo: string;
  lpo: string;
  assetStatus: AssetStatus;
  assetPrice: number;
  comments?: string;
  isAssigned: boolean;
  assignedTo?: mongoose.Types.ObjectId;
  assignedDate?: Date;
  assignedBy?: mongoose.Types.ObjectId;
  brand?: string;
  assetModel?: string;
  serialNumber?: string;
  purchaseDate?: Date;
  warrantyExpiry?: Date;
  location: string;
  department: Department;
  depreciationRate: number;
  currentValue: number;
  createdBy: mongoose.Types.ObjectId;
  lastUpdatedBy?: mongoose.Types.ObjectId;
  active: boolean;
  calculateCurrentValue(): number;
}

interface IAssetModel extends Model<IAssetDocument> {}

const AssetSchema = new Schema<IAssetDocument>(
  {
    assetNumber: {
      type: String,
      unique: true,
      required: [true, "Asset number is required"],
    },
    category: {
      type: String,
      enum: {
        values: [
          "CONSTRUCTION_EQUIPMENT",
          "VEHICLES",
          "IT_EQUIPMENT",
          "OFFICE_FURNITURE",
          "TOOLS",
          "MACHINERY",
          "SAFETY_EQUIPMENT",
          "ELECTRICAL_EQUIPMENT",
          "OTHER",
        ],
        message: "Invalid category selected",
      },
      required: [true, "Category is required"],
    },
    subCategory: {
      type: String,
      trim: true,
    },
    requisitionNo: {
      type: String,
      required: [true, "Requisition number is required"],
      trim: true,
    },
    lpo: {
      type: String,
      required: [true, "LPO is required"],
      trim: true,
    },
    assetStatus: {
      type: String,
      enum: {
        values: [
          "ACTIVE",
          "INACTIVE",
          "UNDER_MAINTENANCE",
          "DISPOSED",
          "LOST",
          "DAMAGED",
          "ON_LOAN",
          "RETIRED",
        ],
        message: "Invalid asset status",
      },
      default: "ACTIVE",
      required: true,
    },
    assetPrice: {
      type: Number,
      required: [true, "Asset price is required"],
      min: [0, "Asset price must be positive"],
    },
    comments: {
      type: String,
      maxlength: [500, "Comments cannot exceed 500 characters"],
      trim: true,
    },
    isAssigned: {
      type: Boolean,
      default: false,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    assignedDate: Date,
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    brand: {
      type: String,
      trim: true,
    },
    assetModel: {
      type: String,
      trim: true,
    },
    serialNumber: {
      type: String,
      trim: true,
    },
    purchaseDate: Date,
    warrantyExpiry: Date,
    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
    },
    department: {
      type: String,
      enum: {
        values: [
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
        message: "Invalid department",
      },
      required: [true, "Department is required"],
    },
    depreciationRate: {
      type: Number,
      default: 0,
      min: [0, "Depreciation rate must be positive"],
      max: [100, "Depreciation rate cannot exceed 100%"],
    },
    currentValue: {
      type: Number,
      default: function (this: IAssetDocument) {
        return this.assetPrice;
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Created by is required"],
    },
    lastUpdatedBy: {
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
    collection: "assets",
  }
);

// Auto-generate asset number
AssetSchema.pre<IAssetDocument>("save", async function (next) {
  try {
    if (!this.assetNumber) {
      const count = await mongoose.model("Asset").countDocuments();
      const year = new Date().getFullYear();
      this.assetNumber = `AST-${year}-${String(count + 1).padStart(6, "0")}`;
    }
    next();
  } catch (error: any) {
    next(error);
  }
});

// Calculate current value based on depreciation
AssetSchema.methods.calculateCurrentValue = function (
  this: IAssetDocument
): number {
  if (!this.purchaseDate || !this.depreciationRate) {
    return this.assetPrice;
  }

  const yearsElapsed =
    (Date.now() - this.purchaseDate.getTime()) / (1000 * 60 * 60 * 24 * 365);
  const depreciatedAmount =
    this.assetPrice * (this.depreciationRate / 100) * yearsElapsed;
  return Math.max(0, this.assetPrice - depreciatedAmount);
};

// Indexes
AssetSchema.index({ assetNumber: 1 });
AssetSchema.index({ category: 1, subCategory: 1 });
AssetSchema.index({ assetStatus: 1 });
AssetSchema.index({ assignedTo: 1, isAssigned: 1 });
AssetSchema.index({ department: 1, location: 1 });
AssetSchema.index({ createdAt: -1 });

let Asset: IAssetModel;

try {
  Asset = mongoose.model<IAssetDocument, IAssetModel>("Asset");
} catch (error) {
  Asset = mongoose.model<IAssetDocument, IAssetModel>("Asset", AssetSchema);
}

export default Asset;
export type { IAssetDocument, IAssetModel };
