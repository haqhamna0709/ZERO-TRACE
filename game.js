
/* ============================================
   ZERO TRACE - INVESTIGATION ENGINE
   Phase 11: Final Testing and Bug Fixes
============================================ */

const username = Storage.getSession();

let player = null;
let timerInterval = null;
let timeRemaining = 0;
let gameStarted = false;
let gameCompleted = false;
let timeExpired = false;
let answerSubmitted = false;
let hintUsed = false;
let wrongAttempts = 0;
let attemptNumber = 1;
let submittedAnswer = "";

const params = new URLSearchParams(window.location.search);
const caseID = params.get("case") || "case001";
const isReplay = params.get("replay") === "1";

const currentCase = CASES.find(item => item.id === caseID);

const difficultySettings = {
    BEGINNER: { time: 600, multiplier: 1 },
    INTERMEDIATE: { time: 480, multiplier: 1.5 },
    ADVANCED: { time: 360, multiplier: 2 },
    EXPERT: { time: 300, multiplier: 3 }
};

const settings = difficultySettings[currentCase?.difficulty] ||
    difficultySettings.BEGINNER;

const $ = id => document.getElementById(id);


/* ============================================
   INITIALIZE GAME
============================================ */

async function startGame() {

    if (!username) {
        window.location.href = "index.html";
        return;
    }

    try {
        player = await Storage.refreshPlayer(username);
    } catch (error) {
        console.warn("Using locally saved player data:", error);
        player = Storage.getPlayer(username);
    }

    if (!player) {
        Storage.logout();
        window.location.href = "index.html";
        return;
    }

    if (!currentCase) {
        alert("Investigation not found.");
        window.location.href = "dashboard.html";
        return;
    }

    if (
        !player.unlockedCases.includes(caseID) &&
        !player.completedCases.includes(caseID)
    ) {
        alert("This investigation is currently locked.");
        window.location.href = "dashboard.html";
        return;
    }

    player = Storage.ensurePlayerSchema(player);

    initializeGame();
}


function initializeGame() {

    $("casePlayerName").textContent = player.username || username;
    $("caseNumber").textContent = caseID.replace("case", "");
    $("caseTitle").textContent = currentCase.title;
    $("caseDescription").textContent = currentCase.description || "";
    $("caseDifficulty").textContent = currentCase.difficulty;
    $("caseReward").textContent = `${currentCase.xpReward} XP REWARD`;

    $("questionText").textContent =
        currentCase.question?.text || "Analyze the evidence and submit your answer.";

    $("scoreMultiplier").textContent = `${settings.multiplier}x`;

    renderBriefing();
    injectEvidenceStyles();
    renderEvidence();

    initializeProgress();

    if (typeof Storage.startCaseAttempt === "function") {
        attemptNumber = Storage.startCaseAttempt(username, caseID);
        player = Storage.getPlayer(username);
    }

    checkPreviousCompletion();

    initializeTimer();
    initializeHints();
    initializeAnswerForm();
    initializeRetryButton();
    initializeNextCaseButton();

    updateScore();
    updateChallengeStatus();

    gameStarted = true;
}


/* ============================================
   INVESTIGATION BRIEFING
============================================ */

function renderBriefing() {

    const container = $("briefingList");
    container.replaceChildren();

    const briefing = currentCase.briefing || [];

    const items = Array.isArray(briefing) ? briefing : [briefing];

    items.forEach(item => {

        const paragraph = document.createElement("p");
        paragraph.textContent = item;

        container.appendChild(paragraph);
    });
}


/* ============================================
   EVIDENCE SYSTEM - ZERO TRACE DESIGN
============================================ */

function injectEvidenceStyles() {

    if (document.getElementById("zeroTraceEvidenceStyles")) return;

    const style = document.createElement("style");

    style.id = "zeroTraceEvidenceStyles";

    style.textContent = `

        #evidenceList {
            display: grid;
            gap: 22px;
            width: 100%;
        }

        #evidenceList .evidence-card {
            display: flex;
            align-items: center;
            gap: 24px;
            width: 100%;
            box-sizing: border-box;
            padding: 26px 28px;
            margin: 0;
            color: #eaf5ff;

            background: linear-gradient(
                135deg,
                #07182d,
                #061225
            );

            border: 1px solid #087bc0;
            border-radius: 18px;

            transition:
                border-color .25s ease,
                transform .25s ease,
                box-shadow .25s ease;
        }

        #evidenceList .evidence-card:hover {
            border-color: #00d9ff;
            transform: translateY(-3px);

            box-shadow:
                0 0 18px rgba(0, 200, 255, .18);
        }

        #evidenceList .evidence-icon {
            display: flex;
            align-items: center;
            justify-content: center;

            flex: 0 0 76px;
            width: 76px;
            height: 76px;

            color: #16bdff;
            font-size: 43px;
            line-height: 1;

            text-shadow:
                0 0 15px rgba(0, 153, 255, .7);
        }

        #evidenceList .evidence-content {
            flex: 1;
            min-width: 0;
        }

        #evidenceList .evidence-content h4 {
            margin: 0 0 12px;
            color: #35caff;
            font-size: 19px;
            font-weight: 700;
        }

        #evidenceList .evidence-content p {
            margin: 0 0 17px;
            color: #a9c4e5;
            font-size: 15px;
            line-height: 1.65;
        }

        /* COLLECT EVIDENCE BUTTON */

        #evidenceList .evidence-badge {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 11px;

            min-height: 42px;
            padding: 8px 17px;

            border: 2px solid #00d9bd;
            border-radius: 30px;

            color: #00f5d0;
            background: rgba(0, 230, 195, .08);

            font-size: 13px;
            font-weight: 800;
            letter-spacing: .5px;

            cursor: pointer;

            box-shadow:
                0 0 14px rgba(0, 255, 210, .12);

            transition: .2s ease;
        }

        #evidenceList .evidence-badge:not(:disabled):hover {
            color: #031c25;
            background: #00e6c3;

            box-shadow:
                0 0 20px rgba(0, 255, 210, .35);
        }

        #evidenceList .evidence-badge:disabled {
            cursor: default;
            opacity: 1;
        }

        /* CHECK ICON */

        #evidenceList .check-icon {
            display: inline-flex;
            align-items: center;
            justify-content: center;

            width: 23px;
            height: 23px;

            border-radius: 50%;

            color: #032b32;
            background: #00e6c3;

            font-size: 16px;
            font-weight: 900;
        }

        #evidenceList .evidence-badge:not(:disabled) .check-icon {
            color: #b8d1dc;
            background: rgba(130, 160, 180, .22);
        }

        /* PROGRESS BAR */

        #evidenceFill {
            background: linear-gradient(
                90deg,
                #00cfff,
                #00ffd5
            ) !important;

            box-shadow:
                0 0 15px rgba(0, 217, 255, .7);

            transition: width .35s ease;
        }

        #evidenceProgress {
            color: #32caff;
            font-weight: 800;
            font-variant-numeric: tabular-nums;
        }

        /* MOBILE RESPONSIVENESS */

        @media (max-width: 600px) {

            #evidenceList .evidence-card {
                gap: 13px;
                padding: 19px 16px;
            }

            #evidenceList .evidence-icon {
                flex-basis: 42px;
                width: 42px;
                height: 42px;
                font-size: 30px;
            }

            #evidenceList .evidence-content h4 {
                font-size: 16px;
            }

            #evidenceList .evidence-content p {
                font-size: 13px;
            }

            #evidenceList .evidence-badge {
                min-height: 36px;
                padding: 7px 11px;
                font-size: 10px;
            }
        }

    `;

    document.head.appendChild(style);
}


function renderEvidence() {

    const container = $("evidenceList");
    container.replaceChildren();

    const evidenceItems = currentCase.evidence || [];

    evidenceItems.forEach((evidence, index) => {

        const card = document.createElement("div");
        card.className = "evidence-card";

        const titleText = evidence.title || "Recovered Evidence";
        const normalizedTitle = titleText.toLowerCase();

        let icon = "▤";

        if (
            normalizedTitle.includes("identity") ||
            normalizedTitle.includes("record")
        ) {
            icon = "◎";

        } else if (
            normalizedTitle.includes("department") ||
            normalizedTitle.includes("report")
        ) {
            icon = "▤";

        } else if (
            normalizedTitle.includes("verification") ||
            normalizedTitle.includes("security")
        ) {
            icon = "⬡";
        }

        const iconElement = document.createElement("div");
        iconElement.className = "evidence-icon";
        iconElement.setAttribute("aria-hidden", "true");
        iconElement.textContent = icon;

        const content = document.createElement("div");
        content.className = "evidence-content";

        const title = document.createElement("h4");
        title.textContent = titleText;

        const description = document.createElement("p");
        description.textContent = evidence.content || "";

        const button = document.createElement("button");
        button.type = "button";
        button.className = "evidence-badge";

        const alreadyCollected = isEvidenceCollected(evidence.id);

        const check = document.createElement("span");
        check.className = "check-icon";

        check.textContent = alreadyCollected ? "✓" : "+";

        const buttonText = document.createElement("span");

        buttonText.textContent = alreadyCollected
            ? "EVIDENCE COLLECTED"
            : "COLLECT EVIDENCE";

        button.append(check, buttonText);

        button.disabled = alreadyCollected;

        button.addEventListener("click", () => {
            collectEvidence(index);
        });

        content.append(title, description, button);

        card.append(iconElement, content);

        container.appendChild(card);
    });
}


/* ============================================
   CASE PROGRESS
============================================ */

function getCaseProgress() {

    player = Storage.getPlayer(username);

    if (!player.caseProgress[caseID]) {

        player.caseProgress[caseID] = {
            collectedEvidence: [],
            hintsUsed: 0,
            attempts: 0,
            score: 0,
            completed: false
        };

        Storage.savePlayer(player);
    }

    const progress = player.caseProgress[caseID];

    progress.collectedEvidence =
        progress.collectedEvidence || [];

    return progress;
}


function isEvidenceCollected(evidenceID) {

    const progress = getCaseProgress();

    return progress.collectedEvidence.some(item => {

        return typeof item === "string"
            ? item === evidenceID
            : item.id === evidenceID;
    });
}


function collectEvidence(index) {

    if (!gameStarted || gameCompleted || timeExpired) return;

    const evidence = currentCase.evidence[index];

    if (!evidence || isEvidenceCollected(evidence.id)) return;

    player = Storage.getPlayer(username);

    const progress = getCaseProgress();

    const evidenceRecord = {
        id: evidence.id,
        caseID: caseID,
        title: evidence.title,
        content: evidence.content,
        collectedAt: new Date().toISOString()
    };

    progress.collectedEvidence.push(evidenceRecord);

    const alreadyInPlayerEvidence = player.collectedEvidence.some(item => {

        return item.id === evidence.id && item.caseID === caseID;
    });

    if (!alreadyInPlayerEvidence) {
        player.collectedEvidence.push(evidenceRecord);
    }

    Storage.savePlayer(player);

    renderEvidence();
    updateProgress();
}


/* ============================================
   EVIDENCE PROGRESS
============================================ */

function initializeProgress() {

    const progress = getCaseProgress();

    if (progress.completed && !isReplay) {
        showCompletedCaseMessage();
    }

    updateProgress();
}


function updateProgress() {

    const progress = getCaseProgress();

    const total = (currentCase.evidence || []).length;
    const collected = progress.collectedEvidence.length;

    const percentage = total > 0
        ? (collected / total) * 100
        : 0;

    $("evidenceProgress").textContent = `${collected} / ${total}`;

    $("evidenceFill").style.width = `${percentage}%`;
}


/* ============================================
   PREVIOUS COMPLETION
============================================ */

function checkPreviousCompletion() {

    if (player.completedCases.includes(caseID)) {

        if (isReplay) {
            console.log("Replay mode enabled.");

        } else {
            showCompletedCaseMessage();
        }
    }
}


function showCompletedCaseMessage() {

    $("gameMessage").textContent =
        "This investigation has already been completed. You can replay it without earning XP again.";
}


/* ============================================
   TIMER SYSTEM
============================================ */

function initializeTimer() {

    timeRemaining = settings.time;

    updateTimerDisplay();

    if (gameCompleted || !gameStarted) return;

    timerInterval = setInterval(() => {

        if (timeRemaining > 0) {

            timeRemaining--;
            updateTimerDisplay();

        } else {

            handleTimeExpired();
        }

    }, 1000);
}


function updateTimerDisplay() {

    const minutes = Math.floor(timeRemaining / 60);
    const seconds = timeRemaining % 60;

    $("caseTimer").textContent =
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}


function handleTimeExpired() {

    clearInterval(timerInterval);

    timeExpired = true;

    $("caseTimer").textContent = "00:00";

    $("gameMessage").textContent =
        "Investigation time expired. You can restart this investigation.";

    disableAnswerForm();

    $("retryButton").classList.remove("hidden");

    updateChallengeStatus();
}


/* ============================================
   HINT SYSTEM
============================================ */

function initializeHints() {

    $("hintButton").addEventListener("click", showHint);
}


function showHint() {

    if (!gameStarted || gameCompleted || timeExpired) return;

    const progress = getCaseProgress();

    const hint = currentCase.question?.hint;

    if (!hint) {

        $("hintBox").textContent =
            "No hint is available for this investigation.";

        $("hintBox").classList.remove("hidden");

        return;
    }

    if (!hintUsed) {

        hintUsed = true;

        progress.hintsUsed = (progress.hintsUsed || 0) + 1;

        Storage.savePlayer(player);
    }

    $("hintBox").textContent = hint;

    $("hintBox").classList.remove("hidden");

    $("hintButton").disabled = true;

    updateChallengeStatus();
}


/* ============================================
   ANSWER SYSTEM
============================================ */

function initializeAnswerForm() {

    $("answerForm").addEventListener("submit", event => {

        event.preventDefault();

        checkAnswer();
    });
}


function checkAnswer() {

    if (
        !gameStarted ||
        gameCompleted ||
        timeExpired ||
        answerSubmitted
    ) {
        return;
    }

    const input = $("answerInput");

    submittedAnswer = input.value.trim();

    if (!submittedAnswer) {

        $("gameMessage").textContent =
            "Please enter your answer.";

        return;
    }

    const correctAnswer =
        String(currentCase.question?.answer ?? currentCase.answer ?? "")
            .trim()
            .toLowerCase();

    if (!correctAnswer) {

        $("gameMessage").textContent =
            "The answer configuration for this case is missing.";

        return;
    }

    if (submittedAnswer.toLowerCase() === correctAnswer) {

        answerSubmitted = true;

        const progress = getCaseProgress();

        progress.score = (progress.score || 0) + 100;

        Storage.savePlayer(player);

        $("gameMessage").textContent =
            "Correct! Investigation evidence successfully analyzed.";

        updateScore();

        completeCase();

    } else {

        wrongAttempts++;

        const progress = getCaseProgress();

        progress.attempts = (progress.attempts || 0) + 1;

        Storage.savePlayer(player);

        $("gameMessage").textContent =
            "Incorrect answer. Review the evidence and try again.";

        updateChallengeStatus();
    }
}


/* ============================================
   SCORE SYSTEM
============================================ */

function updateScore() {

    const progress = getCaseProgress();

    $("caseScore").textContent = progress.score || 0;
}


/* ============================================
   SPECIAL CHALLENGE
============================================ */

function updateChallengeStatus() {

    const challengeCompleted = !hintUsed && wrongAttempts === 0;

    $("challengeStatus").textContent =
        challengeCompleted
            ? "CHALLENGE ACTIVE"
            : "CHALLENGE FAILED";
}


/* ============================================
   COMPLETE INVESTIGATION
============================================ */

function completeCase() {

    if (gameCompleted) return;

    gameCompleted = true;

    clearInterval(timerInterval);

    player = Storage.getPlayer(username);

    const progress = getCaseProgress();

    const firstCompletion =
        !player.completedCases.includes(caseID);

    progress.completed = true;

    let xpEarned = 0;

    if (firstCompletion) {

        xpEarned = currentCase.xpReward || 0;

        player.totalXP = (player.totalXP || 0) + xpEarned;

        player.xp = player.totalXP;

        player.level = Math.floor(player.totalXP / 500) + 1;

        player.completedCases.push(caseID);

        const currentIndex = CASES.findIndex(item => item.id === caseID);

        const nextCase = CASES[currentIndex + 1];

        if (nextCase && !player.unlockedCases.includes(nextCase.id)) {

            player.unlockedCases.push(nextCase.id);
        }
    }

    const challengeCompleted = !hintUsed && wrongAttempts === 0;

    if (typeof Storage.addInvestigationReport === "function") {

        Storage.addInvestigationReport(username, {

            caseID: caseID,
            caseTitle: currentCase.title,
            caseNumber: caseID.replace("case", ""),
            difficulty: currentCase.difficulty,

            completedAt: new Date().toISOString(),

            score: progress.score || 0,
            xpEarned: xpEarned,

            collectedEvidence: progress.collectedEvidence,

            submittedAnswer: submittedAnswer,

            hintsUsed: progress.hintsUsed || 0,
            wrongAttempts: wrongAttempts,

            timeTakenSeconds: settings.time - timeRemaining,

            challengeCompleted: challengeCompleted,

            attemptNumber: attemptNumber,

            isReplay: isReplay || !firstCompletion
        });
    }

    if (typeof player.activities === "undefined") {
        player.activities = [];
    }

    player.activities.unshift({

        type: "case_completed",
        caseID: caseID,
        title: currentCase.title,
        date: new Date().toISOString(),
        xpEarned: xpEarned
    });

    Storage.savePlayer(player);

    showCompletionScreen(xpEarned, challengeCompleted);
}


/* ============================================
   COMPLETION SCREEN
============================================ */

function showCompletionScreen(xpEarned, challengeCompleted) {

    $("completionMessage").textContent =
        isReplay
            ? "Investigation replay completed successfully."
            : "You have successfully analyzed the evidence and solved this investigation.";

    $("earnedXP").textContent = `+${xpEarned} XP`;

    $("finalScore").textContent =
        getCaseProgress().score || 0;

    $("challengeReward").textContent =
        challengeCompleted ? "COMPLETED" : "NOT COMPLETED";

    $("completionScreen").classList.remove("hidden");

    $("retryButton").classList.add("hidden");

    disableAnswerForm();

    $("hintButton").disabled = true;

    const currentIndex = CASES.findIndex(item => item.id === caseID);

    const nextCase = CASES[currentIndex + 1];

    if (
        nextCase &&
        player.unlockedCases.includes(nextCase.id)
    ) {

        $("nextCaseButton").classList.remove("hidden");

    } else {

        $("nextCaseButton").classList.add("hidden");
    }

    $("completionScreen").scrollIntoView({

        behavior: "smooth",
        block: "center"
    });
}


/* ============================================
   NEXT CASE
============================================ */

function initializeNextCaseButton() {

    $("nextCaseButton").addEventListener("click", goToNextCase);
}


function goToNextCase() {

    const currentIndex = CASES.findIndex(item => item.id === caseID);

    const nextCase = CASES[currentIndex + 1];

    if (!nextCase) {

        window.location.href = "dashboard.html";

        return;
    }

    if (!player.unlockedCases.includes(nextCase.id)) {

        window.location.href = "dashboard.html";

        return;
    }

    window.location.href = `case.html?case=${nextCase.id}`;
}


/* ============================================
   RESTART INVESTIGATION
============================================ */

function initializeRetryButton() {

    $("retryButton").addEventListener("click", () => {

        window.location.href = `case.html?case=${caseID}&replay=1`;
    });
}


/* ============================================
   DISABLE ANSWER FORM
============================================ */

function disableAnswerForm() {

    $("answerInput").disabled = true;

    $("submitAnswer").disabled = true;
}


/* ============================================
   START APPLICATION
============================================ */

document.addEventListener("DOMContentLoaded", startGame);
