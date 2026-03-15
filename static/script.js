/* ======================================================
   THEME TOGGLE
====================================================== */

const toggle = document.getElementById("themeToggle");

if (localStorage.getItem("theme") === "light") {
    document.body.classList.add("light");
    toggle.innerText = "☀️";
}

toggle.onclick = () => {
    document.body.classList.toggle("light");

    if (document.body.classList.contains("light")) {
        localStorage.setItem("theme", "light");
        toggle.innerText = "☀️";
    } else {
        localStorage.setItem("theme", "dark");
        toggle.innerText = "🌙";
    }
};


/* ======================================================
   TERMINAL LOGGER
   Format: [time | ip | action]
====================================================== */

function log(message, ip = "local") {

    const terminal = document.getElementById("terminalOutput");

    const now = new Date().toLocaleTimeString();

    const line = document.createElement("div");

    const text = `[${now} | ${ip}] ${message}`;

    terminal.prepend(line);

    let i = 0;

    function type() {
        if (i < text.length) {
            line.textContent += text.charAt(i);
            i++;
            setTimeout(type, 10);
        }
    }

    type();
}


/* ======================================================
   LOAD TERMINAL LOGS (FROM SERVER)
====================================================== */

async function loadLogs() {

    try {

        const res = await fetch("/logs");
        const logs = await res.json();

        const terminal = document.getElementById("terminalOutput");
        terminal.innerHTML = "";

        logs.reverse().forEach(l => {

            const line = document.createElement("div");

            line.textContent = `[${l.time} | ${l.ip}] ${l.action}`;

            terminal.appendChild(line);

        });

    } catch (err) {

        log("Failed to load logs");

    }

}


/* ======================================================
   CLEAR TERMINAL
====================================================== */

async function clearTerminal() {

    if (!confirm("Clear terminal logs?")) return;

    try {

        await fetch("/logs/clear", { method: "POST" });

        document.getElementById("terminalOutput").innerHTML = "";

        log("Terminal cleared");

    } catch {

        log("Error clearing terminal");

    }

}


/* ======================================================
   DOWNLOAD SOURCE LOGGER
====================================================== */

async function logDownload() {

    try {

        await fetch("/download-log", { method: "POST" });

        log("Source code downloaded");

    } catch {

        log("Download logging failed");

    }

}


/* ======================================================
   ANIMAL DATA CACHE
====================================================== */

let animalsCache = [];


/* ======================================================
   LOAD ANIMALS
====================================================== */

async function loadAnimals() {

    try {

        const res = await fetch("/animals");

        const data = await res.json();

        animalsCache = data;

        renderAnimals(data);

        document.getElementById("animalCount").innerText = `(${data.length}) animals`;

    } catch {

        log("Failed to load animals");

    }

}


/* ======================================================
   RENDER ANIMAL CARDS
====================================================== */

function renderAnimals(list) {

    const container = document.getElementById("animalList");

    container.innerHTML = "";

    /* Auto sort by ID */
    list.sort((a, b) => a.id - b.id);

    list.forEach(animal => {

        const card = document.createElement("div");

        card.className = "animal-card";

        card.innerHTML = `
<strong>${animal.name}</strong>
<span>ID: ${animal.id}</span>
<span>Species: ${animal.species || "-"}</span>
<span>Age: ${animal.age || "-"}</span>
<span>Habitat: ${animal.habitat || "-"}</span>

<div class="animal-actions">
<button onclick="editAnimal(${animal.id})">Edit</button>
<button onclick="deleteAnimal(${animal.id})">Delete</button>
</div>
        `;

        container.appendChild(card);

    });

}


/* ======================================================
   LIVE SEARCH
====================================================== */

document.getElementById("liveSearch").addEventListener("input", e => {

    const term = e.target.value.toLowerCase();

    const filtered = animalsCache.filter(a =>

        String(a.id).includes(term) ||

        (a.name && a.name.toLowerCase().includes(term)) ||

        (a.species && a.species.toLowerCase().includes(term))

    );

    renderAnimals(filtered);

});


/* ======================================================
   DELETE ANIMAL
====================================================== */

async function deleteAnimal(id) {

    if (!confirm("Delete animal " + id + " ?")) return;

    try {

        await fetch("/animal/" + id, { method: "DELETE" });

        log("Animal deleted ID " + id);

        loadAnimals();

    } catch {

        log("Delete failed");

    }

}


/* ======================================================
   RESET DATABASE
====================================================== */

async function resetDB() {

    if (!confirm("Reset animal database?")) return;

    try {

        await fetch("/reset", { method: "POST" });

        log("Database reset");

        loadAnimals();

    } catch {

        log("Reset failed");

    }

}


/* ======================================================
   MODAL CONTROLS
====================================================== */

const modal = document.getElementById("modal");

function openModal() {

    document.getElementById("modalTitle").innerText = "Add Animal";

    document.getElementById("animalForm").reset();

    document.getElementById("id").value = "";

    modal.style.display = "flex";

}

function closeModal() {

    modal.style.display = "none";

}


/* ======================================================
   EDIT ANIMAL
====================================================== */

function editAnimal(id) {

    const animal = animalsCache.find(a => a.id === id);

    if (!animal) return;

    document.getElementById("modalTitle").innerText = "Edit Animal";

    document.getElementById("id").value = animal.id;
    document.getElementById("name").value = animal.name;
    document.getElementById("species").value = animal.species || "";
    document.getElementById("age").value = animal.age || "";
    document.getElementById("gender").value = animal.gender || "";
    document.getElementById("habitat").value = animal.habitat || "";

    modal.style.display = "flex";

}


/* ======================================================
   ADD / UPDATE ANIMAL
====================================================== */

document.getElementById("animalForm").onsubmit = async e => {

    e.preventDefault();

    const animal = {

        id: document.getElementById("id").value || null,

        name: document.getElementById("name").value,

        species: document.getElementById("species").value,

        age: document.getElementById("age").value,

        gender: document.getElementById("gender").value,

        habitat: document.getElementById("habitat").value

    };

    try {

        const res = await fetch("/animal", {

            method: "POST",

            headers: { "Content-Type": "application/json" },

            body: JSON.stringify(animal)

        });

        const data = await res.json();

        if (data.error) {

            log("Error: " + data.error);

        } else {

            log(`Animal saved ID ${data.animal.id} Name ${data.animal.name}`);

        }

        closeModal();

        loadAnimals();

    } catch {

        log("Save failed");

    }

};


/* ======================================================
   CUSTOM INPUT SYSTEM (OTHER)
====================================================== */

function setupCustomInput(selectId, inputId) {

    const select = document.getElementById(selectId);

    const input = document.getElementById(inputId);

    if (!select || !input) return;

    select.addEventListener("change", () => {

        if (select.value === "Other") {

            input.style.display = "block";

        } else {

            input.style.display = "none";

        }

    });

}

setupCustomInput("species", "speciesCustom");
setupCustomInput("habitat", "habitatCustom");
setupCustomInput("diet", "dietCustom");


/* ======================================================
   INITIAL LOAD
====================================================== */

loadAnimals();
loadLogs();


/* ======================================================
   ANIMATED BUBBLE BACKGROUND
====================================================== */

const canvas = document.getElementById("bg");
const ctx = canvas.getContext("2d");

function resize() {

    canvas.width = window.innerWidth;

    canvas.height = window.innerHeight;

}

window.addEventListener("resize", resize);

resize();


let bubbles = [];

for (let i = 0; i < 45; i++) {

    bubbles.push({

        x: Math.random() * canvas.width,

        y: Math.random() * canvas.height,

        r: Math.random() * 5 + 2,

        speed: Math.random() * 0.4 + 0.2

    });

}


function animate() {

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    bubbles.forEach(b => {

        b.y -= b.speed;

        if (b.y < -10) b.y = canvas.height + 10;

        ctx.beginPath();

        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);

        ctx.fillStyle = "rgba(255,255,255,0.15)";

        ctx.fill();

    });

    requestAnimationFrame(animate);

}

animate();