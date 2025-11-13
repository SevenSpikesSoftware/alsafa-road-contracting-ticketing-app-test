// Test script to create an engineer user
// Run this with: node create-engineer.js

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

async function createEngineerUser() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB");

    const existingEngineer = await User.findOne({
      email: "engineer@alsafa.com",
    });
    if (existingEngineer) {
      console.log("Engineer user already exists");
      return;
    }

    const engineerUser = new User({
      name: "Engineer",
      email: "engineer@alsafa.com",
      password: "password123",
      role: "engineer",
      active: true,
    });

    await engineerUser.save();
    console.log("Engineer user created successfully!");
    console.log("Email: engineer@alsafa.com");
    console.log("Password: password123");
    console.log("Role: engineer");
  } catch (error) {
    console.error("Error creating engineer user:", error);
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB");
  }
}

createEngineerUser();
