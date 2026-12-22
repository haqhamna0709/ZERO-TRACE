
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

require("dotenv").config();

const User = require("./models/User");
const Player = require("./models/Player");

const app = express();

// =====================================
// MIDDLEWARE
// =====================================

app.use(cors());
app.use(express.json({ limit: "100kb" }));

// =====================================
// JWT AUTHENTICATION MIDDLEWARE
// =====================================

function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Authentication required."
        });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            message: "Authentication token missing."
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (error, user) => {
        if (error) {
            return res.status(403).json({
                message: "Invalid or expired token."
            });
        }

        req.user = user;
        next();
    });
}

// =====================================
// HOME ROUTE
// =====================================

app.get("/", (req, res) => {
    res.send("ZERO TRACE Backend is Running!");
});

// =====================================
// BACKEND STATUS
// =====================================

app.get("/api/status", (req, res) => {
    res.json({
        project: "ZERO TRACE",
        status: "Backend is working successfully"
    });
});

// =====================================
// DATABASE STATUS
// =====================================

app.get("/api/db-status", (req, res) => {
    const connected = mongoose.connection.readyState === 1;

    res.json({
        project: "ZERO TRACE",
        database: "MongoDB Atlas",
        connected: connected,
        status: connected
            ? "Database connected successfully"
            : "Database not connected"
    });
});

// =====================================
// REGISTER API
// =====================================

app.post("/api/register", async (req, res) => {
    try {
        const { username, email, password } = req.body;

        // Validate input
        if (
            typeof username !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: "Valid username and password are required."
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
                message: "Password must contain at least 8 characters."
            });
        }

        const cleanEmail =
            typeof email === "string" && email.trim()
                ? email.trim().toLowerCase()
                : undefined;

        // Check existing username or email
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

        // Create user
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

// =====================================
// LOGIN API
// =====================================

app.post("/api/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        // Validate input
        if (
            typeof username !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: "Valid username and password are required."
            });
        }

        const cleanUsername = username.trim().toLowerCase();

        // Find user
        const user = await User.findOne({
            username: cleanUsername
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid username or password."
            });
        }

        // Verify password
        const passwordMatches = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                message: "Invalid username or password."
            });
        }

        // Find player
        const player = await Player.findOne({
            username: cleanUsername
        });

        if (!player) {
            return res.status(404).json({
                message: "Player profile not found."
            });
        }

        // Check JWT secret
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing from .env");
        }

        // Generate JWT token
        const token = jwt.sign(
            {
                username: user.username
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "2h"
            }
        );

        return res.status(200).json({
            message: "Login successful!",
            token: token,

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
// GET PLAYER DATA
// =====================================

app.get(
    "/api/player/:username",
    authenticateToken,
    async (req, res) => {
        try {
            const username = req.params.username.toLowerCase();

            // Prevent access to another player's data
            if (req.user.username !== username) {
                return res.status(403).json({
                    message: "You cannot access another player's data."
                });
            }

            const player = await Player.findOne({
                username: username
            });

            if (!player) {
                return res.status(404).json({
                    message: "Player not found."
                });
            }

            return res.status(200).json({
                player: player
            });

        } catch (error) {
            console.error("Get player error:", error.message);

            return res.status(500).json({
                message: "Could not retrieve player data."
            });
        }
    }
);

// =====================================
// UPDATE PLAYER DATA
// =====================================

app.put(
    "/api/player/:username",
    authenticateToken,
    async (req, res) => {
        try {
            const username = req.params.username.toLowerCase();

            // Prevent updating another player's data
            if (req.user.username !== username) {
                return res.status(403).json({
                    message: "You cannot update another player's data."
                });
            }

            // Only allow approved player fields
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

            for (const field of allowedFields) {
                if (
                    Object.prototype.hasOwnProperty.call(
                        req.body,
                        field
                    )
                ) {
                    updates[field] = req.body[field];
                }
            }

            if (Object.keys(updates).length === 0) {
                return res.status(400).json({
                    message: "No valid player data provided."
                });
            }

            const player = await Player.findOneAndUpdate(
                { username: username },
                { $set: updates },
                {
                    new: true,
                    runValidators: true
                }
            );

            if (!player) {
                return res.status(404).json({
                    message: "Player not found."
                });
            }

            return res.status(200).json({
                message: "Player progress saved successfully!",
                player: player
            });

        } catch (error) {
            console.error("Update player error:", error.message);

            return res.status(500).json({
                message: "Could not save player progress."
            });
        }
    }
);

// =====================================
// START SERVER
// =====================================

const PORT = process.env.PORT || 3001;

async function startServer() {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error(
                "MONGO_URI is missing from .env file."
            );
        }

        if (!process.env.JWT_SECRET) {
            throw new Error(
                "JWT_SECRET is missing from .env file."
            );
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
            "Server startup failed:",
            error.message
        );

        process.exit(1);
    }
}

startServer();
