
/* =====================================
   ZERO TRACE - INVESTIGATION ENGINE
   MongoDB-connected startup
===================================== */

const username = Storage.getSession();
let player = null;

const params = new URLSearchParams(window.location.search);
const caseID = params.get("case") || "case001";
const isReplay = params.get("replay") === "1";
const currentCase = CASES.find(item => item.id === caseID);

let timerInterval = null;

const DIFFICULTY_SETTINGS = {
    BEGINNER: { time: 600, multiplier: 1 },
    INTERMEDIATE: { time: 480, multiplier: 1.5 },
    ADVANCED: { time: 360, multiplier: 2 },
    EXPERT: { time: 300, multiplier: 3 }
};

const difficultySettings =
    DIFFICULTY_SETTINGS[currentCase?.difficulty] ||
    DIFFICULTY_SETTINGS.BEGINNER;

// Load the latest player information from MongoDB before starting the game.
async function startGame() {
    if (!username) {
        Storage.logout();
        window.location.replace("index.html");
        return;
    }

    try {
        player = await Storage.refreshPlayer(username);
    } catch (error) {
        console.warn("Could not refresh player from MongoDB. Using local data.", error);
        player = Storage.getPlayer(username);
    }

    if (!player) {
        Storage.logout();
        window.location.replace("index.html");
        return;
    }

    // Keep older player records safe if any arrays are missing.
    player.unlockedCases = Array.isArray(player.unlockedCases)
        ? player.unlockedCases
        : ["case001"];
    player.completedCases = Array.isArray(player.completedCases)
        ? player.completedCases
        : [];

    if (!currentCase) {
        window.location.replace("dashboard.html");
        return;
    }

    if (
        !player.unlockedCases.includes(caseID) &&
        !player.completedCases.includes(caseID)
    ) {
        window.location.replace("dashboard.html");
        return;
    }

    initializeGame();
}

startGame();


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

    updateProgress();

    checkPreviousCompletion();

    initializeAdvancedSystems();

    setupGameEvents();

}


// RENDER CASE BRIEFING

function renderBriefing() {

    const briefingContainer =
        document.getElementById("briefingContent");

    if (!briefingContainer) return;

    briefingContainer.innerHTML = `
        <h3>CASE BRIEFING</h3>
        <p>${currentCase.briefing || currentCase.description}</p>
    `;

}


// RENDER EVIDENCE

function renderEvidence() {

    const evidenceContainer =
        document.getElementById("evidenceContainer");

    if (!evidenceContainer) return;

    evidenceContainer.innerHTML = "";

    currentCase.evidence.forEach((evidence, index) => {

        const evidenceCard = document.createElement("div");

        evidenceCard.className = "evidence-card";

        evidenceCard.innerHTML = `
            <h3>${evidence.title}</h3>
            <p>${evidence.description}</p>
            <button onclick="collectEvidence(${index})">
                Collect Evidence
            </button>
        `;

        evidenceContainer.appendChild(evidenceCard);

    });

}


// COLLECT EVIDENCE

function collectEvidence(index) {

    const evidence = currentCase.evidence[index];

    if (!evidence) return;

    player = Storage.getPlayer(username);

    if (!player) return;

    if (!Array.isArray(player.collectedEvidence)) {
        player.collectedEvidence = [];
    }

    const evidenceID = evidence.id || `${caseID}_${index}`;

    const alreadyCollected = player.collectedEvidence.some(
        item => item.id === evidenceID
    );

    if (alreadyCollected) {
        alert("You have already collected this evidence!");
        return;
    }

    player.collectedEvidence.push({
        id: evidenceID,
        caseID: caseID,
        title: evidence.title,
        description: evidence.description,
        collectedAt: new Date().toISOString()
    });

    Storage.savePlayer(player);

    alert("Evidence collected successfully!");

    updateProgress();

}


// GET CASE PROGRESS

function getCaseProgress() {

    player = Storage.getPlayer(username);

    if (!player) return {};

    if (!player.caseProgress) {
        player.caseProgress = {};
    }

    if (!player.caseProgress[caseID]) {
        player.caseProgress[caseID] = {
            collectedEvidence: [],
            hintsUsed: 0,
            score: 0,
            completed: false
        };
    }

    return player.caseProgress[caseID];

}


// UPDATE PROGRESS

function updateProgress() {

    player = Storage.getPlayer(username);

    if (!player) return;

    const progress = getCaseProgress();

    const collected = progress.collectedEvidence || [];

    const totalEvidence = currentCase.evidence.length;

    const percentage = totalEvidence > 0
        ? Math.round((collected.length / totalEvidence) * 100)
        : 0;

    const progressBar = document.getElementById("progressBar");

    const progressText = document.getElementById("progressText");

    if (progressBar) {
        progressBar.style.width = `${percentage}%`;
    }

    if (progressText) {
        progressText.textContent = `${percentage}%`;
    }

}


// CHECK PREVIOUS COMPLETION

function checkPreviousCompletion() {

    player = Storage.getPlayer(username);

    if (!player) return;

    if (
        Array.isArray(player.completedCases) &&
        player.completedCases.includes(caseID) &&
        !isReplay
    ) {
        console.log("This case has already been completed.");
    }

}


// ADVANCED SYSTEMS

function initializeAdvancedSystems() {

    initializeTimer();

    initializeHints();

    initializeScore();

}


// TIMER

let timeRemaining = difficultySettings.time;

function initializeTimer() {

    const timerElement = document.getElementById("timer");

    if (timerElement) {
        updateTimerDisplay();
    }

    if (timerInterval) {
        clearInterval(timerInterval);
    }

    timerInterval = setInterval(() => {

        if (timeRemaining <= 0) {

            clearInterval(timerInterval);

            handleTimeExpired();

            return;

        }

        timeRemaining--;

        updateTimerDisplay();

    }, 1000);

}


function updateTimerDisplay() {

    const timerElement = document.getElementById("timer");

    if (!timerElement) return;

    const minutes = Math.floor(timeRemaining / 60);

    const seconds = timeRemaining % 60;

    timerElement.textContent =
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

}


function handleTimeExpired() {

    alert("Time is over! Your investigation has ended.");

    player = Storage.getPlayer(username);

    if (!player) return;

    Storage.savePlayer(player);

}


// HINT SYSTEM

function initializeHints() {

    const hintButton = document.getElementById("hintButton");

    if (!hintButton) return;

    hintButton.addEventListener("click", showHint);

}


function showHint() {

    player = Storage.getPlayer(username);

    if (!player) return;

    const progress = getCaseProgress();

    const hints = currentCase.hints || [];

    if (progress.hintsUsed >= hints.length) {
        alert("No more hints available!");
        return;
    }

    const hint = hints[progress.hintsUsed];

    progress.hintsUsed++;

    player.caseProgress[caseID] = progress;

    Storage.savePlayer(player);

    alert(hint);

}


// SCORE SYSTEM

function initializeScore() {

    const scoreElement = document.getElementById("score");

    if (!scoreElement) return;

    const progress = getCaseProgress();

    scoreElement.textContent = progress.score || 0;

}


// ANSWER CHECKING

function setupGameEvents() {

    const submitButton = document.getElementById("submitAnswer");

    if (submitButton) {
        submitButton.addEventListener("click", checkAnswer);
    }

}


function checkAnswer() {

    const answerInput = document.getElementById("answerInput");

    if (!answerInput) return;

    const userAnswer = answerInput.value.trim().toLowerCase();

    if (!userAnswer) {
        alert("Please enter your answer first.");
        return;
    }

    const correctAnswer =
        String(currentCase.question.answer).trim().toLowerCase();

    player = Storage.getPlayer(username);

    if (!player) return;

    const progress = getCaseProgress();

    if (userAnswer === correctAnswer) {

        const points = 100;

        progress.score = (progress.score || 0) + points;

        player.caseProgress[caseID] = progress;

        Storage.savePlayer(player);

        alert("Correct answer! Well done!");

        completeCase();

    } else {

        alert("Incorrect answer. Try again!");

        const currentProgress = getCaseProgress();

        currentProgress.attempts =
            (currentProgress.attempts || 0) + 1;

        player.caseProgress[caseID] = currentProgress;

        Storage.savePlayer(player);

    }

}


// COMPLETE CASE

function completeCase() {

    if (timerInterval) {
        clearInterval(timerInterval);
    }

    player = Storage.getPlayer(username);

    if (!player) return;

    if (!Array.isArray(player.completedCases)) {
        player.completedCases = [];
    }

    if (!player.activities) {
        player.activities = [];
    }

    const firstCompletion =
        !player.completedCases.includes(caseID);

    if (firstCompletion) {

        player.completedCases.push(caseID);

        const earnedXP = currentCase.reward || 0;

        player.xp = (player.xp || 0) + earnedXP;

        player.totalXP = (player.totalXP || 0) + earnedXP;

        const currentIndex =
            CASES.findIndex(item => item.id === caseID);

        const nextCase = CASES[currentIndex + 1];

        if (nextCase) {

            if (!Array.isArray(player.unlockedCases)) {
                player.unlockedCases = ["case001"];
            }

            if (!player.unlockedCases.includes(nextCase.id)) {
                player.unlockedCases.push(nextCase.id);
            }

        }

        player.activities.push({
            type: "case_completed",
            caseID: caseID,
            title: currentCase.title,
            date: new Date().toISOString()
        });

    }

    if (player.caseProgress && player.caseProgress[caseID]) {
        player.caseProgress[caseID].completed = true;
    }

    Storage.savePlayer(player);

    if (typeof Storage.addInvestigationReport === "function") {

        Storage.addInvestigationReport(username, {
            caseID: caseID,
            title: currentCase.title,
            score: getCaseProgress().score || 0,
            completedAt: new Date().toISOString()
        });

    }

    showCompletionMessage();

}


// COMPLETION MESSAGE

function showCompletionMessage() {

    const completionContainer =
        document.getElementById("completionMessage");

    if (completionContainer) {

        completionContainer.style.display = "block";

        completionContainer.innerHTML = `
            <h2>CASE COMPLETED!</h2>
            <p>Excellent work, investigator!</p>
            <p>You have successfully solved this case.</p>
            <button onclick="goToNextCase()">
                Continue to Next Case
            </button>
            <button onclick="window.location.href='dashboard.html'">
                Back to Dashboard
            </button>
        `;

    } else {

        alert("Congratulations! You completed the case!");

    }

}


// GO TO NEXT CASE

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

    } else {

        window.location.href = "dashboard.html";

    }

}
