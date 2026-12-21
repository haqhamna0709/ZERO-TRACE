
const mongoose = require("mongoose");

const playerSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true
    },

    totalXP: {
        type: Number,
        default: 0
    },

    level: {
        type: Number,
        default: 1
    },

    unlockedCases: {
        type: [String],
        default: ["case001"]
    },

    completedCases: {
        type: [String],
        default: []
    },

    achievements: {
        type: [String],
        default: []
    }

}, {
    timestamps: true
});

module.exports = mongoose.model("Player", playerSchema);
