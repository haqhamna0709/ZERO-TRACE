
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    email: {
        type: String,
        lowercase: true,
        trim: true,
        sparse: true,
        unique: true
    },

    passwordHash: {
        type: String,
        required: true
    }

}, {
    timestamps: true
});

module.exports = mongoose.model("User", userSchema);
