const STORAGE_KEY = "quizclub_v1_data";

const defaultData = {
  settings: {
    adminPassword: "admin123",
    studentPassword: "club123"
  },
  nextQuiz: {
    theme: "Prochain quiz à venir",
    date: "Date à confirmer",
    room: "Salle à confirmer"
  },
  students: [],
  sessions: []
};

let data = loadData();
normalizeStoredStudentNames();
let currentMode = null;
let currentRankingFilter = "all";
const RGPD_DISMISSED_KEY = "quizclub_rgpd_dismissed";

document.addEventListener("DOMContentLoaded", () => {
  setToday();
  bindEvents();
  maybeShowRgpdModal();
  renderAll();
});

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(defaultData);
    return { ...structuredClone(defaultData), ...JSON.parse(raw) };
  } catch {
    return structuredClone(defaultData);
  }
}


function normalizeStoredStudentNames() {
  if (!data || !Array.isArray(data.students)) return;
  let changed = false;

  data.students.forEach(student => {
    const first = titleCase(student.firstName);
    const last = titleCase(student.lastName);

    if (student.firstName !== first || student.lastName !== last) {
      student.firstName = first;
      student.lastName = last;
      changed = true;
    }
  });

  if (changed) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  renderAll();
}

function setToday() {
  const dateInput = document.getElementById("sessionDate");
  if (dateInput) dateInput.value = new Date().toISOString().slice(0, 10);
}

function bindEvents() {
  document.getElementById("loginBtn").addEventListener("click", login);
  document.getElementById("passwordInput").addEventListener("keydown", e => {
    if (e.key === "Enter") login();
  });
  document.getElementById("logoutBtn").addEventListener("click", logout);

  document.querySelectorAll(".tab").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll(".filter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      currentRankingFilter = btn.dataset.filter;
      document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      renderRanking();
    });
  });

  document.getElementById("importCsvBtn").addEventListener("click", importCsv);
  document.getElementById("saveStudentBtn").addEventListener("click", saveStudent);
  document.getElementById("saveManualScoreBtn").addEventListener("click", saveManualScore);
  document.getElementById("savePasswordsBtn").addEventListener("click", savePasswords);
  document.getElementById("exportDataBtn").addEventListener("click", exportData);
  document.getElementById("importJsonFile").addEventListener("change", importJson);
  document.getElementById("resetDataBtn").addEventListener("click", resetData);
  const acceptBtn = document.getElementById("acceptRgpdBtn");
  if (acceptBtn) acceptBtn.addEventListener("click", acceptRgpdModal);

  const saveNextQuizBtn = document.getElementById("saveNextQuizBtn");
  if (saveNextQuizBtn) saveNextQuizBtn.addEventListener("click", saveNextQuiz);

  bindPasswordToggles();

  const addCalendarBtn = document.getElementById("addCalendarBtn");
  if (addCalendarBtn) addCalendarBtn.addEventListener("click", downloadNextQuizIcs);

  bindEasterEgg();

  const signupBtn = document.getElementById("openSignupWipBtn");
  if (signupBtn) signupBtn.addEventListener("click", openSignupWipModal);

  const closeSignupBtn = document.getElementById("closeSignupWipBtn");
  if (closeSignupBtn) closeSignupBtn.addEventListener("click", closeSignupWipModal);
}



function bindPasswordToggles() {
  const pairs = [
    ["showLoginPassword", "passwordInput"],
    ["showAdminPassword", "adminPasswordInput"],
    ["showStudentPassword", "studentPasswordInput"]
  ];

  pairs.forEach(([checkboxId, inputId]) => {
    const checkbox = document.getElementById(checkboxId);
    const input = document.getElementById(inputId);
    if (!checkbox || !input) return;

    checkbox.addEventListener("change", () => {
      input.type = checkbox.checked ? "text" : "password";
    });
  });
}

function parseFrenchDisplayDateToISO(displayDate) {
  if (data.nextQuiz && data.nextQuiz.rawDate) return data.nextQuiz.rawDate;
  return "";
}

function downloadNextQuizIcs() {
  const next = data.nextQuiz || {};
  const rawDate = parseFrenchDisplayDateToISO(next.date);

  if (!rawDate) {
    alert("Veuillez d’abord choisir une date de prochain quiz dans l’administration.");
    return;
  }

  const theme = next.theme || "Quiz";
  const room = next.room || "";
  const title = `Club de Quiz - ${theme}`;
  const description = "Club de Quiz du collège.";
  const start = rawDate.replaceAll("-", "") + "T123000";
  const end = rawDate.replaceAll("-", "") + "T133000";

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Quiz Club//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:quizclub-${rawDate}@quizclub`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeIcs(title)}`,
    `LOCATION:${escapeIcs(room)}`,
    `DESCRIPTION:${escapeIcs(description)}`,
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `club-quiz-${rawDate}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

function escapeIcs(value) {
  return String(value || "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

let easterLogoClicks = 0;
let easterAccueilClicks = 0;
let easterStartTime = 0;

function bindEasterEgg() {
  const logos = document.querySelectorAll(".brand-icon");
  const accueilBtn = document.querySelector('.tab[data-tab="overview"]');

  logos.forEach(logo => {
    logo.addEventListener("click", () => {
      const now = Date.now();
      if (!easterStartTime || now - easterStartTime > 4000) {
        easterStartTime = now;
        easterLogoClicks = 0;
        easterAccueilClicks = 0;
      }
      easterLogoClicks++;
      if (easterLogoClicks >= 6) {
        easterAccueilClicks = 0;
      }
    });
  });

  if (accueilBtn) {
    accueilBtn.addEventListener("click", () => {
      const now = Date.now();
      if (!easterStartTime || now - easterStartTime > 4000 || easterLogoClicks < 6) return;

      easterAccueilClicks++;
      if (easterAccueilClicks >= 7) {
        openCheatModal();
        easterLogoClicks = 0;
        easterAccueilClicks = 0;
        easterStartTime = 0;
      }
    });
  }

  const closeBtn = document.getElementById("closeCheatModalBtn");
  if (closeBtn) closeBtn.addEventListener("click", closeCheatModal);

  const fakeBtn = document.getElementById("fakeValidateCheatBtn");
  if (fakeBtn) fakeBtn.addEventListener("click", triggerCheaterScreen);

  const backBtn = document.getElementById("backHomeFromCheatBtn");
  if (backBtn) backBtn.addEventListener("click", () => {
    document.getElementById("cheaterScreen").classList.add("hidden");
    closeCheatModal();
    switchTab("overview");
  });
}

function renderCheatStudentSelect() {
  const select = document.getElementById("cheatStudentSelect");
  if (!select) return;

  select.innerHTML = data.students
    .sort((a, b) => displayName(a).localeCompare(displayName(b)))
    .map(s => `<option value="${s.id}">${escapeHtml(displayName(s))} — ${s.level.replace("eme", "e")}</option>`)
    .join("");

  if (!select.innerHTML) {
    select.innerHTML = '<option>Aucun élève disponible</option>';
  }
}

function openCheatModal() {
  renderCheatStudentSelect();
  const modal = document.getElementById("cheatModal");
  if (modal) modal.classList.remove("hidden");
}

function closeCheatModal() {
  const modal = document.getElementById("cheatModal");
  if (modal) modal.classList.add("hidden");
}

function triggerCheaterScreen() {
  const screen = document.getElementById("cheaterScreen");
  if (screen) screen.classList.remove("hidden");
}


function openSignupWipModal() {
  const modal = document.getElementById("signupWipModal");
  if (modal) modal.classList.remove("hidden");
}

function closeSignupWipModal() {
  const modal = document.getElementById("signupWipModal");
  if (modal) modal.classList.add("hidden");
}

function maybeShowRgpdModal() {
  const modal = document.getElementById("rgpdModal");
  if (!modal) return;
  if (localStorage.getItem(RGPD_DISMISSED_KEY) !== "true") {
    modal.classList.remove("hidden");
  } else {
    modal.classList.add("hidden");
  }
}

function acceptRgpdModal() {
  const checkbox = document.getElementById("hideRgpdCheckbox");
  const modal = document.getElementById("rgpdModal");
  if (checkbox && checkbox.checked) {
    localStorage.setItem(RGPD_DISMISSED_KEY, "true");
  }
  if (modal) modal.classList.add("hidden");
}

function login() {
  const input = document.getElementById("passwordInput").value;
  const error = document.getElementById("loginError");

  if (input === data.settings.adminPassword) {
    currentMode = "admin";
  } else if (input === data.settings.studentPassword) {
    currentMode = "student";
  } else {
    error.classList.remove("hidden");
    return;
  }

  error.classList.add("hidden");
  document.getElementById("loginView").classList.add("hidden");
  document.getElementById("dashboardView").classList.remove("hidden");
  document.getElementById("modeLabel").textContent = currentMode === "admin" ? "Mode admin" : "Mode élève";
  document.getElementById("adminTabBtn").classList.toggle("hidden", currentMode !== "admin");
  if (currentMode !== "admin") switchTab("overview");
  renderAll();
}

function logout() {
  currentMode = null;
  document.getElementById("passwordInput").value = "";
  document.getElementById("dashboardView").classList.add("hidden");
  document.getElementById("loginView").classList.remove("hidden");
  switchTab("overview");
}

function switchTab(tabId) {
  if (tabId === "admin" && currentMode !== "admin") return;
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b.dataset.tab === tabId));
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.toggle("active", p.id === tabId));
}

function normalizeName(firstName, lastName) {
  return `${String(firstName || "").trim()} ${String(lastName || "").trim()}`
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function displayName(student) {
  return `${titleCase(student.firstName)} ${titleCase(student.lastName)}`.trim();
}

function makeStudentId(firstName, lastName) {
  return normalizeName(firstName, lastName)
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function findOrCreateStudent(firstName, lastName, level = "6eme/5eme") {
  const key = normalizeName(firstName, lastName);
  let student = data.students.find(s => normalizeName(s.firstName, s.lastName) === key);

  if (!student) {
    student = {
      id: makeStudentId(firstName, lastName) || crypto.randomUUID(),
      firstName: titleCase(firstName || "Élève"),
      lastName: titleCase(lastName || ""),
      level
    };
    data.students.push(student);
  }
  return student;
}

function titleCase(value) {
  return String(value || "")
    .trim()
    .toLocaleLowerCase("fr-FR")
    .replace(/(^|[\s\-'])\p{L}/gu, match => match.toLocaleUpperCase("fr-FR"));
}

function computeStandings(levelFilter = "all") {
  const map = new Map();

  data.students.forEach(student => {
    if (levelFilter !== "all" && student.level !== levelFilter) return;
    map.set(student.id, {
      student,
      points: 0,
      played: 0
    });
  });

  data.sessions.forEach(session => {
    session.results.forEach(result => {
      const student = data.students.find(s => s.id === result.studentId);
      if (!student) return;
      if (levelFilter !== "all" && student.level !== levelFilter) return;

      if (!map.has(student.id)) {
        map.set(student.id, { student, points: 0, played: 0 });
      }
      const entry = map.get(student.id);
      entry.points += Number(result.points || 0);
      entry.played += 1;
    });
  });

  return [...map.values()]
    .filter(e => e.played > 0 || levelFilter === "all")
    .sort((a, b) => b.points - a.points || b.played - a.played || displayName(a.student).localeCompare(displayName(b.student)));
}

function getPodiumEntries(entries) {
  return entries.filter(e => e.points > 0).slice(0, 3);
}

function renderAll() {
  renderOverview();
  renderNextQuiz();
  renderSessions();
  renderRanking();
  renderAdminSelectors();
  renderAdminSessionsManager();
  renderPasswordInputs();
  renderCheatStudentSelect();
}


function renderNextQuiz() {
  const next = data.nextQuiz || {};
  const theme = next.theme || "Prochain quiz à venir";
  const date = next.date || "Date à confirmer";
  const room = next.room || "Salle à confirmer";

  const themeEl = document.getElementById("nextQuizTheme");
  const dateEl = document.getElementById("nextQuizDate");
  const roomEl = document.getElementById("nextQuizRoom");

  if (themeEl) themeEl.textContent = theme;
  if (dateEl) dateEl.textContent = date;
  if (roomEl) roomEl.textContent = room;

  const themeInput = document.getElementById("nextQuizThemeInput");
  const dateInput = document.getElementById("nextQuizDateInput");
  const roomInput = document.getElementById("nextQuizRoomInput");

  if (themeInput) themeInput.value = theme;
  if (dateInput) dateInput.value = next.rawDate || "";
  if (roomInput) roomInput.value = room;
}

function saveNextQuiz() {
  const rawDate = document.getElementById("nextQuizDateInput").value;
  let formattedDate = "Date à confirmer";

  if (rawDate) {
    formattedDate = new Intl.DateTimeFormat("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(new Date(rawDate));
  }

  data.nextQuiz = {
    theme: document.getElementById("nextQuizThemeInput").value.trim() || "Prochain quiz à venir",
    date: formattedDate,
    rawDate: rawDate,
    room: document.getElementById("nextQuizRoomInput").value.trim() || "Salle à confirmer"
  };
  saveData();
  alert("Affichage du prochain quiz mis à jour.");
}

function renderOverview() {
  const standings = computeStandings();
  document.getElementById("studentCount").textContent = data.students.length;
  document.getElementById("sessionCount").textContent = data.sessions.length;
  document.getElementById("totalPoints").textContent = standings.reduce((sum, e) => sum + e.points, 0);

  renderPodium("overallPodium", getPodiumEntries(standings), "Aucun classement pour le moment.");

  const lastSession = [...data.sessions].sort((a, b) => new Date(b.date) - new Date(a.date))[0];
  document.getElementById("lastSessionBadge").textContent = lastSession ? formatDate(lastSession.date) : "Aucun";

  if (!lastSession) {
    renderPodium("lastSessionPodium", [], "Aucun quiz importé.");
  } else {
    const entries = lastSession.results
      .map(r => ({ student: data.students.find(s => s.id === r.studentId), points: Number(r.points || 0), played: 1 }))
      .filter(e => e.student)
      .sort((a, b) => b.points - a.points);
    renderPodium("lastSessionPodium", entries.slice(0, 3), "Aucun résultat.");
  }
}

function renderPodium(containerId, entries, emptyText) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";
  if (!entries.length) {
    container.appendChild(emptyState(emptyText));
    return;
  }

  const podiumOrder = [
    { sourceIndex: 1, rank: 2 },
    { sourceIndex: 0, rank: 1 },
    { sourceIndex: 2, rank: 3 }
  ];

  podiumOrder.forEach(item => {
    const entry = entries[item.sourceIndex];
    if (!entry) return;

    const name = displayName(entry.student);
    const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("").toLocaleUpperCase("fr-FR");

    const slot = document.createElement("div");
    slot.className = `stage-slot slot-${item.rank}`;
    slot.innerHTML = `
      <div class="stage-person">
        <div class="stage-avatar">${escapeHtml(initials)}</div>
        <strong>${escapeHtml(name)}</strong>
        <span>${entry.student.level.replace("eme", "e")} · ${entry.points} pts</span>
      </div>
      <div class="stage-step">
        <div class="stage-rank">${item.rank}</div>
      </div>
    `;
    container.appendChild(slot);
  });
}

function renderSessions() {
  const list = document.getElementById("sessionsList");
  list.innerHTML = "";

  const sessions = [...data.sessions].sort((a, b) => new Date(b.date) - new Date(a.date));
  if (!sessions.length) {
    list.appendChild(emptyState("Aucun quiz importé pour le moment."));
    return;
  }

  sessions.forEach(session => {
    const card = document.createElement("article");
    card.className = "glass-card session-card";

    const results = [...session.results]
      .map(r => ({ ...r, student: data.students.find(s => s.id === r.studentId) }))
      .filter(r => r.student)
      .sort((a, b) => Number(b.points) - Number(a.points));

    card.innerHTML = `
      <div class="card-header">
        <div>
          <h3>${escapeHtml(session.name)}</h3>
          <p class="small-note">${formatDate(session.date)} · ${results.length} participants</p>
        </div>
        <span class="pill">Podium</span>
      </div>
      <div class="session-results">
        ${results.slice(0, 10).map((r, index) => `
          <div class="result-row">
            <div class="rank-badge">${index + 1}</div>
            <div>
              <strong>${escapeHtml(displayName(r.student))}</strong>
              <div class="small-note">${r.student.level.replace("eme", "e")}</div>
            </div>
            <strong>${Number(r.points || 0)} pts</strong>
          </div>
        `).join("")}
      </div>
    `;
    list.appendChild(card);
  });
}

function renderRanking() {
  const body = document.getElementById("rankingBody");
  body.innerHTML = "";

  const standings = computeStandings(currentRankingFilter).filter(e => e.played > 0);
  if (!standings.length) {
    const row = document.createElement("tr");
    row.innerHTML = `<td colspan="6"><div class="empty-state">Aucun résultat pour ce classement.</div></td>`;
    body.appendChild(row);
    return;
  }

  standings.forEach((entry, index) => {
    const avg = entry.played ? (entry.points / entry.played).toFixed(1) : "0";
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>#${index + 1}</strong></td>
      <td>${escapeHtml(displayName(entry.student))}</td>
      <td>${entry.student.level.replace("eme", "e")}</td>
      <td>${entry.played}</td>
      <td><strong>${entry.points}</strong></td>
      <td>${avg}</td>
    `;
    body.appendChild(tr);
  });
}

function renderAdminSelectors() {
  const sessionSelect = document.getElementById("manualSessionSelect");
  const studentSelect = document.getElementById("manualStudentSelect");
  if (!sessionSelect || !studentSelect) return;

  sessionSelect.innerHTML = data.sessions.map(s => `<option value="${s.id}">${escapeHtml(s.name)} — ${formatDate(s.date)}</option>`).join("");
  studentSelect.innerHTML = data.students
    .sort((a, b) => displayName(a).localeCompare(displayName(b)))
    .map(s => `<option value="${s.id}">${escapeHtml(displayName(s))} — ${s.level.replace("eme", "e")}</option>`)
    .join("");
}

function renderPasswordInputs() {
  const adminInput = document.getElementById("adminPasswordInput");
  const studentInput = document.getElementById("studentPasswordInput");
  if (!adminInput || !studentInput) return;
  adminInput.value = data.settings.adminPassword;
  studentInput.value = data.settings.studentPassword;
}

function saveStudent() {
  const first = document.getElementById("studentFirstName").value.trim();
  const last = document.getElementById("studentLastName").value.trim();
  const level = document.getElementById("studentLevel").value;

  if (!first && !last) return alert("Veuillez renseigner au moins un prénom ou un nom.");

  const key = normalizeName(first, last);
  let student = data.students.find(s => normalizeName(s.firstName, s.lastName) === key);
  if (student) {
    student.level = level;
    student.firstName = titleCase(first);
    student.lastName = titleCase(last);
  } else {
    findOrCreateStudent(first, last, level);
  }

  document.getElementById("studentFirstName").value = "";
  document.getElementById("studentLastName").value = "";
  saveData();
}


async function importCsv() {
  const file = document.getElementById("csvFile").files[0];
  const name = document.getElementById("sessionName").value.trim() || `Quiz du ${formatDate(document.getElementById("sessionDate").value)}`;
  const date = document.getElementById("sessionDate").value || new Date().toISOString().slice(0, 10);
  const status = document.getElementById("importStatus");

  if (!file) return alert("Veuillez choisir un fichier CSV.");

  const text = await readTextFileSmart(file);
  const rows = parseCsv(text);

  if (rows.length < 2) {
    status.textContent = "CSV vide ou illisible.";
    return;
  }

  // Recherche de la ligne d'en-tête Plickers
  const headerIndex = rows.findIndex(row => {
    const normalized = row.map(cell => normalizeHeader(cell));
    return normalized.includes("first name") && normalized.includes("score");
  });

  if (headerIndex === -1) {
    status.textContent = "Impossible de trouver l'en-tête du fichier Plickers.";
    return;
  }

  const headers = rows[headerIndex].map(h => h.trim());
  const firstNameCol = headers.findIndex(h => normalizeHeader(h) === "first name");
  const scoreCol = headers.findIndex(h => normalizeHeader(h) === "score");

  const records = rows.slice(headerIndex + 1)
    .filter(row => row.some(cell => String(cell).trim() !== ""))
    .filter(row => {
      const first = String(row[firstNameCol] || "").trim();
      const score = String(row[scoreCol] || "").trim();
      return first !== "" && /\d/.test(score);
    })
    .map(row => objectFromRow(headers, row));

  const results = [];

  records.forEach(record => {
    const parsed = parsePlickersLikeRecord(record);
    if (!parsed) return;

    const student = findOrCreateStudent(parsed.firstName, parsed.lastName, parsed.level || "6eme/5eme");
    results.push({
      studentId: student.id,
      points: parsed.points,
      raw: record
    });
  });

  if (!results.length) {
    status.textContent = "Aucun résultat reconnu. Vérifiez les noms de colonnes du CSV.";
    return;
  }

  data.sessions.push({
    id: crypto.randomUUID(),
    name,
    date,
    importedAt: new Date().toISOString(),
    results
  });

  document.getElementById("sessionName").value = "";
  document.getElementById("csvFile").value = "";
  status.textContent = `${results.length} résultats importés.`;
  saveData();
}

function parsePlickersLikeRecord(record) {
  const keys = Object.keys(record);
  const get = (...patterns) => {
    const key = keys.find(k => patterns.some(p => normalizeHeader(k).includes(p)));
    return key ? String(record[key] || "").trim() : "";
  };

  let firstName = get("prenom", "firstname", "first name", "first");
  let lastName = get("nom", "lastname", "last name", "last");
  let fullName = get("name", "student", "eleve", "élève");

  if ((!firstName && !lastName) && fullName) {
    const parts = fullName.trim().split(/\s+/);
    firstName = parts.shift() || "";
    lastName = parts.join(" ");
  }

  const levelRaw = get("niveau", "level", "classe", "class", "tag");
  const level = normalizeLevel(levelRaw);

  let pointsRaw = get("score", "points", "point", "correct", "total");
  let percentRaw = get("percent", "pourcentage", "%");

  let points = numberFrom(pointsRaw);
  if (Number.isNaN(points) && percentRaw) points = numberFrom(percentRaw);
  if (Number.isNaN(points)) return null;
  if (!firstName && !lastName) return null;

  return { firstName, lastName, level, points };
}

function normalizeHeader(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[_-]/g, " ")
    .trim();
}

function normalizeLevel(value) {
  const v = normalizeHeader(value);
  if (v.includes("4") || v.includes("3")) return "4eme/3eme";
  if (v.includes("6") || v.includes("5")) return "6eme/5eme";
  return "6eme/5eme";
}

function numberFrom(value) {
  if (value === undefined || value === null) return NaN;
  const cleaned = String(value)
    .replace("%", "")
    .replace(",", ".")
    .match(/-?\d+(\.\d+)?/);
  return cleaned ? Number(cleaned[0]) : NaN;
}


async function readTextFileSmart(file) {
  const buffer = await file.arrayBuffer();
  let text = new TextDecoder("utf-8", { fatal: false }).decode(buffer);

  // Si le fichier est encodé en Windows-1252/ANSI, l'UTF-8 produit souvent des caractères �.
  if (text.includes("�")) {
    text = new TextDecoder("windows-1252").decode(buffer);
  }

  return text.replace(/^\uFEFF/, "");
}

function parseCsv(text) {
  const rows = [];
  let current = [];
  let value = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"' && inQuotes && next === '"') {
      value += '"';
      i++;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if ((char === "," || char === ";") && !inQuotes) {
      current.push(value);
      value = "";
    } else if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") i++;
      current.push(value);
      if (current.some(cell => cell.trim() !== "")) rows.push(current);
      current = [];
      value = "";
    } else {
      value += char;
    }
  }

  current.push(value);
  if (current.some(cell => cell.trim() !== "")) rows.push(current);
  return rows;
}

function objectFromRow(headers, row) {
  const obj = {};
  headers.forEach((h, i) => obj[h || `col_${i}`] = row[i] || "");
  return obj;
}

function saveManualScore() {
  const sessionId = document.getElementById("manualSessionSelect").value;
  const studentId = document.getElementById("manualStudentSelect").value;
  const points = Number(document.getElementById("manualPoints").value);

  if (!sessionId || !studentId || Number.isNaN(points)) {
    return alert("Veuillez choisir un quiz, un élève et un score.");
  }

  const session = data.sessions.find(s => s.id === sessionId);
  if (!session) return;

  let result = session.results.find(r => r.studentId === studentId);
  if (!result) {
    result = { studentId, points: 0, raw: { manual: true } };
    session.results.push(result);
  }
  result.points = points;
  document.getElementById("manualPoints").value = "";
  saveData();
}

function savePasswords() {
  const adminPassword = document.getElementById("adminPasswordInput").value.trim();
  const studentPassword = document.getElementById("studentPasswordInput").value.trim();

  if (!adminPassword || !studentPassword) return alert("Les deux mots de passe doivent être renseignés.");
  if (adminPassword === studentPassword) return alert("Les deux mots de passe doivent être différents.");

  data.settings.adminPassword = adminPassword;
  data.settings.studentPassword = studentPassword;
  saveData();
  alert("Mots de passe enregistrés.");
}

function exportData() {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `quizclub-donnees-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

async function importJson(event) {
  const file = event.target.files[0];
  if (!file) return;
  try {
    data = JSON.parse(await file.text());
    saveData();
    alert("Données importées.");
  } catch {
    alert("Fichier JSON invalide.");
  }
}

function resetData() {
  if (!confirm("Tout supprimer ? Cette action efface les élèves, quiz et scores stockés dans ce navigateur.")) return;
  data = structuredClone(defaultData);
  saveData();
}

function emptyState(text) {
  const node = document.getElementById("emptyStateTemplate").content.cloneNode(true);
  node.querySelector("p").textContent = text;
  return node;
}

function formatDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "long", year: "numeric" }).format(new Date(value));
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[char]));
}


function renderAdminSessionsManager() {
  const container = document.getElementById("adminSessionsManager");
  if (!container) return;

  container.innerHTML = "";

  const sessions = [...data.sessions].sort((a, b) => new Date(b.date) - new Date(a.date));

  if (!sessions.length) {
    container.innerHTML = '<div class="empty-state"><p>Aucun quiz importé.</p></div>';
    return;
  }

  sessions.forEach(session => {
    const item = document.createElement("div");
    item.className = "admin-session-item";
    item.innerHTML = `
      <div>
        <strong>${escapeHtml(session.name)}</strong>
        <div class="meta">${new Intl.DateTimeFormat("fr-FR").format(new Date(session.date))} · ${session.results.length} participants</div>
      </div>
      <button class="danger-btn">Supprimer</button>
    `;
    item.querySelector("button").addEventListener("click", () => {
      if (!confirm(`Supprimer définitivement le quiz "${session.name}" ?`)) return;
      data.sessions = data.sessions.filter(s => s.id !== session.id);
      saveData();
    });
    container.appendChild(item);
  });
}
