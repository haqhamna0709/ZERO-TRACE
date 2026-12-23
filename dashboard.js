
/* =====================================
   ZERO TRACE - ADVANCED DASHBOARD
   PHASE 09: MONGODB INTEGRATION
===================================== */

const currentUser = Storage.getSession();
let dashboardPlayer = null;


// =====================================
// START DASHBOARD
// =====================================

async function startDashboard() {

    if (!currentUser) {
        Storage.logout();
        window.location.replace("index.html");
        return;
    }

    try {
        dashboardPlayer = await Storage.refreshPlayer(currentUser);
    } catch (error) {
        console.warn("Using local player data:", error);
        dashboardPlayer = Storage.getPlayer(currentUser);
    }

    if (!dashboardPlayer) {
        Storage.logout();
        window.location.replace("index.html");
        return;
    }

    dashboardPlayer = Storage.ensurePlayerSchema(dashboardPlayer);

    initializeDashboard();
}


// =====================================
// INITIALIZE DASHBOARD
// =====================================

function initializeDashboard() {

    dashboardPlayer = Storage.getPlayer(currentUser);

    if (!dashboardPlayer) {
        Storage.logout();
        window.location.replace("index.html");
        return;
    }

    const totalXP = Math.max(
        0,
        Number(dashboardPlayer.totalXP ?? dashboardPlayer.xp ?? 0)
    );

    const level = Math.floor(totalXP / 500) + 1;
    const currentLevelXP = totalXP % 500;
    const remainingXP = 500 - currentLevelXP;
    const progress = (currentLevelXP / 500) * 100;

    dashboardPlayer.level = level;
    dashboardPlayer.totalXP = totalXP;
    dashboardPlayer.xp = totalXP;

    Storage.savePlayer(dashboardPlayer);

    const username = dashboardPlayer.username || currentUser;

    $("welcomeName").textContent = username;
    $("topUsername").textContent = username;
    $("topAvatar").textContent = username.charAt(0).toUpperCase();
    $("levelAvatar").textContent = username.charAt(0).toUpperCase();

    $("playerLevel").textContent = String(level).padStart(2, "0");
    $("rankName").textContent = getRank(level);

    $("totalXP").textContent = totalXP.toLocaleString();
    $("xpText").textContent = `${currentLevelXP} / 500 XP`;
    $("xpRemaining").textContent =
        `${remainingXP} XP remaining until next level`;

    $("xpFill").style.width = `${progress}%`;

    const completedCases = dashboardPlayer.completedCases || [];
    const collectedEvidence = dashboardPlayer.collectedEvidence || [];
    const achievements = dashboardPlayer.achievements || [];

    $("completedCases").textContent = completedCases.length;
    $("evidenceCount").textContent = collectedEvidence.length;
    $("achievementCount").textContent = achievements.length;
    $("evidencePreviewCount").textContent = collectedEvidence.length;

    renderMissions();
    loadActivities();
    loadAchievements();
}


// =====================================
// HELPER
// =====================================

function $(id) {
    return document.getElementById(id);
}


// =====================================
// RANK SYSTEM
// =====================================

function getRank(level) {

    if (level >= 10) return "ELITE INVESTIGATOR";
    if (level >= 7) return "MASTER ANALYST";
    if (level >= 5) return "SENIOR INVESTIGATOR";
    if (level >= 3) return "DIGITAL ANALYST";
    if (level >= 2) return "JUNIOR INVESTIGATOR";

    return "ROOKIE INVESTIGATOR";
}


// =====================================
// MISSION CARDS
// =====================================

function renderMissions() {

    const container = $("missionGrid");

    if (!container) return;

    container.replaceChildren();

    const unlocked = dashboardPlayer.unlockedCases || [];
    const completed = dashboardPlayer.completedCases || [];

    CASES.forEach(item => {

        const isUnlocked = unlocked.includes(item.id);
        const isCompleted = completed.includes(item.id);

        const card = document.createElement("article");
        card.className = "mission-card";

        const top = document.createElement("div");
        top.className = "mission-top";

        const number = document.createElement("span");
        number.className = "case-number";
        number.textContent = `CASE ${item.number}`;

        const difficulty = document.createElement("span");
        difficulty.className = "difficulty";
        difficulty.textContent = item.difficulty;

        difficulty.classList.add(
            item.difficulty === "BEGINNER" ? "easy" : "medium"
        );

        top.append(number, difficulty);

        const symbol = document.createElement("div");
        symbol.className = "mission-symbol cyan-symbol";
        symbol.textContent = "◈";

        const title = document.createElement("h3");
        title.textContent = item.title;

        const description = document.createElement("p");
        description.textContent = item.description;

        const footer = document.createElement("div");
        footer.className = "mission-footer";

        const reward = document.createElement("span");
        reward.textContent =
            `REWARD: ${Number(item.reward ?? item.xpReward ?? 0)} XP`;

        const button = document.createElement("button");
        button.className = "mission-button";

        if (isCompleted) {

            button.textContent = "COMPLETED ✓";

            button.addEventListener("click", () => {
                window.location.href = `case.html?case=${item.id}&replay=1`;
            });

        } else if (isUnlocked) {

            button.textContent = "START →";

            button.addEventListener("click", () => {
                window.location.href = `case.html?case=${item.id}`;
            });

        } else {

            button.textContent = "LOCKED";
            button.disabled = true;
        }

        footer.append(reward, button);
        card.append(top, symbol, title, description, footer);

        container.appendChild(card);
    });
}


// =====================================
// RECENT ACTIVITIES
// =====================================

function loadActivities() {

    const container = $("activityList");

    if (!container) return;

    container.replaceChildren();

    const activities = dashboardPlayer.activities || [];

    if (!activities.length) {
        showEmpty(container, "No investigation activities yet.");
        return;
    }

    [...activities].reverse().slice(0, 5).forEach(activity => {

        const item = document.createElement("div");
        item.className = "activity-item";

        const icon = document.createElement("div");
        icon.className = "activity-icon";
        icon.textContent = "◈";

        const details = document.createElement("div");

        const title = document.createElement("h4");
        title.textContent = activity.title || "Investigation Activity";

        const description = document.createElement("p");
        description.textContent = activity.description || "";

        const time = document.createElement("time");

        time.textContent = activity.date
            ? new Date(activity.date).toLocaleString()
            : "Recently";

        details.append(title, description, time);
        item.append(icon, details);

        container.appendChild(item);
    });
}


// =====================================
// ACHIEVEMENTS
// =====================================

function loadAchievements() {

    const container = $("achievementList");

    if (!container) return;

    container.replaceChildren();

    const achievements = dashboardPlayer.achievements || [];

    if (!achievements.length) {
        showEmpty(
            container,
            "Complete your first investigation to unlock an achievement."
        );
        return;
    }

    const achievementIcons = {
        first_discovery: "⌖",
        case_solver: "⟡",
        elite_investigator: "⌬",
        master_analyst: "⟁",
        evidence_expert: "⦿"
    };

    achievements.forEach(achievement => {

        const id = typeof achievement === "string"
            ? achievement
            : achievement.id;

        const item = document.createElement("div");
        item.className = "achievement-item";

        const icon = document.createElement("div");
        icon.className = "achievement-icon";

        icon.textContent =
            achievement?.icon ||
            achievementIcons[id] ||
            "✧";

        const details = document.createElement("div");

        const title = document.createElement("h4");
        title.textContent =
            typeof achievement === "string"
                ? achievement
                : achievement.title || id;

        const description = document.createElement("p");
        description.textContent =
            typeof achievement === "string"
                ? "Achievement unlocked."
                : achievement.description || "Achievement unlocked.";

        details.append(title, description);
        item.append(icon, details);

        container.appendChild(item);
    });
}


// =====================================
// EMPTY STATE
// =====================================

function showEmpty(container, message) {

    const element = document.createElement("p");
    element.className = "empty-state";
    element.textContent = message;

    container.appendChild(element);
}


// =====================================
// LOGOUT
// =====================================

$("logoutBtn").addEventListener("click", () => {

    if (confirm("Are you sure you want to logout?")) {
        Storage.logout();
        window.location.replace("index.html");
    }
});


// =====================================
// START
// =====================================

startDashboard();
