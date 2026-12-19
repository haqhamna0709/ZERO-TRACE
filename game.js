
/* =====================================
   ZERO TRACE - INVESTIGATION ENGINE
===================================== */

const username = Storage.getSession();

let player = username ? Storage.getPlayer(username) : null;

const params = new URLSearchParams(window.location.search);

const caseID = params.get("case") || "case001";

const currentCase = CASES.find(item => item.id === caseID);
// PHASE 07 - ADVANCED SYSTEM

let timerInterval = null;

const DIFFICULTY_SETTINGS = {
    BEGINNER: {
        time: 600,
        multiplier: 1
    },
    INTERMEDIATE: {
        time: 480,
        multiplier: 1.5
    },
    ADVANCED: {
        time: 360,
        multiplier: 2
    },
    EXPERT: {
        time: 300,
        multiplier: 3
    }
};

const difficultySettings =
    DIFFICULTY_SETTINGS[currentCase?.difficulty] ||
    DIFFICULTY_SETTINGS.BEGINNER;


// AUTHENTICATION CHECK

if (!player) {

    Storage.logout();

    window.location.replace("index.html");

} else if (!currentCase) {

    window.location.replace("dashboard.html");

} else if (!player.unlockedCases.includes(caseID) &&
           !player.completedCases.includes(caseID)) {

    window.location.replace("dashboard.html");

} else {

    initializeGame();

}


// INITIALIZE GAME

function initializeGame() {

    document.getElementById("casePlayerName").textContent =
        player.username.toUpperCase();

    document.getElementById("caseNumber").textContent =
        currentCase.number;

    document.getElementById("caseTitle").textContent =
        currentCase.title;

    document.getElementById("caseDescription").textContent =
        currentCase.description;

    document.getElementById("caseDifficulty").textContent =
        currentCase.difficulty;

    document.getElementById("caseReward").textContent =
        `${currentCase.reward} XP REWARD`;

    document.getElementById("questionText").textContent =
        currentCase.question.text;

    renderBriefing();

    renderEvidence();

    updateEvidenceProgress();

   checkPreviousCompletion();

initializeAdvancedSystems();

setupGameEvents();

}


// BRIEFING

function renderBriefing() {

    const container = document.getElementById("briefingList");

    container.replaceChildren();

    currentCase.briefing.forEach((item, index) => {

        const row = document.createElement("div");

        row.className = "briefing-item";

        const number = document.createElement("span");

        number.textContent = `0${index + 1}`;

        const text = document.createElement("p");

        text.textContent = item;

        row.append(number, text);

        container.appendChild(row);

    });

}


// GET CURRENT PROGRESS

function getCaseProgress() {

    player = Storage.getPlayer(username);

    if (!player.caseProgress) {

        player.caseProgress = {};

    }

    if (!player.caseProgress[caseID]) {

        player.caseProgress[caseID] = {
    collectedEvidence: [],
    hintsUsed: 0,
    wrongAttempts: 0,
    score: 0,
    timerStartedAt: null,
    timedOut: false,
    challengeFailed: false,
    challengeCompleted: false
};
       
        Storage.savePlayer(player);

    }
const savedProgress = player.caseProgress[caseID];

savedProgress.collectedEvidence =
    savedProgress.collectedEvidence || [];

savedProgress.hintsUsed =
    Number(savedProgress.hintsUsed || 0);

savedProgress.wrongAttempts =
    Number(savedProgress.wrongAttempts || 0);

savedProgress.score =
    Number(savedProgress.score || 0);

savedProgress.timedOut =
    Boolean(savedProgress.timedOut);

savedProgress.challengeFailed =
    Boolean(savedProgress.challengeFailed);

savedProgress.challengeCompleted =
    Boolean(savedProgress.challengeCompleted);
    return player.caseProgress[caseID];
    

}


// EVIDENCE DISPLAY

function renderEvidence() {

    const container = document.getElementById("evidenceList");

    container.replaceChildren();

    const progress = getCaseProgress();

    currentCase.evidence.forEach(evidence => {

        const collected = progress.collectedEvidence.includes(
            evidence.id
        );

        const card = document.createElement("article");

        card.className = collected
            ? "evidence-card collected"
            : "evidence-card";

        const title = document.createElement("h4");

        title.textContent = evidence.title;

        const content = document.createElement("p");

        content.textContent = collected
            ? evidence.content
            : "Evidence not yet recovered. Collect this item to reveal its contents.";

        const button = document.createElement("button");

        button.className = "collect-button";

        button.textContent = collected
            ? "✓ COLLECTED"
            : "COLLECT EVIDENCE";

        button.disabled = collected;

        button.addEventListener("click", () => {

            collectEvidence(evidence.id);

        });

        card.append(title, content, button);

        container.appendChild(card);

    });

}


// COLLECT EVIDENCE

function collectEvidence(evidenceID) {

    player = Storage.getPlayer(username);

    const progress = getCaseProgress();

    if (progress.collectedEvidence.includes(evidenceID)) {
        return;
    }
    if (progress.timedOut) return;
    progress.collectedEvidence.push(evidenceID);
    addInvestigationScore(20);

    player.collectedEvidence =
        player.collectedEvidence || [];

    if (!player.collectedEvidence.includes(evidenceID)) {

        player.collectedEvidence.push(evidenceID);

    }

    addActivity(
        player,
        "Evidence Recovered",
        `Collected evidence from ${currentCase.title}.`
    );
    // FIRST DISCOVERY
if (player.collectedEvidence.length >= 1) {
    unlockAchievement(
        player,
        "first_discovery",
        "First Discovery",
        "Collected your first piece of evidence.",
        "⌖"
    );
}

// EVIDENCE EXPERT
if (player.collectedEvidence.length >= 10) {
    unlockAchievement(
        player,
        "evidence_expert",
        "Evidence Expert",
        "Collected 10 evidence items.",
        "⦿"
    );
}

Storage.savePlayer(player);

renderEvidence();
   
    updateEvidenceProgress();

    showGameMessage(
        "Evidence successfully recovered.",
        "success"
    );

}


// EVIDENCE PROGRESS

function updateEvidenceProgress() {

    const progress = getCaseProgress();

    const collected = progress.collectedEvidence.length;

    const total = currentCase.evidence.length;

    document.getElementById("evidenceProgress").textContent =
        `${collected} / ${total}`;

    document.getElementById("evidenceFill").style.width =
        `${(collected / total) * 100}%`;

}


// GAME EVENTS

function setupGameEvents() {

    document.getElementById("answerForm")
        .addEventListener("submit", checkAnswer);

    document.getElementById("hintButton")
        .addEventListener("click", showHint);

    document.getElementById("nextCaseButton")
        .addEventListener("click", goToNextCase);
        document.getElementById("retryButton")
    .addEventListener("click", restartInvestigation);

}


// ANSWER VALIDATION

function checkAnswer(event) {

    event.preventDefault();
    const currentProgress = getCaseProgress();

if (currentProgress.timedOut) {
    showGameMessage(
        "Time expired. Restart the investigation.",
        "error"
    );
    return;
}

    player = Storage.getPlayer(username);

    if (player.completedCases.includes(caseID)) {

        showGameMessage(
            "This investigation has already been completed.",
            "success"
        );

        return;

    }

    const progress = getCaseProgress();

    if (
        progress.collectedEvidence.length !==
        currentCase.evidence.length
    ) {

        showGameMessage(
            "Collect all evidence before submitting your answer.",
            "error"
        );

        return;

    }

    const input = document.getElementById("answerInput");

    const answer = input.value.trim().toLowerCase();

    const correctAnswer = currentCase.question.answer.toLowerCase();

    if (answer === correctAnswer) {

        completeCase();

    } else {

    const progress = getCaseProgress();

    progress.wrongAttempts++;
    progress.challengeFailed = true;

    progress.score = Math.max(0, progress.score - 15);

    Storage.savePlayer(player);

    document.getElementById("caseScore").textContent =
        progress.score;

    updateChallengeStatus();

    showGameMessage(
        "Incorrect answer. 15 points deducted. Review the evidence.",
        "error"
    );

    input.value = "";

}
}


// HINT SYSTEM

function showHint() {

    const progress = getCaseProgress();

    progress.hintsUsed++;
    progress.challengeFailed = true;

// Hint penalty
progress.score = Math.max(0, progress.score - 10);

document.getElementById("caseScore").textContent =
    progress.score;

updateChallengeStatus();

    Storage.savePlayer(player);

    const hintBox = document.getElementById("hintBox");

    hintBox.textContent =
        "INVESTIGATION HINT: " + currentCase.question.hint;

    hintBox.classList.remove("hidden");

    showGameMessage(
        "A new investigation hint is available.",
        "success"
    );

}


// COMPLETE CASE

function completeCase() {

    player = Storage.getPlayer(username);

    if (player.completedCases.includes(caseID)) {
        return;
    }
const progress = getCaseProgress();

if (progress.timedOut) {
    showGameMessage("Time expired. Restart the investigation.", "error");
    return;
}
    const reward = currentCase.reward;
    // AWARD ANSWER POINTS AND TIME BONUS

addInvestigationScore(100);

const elapsed = Math.floor(
    (Date.now() - progress.timerStartedAt) / 1000
);

const remainingTime = Math.max(
    0,
    difficultySettings.time - elapsed
);

addInvestigationScore(Math.floor(remainingTime / 10));

// CHECK SPECIAL CHALLENGE

completeSpecialChallenge();

// STOP TIMER

if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
}

    // UPDATE COMPLETED CASES

    player.completedCases.push(caseID);


   // UPDATE XP AND LEVEL

const oldLevel = Number(player.level || 1);

player.totalXP = Number(player.totalXP ?? player.xp ?? 0)
    + reward;

player.xp = player.totalXP;

// Every 500 XP = one new level
player.level = Math.floor(player.totalXP / 500) + 1;

// Check whether player leveled up
if (player.level > oldLevel) {
    addActivity(
        player,
        "LEVEL UP!",
        `Congratulations! You reached Level ${player.level}.`
    );
}

    // UNLOCK NEXT CASE

    const currentIndex = CASES.findIndex(
        item => item.id === caseID
    );

    const nextCase = CASES[currentIndex + 1];

    if (nextCase) {

        if (!player.unlockedCases.includes(nextCase.id)) {

            player.unlockedCases.push(nextCase.id);

        }

    }

// CREATE ACHIEVEMENT

player.achievements = player.achievements || [];

const achievement = {

    id: `achievement_${caseID}`,

    title: `${currentCase.title} Completed`,

    description: `Successfully solved Case ${currentCase.number}.`

};
// FIRST CASE SOLVED
if (player.completedCases.length >= 1) {
    unlockAchievement(
        player,
        "case_solver",
        "Case Solver",
        "Successfully completed your first investigation.",
        "⟡"
    );
}

// MASTER ANALYST
if (player.completedCases.length >= 5) {
    unlockAchievement(
        player,
        "master_analyst",
        "Master Analyst",
        "Successfully completed 5 investigations.",
        "⟁"
    );
}

// ELITE INVESTIGATOR
if (player.level >= 5) {
    unlockAchievement(
        player,
        "elite_investigator",
        "Elite Investigator",
        "Reached Level 5.",
        "⌬"
    );
}
// PREVENT DUPLICATE ACHIEVEMENTS

const alreadyUnlocked = player.achievements.some(
    item => item.id === achievement.id
);

if (!alreadyUnlocked) {

    player.achievements.push(achievement);

}
    // RECORD ACTIVITY

    addActivity(
        player,
        "Case Completed",
        `${currentCase.title} — Earned ${reward} XP.`
    );


    // SAVE PLAYER

    
// =====================================
// PHASE 08 - SAVE INVESTIGATION REPORT
// =====================================

// Calculate attempt number
player.caseAttempts = player.caseAttempts || {};

const attemptNumber =
    (player.caseAttempts[caseID] || 0) + 1;

player.caseAttempts[caseID] = attemptNumber;

// Prepare collected evidence details
const evidenceDetails = currentCase.evidence
    .filter(evidence =>
        progress.collectedEvidence.includes(evidence.id)
    )
    .map(evidence => ({
        id: evidence.id,
        title: evidence.title
    }));

// Save player progress first
Storage.savePlayer(player);

// Create permanent investigation report
Storage.addInvestigationReport(username, {

    caseID: caseID,

    caseTitle: currentCase.title,

    caseNumber: currentCase.number,

    difficulty: currentCase.difficulty,

    score: progress.score,

    xpEarned: reward,

    collectedEvidence: evidenceDetails,

    submittedAnswer:
        document.getElementById("answerInput").value.trim(),

    hintsUsed: progress.hintsUsed,

    wrongAttempts: progress.wrongAttempts,

    timeTakenSeconds: elapsed,

    challengeCompleted: progress.challengeCompleted,

    attemptNumber: attemptNumber,

    isReplay: false

});

// Refresh player data
player = Storage.getPlayer(username);

// Final save
Storage.savePlayer(player);



    // SHOW COMPLETION

    document.querySelector(".game-layout").classList.add("hidden");

    document.querySelector(".case-hero").classList.add("hidden");

    document.getElementById("completionScreen")
        .classList.remove("hidden");

    document.getElementById("earnedXP").textContent =
        `+${reward} XP`;
        document.getElementById("finalScore").textContent =
    progress.score + " POINTS";

    document.getElementById("completionMessage").textContent =
        currentCase.question.explanation;


    // NEXT CASE BUTTON

    const nextButton = document.getElementById("nextCaseButton");

    if (nextCase) {

        nextButton.disabled = false;

        nextButton.textContent = "NEXT INVESTIGATION →";

    } else {

        nextButton.disabled = true;

        nextButton.textContent = "ALL CASES COMPLETED";

    }

}


// ACTIVITY HELPER

function addActivity(player, title, description) {

    player.activities = player.activities || [];

    player.activities.push({

        title: title,

        description: description,

        date: new Date().toISOString()

    });

}
// UNLOCK PROFESSIONAL ACHIEVEMENTS

function unlockAchievement(player, id, title, description, icon) {

    player.achievements = player.achievements || [];

    const alreadyUnlocked = player.achievements.some(item =>
        typeof item === "string" ? item === id : item?.id === id
    );

    if (alreadyUnlocked) return;

    player.achievements.push({
        id: id,
        title: title,
        description: description,
        icon: icon,
        unlockedAt: new Date().toISOString()
    });
}

// GAME MESSAGES

function showGameMessage(text, type) {

    const message = document.getElementById("gameMessage");

    message.textContent = text;

    message.className = `game-message ${type}`;

}


// PREVIOUS COMPLETION

function checkPreviousCompletion() {

    player = Storage.getPlayer(username);

    if (!player.completedCases.includes(caseID)) {
        return;
    }

    document.querySelector(".game-layout").classList.add("hidden");

    document.querySelector(".case-hero").classList.add("hidden");

    document.getElementById("completionScreen")
        .classList.remove("hidden");

    document.getElementById("completionMessage").textContent =
        "You have already successfully completed this investigation.";

    document.getElementById("earnedXP").textContent =
        "REWARD ALREADY EARNED";

    const index = CASES.findIndex(item => item.id === caseID);

    const nextCase = CASES[index + 1];

    const nextButton = document.getElementById("nextCaseButton");

    if (nextCase && player.unlockedCases.includes(nextCase.id)) {

        nextButton.disabled = false;

        nextButton.textContent = "NEXT INVESTIGATION →";

    } else {

        nextButton.disabled = true;

        nextButton.textContent = "INVESTIGATION COMPLETED";

    }

}

// =====================================
// PHASE 07 - ADVANCED INVESTIGATION
// =====================================

function initializeAdvancedSystems() {

    player = Storage.getPlayer(username);

    if (player.completedCases.includes(caseID)) {
        return;
    }

    const progress = getCaseProgress();

    document.getElementById("scoreMultiplier").textContent =
        `${difficultySettings.multiplier}x`;

    if (!progress.timerStartedAt && !progress.timedOut) {
        progress.timerStartedAt = Date.now();
        Storage.savePlayer(player);
    }

    document.getElementById("caseScore").textContent =
        progress.score;

    updateChallengeStatus();
    updateInvestigationTimer();
    
    if (progress.timedOut) {
        handleTimeExpired();
        return;
    }

    timerInterval = setInterval(updateInvestigationTimer, 1000);
}


// COUNTDOWN TIMER

function updateInvestigationTimer() {

    const progress = getCaseProgress();

    if (!progress.timerStartedAt || progress.timedOut) {
        return;
    }

    const elapsed = Math.floor(
        (Date.now() - progress.timerStartedAt) / 1000
    );

    const remaining = Math.max(
        0,
        difficultySettings.time - elapsed
    );

    const minutes = Math.floor(remaining / 60);
    const seconds = remaining % 60;

    const timer = document.getElementById("caseTimer");

    timer.textContent =
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

    timer.classList.toggle("warning", remaining <= 60);

    if (remaining <= 0) {
        progress.timedOut = true;
        Storage.savePlayer(player);
        handleTimeExpired();
    }
}


// TIME EXPIRED

function handleTimeExpired() {

    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }

    const progress = getCaseProgress();

    progress.timedOut = true;
    Storage.savePlayer(player);

    document.getElementById("caseTimer").textContent = "00:00";

    document.getElementById("answerInput").disabled = true;
    document.getElementById("submitAnswer").disabled = true;
    document.getElementById("hintButton").disabled = true;

    document.querySelectorAll(".collect-button").forEach(button => {
        button.disabled = true;
    });

    document.getElementById("retryButton")
        .classList.remove("hidden");

    showGameMessage(
        "TIME EXPIRED. Restart the investigation to try again.",
        "error"
    );
}


// RESTART INVESTIGATION

function restartInvestigation() {

    player = Storage.getPlayer(username);

    const progress = getCaseProgress();

    progress.timerStartedAt = Date.now();
    progress.timedOut = false;

    // Previous evidence and score remain saved.
    // Hint and incorrect-answer history also remain.

    Storage.savePlayer(player);

    document.getElementById("answerInput").disabled = false;
    document.getElementById("submitAnswer").disabled = false;
    document.getElementById("hintButton").disabled = false;

    document.getElementById("retryButton")
        .classList.add("hidden");

    renderEvidence();

    showGameMessage(
        "Investigation restarted. Good luck!",
        "success"
    );

    if (timerInterval) {
        clearInterval(timerInterval);
    }

    updateInvestigationTimer();

    timerInterval = setInterval(updateInvestigationTimer, 1000);
}


// ADD INVESTIGATION POINTS

function addInvestigationScore(points) {

    const progress = player.caseProgress[caseID];

    if (!progress || progress.timedOut) return;

    progress.score += Math.round(
        points * difficultySettings.multiplier
    );

    Storage.savePlayer(player);

    document.getElementById("caseScore").textContent =
        progress.score;
}


// CHALLENGE STATUS

function updateChallengeStatus() {

    const progress = getCaseProgress();

    const status = document.getElementById("challengeStatus");

    if (progress.challengeCompleted) {
        status.textContent = "✓ BONUS CHALLENGE COMPLETED";
    } else if (progress.challengeFailed) {
        status.textContent = "CHALLENGE FAILED";
        status.style.color = "#FF8198";
    } else {
        status.textContent = "CHALLENGE ACTIVE";
    }
}


// BONUS CHALLENGE

function completeSpecialChallenge() {

    player = Storage.getPlayer(username);

    const progress = getCaseProgress();

    if (
        progress.hintsUsed === 0 &&
        progress.wrongAttempts === 0 &&
        !progress.challengeFailed
    ) {

        progress.challengeCompleted = true;

        const bonus = Math.round(
            100 * difficultySettings.multiplier
        );

        progress.score += bonus;

        Storage.savePlayer(player);

        document.getElementById("caseScore").textContent =
            progress.score;

        document.getElementById("challengeReward").textContent =
            `+${bonus} BONUS POINTS`;

    } else {

        progress.challengeCompleted = false;

        document.getElementById("challengeReward").textContent =
            "NOT COMPLETED";

    }

    updateChallengeStatus();
}


// NEXT CASE

function goToNextCase() {

    const index = CASES.findIndex(item => item.id === caseID);

    const nextCase = CASES[index + 1];

    player = Storage.getPlayer(username);

    if (
        nextCase &&
        player.unlockedCases.includes(nextCase.id)
    ) {

        window.location.href =
            `case.html?case=${nextCase.id}`;

    }

}
