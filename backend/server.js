

// =====================================
// ZERO TRACE - BACKEND SERVER
// Phase 10: Security & Final Integration
// =====================================

require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

const User = require("./models/User");
const Player = require("./models/Player");

const app = express();

// =====================================
// SECURITY MIDDLEWARE
// =====================================

app.disable("x-powered-by");

app.use(helmet());

app.use(cors());

app.use(express.json({
    limit: "100kb"
}));

// =====================================
// LOGIN RATE LIMITER
// =====================================

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        message: "Too many login attempts. Please try again after 15 minutes."
    }
});

// =====================================
// JWT AUTHENTICATION MIDDLEWARE
// =====================================

function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (
        !authHeader ||
        typeof authHeader !== "string" ||
        !authHeader.startsWith("Bearer ")
    ) {
        return res.status(401).json({
            message: "Authentication required."
        });
    }

    const token = authHeader.slice(7).trim();

    if (!token) {
        return res.status(401).json({
            message: "Authentication required."
        });
    }

    if (!process.env.JWT_SECRET) {
        return res.status(500).json({
            message: "Server authentication configuration error."
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) {
            return res.status(403).json({
                message: "Invalid or expired token."
            });
        }

        if (!decoded || typeof decoded.username !== "string") {
            return res.status(403).json({
                message: "Invalid authentication token."
            });
        }

        req.user = decoded;
        next();
    });
}

// =====================================
// BASIC ROUTES
// =====================================

app.get("/", (req, res) => {
    res.send("ZERO TRACE Backend is running.");
});

app.get("/api/status", (req, res) => {
    res.json({
        message: "ZERO TRACE API is running.",
        status: "online"
    });
});

app.get("/api/db-status", (req, res) => {
    res.json({
        connected: mongoose.connection.readyState === 1,
        database: mongoose.connection.name || null
    });
});

// =====================================
// REGISTER ROUTE
// =====================================

app.post("/api/register", async (req, res) => {
    try {
        const { username, email, password } = req.body || {};

        if (
            typeof username !== "string" ||
            typeof password !== "string" ||
            (email !== undefined && typeof email !== "string")
        ) {
            return res.status(400).json({
                message: "Invalid registration information."
            });
        }

        const cleanUsername = username.trim().toLowerCase();
        const cleanEmail = email ? email.trim().toLowerCase() : "";

        if (!cleanUsername || !password) {
            return res.status(400).json({
                message: "Username and password are required."
            });
        }

        if (cleanUsername.length < 3 || cleanUsername.length > 30) {
            return res.status(400).json({
                message: "Username must be between 3 and 30 characters."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters."
            });
        }

        if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                message: "Please enter a valid email address."
            });
        }

        const existingUser = await User.findOne({
            $or: [
                { username: cleanUsername },
                ...(cleanEmail ? [{ email: cleanEmail }] : [])
            ]
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Username or email already exists."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const newUser = new User({
            username: cleanUsername,
            email: cleanEmail || undefined,
            passwordHash
        });

        await newUser.save();

        try {
            const newPlayer = new Player({
                username: cleanUsername
            });

            await newPlayer.save();

            return res.status(201).json({
                message: "Registration successful.",
                user: {
                    id: newUser._id,
                    username: newUser.username,
                    email: newUser.email
                },
                player: newPlayer
            });

        } catch (playerError) {
            await User.findByIdAndDelete(newUser._id);
            throw playerError;
        }

    } catch (error) {
        console.error("Registration error:", error.message);

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Username or email already exists."
            });
        }

        res.status(500).json({
            message: "Registration failed. Please try again."
        });
    }
});

// =====================================
// LOGIN ROUTE
// =====================================

app.post("/api/login", loginLimiter, async (req, res) => {
    try {
        const { username, password } = req.body || {};

        if (
            typeof username !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !password
        ) {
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

        const passwordMatch = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!passwordMatch) {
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

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                message: "Server authentication configuration error."
            });
        }

        const token = jwt.sign(
            { username: user.username },
            process.env.JWT_SECRET,
            { expiresIn: "2h" }
        );

        return res.json({
            message: "Login successful.",
            token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            },
            player
        });

    } catch (error) {
        console.error("Login error:", error.message);

        res.status(500).json({
            message: "Login failed. Please try again."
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
            const requestedUsername = req.params.username.toLowerCase();

            if (req.user.username !== requestedUsername) {
                return res.status(403).json({
                    message: "You cannot access another player's data."
                });
            }

            const player = await Player.findOne({
                username: requestedUsername
            });

            if (!player) {
                return res.status(404).json({
                    message: "Player not found."
                });
            }

            return res.json({ player });

        } catch (error) {
            console.error("Get player error:", error.message);

            res.status(500).json({
                message: "Unable to retrieve player data."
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
            const requestedUsername = req.params.username.toLowerCase();

            if (req.user.username !== requestedUsername) {
                return res.status(403).json({
                    message: "You cannot update another player's data."
                });
            }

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
                    Object.prototype.hasOwnProperty.call(req.body, field)
                ) {
                    updates[field] = req.body[field];
                }
            }

            if (Object.keys(updates).length === 0) {
                return res.status(400).json({
                    message: "No valid player fields provided."
                });
            }

            const player = await Player.findOneAndUpdate(
                { username: requestedUsername },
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

            return res.json({
                message: "Player data updated successfully.",
                player
            });

        } catch (error) {
            console.error("Update player error:", error.message);

            res.status(500).json({
                message: "Unable to update player data."
            });
        }
    }
);

// =====================================
// 404 ROUTE
// =====================================

app.use((req, res) => {
    res.status(404).json({
        message: "Route not found."
    });
});

// =====================================
// ERROR HANDLER
// =====================================

app.use((err, req, res, next) => {
    console.error("Server error:", err.message);

    if (res.headersSent) {
        return next(err);
    }

    res.status(err.status || 500).json({
        message: "An unexpected server error occurred."
    });
});

// =====================================
// DATABASE CONNECTION & SERVER START
// =====================================

const PORT = process.env.PORT || 3001;

async function startServer() {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing from .env");
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing from .env");
        }

        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB connected successfully.");
        console.log("Database:", mongoose.connection.name);

        app.listen(PORT, () => {
            console.log(`ZERO TRACE server running on port ${PORT}`);
            console.log(`API: http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
}

startServer();
