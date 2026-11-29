
/* =====================================
   ZERO TRACE - ADVANCED LEADERBOARD
===================================== */

const currentUsername = Storage.getSession();

if (!currentUsername || !Storage.getPlayer(currentUsername)) {

    Storage.logout();
    window.location.replace("index.html");

} else {

    initializeLeaderboard();

}


// INITIALIZE LEADERBOARD

function initializeLeaderboard() {

    const currentPlayer = Storage.getPlayer(currentUsername);

    document.getElementById("leaderboardUsername").textContent =
        currentPlayer.username.toUpperCase();

    document.getElementById("logoutBtn").addEventListener("click", () => {

        Storage.logout();
        window.location.href = "index.html";

    });

    renderLeaderboard();

}


// GET PLAYER XP

function getPlayerXP(player) {

    return Math.max(
        0,
        Number(player.totalXP ?? player.xp ?? 0)
    );

}


// GET PLAYER LEVEL

function getPlayerLevel(player) {

    return Math.floor(getPlayerXP(player) / 500) + 1;

}


// GET INVESTIGATOR RANK

function getInvestigatorRank(level) {

    if (level >= 10) return "ELITE INVESTIGATOR";
    if (level >= 7) return "MASTER ANALYST";
    if (level >= 5) return "SENIOR INVESTIGATOR";
    if (level >= 3) return "DIGITAL ANALYST";
    if (level >= 2) return "JUNIOR INVESTIGATOR";

    return "ROOKIE INVESTIGATOR";

}


// RENDER LEADERBOARD

function renderLeaderboard() {

    const players = Storage.getAllPlayers();

    const playerList = Object.values(players);

    // SORT BY XP, THEN COMPLETED CASES

    playerList.sort((a, b) => {

        const xpDifference = getPlayerXP(b) - getPlayerXP(a);

        if (xpDifference !== 0) return xpDifference;

        return (b.completedCases || []).length -
               (a.completedCases || []).length;

    });


    // CURRENT PLAYER POSITION

    const currentPlayerIndex = playerList.findIndex(player =>
        player.username.toLowerCase() === currentUsername.toLowerCase()
    );

    const currentPlayer = playerList[currentPlayerIndex];


    // UPDATE STATISTICS

    document.getElementById("totalPlayers").textContent =
        playerList.length;

    document.getElementById("yourRank").textContent =
        currentPlayerIndex >= 0
            ? `#${currentPlayerIndex + 1}`
            : "--";

    document.getElementById("yourXP").textContent =
        currentPlayer ? getPlayerXP(currentPlayer).toLocaleString() : 0;


    // EMPTY STATE

    const tableBody = document.getElementById("leaderboardBody");

    tableBody.replaceChildren();

    document.getElementById("emptyMessage").classList.toggle(
        "hidden",
        playerList.length > 0
    );


    // TOP THREE PODIUM

    renderPodium(playerList);


    // PLAYER TABLE

    playerList.forEach((player, index) => {

        const row = document.createElement("tr");

        const isCurrentPlayer =
            player.username.toLowerCase() === currentUsername.toLowerCase();

        if (isCurrentPlayer) {
            row.classList.add("current-player");
        }


        // POSITION

        const rankCell = document.createElement("td");

        rankCell.className = "rank-number";

        rankCell.textContent = `#${index + 1}`;


        // PLAYER NAME AND RANK TITLE

        const nameCell = document.createElement("td");

        const name = document.createElement("strong");

        name.textContent = player.username;

        const rankTitle = document.createElement("small");

        rankTitle.className = "player-rank-title";

        rankTitle.textContent =
            getInvestigatorRank(getPlayerLevel(player));

        nameCell.append(name, rankTitle);


        // LEVEL

        const levelCell = document.createElement("td");

        levelCell.textContent = getPlayerLevel(player);


        // COMPLETED CASES

        const casesCell = document.createElement("td");

        casesCell.textContent =
            (player.completedCases || []).length;


        // TOTAL XP

        const xpCell = document.createElement("td");

        xpCell.className = "xp-value";

        xpCell.textContent =
            getPlayerXP(player).toLocaleString() + " XP";


        row.append(
            rankCell,
            nameCell,
            levelCell,
            casesCell,
            xpCell
        );

        tableBody.appendChild(row);

    });

}


// TOP THREE PODIUM

function renderPodium(players) {

    let podium = document.getElementById("leaderboardPodium");

    if (!podium) {

        podium = document.createElement("section");

        podium.id = "leaderboardPodium";

        podium.className = "leaderboard-podium";

        const rankingSection =
            document.querySelector(".ranking-section");

        if (rankingSection) {
            rankingSection.before(podium);
        }

    }

    podium.replaceChildren();

    if (!players.length) return;


    const heading = document.createElement("div");

    heading.className = "podium-heading";

    const eyebrow = document.createElement("p");

    eyebrow.className = "eyebrow";

    eyebrow.textContent = "TOP PERFORMERS";

    const title = document.createElement("h2");

    title.textContent = "INVESTIGATOR PODIUM";

    heading.append(eyebrow, title);

    podium.appendChild(heading);


    const podiumGrid = document.createElement("div");

    podiumGrid.className = "podium-grid";


    const positions = [
        {
            index: 1,
            medal: "🥈",
            position: "SECOND PLACE",
            className: "second-place"
        },
        {
            index: 0,
            medal: "🥇",
            position: "FIRST PLACE",
            className: "first-place"
        },
        {
            index: 2,
            medal: "🥉",
            position: "THIRD PLACE",
            className: "third-place"
        }
    ];


    positions.forEach(position => {

        const player = players[position.index];

        if (!player) return;

        const card = document.createElement("article");

        card.className = `podium-card ${position.className}`;

        const medal = document.createElement("div");

        medal.className = "podium-medal";

        medal.textContent = position.medal;

        const place = document.createElement("span");

        place.className = "podium-position";

        place.textContent = position.position;

        const name = document.createElement("h3");

        name.textContent = player.username;

        const level = document.createElement("p");

        level.textContent =
            getInvestigatorRank(getPlayerLevel(player));

        const xp = document.createElement("strong");

        xp.textContent =
            getPlayerXP(player).toLocaleString() + " XP";

        card.append(medal, place, name, level, xp);

        podiumGrid.appendChild(card);

    });

    podium.appendChild(podiumGrid);

}
