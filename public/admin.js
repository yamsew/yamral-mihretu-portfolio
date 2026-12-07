
const $ = s => document.querySelector(s);

async function api(url, options = {}) {
  const r = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  const d = await r.json();

  if (!r.ok) {
    throw new Error(d.error || "Request failed");
  }

  return d;
}

function safe(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

// Load projects and contact messages
async function refresh() {
  const [projects, messages] = await Promise.all([
    api("/api/projects"),
    api("/api/admin/messages")
  ]);

  $("#adminProjects").innerHTML =
    "<h3>Current projects</h3>" +
    projects.map(p => `
      <div class="panel" style="margin:10px 0">
        <b>${safe(p.title)}</b>
        <p>${safe(p.description)}</p>
        <button class="btn secondary" data-del-project="${safe(p.id)}">
          Delete
        </button>
      </div>
    `).join("");

  $("#messages").innerHTML = messages.length
    ? messages.map(m => `
      <article class="panel" style="margin:12px 0">
        <b>${safe(m.name)}</b> · ${safe(m.email)}

        <p>${safe(m.message)}</p>

        <small>${safe(m.created_at)}</small>

        <br><br>

        <form data-reply-form="${safe(m.id)}" style="margin:12px 0">
          <label for="reply-${safe(m.id)}">Write your reply</label>
          <textarea id="reply-${safe(m.id)}" name="reply" maxlength="5000" required placeholder="Write your email reply here..."></textarea>
          <button class="btn primary" type="submit">Send Reply</button>
          <p class="status" data-reply-status="${safe(m.id)}" aria-live="polite"></p>
        </form>

        <button
          class="btn secondary"
          data-del-message="${safe(m.id)}">
          Delete message
        </button>
      </article>
    `).join("")
    : "<p>No messages yet.</p>";
}

// Login check
async function check() {
  try {
    const s = await api("/api/admin/me");

    if (s.authenticated) {
      $("#loginBox").hidden = true;
      $("#dashboard").hidden = false;
      await refresh();
    }
  } catch (err) {
    console.error("Login check:", err);
  }
}

// Login form
$("#loginForm").addEventListener("submit", async e => {
  e.preventDefault();

  const f = Object.fromEntries(new FormData(e.currentTarget));

  try {
    await api("/api/admin/login", {
      method: "POST",
      body: JSON.stringify(f)
    });

    $("#loginStatus").textContent = "Signed in.";
    await check();

  } catch (err) {
    $("#loginStatus").textContent = err.message;
  }
});

// Add project
$("#projectForm").addEventListener("submit", async e => {
  e.preventDefault();

  try {
    await api("/api/admin/projects", {
      method: "POST",
      body: JSON.stringify(
        Object.fromEntries(new FormData(e.currentTarget))
      )
    });

    $("#projectForm").reset();
    $("#projectStatus").textContent = "Project added.";

    await refresh();

  } catch (err) {
    $("#projectStatus").textContent = err.message;
  }
});

// Dashboard buttons
$("#dashboard").addEventListener("click", async e => {
  const p = e.target.dataset.delProject;
  const m = e.target.dataset.delMessage;
  // Delete project or message
  try {
    if (p) {
      await api("/api/admin/projects/" + encodeURIComponent(p), {
        method: "DELETE"
      });
    }

    if (m) {
      await api("/api/admin/messages/" + encodeURIComponent(m), {
        method: "DELETE"
      });
    }

    if (p || m) {
      await refresh();
    }

  } catch (err) {
    alert(err.message);
  }
});


 // Send a reply directly from the admin panel
$("#dashboard").addEventListener("submit", async e => {
  const form = e.target.closest("form[data-reply-form]");
  if (!form) return;

  e.preventDefault();
  const id = form.dataset.replyForm;
  const status = form.querySelector("[data-reply-status]");
  const button = form.querySelector('button[type="submit"]');
  const reply = new FormData(form).get("reply");

  button.disabled = true;
  status.textContent = "Sending...";

  try {
    const result = await api("/api/admin/messages/" + encodeURIComponent(id) + "/reply", {
      method: "POST",
      body: JSON.stringify({ reply })
    });
    status.textContent = result.message || "Reply sent.";
    form.reset();
  } catch (err) {
    status.textContent = err.message;
  } finally {
    button.disabled = false;
  }
});

// Logout
$("#logout").addEventListener("click", async () => {
  await api("/api/admin/logout", {
    method: "POST"
  });

  location.reload();
});

// Start
check();
