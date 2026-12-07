const $ = (selector) => document.querySelector(selector);

let language = localStorage.getItem("portfolio-language") === "am" ? "am" : "en";
const yearElement = $("#year");
if (yearElement) yearElement.textContent = new Date().getFullYear();

// Apply the saved language on first load.
function applyLanguage(nextLanguage) {
  language = nextLanguage;
  document.documentElement.lang = language;
  document.querySelectorAll("[data-en][data-am]").forEach((element) => {
    element.innerHTML = element.dataset[language];
  });
  const languageButton = $("#lang");
  if (languageButton) languageButton.textContent = language === "en" ? "አማ" : "EN";
  localStorage.setItem("portfolio-language", language);
}

applyLanguage(language);

// Language switch
const langButton = $("#lang");
if (langButton) {
  langButton.addEventListener("click", () => {
    applyLanguage(language === "en" ? "am" : "en");
  });
}

// Dark / light theme with preference persistence
const themeButton = $("#theme");
const savedTheme = localStorage.getItem("portfolio-theme");
if (savedTheme === "light" || savedTheme === "dark") {
  document.body.dataset.theme = savedTheme;
}
function updateThemeButton() {
  if (!themeButton) return;
  const isLight = document.body.dataset.theme === "light";
  themeButton.textContent = isLight ? "☾" : "☼";
  themeButton.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
}
updateThemeButton();

if (themeButton) {
  themeButton.addEventListener("click", () => {
    const nextTheme = document.body.dataset.theme === "light" ? "dark" : "light";
    document.body.dataset.theme = nextTheme;
    localStorage.setItem("portfolio-theme", nextTheme);
    updateThemeButton();
  });
}

// Mobile navigation
const menuButton = $("#menu");
const nav = $("#nav");
if (menuButton && nav) {
  menuButton.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
    menuButton.textContent = isOpen ? "×" : "☰";
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("open");
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "Open navigation");
      menuButton.textContent = "☰";
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      nav.classList.remove("open");
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "Open navigation");
      menuButton.textContent = "☰";
      menuButton.focus();
    }
  });
}

// Escape content returned by the projects API before inserting it into HTML.
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

// Load projects from the existing backend endpoint.
async function loadProjects() {
  const projectBox = $("#projectList");
  if (!projectBox) return;

  projectBox.innerHTML = `
    <article class="panel"><p>${language === "am" ? "ፕሮጀክቶች በመጫን ላይ..." : "Loading projects..."}</p></article>
  `;

  try {
    const response = await fetch("/api/projects");
    if (!response.ok) throw new Error("Could not load projects.");

    const projects = await response.json();
    if (!Array.isArray(projects) || projects.length === 0) {
      projectBox.innerHTML = `
        <article class="panel">
          <h3>${language === "am" ? "ፕሮጀክቶች በቅርቡ" : "Projects coming soon"}</h3>
          <p>${language === "am" ? "አዲስ ፕሮጀክቶች ሲጨመሩ እዚህ ይታያሉ።" : "New projects will appear here when they are added."}</p>
        </article>
      `;
      return;
    }

    projectBox.innerHTML = projects.map((project) => `
      <article class="panel">
        <div class="interest-icon" aria-hidden="true">✦</div>
        <h3>${escapeHtml(project.title)}</h3>
        <p>${escapeHtml(project.description)}</p>
        <span class="muted">${escapeHtml(project.category)}</span>
      </article>
    `).join("");
  } catch (error) {
    projectBox.innerHTML = `
      <article class="panel">
        <p>${language === "am" ? "ፕሮጀክቶችን አሁን ማሳየት አልተቻለም። እባክዎ ቆይተው ይሞክሩ።" : "Projects could not be loaded right now. Please try again later."}</p>
      </article>
    `;
    console.error("Projects error:", error);
  }
}

// Contact form
const contactForm = $("#contactForm");
if (contactForm) {
  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    const status = $("#formStatus");
    const submitButton = form.querySelector('button[type="submit"]');

    if (submitButton) submitButton.disabled = true;
    if (status) status.textContent = language === "am" ? "መልዕክት በመላክ ላይ..." : "Sending your message...";

    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(formData))
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not send message.");

      if (status) {
        status.textContent = language === "am"
          ? "መልዕክትዎ በተሳካ ሁኔታ ተልኳል። እናመሰግናለን!"
          : "Your message was sent successfully. Thank you!";
      }
      form.reset();
    } catch (error) {
      if (status) {
        status.textContent = language === "am"
          ? "መልዕክቱን መላክ አልተቻለም። እባክዎ እንደገና ይሞክሩ።"
          : "We couldn't send your message. Please try again.";
      }
      console.error("Contact form error:", error);
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });
}

loadProjects();
