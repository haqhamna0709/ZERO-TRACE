
/* ZERO TRACE - ACHIEVEMENTS ENGINE */

const currentUser = Storage.getSession();

let player = currentUser
    ? Storage.getPlayer(currentUser)
    : null;

if (!player) {

    Storage.logout();
    window.location.replace("index.html");

} else {

    renderAchievementCenter();

}


// ACHIEVEMENT DEFINITIONS

const achievementDefinitions = [

    {
        id: "first_discovery",
        title: "First Discovery",
        description: "Collect your first piece of evidence.",
        icon: "⌖",
        target: 1,
        type: "evidence"
    },

    {
        id: "case_solver",
        title: "Case Solver",
        description: "Complete your first investigation.",
        icon: "⟡",
        target: 1,
        type: "cases"
    },

    {
        id: "elite_investigator",
        title: "Elite Investigator",
        description: "Reach Level 5.",
        icon: "⌬",
        target: 5,
        type: "level"
    },

    {
        id: "master_analyst",
        title: "Master Analyst",
        description: "Complete 5 investigations.",
        icon: "⟁",
        target: 5,
        type: "cases"
    },

    {
        id: "evidence_expert",
        title: "Evidence Expert",
        description: "Collect 10 evidence items.",
        icon: "⦿",
        target: 10,
        type: "evidence"
    }

];


// GET PLAYER PROGRESS

function getProgress(type) {

    if (type === "evidence") {
        return (player.collectedEvidence || []).length;
    }

    if (type === "cases") {
        return (player.completedCases || []).length;
    }

    if (type === "level") {
        return Number(player.level || 1);
    }

    return 0;
}


// CHECK UNLOCK STATUS

function isUnlocked(id) {

    const achievements = player.achievements || [];

    return achievements.some(item =>
        typeof item === "string"
            ? item === id
            : item?.id === id
    );
}


// RENDER ACHIEVEMENTS

function renderAchievementCenter() {

    player = Storage.getPlayer(currentUser);

    if (!player) return;

    const grid = document.getElementById("achievementGrid");

    grid.replaceChildren();

    const savedAchievements = player.achievements || [];

    const unlockedDefinitions =
        achievementDefinitions.filter(item => isUnlocked(item.id));

    const customAchievements = savedAchievements.filter(item =>
        typeof item === "object" &&
        item.id &&
        !achievementDefinitions.some(definition => definition.id === item.id)
    );

    const totalUnlocked =
        unlockedDefinitions.length + customAchievements.length;

    const totalAvailable =
        achievementDefinitions.length + customAchievements.length;

    document.getElementById("unlockedCount").textContent =
        totalUnlocked;

    document.getElementById("totalCount").textContent =
        totalAvailable;

    const rate = totalAvailable
        ? Math.round((totalUnlocked / totalAvailable) * 100)
        : 0;

    document.getElementById("completionRate").textContent =
        `${rate}%`;


    // STANDARD ACHIEVEMENTS

    achievementDefinitions.forEach(achievement => {

        const unlocked = isUnlocked(achievement.id);

        const progress = Math.min(
            getProgress(achievement.type),
            achievement.target
        );

        const percentage =
            (progress / achievement.target) * 100;

        const card = document.createElement("article");

        card.className = unlocked
            ? "badge-card unlocked"
            : "badge-card locked";

        const symbol = document.createElement("div");

        symbol.className = "badge-symbol";

        symbol.textContent = achievement.icon;

        const details = document.createElement("div");

        details.className = "badge-details";

        const title = document.createElement("h3");

        title.textContent = achievement.title;

        const description = document.createElement("p");

        description.textContent = achievement.description;

        const status = document.createElement("span");

        status.className = "badge-status";

        status.textContent = unlocked
            ? "✓ UNLOCKED"
            : `LOCKED • ${progress}/${achievement.target}`;

        details.append(title, description, status);

        if (!unlocked) {

            const progressBar = document.createElement("div");

            progressBar.className = "badge-progress";

            const fill = document.createElement("div");

            fill.className = "badge-progress-fill";

            fill.style.width = `${percentage}%`;

            progressBar.appendChild(fill);

            details.appendChild(progressBar);

        }

        card.append(symbol, details);

        grid.appendChild(card);

    });


    // CASE-SPECIFIC ACHIEVEMENTS

    customAchievements.forEach(achievement => {

        const card = document.createElement("article");

        card.className = "badge-card unlocked";

        const symbol = document.createElement("div");

        symbol.className = "badge-symbol";

        symbol.textContent = achievement.icon || "✧";

        const details = document.createElement("div");

        details.className = "badge-details";

        const title = document.createElement("h3");

        title.textContent = achievement.title;

        const description = document.createElement("p");

        description.textContent = achievement.description;

        const status = document.createElement("span");

        status.className = "badge-status";

        status.textContent = "✓ UNLOCKED";

        details.append(title, description, status);

        card.append(symbol, details);

        grid.appendChild(card);

    });

}
