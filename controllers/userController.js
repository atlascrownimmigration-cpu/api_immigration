import User from "../models/User.js";
import Visa from "../models/Visa.js";
import mongoose from "mongoose";

// Helper to validate MongoDB ObjectId
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// Helper to get origin
const getOrigin = (req) => req.query.origin || req.body.origin || req.query.userorigin || req.body.userorigin;

const createEmploye = async (req, res) => {
  try {
    const origin = getOrigin(req);
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: "Please provide username and password" });
    }

    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ message: "Username already exists" });
    }

    const newEmploye = new User({
      username,
      password,
      role: "employe",
      ...(origin && { origin: typeof origin === "string" ? origin.toLowerCase().trim() : origin })
    });

    await newEmploye.save();

    res.status(201).json({
      message: "Employe created successfully",
      user: {
        id: newEmploye._id,
        username: newEmploye.username,
        role: newEmploye.role,
        origin: newEmploye.origin
      }
    });
  } catch (error) {
    console.error("Create employe error:", error);
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: "Server error while creating employe" });
  }
};

const createUser = async (req, res) => {
  try {
    const origin = getOrigin(req);
    if (!origin) {
      return res.status(400).json({ message: "Origin is required" });
    }

    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: "Please provide username and password" });
    }

    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ message: "Username already exists" });
    }

    const newUser = new User({
      username,
      password,
      role: "user",
      origin: typeof origin === "string" ? origin.toLowerCase().trim() : origin
    });

    await newUser.save();

    res.status(201).json({
      message: "User created successfully",
      user: {
        id: newUser._id,
        username: newUser.username,
        role: newUser.role,
        origin: newUser.origin
      }
    });
  } catch (error) {
    console.error("Create user error:", error);
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: "Server error while creating user" });
  }
};

const getUsers = async (req, res) => {
  try {
    const origin = getOrigin(req);
    if (!origin) {
      return res.status(400).json({ message: "Origin is required" });
    }

    const normalizedOrigin = typeof origin === "string" ? origin.toLowerCase().trim() : origin;
    const users = await User.find({ role: "user", origin: normalizedOrigin }).select("-password");
    res.status(200).json(users);
  } catch (error) {
    console.error("Get users error:", error);
    res.status(500).json({ message: "Server error while fetching users" });
  }
};

const updateUser = async (req, res) => {
  try {
    const origin = getOrigin(req);
    if (!origin) {
      return res.status(400).json({ message: "Origin is required" });
    }

    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid user ID format" });
    }

    const normalizedOrigin = typeof origin === "string" ? origin.toLowerCase().trim() : origin;
    const user = await User.findOne({ _id: id, origin: normalizedOrigin });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const { newPassword, password, username } = req.body;
    if (newPassword || password) {
      user.password = newPassword || password;
    }
    if (username) {
      user.username = username;
    }

    await user.save();

    res.status(200).json({
      message: "User updated successfully",
      user: {
        id: user._id,
        username: user.username,
        role: user.role,
        origin: user.origin
      }
    });
  } catch (error) {
    console.error("Update user error:", error);
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: "Server error while updating user" });
  }
};

const deleteUser = async (req, res) => {
  try {
    const origin = getOrigin(req);
    if (!origin) {
      return res.status(400).json({ message: "Origin is required" });
    }

    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid user ID format" });
    }

    const normalizedOrigin = typeof origin === "string" ? origin.toLowerCase().trim() : origin;
    const user = await User.findOneAndDelete({ _id: id, origin: normalizedOrigin });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Also delete associated visas for this user and origin
    await Visa.deleteMany({ userId: id, visaorigin: normalizedOrigin });

    res.status(200).json({ message: "User deleted successfully" });
  } catch (error) {
    console.error("Delete user error:", error);
    res.status(500).json({ message: "Server error while deleting user" });
  }
};

export {
  createEmploye,
  createUser,
  getUsers,
  updateUser,
  deleteUser
};
