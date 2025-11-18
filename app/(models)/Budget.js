import mongoose, { Schema } from "mongoose";

const BudgetSchema = new Schema(
  {
    // Budget Identification
    budgetCode: {
      type: String,
      unique: true,
      required: true,
      uppercase: true,
    },
    budgetName: {
      type: String,
      required: true,
    },
    description: String,

    // Hierarchy
    department: {
      type: String,
      required: true,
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
    },

    costCenter: {
      type: String,
      required: true,
    },

    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
    },

    // Budget Amounts
    totalBudget: {
      type: Number,
      required: true,
      min: 0,
    },
    allocatedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    committedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    spentAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    availableAmount: {
      type: Number,
      default: function () {
        return (
          this.totalBudget -
          this.allocatedAmount -
          this.committedAmount -
          this.spentAmount
        );
      },
    },

    // Time Period
    fiscalYear: {
      type: Number,
      required: true,
      default: () => new Date().getFullYear(),
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },

    // Categories
    categories: [
      {
        category: String,
        allocatedAmount: Number,
        spentAmount: {
          type: Number,
          default: 0,
        },
      },
    ],

    // Budget Manager
    budgetManager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Approval Settings
    approvalLimits: [
      {
        role: String,
        maxAmount: Number,
      },
    ],

    // Status
    status: {
      type: String,
      enum: ["DRAFT", "APPROVED", "ACTIVE", "FROZEN", "CLOSED"],
      default: "DRAFT",
    },

    // System Fields
    active: {
      type: Boolean,
      default: true,
    },

    // Audit
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
    collection: "budgets",
  }
);

// Calculate available amount before save
BudgetSchema.pre("save", function (next) {
  this.availableAmount =
    this.totalBudget -
    this.allocatedAmount -
    this.committedAmount -
    this.spentAmount;
  next();
});

// Indexes
BudgetSchema.index({ budgetCode: 1 });
BudgetSchema.index({ department: 1, fiscalYear: 1 });
BudgetSchema.index({ costCenter: 1, status: 1 });

let Budget;
try {
  Budget = mongoose.model("Budget");
} catch (error) {
  Budget = mongoose.model("Budget", BudgetSchema);
}

export default Budget;
