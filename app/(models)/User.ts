import mongoose, { Schema, Document, Model } from "mongoose";
import bcrypt from "bcryptjs";
import { IUser } from "../types";

interface IUserDocument
  extends Omit<IUser, "_id" | "createdAt" | "updatedAt">,
    Document {
  comparePassword(candidatePassword: string): Promise<boolean>;
}

interface IUserModel extends Model<IUserDocument> {}

const UserSchema = new Schema<IUserDocument>(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
    },
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    role: {
      type: String,
      enum: {
        values: ["admin", "engineer", "user"],
        message: "Role must be admin, engineer, or user",
      },
      default: "user",
    },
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

UserSchema.pre<IUserDocument>("save", async function (next) {
  if (!this.isModified("password") || !this.password) return next();

  try {
    this.password = await bcrypt.hash(this.password, 12);
    next();
  } catch (error: any) {
    next(error);
  }
});

UserSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

// Indexes
UserSchema.index({ email: 1 });
UserSchema.index({ role: 1, active: 1 });

let User: IUserModel;

try {
  User = mongoose.model<IUserDocument, IUserModel>("User");
} catch (error) {
  User = mongoose.model<IUserDocument, IUserModel>("User", UserSchema);
}

export default User;
export type { IUserDocument, IUserModel };
