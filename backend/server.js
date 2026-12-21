
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const User = require("./models/User");
const Player = require("./models/Player");

const app = express();

app.use(cors());
app.use(express.json());

// HOME
app.get("/", (req, res) => {
    res.send("ZERO TRACE Backend is Running!");
});

// BACKEND STATUS
app.get("/api/status", (req, res) => {
    res.json({
        project: "ZERO TRACE",
        status: "Backend is working successfully"
    });
});

// DATABASE STATUS
app.get("/api/db-status", (req, res) => {
    const connected = mongoose.connection.readyState === 1;

    res.json({
        project: "ZERO TRACE",
        database: "MongoDB Atlas",
        connected,
        status: connected
            ? "Database connected successfully"
            : "Database not connected"
    });
});

// REGISTER
app.post("/api/register", async (req, res) => {
    try {
        const { username, email, password } = req.body;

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

        const conditions = [{ username: cleanUsername }];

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

        const passwordHash = await bcrypt.hash(password, 12);

        const newUser = await User.create({
            username: cleanUsername,
            email: cleanEmail,
            passwordHash
        });

        try {
            await Player.create({
                username: cleanUsername
            });
        } catch (playerError) {
            await User.findByIdAndDelete(newUser._id);
            throw playerError;
        }

        return res.status(201).json({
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

        return res.status(500).json({
            message: "Registration failed."
        });
    }
});

// LOGIN
app.post("/api/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                message: "Username and password are required."
            });
        }

        const cleanUsername = username.trim().toLowerCase();

        const user = await User.findOne({
            username: cleanUsername
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid username or password."
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                message: "Invalid username or password."
            });
        }

        const player = await Player.findOne({
            username: cleanUsername
        });

        if (!player) {
            return res.status(404).json({
                message: "Player profile not found."
            });
        }

        return res.status(200).json({
            message: "Login successful!",
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            },
            player: player
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            message: "Login failed."
        });
    }
});
// =====================================
// PLAYER PROGRESS APIs
// =====================================

// GET PLAYER PROGRESS
app.get("/api/player/:username", async (req, res) => {
    try {
        const username = req.params.username.trim().toLowerCase();

        const player = await Player.findOne({ username });

        if (!player) {
            return res.status(404).json({
                message: "Player not found."
            });
        }

        res.status(200).json(player);

    } catch (error) {
        console.error("Get player error:", error.message);

        res.status(500).json({
            message: "Could not retrieve player progress."
        });
    }
});


// UPDATE PLAYER PROGRESS
app.put("/api/player/:username", async (req, res) => {
    try {
        const username = req.params.username.trim().toLowerCase();

        const allowedFields = [
            "level",
            "xp",
            "totalXP",
            "unlockedCases",
            "completedCases",
            "collectedEvidence",
            "caseProgress",
            "caseAttempts",
            "achievements",
            "activities",
            "investigationReports"
        ];

        const updates = {};

        allowedFields.forEach(field => {
            if (Object.prototype.hasOwnProperty.call(req.body, field)) {
                updates[field] = req.body[field];
            }
        });

        const player = await Player.findOneAndUpdate(
            { username },
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (!player) {
            return res.status(404).json({
                message: "Player not found."
            });
        }

        res.status(200).json({
            message: "Player progress saved successfully!",
            player
        });

    } catch (error) {
        console.error("Update player error:", error.message);

        res.status(500).json({
            message: "Could not save player progress."
        });
    }
});
// START SERVER
const PORT = process.env.PORT || 3001;

async function startServer() {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing from .env file.");
        }

        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected Successfully!");

        app.listen(PORT, () => {
            console.log(`ZERO TRACE Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
        process.exit(1);
    }
}

startServer();
