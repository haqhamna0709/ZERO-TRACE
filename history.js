
/* =====================================
   ZERO TRACE - HISTORY PAGE
   PHASE 08
===================================== */

// Check logged-in investigator
const username = Storage.getSession();

if (!username) {
    window.location.href = "index.html";
}

// Get player and reports
const player = Storage.getPlayer(username);

const reports = player
    ? player.investigationReports || []
    : [];

// HTML elements
const historyReports =
    document.getElementById("historyReports");

const emptyHistory =
    document.getElementById("emptyHistory");

const totalReports =
    document.getElementById("totalReports");

const totalAttempts =
    document.getElementById("totalAttempts");

const totalHistoryXP =
    document.getElementById("totalHistoryXP");

const reportCount =
    document.getElementById("reportCount");

const reportModal =
    document.getElementById("reportModal");

const modalCaseTitle =
    document.getElementById("modalCaseTitle");

const modalReportDetails =
    document.getElementById("modalReportDetails");
// Currently selected report
let selectedReport = null;
// =====================================
// FORMAT DATE
// =====================================

function formatDate(dateValue) {

    if (!dateValue) return "Date unavailable";

    const date = new Date(dateValue);

    if (isNaN(date.getTime())) {
        return "Date unavailable";
    }

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });

}


// =====================================
// CREATE REPORT CARD
// =====================================

function createReportCard(report) {

    const card = document.createElement("div");

    card.className = "history-report-card";

    const top = document.createElement("div");
    top.className = "report-card-top";

    const number = document.createElement("span");
    number.className = "report-case-number";
    number.textContent =
        "CASE " + (report.caseNumber || "---");

    const difficulty = document.createElement("span");
    difficulty.className = "report-difficulty";
    difficulty.textContent = report.difficulty || "BEGINNER";

    top.append(number, difficulty);

    const title = document.createElement("h3");
    title.textContent = report.caseTitle || "Unknown Case";

    const info = document.createElement("div");
    info.className = "report-info";

    const details = [
        ["SCORE", report.score ?? 0],
        ["XP EARNED", report.xpEarned ?? 0],
        ["ATTEMPT", report.attemptNumber || 1],
        ["TYPE", report.isReplay ? "REPLAY" : "FIRST COMPLETION"]
    ];

    details.forEach(([label, value]) => {

        const item = document.createElement("div");

        const heading = document.createElement("span");
        heading.textContent = label;

        const content = document.createElement("strong");
        content.textContent = value;

        item.append(heading, content);
        info.appendChild(item);

    });

    const bottom = document.createElement("div");
    bottom.className = "report-card-bottom";

    const date = document.createElement("span");
    date.className = "report-date";
    date.textContent = formatDate(report.completedAt);

    const button = document.createElement("button");
    button.className = "view-report-btn";
    button.textContent = "VIEW REPORT";

    button.addEventListener("click", () => {
        showReportDetails(report);
    });

    bottom.append(date, button);

    card.append(top, title, info, bottom);

    return card;

}


// =====================================
// DISPLAY REPORTS
// =====================================

function loadHistory() {

    historyReports.innerHTML = "";

    // Sort newest reports first
    const sortedReports = [...reports].sort(
        (a, b) =>
            new Date(b.completedAt || 0) -
            new Date(a.completedAt || 0)
    );

    const xp = reports.reduce(
        (total, report) =>
            total + (Number(report.xpEarned) || 0),
        0
    );

    const attempts = Object.values(
        player.caseAttempts || {}
    ).reduce(
        (total, count) => total + Number(count || 0),
        0
    );

    totalReports.textContent = reports.length;

    totalAttempts.textContent = attempts;

    totalHistoryXP.textContent = xp;

    reportCount.textContent =
        reports.length + " RECORDS";

    if (sortedReports.length === 0) {

        emptyHistory.style.display = "block";

        return;

    }

    emptyHistory.style.display = "none";

    sortedReports.forEach(report => {

        historyReports.appendChild(
            createReportCard(report)
        );

    });

}


// =====================================
// VIEW FULL REPORT
// =====================================

function showReportDetails(report) {
    selectedReport = report;

    modalCaseTitle.textContent =
        report.caseTitle || "Case Report";

    modalReportDetails.innerHTML = "";

    const fields = [
        ["Case Number", report.caseNumber || "N/A"],
        ["Difficulty", report.difficulty || "N/A"],
        ["Score", report.score ?? 0],
        ["XP Earned", report.xpEarned ?? 0],
        ["Submitted Answer", report.submittedAnswer || "N/A"],
        ["Hints Used", report.hintsUsed ?? 0],
        ["Wrong Attempts", report.wrongAttempts ?? 0],
        ["Time Taken", (report.timeTakenSeconds ?? 0) + " seconds"],
        ["Attempt Number", report.attemptNumber || 1],
        ["Investigation Type", report.isReplay ? "Replay" : "First Completion"],
        ["Special Challenge", report.challengeCompleted ? "Completed" : "Not completed"],
        ["Completed On", formatDate(report.completedAt)]
    ];

    fields.forEach(([label, value]) => {

        const item = document.createElement("div");

        item.className = "modal-detail";

        const heading = document.createElement("span");
        heading.textContent = label;

        const content = document.createElement("strong");
        content.textContent = value;

        item.append(heading, content);

        modalReportDetails.appendChild(item);

    });

    // Display collected evidence
    const evidenceSection = document.createElement("div");

    evidenceSection.className = "modal-detail";

    const evidenceHeading = document.createElement("span");
    evidenceHeading.textContent = "Collected Evidence";

    const evidenceList = document.createElement("div");
    evidenceList.className = "modal-evidence-list";

    const evidence = report.collectedEvidence || [];

    if (evidence.length === 0) {

        evidenceList.textContent = "No evidence recorded.";

    } else {

        evidence.forEach(item => {

            const evidenceItem = document.createElement("div");

            evidenceItem.textContent =
                "✓ " +
                (typeof item === "string"
                    ? item
                    : item.title || item.id || "Evidence");

            evidenceList.appendChild(evidenceItem);

        });

    }

    evidenceSection.append(evidenceHeading, evidenceList);

    modalReportDetails.appendChild(evidenceSection);

    reportModal.classList.add("show");

}


// =====================================
// CLOSE REPORT MODAL
// =====================================

document
    .getElementById("closeReportModal")
    .addEventListener("click", () => {

        reportModal.classList.remove("show");

    });

reportModal.addEventListener("click", event => {

    if (event.target === reportModal) {

        reportModal.classList.remove("show");

    }

});


// =====================================
// LOGOUT
// =====================================

document
    .getElementById("logoutBtn")
    .addEventListener("click", () => {

        Storage.logout();

        window.location.href = "index.html";

    });


// =====================================
// INITIALIZE HISTORY PAGE
// =====================================

// =====================================
// INVESTIGATION ANALYTICS
// =====================================

function loadAnalytics() {

    const averageScoreElement =
        document.getElementById("averageScore");

    const completedCountElement =
        document.getElementById("completedCount");

    const mostInvestigatedElement =
        document.getElementById("mostInvestigated");

    if (!averageScoreElement) return;

    // Calculate average score
    const totalScore = reports.reduce(
        (total, report) =>
            total + (Number(report.score) || 0),
        0
    );

    const averageScore = reports.length
        ? Math.round(totalScore / reports.length)
        : 0;

    averageScoreElement.textContent = averageScore;

    // Completed cases
    completedCountElement.textContent =
        player.completedCases.length;

    // Find most investigated case
    const caseCounts = {};

    reports.forEach(report => {

        const caseName =
            report.caseTitle || "Unknown Case";

        caseCounts[caseName] =
            (caseCounts[caseName] || 0) + 1;

    });

    const mostInvestigated = Object.entries(caseCounts)
        .sort((a, b) => b[1] - a[1])[0];

    mostInvestigatedElement.textContent =
        mostInvestigated ? mostInvestigated[0] : "---";

    // Draw performance chart
    drawScoreChart();

}


// =====================================
// DRAW SCORE CHART
// =====================================

function drawScoreChart() {

    const canvas = document.getElementById("scoreChart");

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    const width = canvas.clientWidth || 600;
    const height = 280;

    const ratio = window.devicePixelRatio || 1;

    canvas.width = width * ratio;
    canvas.height = height * ratio;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const scores = reports.slice(-8);

    ctx.clearRect(0, 0, width, height);

    const padding = {
        top: 25,
        bottom: 45,
        left: 45,
        right: 20
    };

    const chartWidth =
        width - padding.left - padding.right;

    const chartHeight =
        height - padding.top - padding.bottom;

    const maximum = Math.max(
        100,
        ...scores.map(report => Number(report.score) || 0)
    );

    const scale = Math.ceil(maximum / 100) * 100;

    // Horizontal grid lines
    ctx.font = "11px Arial";
    ctx.textAlign = "right";

    for (let i = 0; i <= 4; i++) {

        const value = (scale / 4) * i;

        const y =
            padding.top +
            chartHeight -
            (i / 4) * chartHeight;

        ctx.strokeStyle = "rgba(150,170,190,0.15)";
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();

        ctx.fillStyle = "#8294AA";
        ctx.fillText(Math.round(value), padding.left - 10, y + 4);

    }

    if (scores.length === 0) {

        ctx.fillStyle = "#8294AA";
        ctx.textAlign = "center";
        ctx.fillText(
            "Complete an investigation to see your performance.",
            width / 2,
            height / 2
        );

        return;

    }

    const points = scores.map((report, index) => {

        const x = scores.length === 1
            ? padding.left + chartWidth / 2
            : padding.left +
              (index / (scores.length - 1)) * chartWidth;

        const score = Number(report.score) || 0;

        const y =
            padding.top +
            chartHeight -
            (score / scale) * chartHeight;

        return { x, y, score, index };

    });

    // Draw line
    ctx.beginPath();

    points.forEach((point, index) => {

        if (index === 0) {
            ctx.moveTo(point.x, point.y);
        } else {
            ctx.lineTo(point.x, point.y);
        }

    });

    ctx.strokeStyle = "#36D9FF";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Draw points and labels
    points.forEach(point => {

        ctx.beginPath();
        ctx.arc(point.x, point.y, 5, 0, Math.PI * 2);

        ctx.fillStyle = "#36D9FF";
        ctx.fill();

        ctx.fillStyle = "#EAF5FF";
        ctx.textAlign = "center";
        ctx.fillText(
            point.score,
            point.x,
            point.y - 12
        );

        ctx.fillStyle = "#8294AA";

        ctx.fillText(
            "Case " + (point.index + 1),
            point.x,
            height - 15
        );

    });

}

if (player) {

    loadHistory();

    loadAnalytics();

} else {

    window.location.href = "index.html";

}
// =====================================
// PHASE 08 - EXPORT INVESTIGATION PDF
// =====================================

document
    .getElementById("exportReportBtn")
    .addEventListener("click", exportInvestigationPDF);


function exportInvestigationPDF() {

    if (!selectedReport) {
        alert("Please select an investigation report first.");
        return;
    }

    if (!window.jspdf) {
        alert("PDF library could not load. Check your internet connection.");
        return;
    }

    const { jsPDF } = window.jspdf;

    const doc = new jsPDF();

    const report = selectedReport;

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    let y = 20;

    // Add text with automatic page management
    function addText(label, value) {

        const content = doc.splitTextToSize(
            String(value ?? "N/A"),
            pageWidth - 40
        );

        if (y + (content.length * 7) + 12 > pageHeight - 20) {
            doc.addPage();
            y = 20;
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);

        doc.text(label, 20, y);

        y += 7;

        doc.setFont("helvetica", "normal");

        doc.text(content, 20, y);

        y += (content.length * 6) + 8;
    }

    // Header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);

    doc.text("ZERO TRACE", 20, y);

    y += 10;

    doc.setFontSize(15);
    doc.text("INVESTIGATION REPORT", 20, y);

    y += 12;

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");

    doc.text(
        "Official Digital Investigation Record",
        20,
        y
    );

    y += 15;

    // Investigator information
    addText("INVESTIGATOR", username);

    // Case information
    addText("CASE NUMBER", report.caseNumber);
    addText("CASE TITLE", report.caseTitle);
    addText("DIFFICULTY", report.difficulty);

    // Investigation results
    addText("SCORE", report.score);
    addText("XP EARNED", report.xpEarned);
    addText("ATTEMPT NUMBER", report.attemptNumber);

    addText(
        "INVESTIGATION TYPE",
        report.isReplay ? "Replay" : "First Completion"
    );

    // Answer and performance
    addText("SUBMITTED ANSWER", report.submittedAnswer);
    addText("HINTS USED", report.hintsUsed);
    addText("WRONG ATTEMPTS", report.wrongAttempts);

    addText(
        "TIME TAKEN",
        (report.timeTakenSeconds ?? 0) + " seconds"
    );

    addText(
        "SPECIAL CHALLENGE",
        report.challengeCompleted ? "Completed" : "Not completed"
    );

    addText(
        "COMPLETED ON",
        formatDate(report.completedAt)
    );

    // Evidence section
    addText("COLLECTED EVIDENCE", "");

    const evidence = report.collectedEvidence || [];

    if (evidence.length === 0) {

        addText("Evidence", "No evidence recorded.");

    } else {

        evidence.forEach((item, index) => {

            const evidenceName =
                typeof item === "string"
                    ? item
                    : item.title || item.id || "Evidence";

            addText(
                "Evidence " + (index + 1),
                evidenceName
            );

        });

    }

    // Footer
    if (y + 20 > pageHeight - 10) {
        doc.addPage();
        y = 20;
    }

    y += 8;

    doc.setFontSize(9);
    doc.setFont("helvetica", "italic");

    doc.text(
        "Generated by ZERO TRACE Investigation System",
        pageWidth / 2,
        y,
        { align: "center" }
    );

    // Save PDF
    const fileName =
        "ZERO_TRACE_CASE_" +
        (report.caseNumber || "REPORT") +
        "_ATTEMPT_" +
        (report.attemptNumber || 1) +
        ".pdf";

    doc.save(fileName);

}