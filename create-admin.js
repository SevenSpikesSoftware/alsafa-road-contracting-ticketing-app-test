// Test script to create an admin user
// Run this with: node create-admin.js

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

async function createAdminUser() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB");

    // Create default admin
    const existingAdmin = await User.findOne({ email: "admin@alsafa.com" });
    if (!existingAdmin) {
      const adminUser = new User({
        name: "Administrator",
        email: "admin@alsafa.com",
        password: "password123",
        role: "admin",
        active: true,
      });

      await adminUser.save();
      console.log("Default admin user created successfully!");
      console.log("Email: admin@alsafa.com");
      console.log("Password: password123");
      console.log("Role: admin");
    } else {
      console.log("Default admin user already exists");
    }

    // Create Emmanuel admin
    const existingEmmanuel = await User.findOne({
      email: "Emmanuel.Lim@alsafa.com",
    });
    if (!existingEmmanuel) {
      const emmanuelUser = new User({
        name: "Emmanuel Lim",
        email: "Emmanuel.Lim@alsafa.com",
        password: "password123",
        role: "admin",
        active: true,
      });

      await emmanuelUser.save();
      console.log("Emmanuel admin user created successfully!");
      console.log("Email: Emmanuel.Lim@alsafa.com");
      console.log("Password: password123");
      console.log("Role: admin");
    } else {
      console.log("Emmanuel.Lim admin user already exists");
    }
  } catch (error) {
    console.error("Error creating admin users:", error);
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB");
  }

  // Create Sam admin
    const existingSam = await User.findOne({
      email: "Sam.Carter@alsafa.com",
    });
    if (!existingSam) {
      const rayanUser = new User({
        name: "Sam Carter",
        email: "Sam.Carter@alsafa.com",
        password: "password123",
        role: "admin",
        active: true,
      });

      await rayanUser.save();
      console.log("Sam admin user created successfully!");
      console.log("Email: Sam.Carter@alsafa.com");
      console.log("Password: password123");
      console.log("Role: admin");
    } else {
      console.log("Sam.Carter admin user already exists");
    }
  } catch (error) {
    console.error("Error creating admin users:", error);
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB");
  }

  // Create Sam admin
    const existingSam = await User.findOne({
      email: "Sam.Carter@alsafa.com",
    });
    if (!existingSam) {
      const rayanUser = new User({
        name: "Sam Carter",
        email: "Sam.Carter@alsafa.com",
        password: "password123",
        role: "admin",
        active: true,
      });

      await rayanUser.save();
      console.log("Sam admin user created successfully!");
      console.log("Email: Sam.Carter@alsafa.com");
      console.log("Password: password123");
      console.log("Role: admin");
    } else {
      console.log("Sam.Carter admin user already exists");
    }
  } catch (error) {
    console.error("Error creating admin users:", error);
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB");
  }

  // Create Sam admin
    const existingSam = await User.findOne({
      email: "Sam.Carter@alsafa.com",
    });
    if (!existingSam) {
      const rayanUser = new User({
        name: "Sam Carter",
        email: "Sam.Carter@alsafa.com",
        password: "password123",
        role: "admin",
        active: true,
      });

      await rayanUser.save();
      console.log("Sam admin user created successfully!");
      console.log("Email: Sam.Carter@alsafa.com");
      console.log("Password: password123");
      console.log("Role: admin");
    } else {
      console.log("Sam.Carter admin user already exists");
    }
  } catch (error) {
    console.error("Error creating admin users:", error);
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB");
  }
}

createAdminUser();
