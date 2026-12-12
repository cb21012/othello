const $ =(id)=> document.getElementById(id);

const EMPTY = 0;
const BLACK = 1;
const WHITE = -1;

// 8方向の移動ベクトル
const DIRECTIONS = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1], [0, 1],
    [1, -1], [1, 0], [1, 1]
];

// 盤面の静的評価値（角が高く、角の隣接マスが低い）
const WEIGHTS = [
    [100, -40, 20, 5, 5, 20, -40, 100],
    [-40, -80, -1, -1, -1, -1, -80, -40],
    [20, -1, 5, 1, 1, 5, -1, 20],
    [5, -1, 1, 0, 0, 1, -1, 5],
    [5, -1, 1, 0, 0, 1, -1, 5],
    [20, -1, 5, 1, 1, 5, -1, 20],
    [-40, -80, -1, -1, -1, -1, -80, -40],
    [100, -40, 20, 5, 5, 20, -40, 100]
];

//messages
const texts = {
    black: ["Black", "黒"],
    white: ["White", "白"],
    spColor: ["Player colour", "プレイヤーの色"],
    mpColor: ["First player colour", "先手プレイヤーの色"],
    limitDescP: ["If both are active, Limit sec/move is spent first. Exceeding the limits damages you.", "両方が有効な場合、1手あたりの時間が先に消費される。長考は自身に害を及ぼす。"],
    limitDescS: [
        "If both are active, Limit sec/move is spent first. Timeout forces a skip with massive damage. When Limit sec/move setting is set to 0s, players run out of time never get another turn.",
        "両方が有効な場合、1手あたりの時間が先に消費される。時間切れは大規模な損害と共に順番スキップを生じる。1手あたりの時間が0秒に設定されている状態で時間切れになった場合、自分のターンは決して来なくなる。"
    ],
    title: ["OTHELLO", "OTHELLO"],
    langToggleAria: ["Switch language", "言語を切り替え"],
    themeToggleAria: ["Toggle dark/light mode", "ダーク/ライトモードを切り替え"],
    you: ["You", "あなた"],
    player: ["Player", "プレイヤー"],
    ai: ["AI", "AI"],
    secUnit: ["s", "秒"],
    timerMove: ["Move", "1手"],
    timerTotal: ["Total", "合計"],
    timerPlayerLabel: ["{color} ({role})", "{color} ({role})"],
    timerAiNote: ["{min}~{max}s /Move", "{min}~{max}秒 /手"],
    outOfTime: ["Out of Life", "落命"],
    turn2p: ["{color}'s turn", "{color}の番です"],
    turn1p: ["{color}({role})'s turn", "{color}({role})の番です"],
    undo: ["Undo", "1手戻す"],
    reset: ["Reset", "リセット"],
    retry: ["Retry", "もう一度"],
    home: ["Home", "ホーム"],
    blackWon: ["Black won this battle!", "黒が勝利した"],
    whiteWon: ["White won this battle!", "白が勝利した"],
    victory: ["Victory!", "勝利"],
    defeat: ["You lose", "敗戦"],
    draw: ["Draw", "引き分け"],
    gaugeDraw: ["Draw!", "同点"],
    gaugeDiff: ["{color} +{diff}", "{color} +{diff}"],
    gaugePercentBlack: ["{color} {percent}%", "{color} {percent}%"],
    gaugePercentWhite: ["{percent}% {color}", "{percent}% {color}"],
    scoreGaugeAria: [
        "Score proportion -> {black} {blackPercent}%, {white} {whitePercent}%",
        "スコア割合 {black} {blackPercent}%、{white} {whitePercent}%"
    ],
    scoreGaugeAriaDiff: [
        "Score proportion -> {black} {blackPercent}%, {white} {whitePercent}%, {diff}",
        "スコア割合 {black} {blackPercent}%、{white} {whitePercent}%、{diff}"
    ],
    scoreBlackAria: ["Black's score", "黒のスコア"],
    scoreWhiteAria: ["White's score", "白のスコア"],
    penaltyItem: ["-{time} → -{pts}pts", "-{time} → -{pts}点"],
    gameRules: ["Game rules", "対戦ルール"],
    mode: ["Mode", "モード"],
    modeSingle: ["Single (Player vs AI)", "1人 (プレイヤー vs AI)"],
    modeMulti: ["Multi (Player vs Player)", "2人 (プレイヤー vs プレイヤー)"],
    playerOrder: ["Player turn order", "プレイヤーの手番"],
    orderFirst: ["First", "先手"],
    orderSecond: ["Second", "後手"],
    difficulty: ["Difficulty", "難易度"],
    diffEasy: ["Easy", "簡単"],
    diffNormal: ["Normal", "普通"],
    diffHard: ["Hard", "難しい"],
    useTimeLimit: ["Use time limit", "制限時間の有効"],
    boolFalse: ["False", "無効"],
    boolTrue: ["True", "有効"],
    limitPerMove: ["Limit sec/move", "1手あたりの時間"],
    totalLimit: ["Total Limit", "合計制限時間"],
    timeoutRule: ["Timeout rule", "時間切れルール"],
    rulePenalty: ["Penalty", "罰"],
    ruleSkip: ["Skip", "パス"],
    aiTimeHint: [
        "In single-player mode, AI uses 2-6s (depends on difficulty) ±10% per move.",
        "1人プレイでは、AIは難易度に応じて1手あたり2〜6秒（±10%）を消費する。"
    ],
    battle: ["BATTLE", "対局開始"],
    toastTimeLimitRequired: [
        "You must set Limit sec/move or Total limit when \"Use time limit\" is enabled",
        "「制限時間」が有効な場合、「1手あたりの時間」または「合計制限時間」を設定してください"
    ],
    toastSkipped: ["{player} was skipped: {reason}", "{player}がスキップした: {reason}"],
    reasonNoMoves: ["No spaces available", "場所がない"],
    reasonTimeout: ["Time limit Exceeded", "制限時間超過"],
    toastStart: ["Start new battle", "対局開始!"],
    toastReset: ["The battle has been reset", "対局がリセットされた"]
};

const SCORE_SEARCH_DEPTH = 3;
const AI_SEARCH_DEPTH = { easy: 1, normal: 3, hard: 5 };
const AI_MOVE_TIME_MS = { easy: 6e3, normal: 4e3, hard: 2e3 };
const OVERTIME_PENALTY_PER_MS = 0.04;

// ゲーム状態管理
let board = [];
let playerCount = "1";
let currentPlayer = BLACK;
let playerColor = BLACK;
let playerOrder = "first";
let aiDifficulty = "normal";
let timeLimitEnabled = false;
let timeoutRule = "penalty";
let moveTimeLimitMs = 0;
let totalTimeLimitMs = 0;
let totalRemainingMs = { [BLACK]: 0, [WHITE]: 0 };
let overtimeMs = { [BLACK]: 0, [WHITE]: 0 };
let timeoutPassFloorPlayer = null;
let turnStartTime = null;
let timerInterval = null;
let turnTimeoutTimer = null;
let blackScore = 0;
let whiteScore = 0;
let history = [];
let lastMove = null;
let isGameStarted = false;
let isGameOver = false;
let currentEvaluations = [];
let aiMoveTimeout = null;
let gaugeAnimFrame = null;
let lastGameOverSummary = null;
let toastTimeout = null;
let activeToastRenderer = null;
let moveScores = Array.from({ length: 8 }, () => Array(8).fill(null));
let moveOwners = Array.from({ length: 8 }, () => Array(8).fill(null));

// DOM要素
const boardEl = $("board");
const statusBanner = $("status-banner");
const timerPanel = $("timer-panel");
const timerCardBlack = $("timer-card-black");
const timerCardWhite = $("timer-card-white");
const timerLabelBlack = $("timer-label-black");
const timerLabelWhite = $("timer-label-white");
const timerAiNoteBlack = $("timer-ai-note-black");
const timerAiNoteWhite = $("timer-ai-note-white");
const timerOvertimeBlack = $("timer-overtime-black");
const timerOvertimeWhite = $("timer-overtime-white");
const timerMoveRowBlack = $("timer-move-row-black");
const timerMoveRowWhite = $("timer-move-row-white");
const timerTotalRowBlack = $("timer-total-row-black");
const timerTotalRowWhite = $("timer-total-row-white");
const timerMoveBlack = $("timer-move-black");
const timerMoveWhite = $("timer-move-white");
const timerTotalBlack = $("timer-total-black");
const timerTotalWhite = $("timer-total-white");
const penaltySummaryEl = $("penalty-summary");
const scoreBlackEl = $("score-black");
const scoreWhiteEl = $("score-white");
const scoreGaugeEl = $("score-gauge");
const scoreGaugeBarEl = $("score-gauge-bar");
const scoreGaugeBlackEl = $("score-gauge-black");
const scoreGaugeWhiteEl = $("score-gauge-white");
const gaugePercentBlackEl = $("gauge-percent-black");
const gaugePercentWhiteEl = $("gauge-percent-white");
const gaugeDiffEl = $("gauge-diff");
const btnUndo = $("btn-undo");
const btnReset = $("btn-reset");
const btnNewGame = $("btn-new-game");
const btnRetry = $("btn-retry");
const btnHome = $("btn-home");
const boardSection = $("board-section");
const settingsPanel = $("settings-panel");
const gameControls = $("game-controls");
const resultPanel = $("result-panel");
const resultBanner = $("result-banner");
const playerCountSelect = $("player-count");
const playerOrderSelect = $("player-order");
const playerColorSelect = $("player-color");
const aiDifficultySelect = $("ai-difficulty");
const timeLimitEnabledSelect = $("time-limit-enabled");
const timeoutRuleSelect = $("timeout-rule");
const timeLimitInputs = $("time-limit-inputs");
const moveTimeLimitInput = $("move-time-limit");
const totalTimeLimitInput = $("total-time-limit");
const timeLimitRuleHint = $("time-limit-rule-hint");
const aiTimeHint = $("ai-time-hint");
const playerOrderControl = $("player-order-control");
const playerColorLabel = $("player-color-label");
const aiDifficultyControl = $("ai-difficulty-control");
const langToggle = $("lang-toggle");
const themeToggle = $("theme-toggle");
const labelBlack = $("label-black");
const labelWhite = $("label-white");
const toastContainer = $("toast-container");
const toastMessage = $("toast-message");
let currentTheme = window.localStorage.getItem("othello-theme") === "light" ? "light" : "dark";
let currentLang = window.localStorage.getItem("othello-lang") === "ja" ? "ja" : "en";

function t(key, vars = null) {
    const entry = texts[key];
    if (!entry) return key;
    const text = entry[currentLang === "ja" ? 1 : 0] ?? entry[0];
    if (!vars) return text;
    return text.replace(/\{(\w+)\}/g, (_, name) => (name in vars ? vars[name] : `{${name}}`));
}

function applyLanguage(lang) {
    currentLang = lang === "ja" ? "ja" : "en";
    document.documentElement.lang = currentLang;
    document.title = t("title");
    langToggle.setAttribute("aria-pressed", String(currentLang === "ja"));
    langToggle.querySelectorAll(".lang-option").forEach(optionEl => {
        optionEl.dataset.active = String(optionEl.dataset.lang === currentLang);
    });
    document.querySelectorAll("[data-i18n]").forEach(el => {
        el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(el => {
        el.setAttribute("aria-label", t(el.dataset.i18nAria));
    });
    updateSettingsUI();
    if (isGameStarted) {
        updateTurnIndicators();
        renderTimerPanel();
        if (isGameOver && lastGameOverSummary) {
            renderGameOverUI(false);
        } else {
            resetScoreGauge();
        }
    } else {
        resetScoreGauge();
    }
    if (activeToastRenderer && toastContainer.dataset.visible === "true") {
        toastMessage.textContent = activeToastRenderer();
    }
}

function applyTheme(theme) {
    const normalizedTheme = theme === "light" ? "light" : "dark";
    const isDark = normalizedTheme === "dark";
    document.body.classList.toggle("dark", isDark);
    themeToggle.setAttribute("aria-pressed", String(isDark));
    themeToggle.querySelectorAll(".theme-option").forEach(optionEl => {
        optionEl.dataset.active = String(optionEl.dataset.theme === normalizedTheme);
    });
}

function isTwoPlayerMode() {
    return playerCount === "2";
}

function isHumanTurn() {
    return isTwoPlayerMode() || currentPlayer === playerColor;
}

function isForcePassMode() {
    return timeLimitEnabled && timeoutRule === "pass";
}

function isOutOfTimeForPlacement(player) {
    return isForcePassMode() && moveTimeLimitMs === 0 && totalRemainingMs[player] <= 0;
}

function getTurnTimeBudgetMs(player) {
    return moveTimeLimitMs + totalRemainingMs[player];
}

function parseTimeLimitMs(rawValue, stepSeconds) {
    const trimmed = String(rawValue ?? "").trim();
    if (trimmed === "") return 0;
    const numeric = Number(trimmed);
    if (!Number.isFinite(numeric) || numeric <= 0) return 0;
    const stepMs = Math.round(stepSeconds * 1000);
    return Math.round((numeric * 1000) / stepMs) * stepMs;
}

function normalizeTimeLimitInput(inputEl, stepSeconds, decimals) {
    const trimmed = inputEl.value.trim();
    if (trimmed === "") return;
    const ms = parseTimeLimitMs(trimmed, stepSeconds);
    if (ms === 0) {
        inputEl.value = "0";
        return;
    }
    const seconds = ms / 1000;
    inputEl.value = decimals > 0 ? seconds.toFixed(decimals).replace(/\.0$/, "") : String(Math.round(seconds));
}

function computeTimeConsumption(player, elapsedMs) {
    const safeElapsed = Math.max(0, elapsedMs);
    const moveRemaining = Math.max(0, moveTimeLimitMs - safeElapsed);
    const afterMoveOverflow = Math.max(0, safeElapsed - moveTimeLimitMs);
    const prevTotal = totalRemainingMs[player];
    const totalUsed = Math.min(afterMoveOverflow, prevTotal);
    const nextTotal = prevTotal - totalUsed;
    const turnOvertime = Math.max(0, afterMoveOverflow - totalUsed);
    return {
        moveRemaining,
        totalRemaining: nextTotal,
        turnOvertime,
        totalOvertime: overtimeMs[player] + turnOvertime
    };
}

function formatRemainingTime(ms) {
    const unit = t("secUnit");
    if (ms <= 0) return `0.0${unit}`;
    return `${(Math.ceil(ms / 100) / 10).toFixed(1)}${unit}`;
}

function formatOvertime(ms) {
    const unit = t("secUnit");
    if (ms <= 0) return `0.0${unit}`;
    if (ms < 100) return `<0.1${unit}`;
    return `${(ms / 1000).toFixed(1)}${unit}`;
}

function stopTurnTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    clearTimeout(turnTimeoutTimer);
    turnTimeoutTimer = null;
    turnStartTime = null;
}

function handleTurnTimerTick() {
    if (isForcePassMode() && !isGameOver && isHumanTurn() && turnStartTime !== null) {
        const elapsedMs = performance.now() - turnStartTime;
        if (elapsedMs >= getTurnTimeBudgetMs(currentPlayer)) {
            executeTimeoutPass();
            return;
        }
    }
    renderTimerPanel();
}

function startTurnTimer() {
    stopTurnTimer();
    if (!isGameStarted || !timeLimitEnabled || isGameOver) {
        renderTimerPanel();
        return;
    }
    if (!isHumanTurn()) {
        renderTimerPanel();
        return;
    }
    if (isForcePassMode()) {
        const budgetMs = getTurnTimeBudgetMs(currentPlayer);
        if (budgetMs <= 0) {
            executeTimeoutPass();
            return;
        }
        turnTimeoutTimer = setTimeout(handleTurnTimerTick, budgetMs);
    }
    turnStartTime = performance.now();
    renderTimerPanel();
    timerInterval = setInterval(handleTurnTimerTick, 50);
}

function renderTimerPanel() {
    timerPanel.hidden = !isGameStarted || !timeLimitEnabled;
    if (timerPanel.hidden) return;

    const activeElapsed = (!isGameOver && isHumanTurn() && turnStartTime !== null)
        ? Math.max(0, performance.now() - turnStartTime)
        : 0;

    const sides = [
        {
            color: BLACK,
            card: timerCardBlack,
            label: timerLabelBlack,
            aiNote: timerAiNoteBlack,
            overtime: timerOvertimeBlack,
            moveRow: timerMoveRowBlack,
            totalRow: timerTotalRowBlack,
            moveVal: timerMoveBlack,
            totalVal: timerTotalBlack,
            colorName: t("black")
        },
        {
            color: WHITE,
            card: timerCardWhite,
            label: timerLabelWhite,
            aiNote: timerAiNoteWhite,
            overtime: timerOvertimeWhite,
            moveRow: timerMoveRowWhite,
            totalRow: timerTotalRowWhite,
            moveVal: timerMoveWhite,
            totalVal: timerTotalWhite,
            colorName: t("white")
        }
    ];

    for (const side of sides) {
        const isAiSide = !isTwoPlayerMode() && side.color !== playerColor;
        const isActive = !isGameOver && currentPlayer === side.color;

        if (isTwoPlayerMode()) {
            side.label.textContent = side.colorName;
            side.aiNote.hidden = true;
        } else {
            side.label.textContent = t("timerPlayerLabel", {
                color: side.colorName,
                role: isAiSide ? t("ai") : t("you")
            });
            side.aiNote.hidden = !isAiSide;
            if (isAiSide) {
                side.aiNote.textContent = t("timerAiNote", {
                    min: (AI_MOVE_TIME_MS[aiDifficulty] * 0.0009).toFixed(1),
                    max: (AI_MOVE_TIME_MS[aiDifficulty] * 0.0011).toFixed(1)
                });
            }
        }

        const state = (isActive && !isAiSide && turnStartTime !== null)
            ? computeTimeConsumption(side.color, activeElapsed)
            : {
                moveRemaining: moveTimeLimitMs,
                totalRemaining: totalRemainingMs[side.color],
                turnOvertime: 0,
                totalOvertime: overtimeMs[side.color]
            };

        side.moveRow.hidden = moveTimeLimitMs <= 0;
        side.totalRow.hidden = totalTimeLimitMs <= 0;
        if (moveTimeLimitMs > 0) {
            side.moveVal.textContent = formatRemainingTime(state.moveRemaining);
        }
        if (totalTimeLimitMs > 0) {
            side.totalVal.textContent = formatRemainingTime(state.totalRemaining);
        }

        const outOfTime = isOutOfTimeForPlacement(side.color);
        const hasOvertime = !isForcePassMode() && state.totalOvertime > 0;
        if (outOfTime) {
            side.overtime.hidden = false;
            side.overtime.textContent = t("outOfTime");
        } else if (hasOvertime) {
            side.overtime.hidden = false;
            side.overtime.textContent = `+${formatOvertime(state.totalOvertime)}`;
        } else {
            side.overtime.hidden = true;
        }

        const availableNow = state.moveRemaining + state.totalRemaining;
        const isInOvertimeNow = outOfTime || (!isForcePassMode() && (state.turnOvertime > 0 || (isGameOver && state.totalOvertime > 0)));
        const isLow = isActive && !isAiSide && !isInOvertimeNow && availableNow > 0 && availableNow <= 3000;

        side.card.dataset.active = String(isActive);
        side.card.dataset.overtime = String(isInOvertimeNow);
        side.card.dataset.low = String(isLow);
    }
}

function renderPenaltySummary(blackPenaltyToWhite, whitePenaltyToBlack) {
    if (!timeLimitEnabled || timeoutRule !== "penalty") {
        penaltySummaryEl.hidden = true;
        penaltySummaryEl.innerHTML = "";
        return;
    }

    const formatPenaltyPts = (pts) => (pts === 0 ? "0" : pts.toFixed(1).replace(/\.0$/, ""));

    const blackItem = document.createElement("span");
    blackItem.className = `penalty-summary-item${overtimeMs[BLACK] > 0 ? " has-penalty" : ""}`;
    blackItem.textContent = t("penaltyItem", {
        time: formatOvertime(overtimeMs[BLACK]),
        pts: formatPenaltyPts(blackPenaltyToWhite)
    });

    const whiteItem = document.createElement("span");
    whiteItem.className = `penalty-summary-item${overtimeMs[WHITE] > 0 ? " has-penalty" : ""}`;
    whiteItem.textContent = t("penaltyItem", {
        time: formatOvertime(overtimeMs[WHITE]),
        pts: formatPenaltyPts(whitePenaltyToBlack)
    });

    penaltySummaryEl.innerHTML = "";
    penaltySummaryEl.appendChild(blackItem);
    penaltySummaryEl.appendChild(whiteItem);
    penaltySummaryEl.hidden = false;
}

function updateSettingsUI() {
    const isTwoPlayer = playerCountSelect.value === "2";
    const isForcePass = timeoutRuleSelect.value === "pass";
    playerOrderControl.hidden = isTwoPlayer;
    aiDifficultyControl.hidden = isTwoPlayer;
    playerColorLabel.textContent = isTwoPlayer ? t("mpColor") : t("spColor");
    timeLimitInputs.hidden = timeLimitEnabledSelect.value !== "on";
    timeLimitRuleHint.textContent = isForcePass ? t("limitDescS") : t("limitDescP");
    aiTimeHint.hidden = isTwoPlayer;
}

moveTimeLimitInput.addEventListener("change", () => {
    normalizeTimeLimitInput(moveTimeLimitInput, 0.1, 1);
});

totalTimeLimitInput.addEventListener("change", () => {
    normalizeTimeLimitInput(totalTimeLimitInput, 1, 0);
});

document.querySelectorAll(".choice-group").forEach(group => {
    const select = $(group.dataset.select);
    const syncButtons = () => {
        group.querySelectorAll(".diff-btn").forEach(button => {
            const selected = button.dataset.value === select.value;
            button.setAttribute("aria-pressed", String(selected));
        });
    };

    group.addEventListener("click", event => {
        const button = event.target.closest(".diff-btn");
        if (!button || !group.contains(button)) return;
        select.value = button.dataset.value;
        syncButtons();
        if (select === playerCountSelect || select === timeLimitEnabledSelect || select === timeoutRuleSelect) {
            updateSettingsUI();
        }
    });
    syncButtons();
});

applyLanguage(currentLang);
langToggle.addEventListener("click", () => {
    const nextLang = currentLang === "ja" ? "en" : "ja";
    applyLanguage(nextLang);
    window.localStorage.setItem("othello-lang", nextLang);
});

applyTheme(currentTheme);
themeToggle.addEventListener("click", () => {
    currentTheme = currentTheme === "dark" ? "light" : "dark";
    applyTheme(currentTheme);
    window.localStorage.setItem("othello-theme", currentTheme);
});

/**
 * トースト通知を表示（alertの代わり）
 */
function showToast(msgOrFn, duration = 2600) {
    activeToastRenderer = typeof msgOrFn === "function" ? msgOrFn : null;
    toastMessage.textContent = activeToastRenderer ? activeToastRenderer() : msgOrFn;
    toastContainer.dataset.visible = "true";
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        delete toastContainer.dataset.visible;
        activeToastRenderer = null;
    }, duration);
}

/**
 * ゲームの初期化
 */
function initGame() {
    const nextTimeLimitEnabled = timeLimitEnabledSelect.value === "on";
    const nextMoveTimeLimitMs = nextTimeLimitEnabled
        ? parseTimeLimitMs(moveTimeLimitInput.value, 0.1)
        : 0;
    const nextTotalTimeLimitMs = nextTimeLimitEnabled
        ? parseTimeLimitMs(totalTimeLimitInput.value, 1)
        : 0;

    if (nextTimeLimitEnabled && nextMoveTimeLimitMs === 0 && nextTotalTimeLimitMs === 0) {
        showToast(() => t("toastTimeLimitRequired"));
        moveTimeLimitInput.focus();
        return false;
    }

    stopTurnTimer();
    isGameStarted = true;
    board = Array.from({ length: 8 }, () => Array(8).fill(EMPTY));
    board[3][3] = WHITE;
    board[4][4] = WHITE;
    board[3][4] = BLACK;
    board[4][3] = BLACK;

    playerCount = playerCountSelect.value;
    playerColor = parseInt(playerColorSelect.value, 10);
    playerOrder = playerOrderSelect.value;
    aiDifficulty = aiDifficultySelect.value;
    timeLimitEnabled = nextTimeLimitEnabled;
    timeoutRule = nextTimeLimitEnabled ? timeoutRuleSelect.value : "penalty";
    moveTimeLimitMs = nextMoveTimeLimitMs;
    totalTimeLimitMs = nextTotalTimeLimitMs;
    totalRemainingMs = { [BLACK]: totalTimeLimitMs, [WHITE]: totalTimeLimitMs };
    overtimeMs = { [BLACK]: 0, [WHITE]: 0 };
    timeoutPassFloorPlayer = null;
    currentPlayer = isTwoPlayerMode()
        ? playerColor
        : (playerOrder === "first" ? playerColor : -playerColor);
    blackScore = 0;
    whiteScore = 0;
    history = [];
    lastMove = null;
    isGameOver = false;
    lastGameOverSummary = null;
    moveScores = Array.from({ length: 8 }, () => Array(8).fill(null));
    moveOwners = Array.from({ length: 8 }, () => Array(8).fill(null));
    clearTimeout(aiMoveTimeout);
    penaltySummaryEl.hidden = true;
    penaltySummaryEl.innerHTML = "";
    resultBanner.textContent = "";
    resetScoreGauge();

    updateScreenMode();
    createBoardDOM();
    updateGameState();
    return true;
}

function updateScreenMode() {
    settingsPanel.hidden = isGameStarted;
    boardSection.hidden = !isGameStarted;
    statusBanner.hidden = !isGameStarted || isGameOver;
    timerPanel.hidden = !isGameStarted || !timeLimitEnabled;
    gameControls.hidden = !isGameStarted || isGameOver;
    resultPanel.hidden = !isGameStarted || !isGameOver;
}

/**
 * 64マスのDOM要素を初回生成
 */
function createBoardDOM() {
    boardEl.innerHTML = "";
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const cell = document.createElement("div");
            cell.className = "cell";
            cell.dataset.r = r;
            cell.dataset.c = c;

            // 星（Black点）の配置
            if (r === 2 && c === 2) cell.classList.add("star-point", "star-tl");
            if (r === 2 && c === 6) cell.classList.add("star-point", "star-tr");
            if (r === 6 && c === 2) cell.classList.add("star-point", "star-bl");
            if (r === 6 && c === 6) cell.classList.add("star-point", "star-br");

            cell.addEventListener("click", () => handleCellClick(r, c));
            boardEl.appendChild(cell);
        }
    }
}

/**
 * 指定位置に置いた際に裏返せる石の座標リストを返す
 */
function getFlippableDiscs(b, r, c, player) {
    if (b[r][c] !== EMPTY) return [];
    const opponent = -player;
    const totalFlips = [];

    for (const [dr, dc] of DIRECTIONS) {
        let nr = r + dr;
        let nc = c + dc;
        const lineFlips = [];

        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[nr][nc] === opponent) {
            lineFlips.push([nr, nc]);
            nr += dr;
            nc += dc;
        }

        if (lineFlips.length > 0 && nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[nr][nc] === player) {
            totalFlips.push(...lineFlips);
        }
    }
    return totalFlips;
}

/**
 * 合法手（置けるマス）の一覧を取得
 */
function getValidMoves(b, player) {
    const moves = [];
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            if (b[r][c] === EMPTY) {
                const flips = getFlippableDiscs(b, r, c, player);
                if (flips.length > 0) {
                    moves.push({ r, c, flips });
                }
            }
        }
    }
    return moves;
}

function getPlayableMoves(b, player) {
    if (isOutOfTimeForPlacement(player)) return [];
    return getValidMoves(b, player);
}

/**
 * 盤面をコピーして着手を適用した新しい盤面を返す
 */
function simulateMove(b, r, c, player, flips) {
    const nextBoard = b.map(row => [...row]);
    nextBoard[r][c] = player;
    for (const [fr, fc] of flips) {
        nextBoard[fr][fc] = player;
    }
    return nextBoard;
}

/**
 * 盤面の評価関数（位置重み + 終盤の石数差 + 着手可能数ボーナス）
 */
function evaluateBoard(b, targetPlayer) {
    let score = 0;
    let emptyCount = 0;
    let playerDiscs = 0;
    let opponentDiscs = 0;
    const opponent = -targetPlayer;

    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const cell = b[r][c];
            if (cell === EMPTY) {
                emptyCount++;
            } else if (cell === targetPlayer) {
                score += WEIGHTS[r][c];
                playerDiscs++;
            } else {
                score -= WEIGHTS[r][c];
                opponentDiscs++;
            }
        }
    }

    // 終盤（残り12マス以下）は石の個数差を重視
    if (emptyCount <= 12) {
        score += (playerDiscs - opponentDiscs) * 12;
    }

    // 終局時は勝敗に大きな重みを与える
    if (emptyCount === 0 || playerDiscs === 0 || opponentDiscs === 0) {
        if (playerDiscs > opponentDiscs) return 10000 + (playerDiscs - opponentDiscs);
        if (playerDiscs < opponentDiscs) return -10000 + (playerDiscs - opponentDiscs);
        return 0;
    }

    return score;
}

/**
 * Alpha-Beta法によるゲーム木探索
 */
function alphaBeta(b, depth, alpha, beta, maximizingPlayer, rootPlayer) {
    const activePlayer = maximizingPlayer ? rootPlayer : -rootPlayer;
    const moves = getValidMoves(b, activePlayer);

    // 探索深さに達したか、ゲーム終了判定
    if (depth === 0) {
        return evaluateBoard(b, rootPlayer);
    }

    if (moves.length === 0) {
        const oppMoves = getValidMoves(b, -activePlayer);
        if (oppMoves.length === 0) {
            // 両者とも打てない（終局）
            return evaluateBoard(b, rootPlayer);
        }
        // パスして相手の手番へ
        return alphaBeta(b, depth - 1, alpha, beta, !maximizingPlayer, rootPlayer);
    }

    // Move Ordering: 静的評価値が高い手から先に探索して枝刈り効率を上げる
    moves.sort((a, bMove) => WEIGHTS[bMove.r][bMove.c] - WEIGHTS[a.r][a.c]);

    if (maximizingPlayer) {
        let maxEval = -Infinity;
        for (const m of moves) {
            const nextBoard = simulateMove(b, m.r, m.c, activePlayer, m.flips);
            const ev = alphaBeta(nextBoard, depth - 1, alpha, beta, false, rootPlayer);
            if (ev > maxEval) maxEval = ev;
            if (ev > alpha) alpha = ev;
            if (beta <= alpha) break; // βカット
        }
        return maxEval;
    } else {
        let minEval = Infinity;
        for (const m of moves) {
            const nextBoard = simulateMove(b, m.r, m.c, activePlayer, m.flips);
            const ev = alphaBeta(nextBoard, depth - 1, alpha, beta, true, rootPlayer);
            if (ev < minEval) minEval = ev;
            if (ev < beta) beta = ev;
            if (beta <= alpha) break; // αカット
        }
        return minEval;
    }
}

function evaluatePosition(b, sideToMove, rootPlayer) {
    return alphaBeta(
        b,
        SCORE_SEARCH_DEPTH,
        -Infinity,
        Infinity,
        sideToMove === rootPlayer,
        rootPlayer
    );
}

function compressScoreChange(change) {
    const magnitude = Math.abs(change);
    const compressed = magnitude <= 200
        ? magnitude
        : 200 + Math.floor(Math.sqrt(magnitude - 200));
    return Math.sign(change) * compressed;
}

function calculateMoveScore(b, r, c, flips, mover, scoreBefore = evaluatePosition(b, mover, mover)) {
    const nextBoard = simulateMove(b, r, c, mover, flips);
    const scoreAfter = evaluatePosition(nextBoard, -mover, mover);
    const delta = compressScoreChange(scoreAfter - scoreBefore);
    const emptyCount = nextBoard.flat().filter(cell => cell === EMPTY).length;
    const dsi = delta >= 0 ? 1 : -1;
    return dsi * (Math.abs(delta) ** (1 + emptyCount / 40));
}

function calculateTimeoutPassPenaltyScore(b, mover, moves = getValidMoves(b, mover)) {
    if (moves.length === 0) return 0;
    const scoreBefore = evaluatePosition(b, mover, mover);
    let worstScore = Infinity;
    for (const move of moves) {
        const moveScore = calculateMoveScore(b, move.r, move.c, move.flips, mover, scoreBefore);
        if (moveScore < worstScore) {
            worstScore = moveScore;
        }
    }
    return worstScore < 0 ? worstScore : 0;
}

function chooseAiMove(moves) {
    if (aiDifficulty === "easy") {
        const ranked = moves.map(move => ({
            move,
            score: evaluateBoard(
                simulateMove(board, move.r, move.c, currentPlayer, move.flips),
                currentPlayer
            )
        }));
        const bestScore = Math.max(...ranked.map(item => item.score));
        const bestMoves = ranked.filter(item => item.score === bestScore);
        return bestMoves[Math.floor(Math.random() * bestMoves.length)].move;
    }

    const depth = AI_SEARCH_DEPTH[aiDifficulty];
    const ranked = moves.map(move => ({
        move,
        score: alphaBeta(
            simulateMove(board, move.r, move.c, currentPlayer, move.flips),
            depth - 1,
            -Infinity,
            Infinity,
            false,
            currentPlayer
        )
    })).sort((a, b) => b.score - a.score);

    if (aiDifficulty === "normal") {
        const upperHalf = ranked.slice(0, Math.ceil(ranked.length / 2));
        return upperHalf[Math.floor(Math.random() * upperHalf.length)].move;
    }
    return ranked[0].move;
}

/**
 * 盤面とUIの全体更新
 */
function updateGameState(flippedCoords = []) {
    const validMoves = getPlayableMoves(board, currentPlayer);
    if (validMoves.length === 0) {
        const opponentMoves = getPlayableMoves(board, -currentPlayer);
        if (opponentMoves.length === 0) {
            stopTurnTimer();
            isGameOver = true;
            const applyOvertimePenalty = timeLimitEnabled && timeoutRule === "penalty";
            const blackPenaltyToWhite = applyOvertimePenalty ? overtimeMs[BLACK] * OVERTIME_PENALTY_PER_MS : 0;
            const whitePenaltyToBlack = applyOvertimePenalty ? overtimeMs[WHITE] * OVERTIME_PENALTY_PER_MS : 0;
            const finalBlackScore = blackScore + whitePenaltyToBlack;
            const finalWhiteScore = whiteScore + blackPenaltyToWhite;
            const [displayBlackScore, displayWhiteScore] = getDisplayScores(finalBlackScore, finalWhiteScore);
            lastGameOverSummary = {
                finalBlackScore,
                finalWhiteScore,
                blackPenaltyToWhite,
                whitePenaltyToBlack,
                displayBlackScore,
                displayWhiteScore
            };
            scoreBlackEl.textContent = displayBlackScore.toFixed(0);
            scoreWhiteEl.textContent = displayWhiteScore.toFixed(0);

            updateScreenMode();
            renderTimerPanel();
            renderGameOverUI(true);
            currentEvaluations = [];
            renderBoard(flippedCoords);
            updateTurnIndicators();
            showToast(() => getResultText(finalBlackScore, finalWhiteScore), 4000);
            return;
        } else {
            const skippedPlayer = currentPlayer;
            const rawValidMoves = isOutOfTimeForPlacement(currentPlayer)
                ? getValidMoves(board, currentPlayer)
                : [];
            const skippedByTimeout = rawValidMoves.length > 0;
            if (skippedByTimeout) {
                const timeoutScore = calculateTimeoutPassPenaltyScore(board, currentPlayer, rawValidMoves);
                if (currentPlayer === BLACK) blackScore += timeoutScore;
                else whiteScore += timeoutScore;
                timeoutPassFloorPlayer = -currentPlayer;
            }
            showToast(() => t("toastSkipped", {
                player: skippedPlayer === BLACK ? t("black") : t("white"),
                reason: skippedByTimeout ? t("outOfTime") : t("reasonNoMoves")
            }));
            currentPlayer = -currentPlayer;
            updateGameState(flippedCoords);
            return;
        }
    }

    const [displayBlackScore, displayWhiteScore] = getDisplayScores(blackScore, whiteScore);
    scoreBlackEl.textContent = displayBlackScore.toFixed(0);
    scoreWhiteEl.textContent = displayWhiteScore.toFixed(0);

    currentEvaluations = validMoves;
    updateTurnIndicators();
    renderBoard(flippedCoords);
    startTurnTimer();
    if (!isTwoPlayerMode() && currentPlayer !== playerColor) {
        clearTimeout(aiMoveTimeout);
        aiMoveTimeout = setTimeout(performAiMove, 250);
    }
}

function getDisplayScores(black, white) {
    if (black < 0 && white < 0) return [-white, -black];
    if (black < 0) return [0, white - black];
    if (white < 0) return [black - white, 0];
    return [black, white];
}

function getResultText(finalBlackScore, finalWhiteScore) {
    if (isTwoPlayerMode()) {
        const scoreDifference = finalBlackScore - finalWhiteScore;
        return scoreDifference > 1e-9
            ? t("blackWon")
            : scoreDifference < -1e-9
                ? t("whiteWon")
                : t("draw");
    }
    const playerScore = playerColor === BLACK ? finalBlackScore : finalWhiteScore;
    const aiScore = playerColor === BLACK ? finalWhiteScore : finalBlackScore;
    const scoreDifference = playerScore - aiScore;
    return scoreDifference > 1e-9
        ? t("victory")
        : scoreDifference < -1e-9
            ? t("defeat")
            : t("draw");
}

function renderGameOverUI(animate = false) {
    if (!lastGameOverSummary) return;
    const {
        finalBlackScore,
        finalWhiteScore,
        blackPenaltyToWhite,
        whitePenaltyToBlack,
        displayBlackScore,
        displayWhiteScore
    } = lastGameOverSummary;
    renderPenaltySummary(blackPenaltyToWhite, whitePenaltyToBlack);
    updateScoreGauge(displayBlackScore, displayWhiteScore, animate);
    resultBanner.textContent = getResultText(finalBlackScore, finalWhiteScore);
}

function resetScoreGauge() {
    cancelAnimationFrame(gaugeAnimFrame);
    scoreGaugeEl.dataset.leader = "draw";
    scoreGaugeBlackEl.style.width = "50%";
    scoreGaugeWhiteEl.style.width = "50%";
    gaugePercentBlackEl.textContent = t("gaugePercentBlack", { color: t("black"), percent: "50.0" });
    gaugePercentWhiteEl.textContent = t("gaugePercentWhite", { color: t("white"), percent: "50.0" });
    gaugeDiffEl.textContent = t("gaugeDraw");
    scoreGaugeBarEl.setAttribute(
        "aria-label",
        t("scoreGaugeAria", {
            black: t("black"),
            blackPercent: "50.0",
            white: t("white"),
            whitePercent: "50.0"
        })
    );
}

function updateScoreGauge(displayBlack, displayWhite, animate = false) {
    cancelAnimationFrame(gaugeAnimFrame);

    const total = displayBlack + displayWhite;
    const blackRatio = total > 1e-9 ? (displayBlack / total) * 100 : 50;
    const whiteRatio = 100 - blackRatio;

    const blackPercent = Math.round(blackRatio * 10) / 10;
    const whitePercent = Math.round((100 - blackPercent) * 10) / 10;
    const diff = displayBlack - displayWhite;
    const absDiff = Math.abs(diff);
    const roundedDiff = Math.abs(
        Number(displayBlack.toFixed(0)) - Number(displayWhite.toFixed(0))
    );
    const diffFormatted = roundedDiff > 0
        ? String(roundedDiff)
        : absDiff < 0.1
            ? "<0.1"
            : absDiff.toFixed(1);

    let leader = "draw";
    let diffText = t("gaugeDraw");
    if (diff > 1e-9) {
        leader = "black";
        diffText = t("gaugeDiff", { color: t("black"), diff: diffFormatted });
    } else if (diff < -1e-9) {
        leader = "white";
        diffText = t("gaugeDiff", { color: t("white"), diff: diffFormatted });
    }

    scoreGaugeEl.dataset.leader = leader;
    gaugePercentBlackEl.textContent = t("gaugePercentBlack", {
        color: t("black"),
        percent: blackPercent.toFixed(1)
    });
    gaugePercentWhiteEl.textContent = t("gaugePercentWhite", {
        color: t("white"),
        percent: whitePercent.toFixed(1)
    });
    gaugeDiffEl.textContent = diffText;
    scoreGaugeBarEl.setAttribute(
        "aria-label",
        t("scoreGaugeAriaDiff", {
            black: t("black"),
            blackPercent: blackPercent.toFixed(1),
            white: t("white"),
            whitePercent: whitePercent.toFixed(1),
            diff: diffText
        })
    );

    const applyWidths = () => {
        scoreGaugeBlackEl.style.width = `${blackRatio.toFixed(2)}%`;
        scoreGaugeWhiteEl.style.width = `${whiteRatio.toFixed(2)}%`;
    };

    if (animate) {
        scoreGaugeBlackEl.style.width = "50%";
        scoreGaugeWhiteEl.style.width = "50%";
        gaugeAnimFrame = requestAnimationFrame(() => {
            gaugeAnimFrame = requestAnimationFrame(applyWidths);
        });
    } else {
        applyWidths();
    }
}

/**
 * 手番表示とボタン状態の更新
 */
function updateTurnIndicators() {
    btnUndo.disabled = history.length === 0;
    if (isTwoPlayerMode()) {
        labelBlack.textContent = t("black");
        labelWhite.textContent = t("white");
    } else {
        labelBlack.textContent = playerColor === BLACK ? t("you") : t("ai");
        labelWhite.textContent = playerColor === WHITE ? t("you") : t("ai");
    }

    if (isGameOver) {
        return;
    }

    const colorName = currentPlayer === BLACK ? t("black") : t("white");
    const roleName = currentPlayer === playerColor ? t("player") : t("ai");
    statusBanner.textContent = isTwoPlayerMode()
        ? t("turn2p", { color: colorName })
        : t("turn1p", { color: colorName, role: roleName });
    statusBanner.dataset.state = currentPlayer === BLACK ? "black" : "white";
}

/**
 * 盤面DOMの描画（石、合法手、スコア、重み）
 */
function renderBoard(flippedCoords = []) {
    const flipSet = new Set(flippedCoords.map(([r, c]) => `${r},${c}`));

    const evalMap = new Map();
    currentEvaluations.forEach(item => {
        evalMap.set(`${item.r},${item.c}`, item);
    });

    const cells = boardEl.children;
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const idx = r * 8 + c;
            const cell = cells[idx];
            const key = `${r},${c}`;
            const val = board[r][c];

            cell.classList.remove("valid-move", "best-move");
            cell.innerHTML = "";

            if (val !== EMPTY) {
                const disc = document.createElement("div");
                disc.className = `disc ${val === BLACK ? "black" : "white"}`;
                if (lastMove && lastMove.r === r && lastMove.c === c) {
                    disc.classList.add("last-move");
                }
                if (flipSet.has(key)) {
                    disc.classList.add("flipping");
                    requestAnimationFrame(() => {
                        requestAnimationFrame(() => {
                            disc.classList.remove("flipping");
                        });
                    });
                }
                if (isGameOver && moveScores[r][c] !== null) {
                    const scoreLabel = document.createElement("span");
                    const moveScore = moveScores[r][c];
                    scoreLabel.className = `move-score-label ${moveOwners[r][c] === BLACK ? "black" : "white"}`;
                    scoreLabel.textContent = `${moveScore >= 0 ? "+" : ""}${moveScore.toFixed(0)}`;
                    disc.appendChild(scoreLabel);
                }
                cell.appendChild(disc);
            } else if (!isGameOver && evalMap.has(key)) {
                cell.classList.add("valid-move");
                const indicator = document.createElement("div");
                indicator.className = "valid-indicator";
                const dot = document.createElement("div");
                dot.className = "valid-dot";
                indicator.appendChild(dot);
                cell.appendChild(indicator);
            }
        }
    }
}

/**
 * マスをクリックした際の着手処理
 */
function handleCellClick(r, c) {
    if (isGameOver || (!isTwoPlayerMode() && currentPlayer !== playerColor)) return;
    if (isOutOfTimeForPlacement(currentPlayer)) return;
    const flips = getFlippableDiscs(board, r, c, currentPlayer);
    if (flips.length === 0) return;

    const elapsedMs = (timeLimitEnabled && turnStartTime !== null)
        ? Math.round(performance.now() - turnStartTime)
        : 0;
    if (isForcePassMode() && elapsedMs >= getTurnTimeBudgetMs(currentPlayer)) {
        executeTimeoutPass();
        return;
    }
    stopTurnTimer();
    executeMove(r, c, flips, elapsedMs);
}

function executeTimeoutPass() {
    if (isGameOver || !isForcePassMode()) return;
    stopTurnTimer();
    clearTimeout(aiMoveTimeout);

    const mover = currentPlayer;
    const timeoutScore = calculateTimeoutPassPenaltyScore(board, mover);
    history.push({
        board: board.map(row => [...row]),
        currentPlayer: currentPlayer,
        lastMove: lastMove ? { ...lastMove } : null,
        blackScore: blackScore,
        whiteScore: whiteScore,
        totalRemainingMs: { ...totalRemainingMs },
        overtimeMs: { ...overtimeMs },
        timeoutPassFloorPlayer: timeoutPassFloorPlayer,
        moveScores: moveScores.map(row => [...row]),
        moveOwners: moveOwners.map(row => [...row])
    });

    if (mover === BLACK) blackScore += timeoutScore;
    else whiteScore += timeoutScore;
    totalRemainingMs[mover] = 0;
    timeoutPassFloorPlayer = -mover;
    showToast(() => t("toastSkipped", {
        player: mover === BLACK ? t("black") : t("white"),
        reason: t("reasonTimeout")
    }));
    currentPlayer = -mover;
    updateGameState();
}

/**
 * 着手評価の変動を累積し、履歴保存と手番交代を行う
 */
function executeMove(r, c, flips, elapsedMs = 0) {
    const mover = currentPlayer;
    const nextBoard = simulateMove(board, r, c, mover, flips);
    let weightedDelta = calculateMoveScore(board, r, c, flips, mover);
    if (timeoutPassFloorPlayer === mover && weightedDelta < 0) {
        weightedDelta = 0;
    }

    history.push({
        board: board.map(row => [...row]),
        currentPlayer: currentPlayer,
        lastMove: lastMove ? { ...lastMove } : null,
        blackScore: blackScore,
        whiteScore: whiteScore,
        totalRemainingMs: { ...totalRemainingMs },
        overtimeMs: { ...overtimeMs },
        timeoutPassFloorPlayer: timeoutPassFloorPlayer,
        moveScores: moveScores.map(row => [...row]),
        moveOwners: moveOwners.map(row => [...row])
    });

    if (timeLimitEnabled) {
        const consumed = computeTimeConsumption(mover, elapsedMs);
        totalRemainingMs[mover] = consumed.totalRemaining;
        if (timeoutRule === "penalty") {
            overtimeMs[mover] = consumed.totalOvertime;
        }
    }

    timeoutPassFloorPlayer = null;
    board = nextBoard;
    if (mover === BLACK) blackScore += weightedDelta;
    else whiteScore += weightedDelta;
    moveScores[r][c] = weightedDelta;
    moveOwners[r][c] = mover;
    lastMove = { r, c };
    currentPlayer = -mover;
    updateGameState(flips);
}

function performAiMove() {
    if (isGameOver || isTwoPlayerMode() || currentPlayer === playerColor) return;
    const moves = getPlayableMoves(board, currentPlayer);
    if (moves.length === 0) {
        updateGameState();
        return;
    }
    const aiElapsedMs = timeLimitEnabled ? AI_MOVE_TIME_MS[aiDifficulty] * (0.2*Math.random() + 0.9) : 0;
    if (isForcePassMode() && aiElapsedMs >= getTurnTimeBudgetMs(currentPlayer)) {
        executeTimeoutPass();
        return;
    }
    const move = chooseAiMove(moves);
    executeMove(move.r, move.c, move.flips, aiElapsedMs);
}

// --- イベントリスナー設定 ---

btnNewGame.addEventListener("click", () => {
    if (initGame()) {
        showToast(() => t("toastStart"));
    }
});

btnRetry.addEventListener("click", () => {
    initGame();
});

btnHome.addEventListener("click", () => {
    clearTimeout(aiMoveTimeout);
    stopTurnTimer();
    isGameStarted = false;
    updateScreenMode();
});

// 1手戻す（Undo）
btnUndo.addEventListener("click", () => {
    if (history.length === 0) return;
    stopTurnTimer();
    const prev = history.pop();
    board = prev.board;
    currentPlayer = prev.currentPlayer;
    lastMove = prev.lastMove;
    blackScore = prev.blackScore;
    whiteScore = prev.whiteScore;
    totalRemainingMs = prev.totalRemainingMs
        ? { ...prev.totalRemainingMs }
        : { [BLACK]: totalTimeLimitMs, [WHITE]: totalTimeLimitMs };
    overtimeMs = prev.overtimeMs
        ? { ...prev.overtimeMs }
        : { [BLACK]: 0, [WHITE]: 0 };
    timeoutPassFloorPlayer = prev.timeoutPassFloorPlayer ?? null;
    moveScores = prev.moveScores
        ? prev.moveScores.map(row => [...row])
        : Array.from({ length: 8 }, () => Array(8).fill(null));
    moveOwners = prev.moveOwners
        ? prev.moveOwners.map(row => [...row])
        : Array.from({ length: 8 }, () => Array(8).fill(null));
    isGameOver = false;
    lastGameOverSummary = null;
    clearTimeout(aiMoveTimeout);
    penaltySummaryEl.hidden = true;
    penaltySummaryEl.innerHTML = "";
    resultBanner.textContent = "";
    resetScoreGauge();
    updateScreenMode();
    updateGameState();
});

// リセット
btnReset.addEventListener("click", () => {
    if (initGame()) {
        showToast(() => t("toastReset"));
    }
});

// 起動時は対戦設定のみを表示
window.addEventListener("DOMContentLoaded", updateScreenMode);