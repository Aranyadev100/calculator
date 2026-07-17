
const state = {
    currentInput: "",
    history: loadHistory(),
    theme: localStorage.getItem("theme") || "dark",
    voiceEnabled: true,
    isListening: false,
    recognition: null,
};

const dom = {
    result: document.getElementById("result"),
    expression: document.getElementById("expression"),
    historyList: document.getElementById("historyList"),
    clearHistoryBtn: document.getElementById("clearHistory"),
    themeBtn: document.getElementById("themeBtn"),
    speakerBtn: document.getElementById("speakerBtn"),
    microphoneBtn: document.getElementById("microphoneBtn"),
    buttons: document.querySelectorAll("button"),
};

const OPERATORS = new Set(["+", "-", "*", "/", "%"]);
const TRIG_FUNCTIONS = new Set(["sin", "cos", "tan"]);
const SPEECH_NUMBER_WORDS = {
    zero: "0",
    one: "1",
    two: "2",
    three: "3",
    four: "4",
    five: "5",
    six: "6",
    seven: "7",
    eight: "8",
    nine: "9",
    ten: "10",
    eleven: "11",
    twelve: "12",
    thirteen: "13",
    fourteen: "14",
    fifteen: "15",
    sixteen: "16",
    seventeen: "17",
    eighteen: "18",
    nineteen: "19",
    twenty: "20",
    thirty: "30",
    forty: "40",
    fifty: "50",
    sixty: "60",
    seventy: "70",
    eighty: "80",
    ninety: "90",
};

function updateDisplay() {
    dom.expression.textContent = state.currentInput || "0";
    dom.result.value = state.currentInput || "0";
}

function appendValue(value) {
    const lastChar = state.currentInput.slice(-1);

    if (OPERATORS.has(lastChar) && OPERATORS.has(value)) {
        state.currentInput = state.currentInput.slice(0, -1) + value;
    } else if (value === ".") {
        const numberPart = state.currentInput.split(/[+\-*/%]/).pop();
        if (numberPart.includes(".")) {
            return;
        }
        state.currentInput += value;
    } else {
        state.currentInput += value;
    }

    updateDisplay();
}

function clearCalculator() {
    state.currentInput = "";
    updateDisplay();
}

function deleteLast() {
    state.currentInput = state.currentInput.slice(0, -1);
    updateDisplay();
}

function toggleSign() {
    if (!state.currentInput) return;

    state.currentInput = state.currentInput.startsWith("-")
        ? state.currentInput.slice(1)
        : `-${state.currentInput}`;

    updateDisplay();
}

function normalizeExpression(expression) {
    return expression
        .trim()
        .replace(/÷/g, "/")
        .replace(/×/g, "*")
        .replace(/π/g, "PI")
        .replace(/\bpi\b/gi, "PI")
        .replace(/\be\b/gi, "E")
        .replace(/sqrt\(/g, "Math.sqrt(")
        .replace(/sin\(/g, "Math.sin(")
        .replace(/cos\(/g, "Math.cos(")
        .replace(/tan\(/g, "Math.tan(")
        .replace(/log\(/g, "Math.log10(")
        .replace(/ln\(/g, "Math.log(");
}

function evaluateExpression(expression) {
    const normalized = normalizeExpression(expression);
    const answer = Function(
        "const PI = Math.PI; const E = Math.E; return " + normalized
    )();

    if (!Number.isFinite(answer)) {
        throw new Error("Result is not finite");
    }

    return answer;
}

function calculate() {
    if (!state.currentInput.trim()) return;

    try {
        const answer = evaluateExpression(state.currentInput);
        addHistory(state.currentInput, answer);
        state.currentInput = String(answer);
        dom.expression.textContent = "Answer";
        dom.result.value = state.currentInput;
        speakText(`Answer ${answer}`);
    } catch {
        dom.result.value = "Error";
        dom.expression.textContent = "Invalid expression";
    }
}

function square() {
    if (!state.currentInput) return;

    const number = Number(state.currentInput);
    if (Number.isNaN(number)) {
        dom.result.value = "Error";
        dom.expression.textContent = "Invalid expression";
        return;
    }

    const answer = number * number;
    addHistory(`${number}²`, answer);
    state.currentInput = String(answer);
    updateDisplay();
}

function cube() {
    if (!state.currentInput) return;

    const number = Number(state.currentInput);
    if (Number.isNaN(number)) {
        dom.result.value = "Error";
        dom.expression.textContent = "Invalid expression";
        return;
    }

    const answer = number * number * number;
    addHistory(`${number}³`, answer);
    state.currentInput = String(answer);
    updateDisplay();
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function createHistoryItem(entry) {
    const div = document.createElement("div");
    div.className = "history-item";
    div.innerHTML = `
        <strong>${escapeHtml(entry.expression)}</strong>
        <span>= ${escapeHtml(entry.answer)}</span>
    `;

    div.addEventListener("click", () => {
        state.currentInput = String(entry.answer);
        updateDisplay();
    });

    return div;
}

function renderHistory() {
    dom.historyList.replaceChildren();

    if (state.history.length === 0) {
        dom.historyList.innerHTML = `
            <div class="empty-history">
                <i class="fa-solid fa-clock"></i>
                <p>No calculations yet</p>
            </div>
        `;
        return;
    }

    state.history.forEach((entry) => {
        dom.historyList.appendChild(createHistoryItem(entry));
    });
}

function saveHistory() {
    localStorage.setItem("calculator-history", JSON.stringify(state.history));
}

function loadHistory() {
    try {
        const data = localStorage.getItem("calculator-history");
        return data ? JSON.parse(data) : [];
    } catch {
        return [];
    }
}

function addHistory(expressionValue, answer) {
    state.history.unshift({ expression: expressionValue, answer });
    state.history = state.history.slice(0, 20);
    saveHistory();
    renderHistory();
}

function applyTheme(theme) {
    document.body.dataset.theme = theme;
    dom.themeBtn.setAttribute("aria-pressed", String(theme === "light"));
    dom.themeBtn.innerHTML = theme === "light"
        ? '<i class="fa-solid fa-sun"></i>'
        : '<i class="fa-solid fa-moon"></i>';
}

function toggleTheme() {
    state.theme = state.theme === "light" ? "dark" : "light";
    localStorage.setItem("theme", state.theme);
    applyTheme(state.theme);
}

function createRipple(button, event) {
    const ripple = document.createElement("span");
    ripple.classList.add("ripple");
    const rect = button.getBoundingClientRect();
    ripple.style.left = `${event.clientX - rect.left}px`;
    ripple.style.top = `${event.clientY - rect.top}px`;
    button.appendChild(ripple);
    setTimeout(() => ripple.remove(), 620);
}

function playButtonSound() {
    try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;

        if (!window.__calcAudioContext) {
            window.__calcAudioContext = new AudioContextClass();
        }

        const audioContext = window.__calcAudioContext;
        if (audioContext.state === "suspended") {
            audioContext.resume().catch(() => { });
        }

        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.type = "triangle";
        oscillator.frequency.value = 660;

        gainNode.gain.setValueAtTime(0.0001, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.04, audioContext.currentTime + 0.02);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.08);

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.09);
    } catch {
        // Safe fallback for unsupported audio environments.
    }
}

function speakText(text) {
    if (!state.voiceEnabled || !("speechSynthesis" in window)) {
        return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.lang = "en-US";
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
}

function getButtonSpeechText(button) {
    const value = button.dataset.value || "";
    const action = button.dataset.action || "";

    const utteranceMap = {
        "+": "plus",
        "-": "minus",
        "*": "multiplied by",
        "/": "divided by",
        "%": "percent",
        ".": "point",
        "sin(": "sine",
        "cos(": "cosine",
        "tan(": "tangent",
        "sqrt(": "square root",
        "log(": "log",
        "ln(": "natural log",
        "(": "open bracket",
        ")": "close bracket",
        "pi": "pi",
        "e": "e",
    };

    if (value && utteranceMap[value]) {
        return utteranceMap[value];
    }

    if (action === "clear") return "clear";
    if (action === "delete") return "delete";
    if (action === "plusminus") return "plus minus";
    if (action === "calculate") return "equals";
    if (action === "square") return "square";
    if (action === "cube") return "cube";

    const label = button.textContent.trim().replace(/\s+/g, " ");
    if (label && label !== "") {
        return label;
    }

    return value || action || "button";
}

function updateSpeechButton() {
    dom.speakerBtn.classList.toggle("is-active", state.voiceEnabled);
    dom.speakerBtn.setAttribute("aria-pressed", String(state.voiceEnabled));
    dom.speakerBtn.innerHTML = state.voiceEnabled
        ? '<i class="fa-solid fa-volume-high"></i>'
        : '<i class="fa-solid fa-volume-xmark"></i>';
}

function toggleSpeechOutput() {
    state.voiceEnabled = !state.voiceEnabled;
    updateSpeechButton();
}

function updateMicrophoneButton() {
    dom.microphoneBtn.classList.toggle("listening", state.isListening);
    dom.microphoneBtn.setAttribute("aria-pressed", String(state.isListening));
    dom.microphoneBtn.innerHTML = state.isListening
        ? '<i class="fa-solid fa-microphone-lines"></i>'
        : '<i class="fa-solid fa-microphone"></i>';
}

function createSpeechRecognition() {
    const SpeechRecognitionApi = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognitionApi) {
        alert("Speech Recognition is not supported in this browser. Try Chrome or Edge.");
        return null;
    }

    const recognition = new SpeechRecognitionApi();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    recognition.onstart = () => {
        state.isListening = true;
        updateMicrophoneButton();
        dom.expression.textContent = "Listening...";
    };

    recognition.onend = () => {
        state.isListening = false;
        updateMicrophoneButton();
    };

    recognition.onerror = (event) => {
        state.isListening = false;
        updateMicrophoneButton();
        alert(`Voice input failed: ${event.error}. Please try again.`);
    };

    recognition.onresult = (event) => {
        const resultIndex = event.resultIndex ?? 0;
        const transcript = event.results[resultIndex][0].transcript.toLowerCase().trim();
        const parsedExpression = parseVoiceExpression(transcript);

        if (!parsedExpression) {
            dom.result.value = "Error";
            dom.expression.textContent = "Unrecognized voice command";
            return;
        }

        state.currentInput = parsedExpression;
        updateDisplay();
        calculate();
    };

    return recognition;
}

function isNumberToken(token) {
    return /^\d+(\.\d+)?$/.test(token) || token in SPEECH_NUMBER_WORDS;
}

function toNumericToken(token) {
    if (/^\d+(\.\d+)?$/.test(token)) {
        return token;
    }

    return SPEECH_NUMBER_WORDS[token] || token;
}

function parseVoiceExpression(transcript) {
    if (!transcript) return "";

    const numericWordsPattern = Object.keys(SPEECH_NUMBER_WORDS).join("|");
    const trigWordPattern = `(?:sign|shine|sine|cause|cost|course|ten|then)`;

    let normalized = transcript
        .toLowerCase()
        .replace(new RegExp(`\\b(${trigWordPattern})\\b(?=\\s+(?:${numericWordsPattern}|\\d+))`, "g"), (match) => {
            if (["sign", "shine", "sine"].includes(match)) return "sin";
            if (["cause", "cost", "course"].includes(match)) return "cos";
            if (["ten", "then"].includes(match)) return "tan";
            return match;
        })
        .replace(/\bof\b/g, " ")
        .replace(/multiplied by/g, "*")
        .replace(/times/g, "*")
        .replace(/divided by/g, "/")
        .replace(/over/g, "/")
        .replace(/plus/g, "+")
        .replace(/minus/g, "-")
        .replace(/subtract/g, "-")
        .replace(/equal to/g, "")
        .replace(/equals/g, "")
        .replace(/\bpoint\b/g, ".")
        .replace(/\bdecimal\b/g, ".")
        .replace(/\bto the power of\b/g, "^")
        .replace(/\bpower\b/g, "^")
        .replace(/\bx\b/g, "*")
        .replace(/[^0-9+\-*/%.()^\s]/g, " ");

    const tokens = normalized.split(/\s+/).filter(Boolean);
    const convertedTokens = [];

    for (let index = 0; index < tokens.length; index += 1) {
        const token = tokens[index];
        const nextToken = tokens[index + 1] || "";
        const trigArgToken = nextToken === "of" ? tokens[index + 2] : nextToken;

        if (TRIG_FUNCTIONS.has(token) && isNumberToken(trigArgToken || "")) {
            convertedTokens.push(`${token}(`);
            convertedTokens.push(toNumericToken(trigArgToken));
            convertedTokens.push(")");
            index += nextToken === "of" ? 2 : 1;
            continue;
        }

        if (/^\d+(\.\d+)?$/.test(token)) {
            convertedTokens.push(token);
            continue;
        }

        if (token in SPEECH_NUMBER_WORDS) {
            convertedTokens.push(SPEECH_NUMBER_WORDS[token]);
            continue;
        }

        convertedTokens.push(token);
    }

    const expression = convertedTokens.join(" ").trim().replace(/\s+/g, " ");

    if (!expression) {
        return "";
    }

    return expression;
}

function startVoiceInput() {
    if (!state.recognition) {
        state.recognition = createSpeechRecognition();
    }

    if (!state.recognition) {
        return;
    }

    if (state.isListening) {
        state.recognition.stop();
        return;
    }

    try {
        state.recognition.start();
    } catch {
        state.isListening = false;
        updateMicrophoneButton();
    }
}

function bindEvents() {
    dom.buttons.forEach((button) => {
        button.addEventListener("click", (event) => {
            const value = button.dataset.value;
            const action = button.dataset.action;

            if (state.voiceEnabled) {
                speakText(getButtonSpeechText(button));
            }

            if (value) {
                appendValue(value);
            } else if (action === "clear") {
                clearCalculator();
            } else if (action === "delete") {
                deleteLast();
            } else if (action === "calculate") {
                calculate();
            } else if (action === "square") {
                square();
            } else if (action === "cube") {
                cube();
            } else if (action === "plusminus") {
                toggleSign();
            }

            createRipple(button, event);
            playButtonSound();
        });
    });

    dom.clearHistoryBtn.addEventListener("click", () => {
        state.history = [];
        saveHistory();
        renderHistory();
    });

    dom.themeBtn.addEventListener("click", toggleTheme);
    dom.speakerBtn.addEventListener("click", toggleSpeechOutput);
    dom.microphoneBtn.addEventListener("click", startVoiceInput);

    document.addEventListener("keydown", (event) => {
        const key = event.key;

        if ("0123456789+-*/.%()".includes(key)) {
            appendValue(key);
            event.preventDefault();
        } else if (key === "Enter" || key === "=") {
            event.preventDefault();
            calculate();
        } else if (key === "Backspace") {
            deleteLast();
        } else if (key === "Escape") {
            clearCalculator();
        }
    });
}

window.addEventListener("error", (event) => {
    console.error(event.error);
});

window.addEventListener("unhandledrejection", (event) => {
    console.error(event.reason);
});

applyTheme(state.theme);
updateSpeechButton();
updateMicrophoneButton();
bindEvents();
renderHistory();
updateDisplay();
console.log("Calculator Pro X Loaded Successfully");