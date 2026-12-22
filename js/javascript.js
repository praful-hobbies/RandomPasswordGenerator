const SETS = {
    lower: "abcdefghijklmnopqrstuvwxyz",
    upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    digit: "0123456789",
    symbol: "!@#$%^&*()-_=+?",
};
const LOOK_ALIKES = /[0Oo1lI]/g;

const $ = (id) => document.getElementById(id);
const form = $("settings");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let statusTimer;

// A fair random whole number from 0 to max - 1. Math.random() is predictable, so it is not used for passwords.
function randomInt(max) {
    const limit = Math.floor(2 ** 32 / max) * max;
    const box = new Uint32Array(1);
    do crypto.getRandomValues(box); while (box[0] >= limit);
    return box[0] % max;
}
const pick = (chars) => chars[randomInt(chars.length)];

function chosenSets() {
    return Object.keys(SETS)
        .filter((name) => form.elements[name].checked)
        .map((name) => (form.elements.clear.checked ? SETS[name].replace(LOOK_ALIKES, "") : SETS[name]));
}

function makePassword(sets, length) {
    const all = sets.join("");
    const chars = sets.map(pick);                       // at least one from every chosen set
    while (chars.length < length) chars.push(pick(all));
    for (let i = chars.length - 1; i > 0; i--) {        // shuffle, so those are not always first
        const j = randomInt(i + 1);
        [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars.join("");
}

function kind(char) {
    if (SETS.digit.includes(char)) return "digit";
    return SETS.symbol.includes(char) ? "symbol" : "";
}

function makeDrum(char, faces, order) {
    const drum = document.createElement("span");
    const strip = document.createElement("span");
    drum.className = "drum";
    strip.className = "strip";
    const turns = reducedMotion.matches ? 0 : faces.length && 5;
    // The passing faces are only for show, so Math.random() is fine here.
    const passing = Array.from({ length: turns }, () => faces[Math.floor(Math.random() * faces.length)]);
    strip.append(...[char, ...passing].map((face) => {
        const el = document.createElement("i");
        el.textContent = face;
        el.className = kind(face);
        return el;
    }));
    drum.append(strip);
    if (turns) {
        strip.animate(
            [{ transform: `translateY(-${(turns / (turns + 1)) * 100}%)` }, { transform: "none" }],
            { duration: 320 + order * 22, easing: "cubic-bezier(.2,.8,.3,1)" },
        );
    }
    return drum;
}

// parts is a list of strings that should stay together on one line
function showTumblers(parts, faces, asWords) {
    const box = $("tumblers");
    let order = 0;
    const groups = parts.map((part) => [...part].map((char) => makeDrum(char, faces, order++)));
    box.classList.toggle("words", asWords);
    box.replaceChildren(...groups.flatMap((drums) => {
        if (!asWords) return drums;
        const word = document.createElement("span");
        word.className = "word";
        word.append(...drums);
        return [word];
    }));
}

function describeStrength(bits) {
    if (bits < 50) return ["Weak.", "Make it longer."];
    if (bits < 75) return ["Fair.", "Fine for everyday accounts."];
    if (bits < 100) return ["Strong.", "Good for email and banking."];
    return ["Very strong.", "Good for a password manager or a server."];
}

function say(message) {
    clearTimeout(statusTimer);
    $("status").textContent = message;
    if (message) statusTimer = setTimeout(() => { $("status").textContent = ""; }, 4000);
}

const MODES = {
    random: {
        label: "Length", min: 8, max: 40, value: 16,
        make(count) {
            const sets = chosenSets();
            if (!sets.length) return null;
            const all = sets.join("");
            return { parts: [makePassword(sets, count)], faces: all, bits: count * Math.log2(all.length) };
        },
    },
    words: {
        label: "Number of words", min: 3, max: 8, value: 6,
        make(count) {
            const { capital, number, separator } = form.elements;
            const words = Array.from({ length: count }, () => pick(WORDS));
            const parts = words.map((word) => (capital.checked ? word[0].toUpperCase() + word.slice(1) : word));
            let bits = count * Math.log2(WORDS.length);
            if (number.checked) {
                parts[randomInt(count)] += randomInt(10);
                bits += Math.log2(10 * count);
            }
            return {
                parts: parts.map((part, i) => (i < count - 1 ? part + separator.value : part)),
                faces: SETS.lower, bits,
            };
        },
    },
    pin: {
        label: "Length", min: 4, max: 12, value: 6,
        make: (count) => ({ parts: [Array.from({ length: count }, () => randomInt(10)).join("")], faces: SETS.digit, bits: null }),
    },
};
const recent = [];
let mode = "random";

function loadWords() {
    if (typeof WORDS !== "undefined") return Promise.resolve();
    return new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "js/words.js?v=3";
        script.onload = resolve;
        script.onerror = () => { script.remove(); reject(new Error("words.js did not load")); };
        document.head.append(script);
    });
}

function remember(password) {
    if (!password || recent[0] === password) return;
    recent.unshift(password);
    recent.length = Math.min(recent.length, 4);
    $("recent").hidden = false;
    $("recentList").replaceChildren(...recent.map((old) => {
        const item = document.createElement("li");
        const code = document.createElement("code");
        const button = document.createElement("button");
        code.textContent = old;
        button.type = "button";
        button.textContent = "Copy";
        button.setAttribute("aria-label", `Copy ${old}`);
        button.addEventListener("click", async () => {
            const ok = await copyText(old);
            button.textContent = ok ? "Copied" : "Blocked";
            setTimeout(() => { button.textContent = "Copy"; }, 2000);
        });
        item.append(code, button);
        return item;
    }));
}

function generate(keepOld) {
    const count = Number($("length").value);
    const old = $("password").value;
    const made = MODES[mode].make(count);
    $("lengthValue").textContent = count;
    $("copy").disabled = $("generate").disabled = !made;
    say("");
    if (!made) {
        $("password").value = "";
        $("tumblers").replaceChildren();
        $("strength").textContent = "Choose at least one kind of character.";
        return;
    }
    if (keepOld) remember(old);
    $("password").value = made.parts.join("");
    showTumblers(made.parts, keepOld ? made.faces : "", mode === "words");
    if (made.bits === null) {
        $("strength").textContent = `One of ${(10 ** count).toLocaleString("en")} possible PINs.`;
        return;
    }
    const [word, advice] = describeStrength(made.bits);
    const strong = document.createElement("strong");
    strong.textContent = word;
    $("strength").replaceChildren(strong, ` ${advice}`);
}

async function setMode(next) {
    if (next === "words") {
        try {
            await loadWords();
        } catch {
            form.elements.mode.value = mode;
            say("The word list did not load. Check your connection and choose Words again.");
            return;
        }
        if (form.elements.mode.value !== "words") return;   // changed again while loading
    }
    mode = next;
    const { label, min, max, value } = MODES[mode];
    $("lengthLabel").textContent = label;
    Object.assign($("length"), { min, max, value });
    document.querySelectorAll("[data-mode]").forEach((el) => { el.hidden = el.dataset.mode !== mode; });
    generate(true);
}

async function copyText(text) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {                                           // older browsers, or clipboard access is off
        const field = document.createElement("textarea");
        const focused = document.activeElement;
        field.value = text;
        field.className = "sr-only";
        document.body.append(field);
        field.select();
        const ok = document.execCommand("copy");
        field.remove();
        focused?.focus();
        return ok;
    }
}

$("copy").addEventListener("click", async () => {
    const ok = await copyText($("password").value);
    say(ok ? "Password copied." : "Your browser blocked copying. Allow clipboard access and try again.");
});
$("generate").addEventListener("click", () => generate(true));
form.addEventListener("input", (event) => {
    if (event.target.name === "mode") setMode(event.target.value);
    else generate(false);
});
form.addEventListener("submit", (event) => event.preventDefault());
form.reset();
generate(true);
