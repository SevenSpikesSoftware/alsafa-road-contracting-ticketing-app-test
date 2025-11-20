import mongoose, { Schema } from "mongoose";

const BudgetSchema = new Schema(
  {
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

    budgetManager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    approvalLimits: [
      {
        role: String,
        maxAmount: Number,
      },
    ],

    status: {
      type: String,
      enum: ["DRAFT", "APPROVED", "ACTIVE", "FROZEN", "CLOSED"],
      default: "DRAFT",
    },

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
    collection: "budgets",
  }
);

BudgetSchema.pre("save", function (next) {
  this.availableAmount =
    this.totalBudget -
    this.allocatedAmount -
    this.committedAmount -
    this.spentAmount;
  next();
});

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
