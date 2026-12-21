const bcrypt = require("bcryptjs");

const User = require("./models/User");
const Player = require("./models/Player");
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

// Home route
app.get("/", (req, res) => {
    res.send("ZERO TRACE Backend is Running!");
});

// API status
app.get("/api/status", (req, res) => {
    res.json({
        project: "ZERO TRACE",
        status: "Backend is working successfully"
    });
});
// MongoDB connection status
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
// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB Connected Successfully!");

        const PORT = process.env.PORT || 3001;

        app.listen(PORT, () => {
            console.log(`ZERO TRACE Server running on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.log("MongoDB connection failed:", error.message);
    });
