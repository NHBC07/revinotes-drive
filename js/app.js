const UK_FLAG_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 30" width="28" height="16" style="border-radius:3px;vertical-align:middle;box-shadow:0 0 0 1px rgba(0,0,0,0.12);" aria-label="Drapeau du Royaume-Uni"><clipPath id="s"><path d="M0,0 v30 h60 v-30 z"/></clipPath><clipPath id="t"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath><g clip-path="url(#s)"><path d="M0,0 v30 h60 v-30 z" fill="#012169"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 L60,30 M60,0 L0,30" clip-path="url(#t)" stroke="#C8102E" stroke-width="4"/><path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10"/><path d="M30,0 v30 M0,15 h60" stroke="#C8102E" stroke-width="6"/></g></svg>`;

function renderIcon(icon, name) {
  if (icon === "🇬🇧" || icon === "UK_FLAG" || (name && name.toLowerCase().includes("anglais"))) {
    return UK_FLAG_SVG;
  }
  return icon || "📘";
}

const THEME_KEY = "revinotes_theme";

const QUOTES = [
  { text: "Le génie est fait d'un pour cent d'inspiration et de quatre-vingt-dix-neuf pour cent de transpiration.", author: "Thomas Edison" },
  { text: "Derrière chaque œuvre achevée se cache un atelier invisible où l'idée prend forme à l'abri des regards.", author: "Atelier de création" },
  { text: "La création n'est pas un éclair tombé du ciel : c'est une alchimie lente entre le doute, l'essai et la patience.", author: "Atelier de création" },
  { text: "Les plus grands secrets de fabrication ne s'écrivent pas d'un coup : ils se forgent page après page, rature après rature.", author: "Atelier de création" },
  { text: "Comprendre comment une chose est bâtie, c'est déjà détenir une part de son mystère.", author: "Atelier de création" },
  { text: "Le brouillon est le véritable sanctuaire de la création : c'est là que l'imparfait ose devenir possible.", author: "Atelier de création" },
  { text: "Créer, c'est assembler des fragments épars jusqu'à ce qu'ils trouvent une logique que personne ne voyait encore.", author: "Atelier de création" },
  { text: "Chaque fiche relue, chaque schéma tracé est une clé qui ouvre un peu plus la porte de la maîtrise.", author: "Atelier de création" },
  { text: "La clarté d'une idée naît souvent du chaos organisé de ses premiers essais.", author: "Atelier de création" },
  { text: "Ce que l'on bâtit avec méthode et constance finit toujours par résister à l'épreuve du temps.", author: "Atelier de création" },
  { text: "La véritable invention commence là où l'on refuse de s'arrêter à la première intuition.", author: "Atelier de création" },
  { text: "Chaque détail soigné dans l'ombre prépare la solidité de l'ensemble au grand jour.", author: "Atelier de création" }
];

const FALLBACK_SUBJECTS = [
  { id: "demo-fr-philo", name: "Français-Philosophie", icon: "🖋️", color: "#7c3aed", folderUrl: "", pdfs: [] },
  { id: "demo-maths", name: "Mathématiques", icon: "📐", color: "#3b5bdb", folderUrl: "", pdfs: [] },
  { id: "demo-physique", name: "Physique-Chimie", icon: "⚛️", color: "#0ea5e9", folderUrl: "", pdfs: [] },
  { id: "demo-info", name: "Informatique", icon: "💻", color: "#10b981", folderUrl: "", pdfs: [] },
  { id: "demo-si", name: "Sciences de l'Ingénieur", icon: "⚙️", color: "#d97706", folderUrl: "", pdfs: [] },
  { id: "demo-anglais", name: "Anglais", icon: "🇬🇧", color: "#e11d48", folderUrl: "", pdfs: [] }
];

function isConfigured() {
  return typeof APPS_SCRIPT_URL === "string" && APPS_SCRIPT_URL.trim().startsWith("https://script.google.com/");
}

function getPdfPreviewUrl(pdf) {
  if (pdf.previewUrl) return pdf.previewUrl;
  if (pdf.id) return `https://drive.google.com/file/d/${pdf.id}/preview`;
  const match = String(pdf.url || "").match(/\/d\/([a-zA-Z0-9_-]+)/);
  return match ? `https://drive.google.com/file/d/${match[1]}/preview` : "";
}

function getPdfDownloadUrl(pdf) {
  if (pdf.downloadUrl) return pdf.downloadUrl;
  if (pdf.id) return `https://drive.google.com/uc?export=download&id=${pdf.id}`;
  const match = String(pdf.url || "").match(/\/d\/([a-zA-Z0-9_-]+)/);
  return match ? `https://drive.google.com/uc?export=download&id=${match[1]}` : (pdf.url || "#");
}

function openPdfModal(pdf) {
  const titleEl = document.getElementById("viewTitle");
  const att = document.getElementById("viewAttachment");
  const modal = document.getElementById("viewModal");
  if (!titleEl || !att || !modal) return;

  titleEl.textContent = pdf.title || pdf.name || "Document PDF";
  const previewUrl = getPdfPreviewUrl(pdf);
  const downloadUrl = getPdfDownloadUrl(pdf);

  if (previewUrl) {
    att.innerHTML = `
      <iframe src="${previewUrl}" title="${titleEl.textContent}" allow="autoplay"></iframe>
      <p class="muted" style="margin-top:8px;font-size:0.82rem;">
        Si l'aperçu reste blanc, vérifiez que le PDF ou le dossier Google Drive est partagé en « Tous les utilisateurs disposant du lien » (Lecteur), ou ouvrez-le directement sur Drive.
      </p>
      <div style="margin-top:10px;display:flex;gap:10px;flex-wrap:wrap;">
        <a href="${pdf.url || previewUrl}" target="_blank" rel="noopener" class="btn btn-outline">↗ Ouvrir dans Google Drive</a>
        <a href="${downloadUrl}" target="_blank" rel="noopener" class="btn btn-primary">⬇️ Télécharger le PDF</a>
      </div>
    `;
  } else {
    att.innerHTML = `<p class="muted">Aperçu disponible une fois connecté à Google Drive.</p>`;
  }
  modal.classList.remove("hidden");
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
      const modal = document.getElementById(btn.dataset.close);
      if (btn.dataset.close === "viewModal") {
        const att = document.getElementById("viewAttachment");
        if (att) att.innerHTML = "";
      }
      modal.classList.add("hidden");
    });
  });
  document.querySelectorAll(".modal-backdrop").forEach(bg => {
    bg.addEventListener("click", () => {
      if (bg.parentElement.id === "viewModal") {
        const att = document.getElementById("viewAttachment");
        if (att) att.innerHTML = "";
      }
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
          <div class="subject-icon">${renderIcon(sub.icon, sub.name)}</div>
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
    searchGrid.innerHTML = "";

    if (!results.length) {
      searchGrid.innerHTML = `<p class="muted">Aucun PDF trouvé pour « ${q} ».</p>`;
      return;
    }

    results.forEach(({ sub, pdf }) => {
      const card = document.createElement("div");
      card.className = "note-card";
      card.innerHTML = `
        <span class="tag">${renderIcon(sub.icon, sub.name)} ${sub.name}</span>
        <h3>${pdf.title}</h3>
        <p class="muted" style="margin-bottom:12px;">${pdf.name}</p>
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" data-read>📖 Lire sur le site</button>
          <a href="${pdf.url}" target="_blank" rel="noopener" class="btn-link">Ouvrir sur Drive ↗</a>
        </div>
      `;
      card.querySelector("[data-read]").addEventListener("click", () => openPdfModal(pdf));
      searchGrid.appendChild(card);
    });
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
  document.getElementById("subjectIconDisplay").innerHTML = renderIcon(subject.icon, subject.name);
  document.getElementById("subjectTitleDisplay").textContent = subject.name;
  document.getElementById("driveFolderLinkWrap").innerHTML = subject.folderUrl
    ? `<a href="${subject.folderUrl}" target="_blank" rel="noopener" class="btn-link">📁 Voir le dossier sur Google Drive</a>`
    : "Dossier local de démonstration";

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
      btn.addEventListener("click", () => openPdfModal(pdf));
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
```[cite: 19, 20]
