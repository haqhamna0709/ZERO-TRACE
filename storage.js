
/* =================================
   ZERO TRACE - STORAGE SYSTEM
   PHASE 09: LOCAL + MONGODB STORAGE
================================= */

const API_URL = "http://localhost:3001/api";

const Storage = {

    // Keeps local saves immediate and sends MongoDB updates in order.
    _syncQueues: {},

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

        return this.ensurePlayerSchema(player);
    },

    // Get all locally cached players
    getAllPlayers() {
        try {
            return JSON.parse(
                localStorage.getItem("ztPlayers") || "{}"
            );
        } catch {
            return {};
        }
    },

    // Ensure existing players have all required properties
    ensurePlayerSchema(player) {
        if (!player) return null;

        player.completedCases = player.completedCases || [];
        player.unlockedCases = player.unlockedCases || ["case001"];
        player.collectedEvidence = player.collectedEvidence || [];
        player.achievements = player.achievements || [];
        player.activities = player.activities || [];
        player.caseProgress = player.caseProgress || {};
        player.investigationReports =
            player.investigationReports || [];
        player.caseAttempts = player.caseAttempts || {};

        if (player.level == null) player.level = 1;
        if (player.xp == null) player.xp = 0;
        if (player.totalXP == null) player.totalXP = 0;

        return player;
    },

    // Save locally first, then synchronize with MongoDB
    savePlayer(player, syncToServer = true) {
        if (!player || !player.username) {
            console.error("Cannot save player: username is missing.");
            return null;
        }

        player = this.ensurePlayerSchema(player);

        const username = player.username.toLowerCase();
        const players = this.getAllPlayers();

        players[username] = player;

        localStorage.setItem(
            "ztPlayers",
            JSON.stringify(players)
        );

        if (syncToServer) {
            this.syncPlayerToMongoDB(player);
        }

        return player;
    },

    // Send player progress to MongoDB in sequence
    syncPlayerToMongoDB(player) {
        if (!player || !player.username) return;

        const token = sessionStorage.getItem("ztAuthToken");

        if (!token) {
            console.warn(
                "Player progress saved locally. Login token is missing."
            );
            return;
        }

        const username = player.username.toLowerCase();

        const playerData = {
            level: player.level,
            xp: player.xp,
            totalXP: player.totalXP,
            unlockedCases: player.unlockedCases,
            completedCases: player.completedCases,
            collectedEvidence: player.collectedEvidence,
            caseProgress: player.caseProgress,
            caseAttempts: player.caseAttempts,
            achievements: player.achievements,
            activities: player.activities,
            investigationReports: player.investigationReports
        };

        const previousSave =
            this._syncQueues[username] || Promise.resolve();

        this._syncQueues[username] = previousSave
            .catch(() => {
                // Continue even if an earlier save failed.
            })
            .then(async () => {

                const response = await fetch(
                    `${API_URL}/player/${encodeURIComponent(username)}`,
                    {
                        method: "PUT",
                        headers: {
                            "Content-Type": "application/json",
                            "Authorization": `Bearer ${token}`
                        },
                        body: JSON.stringify(playerData)
                    }
                );

                if (!response.ok) {
                    const errorText = await response.text();

                    throw new Error(
                        `MongoDB save failed (${response.status}): ${errorText}`
                    );
                }

                return response.json().catch(() => ({}));
            })
            .catch(error => {
                console.error(
                    "Could not sync player progress to MongoDB:",
                    error
                );
            });
    },

    // Refresh player data from MongoDB
    async refreshPlayer(username) {
        if (!username) return null;

        const token = sessionStorage.getItem("ztAuthToken");

        if (!token) {
            throw new Error(
                "Authentication token is missing. Please login again."
            );
        }

        try {
            const response = await fetch(
                `${API_URL}/player/${encodeURIComponent(username.toLowerCase())}`,
                {
                    method: "GET",
                    headers: {
                        "Authorization": `Bearer ${token}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error(
                    `Player refresh failed (${response.status}).`
                );
            }

            const data = await response.json();
            const player = data.player || data;

            if (!player || !player.username) {
                throw new Error(
                    "The server did not return valid player data."
                );
            }

            return this.savePlayer(player, false);

        } catch (error) {
            console.error(
                "Could not refresh player from MongoDB:",
                error
            );

            throw error;
        }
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

    // Get number of attempts for a particular case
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

    // Create login session and store JWT token
    setSession(username, token = null) {
        sessionStorage.setItem(
            "ztCurrentUser",
            username
        );

        if (token) {
            sessionStorage.setItem(
                "ztAuthToken",
                token
            );
        }
    },

    // Get current logged-in user
    getSession() {
        return sessionStorage.getItem("ztCurrentUser");
    },

    // Get authentication token
    getToken() {
        return sessionStorage.getItem("ztAuthToken");
    },

    // End session
    logout() {
        sessionStorage.removeItem("ztCurrentUser");
        sessionStorage.removeItem("ztAuthToken");
    }

};


// =================================
// LEGACY PASSWORD HASHING
// Backend authentication uses bcrypt.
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

        caseProgress: {},
        investigationReports: [],
        caseAttempts: {},

        createdAt: new Date().toISOString()

    };

}
