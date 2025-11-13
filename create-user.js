// Test script to create a regular user
// Run this with: node create-user.js

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config({ path: ".env.local" });

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    role: {
      type: String,
      enum: ["user", "engineer", "admin"],
      default: "user",
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

const User = mongoose.model("User", userSchema);

async function createRegularUser() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB");

    const existingUser = await User.findOne({ email: "user@alsafa.com" });
    if (existingUser) {
      console.log("Regular user already exists");
      return;
    }

    const regularUser = new User({
      name: "Regular User",
      email: "user@alsafa.com",
      password: "password123",
      role: "user",
      active: true,
    });

    await regularUser.save();
    console.log("Regular user created successfully!");
    console.log("Email: user@alsafa.com");
    console.log("Password: password123");
    console.log("Role: user");
  } catch (error) {
    console.error("Error creating regular user:", error);
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB");
  }
}

createRegularUser();
