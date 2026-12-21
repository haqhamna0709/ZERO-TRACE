
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

require("dotenv").config();

const User = require("./models/User");
const Player = require("./models/Player");

const app = express();

// =====================================
// MIDDLEWARE
// =====================================

app.use(cors());
app.use(express.json());

// =====================================
// HOME ROUTE
// =====================================

app.get("/", (req, res) => {
    res.send("ZERO TRACE Backend is Running!");
});

// =====================================
// API STATUS
// =====================================

app.get("/api/status", (req, res) => {
    res.json({
        project: "ZERO TRACE",
        status: "Backend is working successfully"
    });
});

// =====================================
// MONGODB STATUS
// =====================================

app.get("/api/db-status", (req, res) => {
    const isConnected = mongoose.connection.readyState === 1;

    res.json({
        project: "ZERO TRACE",
        database: "MongoDB Atlas",
        connected: isConnected,
        status: isConnected
            ? "Database connected successfully"
            : "Database not connected"
    });
});

// =====================================
// USER REGISTRATION API
// =====================================

app.post("/api/register", async (req, res) => {
    try {
        const { username, email, password } = req.body;

        // Validate input
        if (!username || !password) {
            return res.status(400).json({
                message: "Username and password are required."
            });
        }

        const cleanUsername = username.trim().toLowerCase();

        if (!cleanUsername) {
            return res.status(400).json({
                message: "Please enter a valid username."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters."
            });
        }

        const cleanEmail =
            typeof email === "string" && email.trim()
                ? email.trim().toLowerCase()
                : undefined;

        // Check existing account
        const conditions = [
            { username: cleanUsername }
        ];

        if (cleanEmail) {
            conditions.push({ email: cleanEmail });
        }

        const existingUser = await User.findOne({
            $or: conditions
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Username or email already exists."
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Create user account
        const newUser = await User.create({
            username: cleanUsername,
            email: cleanEmail,
            passwordHash
        });

        // Create player profile
        try {
            await Player.create({
                username: cleanUsername
            });
        } catch (playerError) {
            // Remove account if profile creation fails
            await User.findByIdAndDelete(newUser._id);
            throw playerError;
        }

        // Success response
        res.status(201).json({
            message: "ZERO TRACE account created successfully!",
            user: {
                id: newUser._id,
                username: newUser.username,
                email: newUser.email
            }
        });

    } catch (error) {
        console.error("Registration error:", error.message);

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Username or email already exists."
            });
        }

        res.status(500).json({
            message: "Registration failed."
        });
    }
});

// =====================================
// START SERVER & CONNECT DATABASE
// =====================================

const PORT = process.env.PORT || 3001;

async function startServer() {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing from .env file.");
        }

        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected Successfully!");

        app.listen(PORT, () => {
            console.log(
                `ZERO TRACE Server running on port ${PORT}`
            );
        });

    } catch (error) {
        console.error(
            "MongoDB connection failed:",
            error.message
        );

        process.exit(1);
    }
}

startServer();
