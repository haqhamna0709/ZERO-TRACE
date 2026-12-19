
/* =================================
   ZERO TRACE - STORAGE SYSTEM
   PHASE 08: INVESTIGATION HISTORY
================================= */

const Storage = {

    // Get all registered accounts
    getAccounts() {

        try {
            return JSON.parse(
                localStorage.getItem("ztAccounts") || "{}"
            );

        } catch {
            return {};
        }

    },

    // Save registered accounts
    saveAccounts(accounts) {

        localStorage.setItem(
            "ztAccounts",
            JSON.stringify(accounts)
        );

    },

    // Get player information
    getPlayer(username) {

        if (!username) return null;

        const players = this.getAllPlayers();

        const player = players[username.toLowerCase()] || null;

        if (!player) return null;

        // Add new Phase 08 properties to existing players
        return this.ensurePlayerSchema(player);

    },

    // Get all players
    getAllPlayers() {

        try {
            return JSON.parse(
                localStorage.getItem("ztPlayers") || "{}"
            );

        } catch {
            return {};
        }

    },

    // Ensure existing players have the new properties
    ensurePlayerSchema(player) {

        player.completedCases = player.completedCases || [];

        player.unlockedCases = player.unlockedCases || ["case001"];

        player.collectedEvidence = player.collectedEvidence || [];

        player.achievements = player.achievements || [];

        player.activities = player.activities || [];

        player.caseProgress = player.caseProgress || {};

        player.investigationReports =
            player.investigationReports || [];

        player.caseAttempts = player.caseAttempts || {};

        return player;

    },

    // Save player progress
    savePlayer(player) {

        player = this.ensurePlayerSchema(player);

        const players = this.getAllPlayers();

        players[player.username.toLowerCase()] = player;

        localStorage.setItem(
            "ztPlayers",
            JSON.stringify(players)
        );

    },

    // Get investigation reports
    getInvestigationReports(username) {

        const player = this.getPlayer(username);

        if (!player) return [];

        return player.investigationReports;

    },

    // Save a completed investigation report
    addInvestigationReport(username, report) {

        const player = this.getPlayer(username);

        if (!player) return null;

        const newReport = {

            reportId:
                "report_" +
                Date.now() +
                "_" +
                Math.random().toString(36).slice(2, 8),

            caseID: report.caseID || "",

            caseTitle: report.caseTitle || "Unknown Case",

            caseNumber: report.caseNumber || "",

            difficulty: report.difficulty || "BEGINNER",

            completedAt: new Date().toISOString(),

            score: Number(report.score) || 0,

            xpEarned: Number(report.xpEarned) || 0,

            collectedEvidence: report.collectedEvidence || [],

            submittedAnswer: report.submittedAnswer || "",

            hintsUsed: Number(report.hintsUsed) || 0,

            wrongAttempts: Number(report.wrongAttempts) || 0,

            timeTakenSeconds:
                Number(report.timeTakenSeconds) || 0,

            challengeCompleted:
                Boolean(report.challengeCompleted),

            attemptNumber: Number(report.attemptNumber) || 1,

            isReplay: Boolean(report.isReplay)

        };

        player.investigationReports.push(newReport);

        this.savePlayer(player);

        return newReport;

    },

    // Get the number of attempts for a particular case
    getCaseAttemptCount(username, caseID) {

        const player = this.getPlayer(username);

        if (!player) return 0;

        return player.caseAttempts[caseID] || 0;

    },

    // Start a new investigation attempt
    startCaseAttempt(username, caseID) {

        const player = this.getPlayer(username);

        if (!player) return 0;

        player.caseAttempts[caseID] =
            (player.caseAttempts[caseID] || 0) + 1;

        this.savePlayer(player);

        return player.caseAttempts[caseID];

    },

    // Create login session
    setSession(username) {

        sessionStorage.setItem(
            "ztCurrentUser",
            username
        );

    },

    // Get current logged-in user
    getSession() {

        return sessionStorage.getItem("ztCurrentUser");

    },

    // End session
    logout() {

        sessionStorage.removeItem("ztCurrentUser");

    }

};


// =================================
// PASSWORD HASHING
// =================================

async function hashPassword(password, salt) {

    const encoder = new TextEncoder();

    const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(password),
        "PBKDF2",
        false,
        ["deriveBits"]
    );

    const hash = await crypto.subtle.deriveBits(
        {
            name: "PBKDF2",
            salt: encoder.encode(salt),
            iterations: 100000,
            hash: "SHA-256"
        },
        key,
        256
    );

    return Array.from(new Uint8Array(hash))
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");

}


// =================================
// CREATE DEFAULT PLAYER
// =================================

function createNewPlayer(username) {

    return {

        username: username,

        level: 1,

        xp: 0,

        totalXP: 0,

        completedCases: [],

        unlockedCases: ["case001"],

        collectedEvidence: [],

        achievements: [],

        activities: [
            {
                title: "Investigator Account Created",
                description: "Welcome to ZERO TRACE.",
                date: new Date().toISOString()
            }
        ],

        // Existing investigation progress
        caseProgress: {},

        // Phase 08: Permanent investigation reports
        investigationReports: [],

        // Phase 08: Number of attempts per case
        caseAttempts: {},

        createdAt: new Date().toISOString()

    };

}
