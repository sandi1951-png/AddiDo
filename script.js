// ----------------------
// SOUND PLAYER
// ----------------------
function playSound(file) {
    const audio = new Audio(`assets/audios/${file}`);
    audio.play();
}

// ----------------------
// DATA STRUCTURE & STORAGE
// ----------------------
let tasks = {};
let token = 0;
let streakLevel = 1;

const TOKEN_PER_PERCENT = 1;      // 1% progress = 1 token
const TOKEN_PER_STREAK_LEVEL = 100; // setiap 100 token naik level streak

// Simpan ke LocalStorage
function saveData() {
    localStorage.setItem('AddiDo_tasks', JSON.stringify(tasks));
    localStorage.setItem('AddiDo_token', token.toString());
    localStorage.setItem('AddiDo_streakLevel', streakLevel.toString());
}

// Load dari LocalStorage
function loadData() {
    const tasksData = localStorage.getItem('AddiDo_tasks');
    if (tasksData) {
        try {
            tasks = JSON.parse(tasksData);
        } catch {
            tasks = {};
        }
    }
    token = parseInt(localStorage.getItem('AddiDo_token')) || 0;
    streakLevel = parseInt(localStorage.getItem('AddiDo_streakLevel')) || 1;
}

// ----------------------
// HELPER FUNCTIONS
// ----------------------
function indukExists(name) {
    return tasks.hasOwnProperty(name);
}

function findTasksByName(taskName) {
    let found = [];
    for (const induk in tasks) {
        tasks[induk].forEach(t => {
            if (t.name === taskName) {
                found.push({ induk, task: t });
            }
        });
    }
    return found;
}

function promptIndukChoice(taskName, action) {
    const found = findTasksByName(taskName);
    if (found.length === 0) {
        alert(`Task "${taskName}" tidak ditemukan.`);
        return null;
    }
    else if (found.length === 1) {
        return found[0];
    }
    else {
        let pilihan = `Ada beberapa task bernama '${taskName}'. Pilih nomor induk task yang ingin di${action}:\n`;
        found.forEach((item, i) => {
            pilihan += `${i + 1}. ${item.induk}\n`;
        });
        let input = prompt(pilihan);
        let idx = parseInt(input) - 1;
        if (isNaN(idx) || idx < 0 || idx >= found.length) {
            alert("Pilihan tidak valid.");
            return null;
        }
        return found[idx];
    }
}

function calculateProgress(induk) {
    if (!indukExists(induk)) return 0;
    const list = tasks[induk];
    if (list.length === 0) return 0;
    const doneCount = list.filter(t => t.done).length;
    return Math.round((doneCount / list.length) * 100);
}

function updateTokenAndStreak(totalProgress) {
    // Hitung token baru
    let newToken = Math.floor(totalProgress * TOKEN_PER_PERCENT);

    // Jika token bertambah, update dan cek streak
    if (newToken > token) {
        let prevStreak = streakLevel;
        token = newToken;

        // Naik streak tiap TOKEN_PER_STREAK_LEVEL token
        streakLevel = Math.floor(token / TOKEN_PER_STREAK_LEVEL) + 1;

        if (streakLevel > prevStreak) {
            playSound("streak_up.mp3");
            alert(`Selamat! Streak level naik jadi ${streakLevel}!`);
        }
    }
}

// Update UI token & streak
function updateStatusBar() {
    document.getElementById("token-count").textContent = token;
    document.getElementById("streak-level").textContent = streakLevel;
}

// Update progress UI & animasi GIF
function updateProgressUI() {
    for (const induk in tasks) {
        const progressValue = calculateProgress(induk);
        const progressSpan = document.querySelector(`#progress-${CSS.escape(induk)}`);
        if (progressSpan) {
            progressSpan.textContent = `${progressValue}%`;
        }
    }

    let totalTasks = 0, totalDone = 0;
    for (const induk in tasks) {
        totalTasks += tasks[induk].length;
        totalDone += tasks[induk].filter(t => t.done).length;
    }
    const totalProgress = totalTasks === 0 ? 0 : Math.round((totalDone / totalTasks) * 100);

    updateTokenAndStreak(totalProgress);
    updateStatusBar();

    const gifContainer = document.getElementById("gif-container");
    gifContainer.innerHTML = "";

    if (totalProgress >= 100) {
        const img = document.createElement("img");
        img.src = "assets/gifs/points_100.gif";
        img.alt = "100% Complete!";
        img.style.width = "150px";
        gifContainer.appendChild(img);
        playSound("task_complete.mp3");
    }
    else if (totalProgress >= 50) {
        const img = document.createElement("img");
        img.src = "assets/gifs/points_50.gif";
        img.alt = "50% Progress";
        img.style.width = "150px";
        gifContainer.appendChild(img);
        playSound("bonus_claim.mp3");
    }
}

// Render tasks + progress
function renderTasks() {
    const container = document.getElementById("task-container");
    container.innerHTML = "";

    for (const induk in tasks) {
        const indukTitle = document.createElement("h3");
        indukTitle.textContent = induk + " - Progress: ";

        const progressSpan = document.createElement("span");
        progressSpan.id = `progress-${induk}`;
        progressSpan.textContent = "0%";

        indukTitle.appendChild(progressSpan);
        container.appendChild(indukTitle);

        tasks[induk].forEach(task => {
            const taskDiv = document.createElement("div");
            taskDiv.classList.add("task-item");

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.checked = task.done;
            checkbox.addEventListener("change", () => {
                task.done = checkbox.checked;
                saveData();
                playSound("button_click.mp3");
                updateProgressUI();
            });

            const label = document.createElement("label");
            label.textContent = task.name;

            taskDiv.appendChild(checkbox);
            taskDiv.appendChild(label);
            container.appendChild(taskDiv);
        });
    }

    updateProgressUI();
}

// Execute command sesuai format
function executeCommand(cmd) {
    cmd = cmd.trim();

    if (cmd.startsWith("{addi:")) {
        let name = cmd.match(/{addi:"(.+)"}/)?.[1];
        if (!name) {
            alert("Format command addi salah.");
            return;
        }
        if (indukExists(name)) {
            alert(`Induk task "${name}" sudah ada.`);
            return;
        }
        tasks[name] = [];
        saveData();
        renderTasks();
        playSound("button_click.mp3");
        return;
    }

    if (cmd.startsWith("{add:")) {
        let match = cmd.match(/{add:"(.+)"="(.+)"}/);
        if (!match) {
            alert("Format command add salah.");
            return;
        }
        let taskName = match[1];
        let indukName = match[2];
        if (!indukExists(indukName)) {
            alert(`Induk task "${indukName}" tidak ditemukan.`);
            return;
        }
        if (tasks[indukName].some(t => t.name === taskName)) {
            alert(`Task "${taskName}" sudah ada di induk task "${indukName}".`);
            return;
        }
        tasks[indukName].push({ name: taskName, done: false });
        saveData();
        renderTasks();
        playSound("button_click.mp3");
        return;
    }

    if (cmd.startsWith("{editi:")) {
        let match = cmd.match(/{editi:"(.+)"="(.+)"}/);
        if (!match) {
            alert("Format command editi salah.");
            return;
        }
        let oldName = match[1];
        let newName = match[2];
        if (!indukExists(oldName)) {
            alert(`Induk task "${oldName}" tidak ditemukan.`);
            return;
        }
        if (indukExists(newName)) {
            alert(`Induk task "${newName}" sudah ada.`);
            return;
        }
        tasks[newName] = tasks[oldName];
        delete tasks[oldName];
        saveData();
        renderTasks();
        playSound("button_click.mp3");
        return;
    }

    if (cmd.startsWith("{edit:")) {
        let match = cmd.match(/{edit:"(.+)"="(.+)"}/);
        if (!match) {
            alert("Format command edit salah.");
            return;
        }
        let oldTaskName = match[1];
        let newTaskName = match[2];
        const found = findTasksByName(oldTaskName);
        if (found.length === 0) {
            alert(`Task "${oldTaskName}" tidak ditemukan.`);
            return;
        }
        let target = null;
        if (found.length === 1) {
            target = found[0];
        } else {
            target = promptIndukChoice(oldTaskName, "edit");
            if (!target) return;
        }
        if (tasks[target.induk].some(t => t.name === newTaskName)) {
            alert(`Task "${newTaskName}" sudah ada di induk task "${target.induk}".`);
            return;
        }
        target.task.name = newTaskName;
        saveData();
        renderTasks();
        playSound("button_click.mp3");
        return;
    }

    if (cmd.startsWith("{removei:")) {
        let name = cmd.match(/{removei:"(.+)"}/)?.[1];
        if (!name) {
            alert("Format command removei salah.");
            return;
        }
        if (!indukExists(name)) {
            alert(`Induk task "${name}" tidak ditemukan.`);
            return;
        }
        if (!confirm(`Yakin ingin menghapus induk task "${name}" beserta semua task di dalamnya?`))
            return;
        delete tasks[name];
        saveData();
        renderTasks();
        playSound("button_click.mp3");
        return;
    }

    if (cmd.startsWith("{remove:")) {
        let taskName = cmd.match(/{remove:"(.+)"}/)?.[1];
        if (!taskName) {
            alert("Format command remove salah.");
            return;
        }
        const found = findTasksByName(taskName);
        if (found.length === 0) {
            alert(`Task "${taskName}" tidak ditemukan.`);
            return;
        }
        let target = null;
        if (found.length === 1) {
            target = found[0];
        } else {
            target = promptIndukChoice(taskName, "hapus");
            if (!target) return;
        }
        if (!confirm(`Yakin ingin menghapus task "${taskName}" di induk task "${target.induk}"?`))
            return;
        tasks[target.induk] = tasks[target.induk].filter(t => t !== target.task);
        saveData();
        renderTasks();
        playSound("button_click.mp3");
        return;
    }

    alert("Command tidak dikenali atau format salah.");
}

// ----------------------
// INITIALIZATION
// ----------------------
loadData();
renderTasks();

// ----------------------
// EVENT LISTENER
// ----------------------
document.getElementById("execute-command").addEventListener("click", () => {
    const cmd = document.getElementById("command-input").value.trim();
    if (!cmd) return;
    executeCommand(cmd);
    document.getElementById("command-input").value = "";
});

document.getElementById("reset-data").addEventListener("click", () => {
    if (confirm("Yakin ingin menghapus semua data dan mulai dari awal?")) {
        tasks = {};
        token = 0;
        streakLevel = 1;
        saveData();
        renderTasks();
        document.getElementById("gif-container").innerHTML = "";
        playSound("button_click.mp3");
        updateStatusBar();
    }
});

// ----------------------
// SERVICE WORKER REGISTRATION (PWA)
// ----------------------
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('service-worker.js')
            .then(reg => {
                console.log('Service Worker terdaftar dengan scope:', reg.scope);
            }).catch(err => {
                console.log('Pendaftaran Service Worker gagal:', err);
            });
    });
}