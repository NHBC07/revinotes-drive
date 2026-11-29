const THEME_KEY = "revinotes_theme";

const QUOTES = [
  { text: "Le génie est fait d'un pour cent d'inspiration et de quatre-vingt-dix-neuf pour cent de transpiration.", author: "Thomas Edison" },
  { text: "Il n'y a pas de réussite facile ni d'échecs définitifs.", author: "Marcel Proust" },
  { text: "La rigueur vient toujours à bout de l'obstacle.", author: "Léonard de Vinci" },
  { text: "Ce n'est pas parce que les choses sont difficiles que nous n'osons pas, c'est parce que nous n'osons pas qu'elles sont difficiles.", author: "Sénèque" },
  { text: "Le travail éloigne de nous trois grands maux : l'ennui, le vice et le besoin.", author: "Voltaire" },
  { text: "La persévérance est la noblesse de l'obstination.", author: "Adrien Decourcelle" }
];

const FALLBACK_SUBJECTS = [
  { id: "demo-maths", name: "Mathématiques", icon: "📐", color: "#3b5bdb", folderUrl: "", pdfs: [] },
  { id: "demo-physique", name: "Physique-Chimie", icon: "⚛️", color: "#0ea5e9", folderUrl: "", pdfs: [] },
  { id: "demo-si", name: "Sciences de l'Ingénieur", icon: "⚙️", color: "#d97706", folderUrl: "", pdfs: [] },
  { id: "demo-fr-philo", name: "Français-Philosophie", icon: "🖋️", color: "#7c3aed", folderUrl: "", pdfs: [] },
  { id: "demo-anglais", name: "Anglais", icon: "🇬🇧", color: "#e11d48", folderUrl: "", pdfs: [] }
];

function isConfigured() {
  return typeof APPS_SCRIPT_URL === "string" && APPS_SCRIPT_URL.trim().startsWith("https://script.google.com/");
}

async function apiGetSubjects() {
  if (!isConfigured()) return FALLBACK_SUBJECTS;
  const res = await fetch(`${APPS_SCRIPT_URL}?action=listSubjects`, { cache: "no-store" });
  const data = await res.json();
  return Array.isArray(data.subjects) ? data.subjects : [];
}

async function apiPost(payload) {
  const res = await fetch(APPS_SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload)
  });
  return res.json();
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "dark") document.body.classList.add("dark");
  const btn = document.getElementById("themeToggle");
  if (btn) {
    btn.textContent = document.body.classList.contains("dark") ? "☀️" : "🌙";
    btn.addEventListener("click", () => {
      document.body.classList.toggle("dark");
      const isDark = document.body.classList.contains("dark");
      localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
      btn.textContent = isDark ? "☀️" : "🌙";
    });
  }
}

function setupModalClosers() {
  document.querySelectorAll("[data-close]").forEach(btn => {
    btn.addEventListener("click", () => {
      document.getElementById(btn.dataset.close).classList.add("hidden");
    });
  });
  document.querySelectorAll(".modal-backdrop").forEach(bg => {
    bg.addEventListener("click", () => {
      bg.parentElement.classList.add("hidden");
    });
  });
}

function initIndexPage() {
  const banner = document.getElementById("configBanner");
  if (!isConfigured() && banner) banner.classList.remove("hidden");

  let quoteIndex = 0;
  document.getElementById("nextQuoteBtn")?.addEventListener("click", () => {
    quoteIndex = (quoteIndex + 1) % QUOTES.length;
    document.getElementById("quoteText").textContent = `« ${QUOTES[quoteIndex].text} »`;
    document.getElementById("quoteAuthor").textContent = `— ${QUOTES[quoteIndex].author}`;
  });

  let cachedSubjects = [];

  async function renderSubjects() {
    cachedSubjects = await apiGetSubjects();
    const grid = document.getElementById("subjectsGrid");
    grid.innerHTML = "";

    cachedSubjects.forEach(sub => {
      const pdfCount = (sub.pdfs || []).length;
      const card = document.createElement("a");
      card.href = `matiere.html?id=${encodeURIComponent(sub.id)}`;
      card.className = "subject-card";
      card.style.setProperty("--card-accent", sub.color || "#3b5bdb");
      card.innerHTML = `
        <div class="subject-card-top">
          <div class="subject-icon">${sub.icon || "📘"}</div>
          <button class="delete-subject-btn" title="Supprimer cette matière et son dossier Drive" data-del="${sub.id}">🗑️</button>
        </div>
        <div>
          <h3>${sub.name}</h3>
          <div class="subject-meta">
            <span>${pdfCount} PDF</span>
            <span>Ouvrir →</span>
          </div>
        </div>
      `;

      card.querySelector("[data-del]").addEventListener("click", async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!isConfigured()) {
          alert("Configurez d'abord APPS_SCRIPT_URL dans js/config.js.");
          return;
        }
        if (confirm(`Supprimer la matière « ${sub.name} » et déplacer son dossier vers la corbeille Google Drive ?`)) {
          await apiPost({ action: "deleteSubject", folderId: sub.id });
          renderSubjects();
        }
      });

      grid.appendChild(card);
    });
  }

  renderSubjects();

  const subjectModal = document.getElementById("subjectModal");
  document.getElementById("addSubjectBtn").addEventListener("click", () => subjectModal.classList.remove("hidden"));

  document.getElementById("subjectForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isConfigured()) {
      alert("Configurez d'abord APPS_SCRIPT_URL dans js/config.js.");
      return;
    }
    const name = document.getElementById("subjectName").value.trim();
    const icon = document.getElementById("subjectIcon").value.trim() || "📘";
    const color = document.getElementById("subjectColor").value;
    if (!name) return;

    await apiPost({ action: "createSubject", name, icon, color });
    document.getElementById("subjectForm").reset();
    subjectModal.classList.add("hidden");
    renderSubjects();
  });

  const globalSearch = document.getElementById("globalSearch");
  const searchSection = document.getElementById("searchResultsSection");
  const searchGrid = document.getElementById("searchResultsGrid");

  globalSearch.addEventListener("input", () => {
    const q = globalSearch.value.trim().toLowerCase();
    if (!q) {
      searchSection.classList.add("hidden");
      return;
    }
    const results = [];
    cachedSubjects.forEach(sub => {
      (sub.pdfs || []).forEach(pdf => {
        if (pdf.title.toLowerCase().includes(q) || pdf.name.toLowerCase().includes(q) || sub.name.toLowerCase().includes(q)) {
          results.push({ sub, pdf });
        }
      });
    });

    searchSection.classList.remove("hidden");
    searchGrid.innerHTML = results.length
      ? results.map(({ sub, pdf }) => `
          <div class="note-card">
            <span class="tag">${sub.icon || "📘"} ${sub.name}</span>
            <h3>${pdf.title}</h3>
            <p class="muted" style="margin-bottom:10px;">${pdf.name}</p>
            <a href="${pdf.url}" target="_blank" rel="noopener" class="btn-link">Ouvrir sur Drive →</a>
          </div>
        `).join("")
      : `<p class="muted">Aucun PDF trouvé pour « ${q} ».</p>`;
  });

  document.getElementById("clearSearchBtn").addEventListener("click", () => {
    globalSearch.value = "";
    searchSection.classList.add("hidden");
  });
}

async function initSubjectPage() {
  const params = new URLSearchParams(window.location.search);
  const subjectId = params.get("id");
  const subjects = await apiGetSubjects();
  const subject = subjects.find(s => s.id === subjectId);

  if (!subject) {
    window.location.href = "index.html";
    return;
  }

  document.title = `${subject.name} — Révi'Notes Drive`;
  document.getElementById("subjectIconDisplay").textContent = subject.icon || "📘";
  document.getElementById("subjectTitleDisplay").textContent = subject.name;
  document.getElementById("driveFolderLinkWrap").innerHTML = subject.folderUrl
    ? `<a href="${subject.folderUrl}" target="_blank" rel="noopener" class="btn-link">📁 Voir le dossier sur Google Drive</a>`
    : "Dossier local de démonstration";

  function openPdf(pdf) {
    document.getElementById("viewTitle").textContent = pdf.title;
    const att = document.getElementById("viewAttachment");
    if (pdf.previewUrl) {
      att.innerHTML = `
        <iframe src="${pdf.previewUrl}" title="${pdf.title}"></iframe>
        <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;">
          <a href="${pdf.url}" target="_blank" rel="noopener" class="btn btn-outline">↗ Ouvrir dans Google Drive</a>
          <a href="${pdf.downloadUrl}" class="btn btn-primary">⬇️ Télécharger le PDF</a>
        </div>
      `;
    } else {
      att.innerHTML = `<p class="muted">Aperçu disponible une fois connecté à Google Drive.</p>`;
    }
    document.getElementById("viewModal").classList.remove("hidden");
  }

  async function refreshSubject() {
    const freshSubjects = await apiGetSubjects();
    const fresh = freshSubjects.find(s => s.id === subjectId) || subject;
    const allPdfs = fresh.pdfs || [];
    document.getElementById("subjectCountDisplay").textContent = `${allPdfs.length} PDF dans ce dossier`;

    const q = document.getElementById("subjectSearch").value.trim().toLowerCase();
    const filtered = allPdfs.filter(p => !q || p.title.toLowerCase().includes(q) || p.name.toLowerCase().includes(q));

    const grid = document.getElementById("pdfButtonsGrid");
    const empty = document.getElementById("emptyPdfs");
    grid.innerHTML = "";

    if (!filtered.length) {
      empty.classList.remove("hidden");
      return;
    }
    empty.classList.add("hidden");

    filtered.forEach(pdf => {
      const wrap = document.createElement("div");
      wrap.style.display = "inline-flex";
      wrap.style.alignItems = "center";
      wrap.style.gap = "4px";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pdf-title-btn";
      btn.innerHTML = `<span>📄</span><span>${pdf.title}</span>`;
      btn.addEventListener("click", () => openPdf(pdf));
      wrap.appendChild(btn);

      if (isConfigured()) {
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "pdf-remove-btn";
        delBtn.title = "Supprimer ce PDF de Google Drive";
        delBtn.textContent = "✕";
        delBtn.addEventListener("click", async () => {
          if (confirm(`Supprimer le PDF « ${pdf.title} » de Google Drive ?`)) {
            await apiPost({ action: "deletePdf", fileId: pdf.id });
            refreshSubject();
          }
        });
        wrap.appendChild(delBtn);
      }

      grid.appendChild(wrap);
    });
  }

  document.getElementById("quickPdfInput").addEventListener("change", async (e) => {
    if (!isConfigured()) {
      alert("Configurez d'abord APPS_SCRIPT_URL dans js/config.js.");
      e.target.value = "";
      return;
    }
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      const base64Data = await fileToBase64(file);
      await apiPost({
        action: "uploadPdf",
        folderId: subject.id,
        filename: file.name,
        base64Data: base64Data
      });
    }
    e.target.value = "";
    refreshSubject();
  });

  document.getElementById("subjectSearch").addEventListener("input", refreshSubject);
  refreshSubject();
}

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  setupModalClosers();
  if (document.getElementById("subjectsGrid")) {
    initIndexPage();
  } else if (document.getElementById("pdfButtonsGrid")) {
    initSubjectPage();
  }
});
