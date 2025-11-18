import mongoose, { Schema } from "mongoose";
import bcrypt from "bcryptjs";

const UserSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    name: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: [
        "user",
        "engineer",
        "supervisor",
        "manager",
        "procurement_officer",
        "finance_manager",
        "budget_manager",
        "admin",
      ],
      default: "user",
    },

    // Department and Position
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
    },

    position: String,
    employeeId: {
      type: String,
      unique: true,
      sparse: true,
    },

    // Office Location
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
    },

    // Approval Limits
    approvalLimits: {
      requisition: {
        type: Number,
        default: 0,
      },
      purchaseOrder: {
        type: Number,
        default: 0,
      },
    },

    // Reporting Structure
    reportingManager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    // Contact Information
    phone: String,
    extension: String,
    active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: "users",
  }
);

UserSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 14);
  next();
});

UserSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

let User;
try {
  User = mongoose.model("User");
} catch (error) {
  User = mongoose.model("User", UserSchema);
}

export default User;
