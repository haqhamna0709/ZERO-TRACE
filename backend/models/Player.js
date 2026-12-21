
const mongoose = require("mongoose");

const playerSchema = new mongoose.Schema({

    // Player Information
    username: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    // Game Statistics
    level: {
        type: Number,
        default: 1
    },

    xp: {
        type: Number,
        default: 0
    },

    totalXP: {
        type: Number,
        default: 0
    },

    // Case Management
    unlockedCases: {
        type: [String],
        default: ["case001"]
    },

    completedCases: {
        type: [String],
        default: []
    },

    // Investigation Data
    collectedEvidence: {
        type: [mongoose.Schema.Types.Mixed],
        default: []
    },

    caseProgress: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },

    caseAttempts: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },

    // Achievements
    achievements: {
        type: [mongoose.Schema.Types.Mixed],
        default: []
    },

    // Activity History
    activities: {
        type: [mongoose.Schema.Types.Mixed],
        default: []
    },

    // Investigation Reports - Phase 08
    investigationReports: {
        type: [mongoose.Schema.Types.Mixed],
        default: []
    }

}, {
    timestamps: true
});

module.exports = mongoose.model("Player", playerSchema);
