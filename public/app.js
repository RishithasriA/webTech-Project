const API = "/api";
let token = localStorage.getItem("campusToken") || "";
let currentUser = null;

const authMessage = document.getElementById("authMessage");
const itemMessage = document.getElementById("itemMessage");
const logoutBtn = document.getElementById("logoutBtn");

function headers(json = true) {
  const h = {};
  if (json) h["Content-Type"] = "application/json";
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}
function setLoggedIn(value) {
  logoutBtn.classList.toggle("hidden", !value);
  document.getElementById("account").querySelector(".muted").textContent =
    value ? "You are logged in. You can now report items and submit claims." :
    "Register or log in to report an item and submit a claim.";
}
function showMessage(el, message) { el.textContent = message; }

async function api(path, options = {}) {
  const response = await fetch(`${API}${path}`, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}

document.getElementById("registerForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const body = Object.fromEntries(new FormData(form));
  try {
    const data = await api("/auth/register", { method: "POST", headers: headers(), body: JSON.stringify(body) });
    token = data.token; localStorage.setItem("campusToken", token); setLoggedIn(true);
    currentUser = data.user;
    loadDashboard();
    showMessage(authMessage, data.message); form.reset();
  } catch (err) { showMessage(authMessage, err.message); }
});

document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const body = Object.fromEntries(new FormData(form));
  try {
    const data = await api("/auth/login", { method: "POST", headers: headers(), body: JSON.stringify(body) });
    token = data.token; localStorage.setItem("campusToken", token); setLoggedIn(true);
    currentUser = data.user;
    loadDashboard();
    showMessage(authMessage, data.message); form.reset();
  } catch (err) { showMessage(authMessage, err.message); }
});

logoutBtn.addEventListener("click", () => {
  token = ""; localStorage.removeItem("campusToken"); setLoggedIn(false);
  currentUser = null;
  document.getElementById("dashboard").classList.add("hidden");
  document.getElementById("adminDashboard").classList.add("hidden");
  showMessage(authMessage, "Logged out successfully.");
});

async function loadItems() {
  const params = new URLSearchParams(new FormData(document.getElementById("searchForm")));
  try {
    const data = await api(`/items?${params.toString()}`, { headers: headers(false) });
    const grid = document.getElementById("itemsGrid");
    grid.innerHTML = "";
    if (!data.items.length) { grid.innerHTML = '<p class="muted">No listings found. Try another search.</p>'; return; }
    data.items.forEach((item) => {
      const card = document.createElement("article");
      card.className = "item-card";
      const image = item.image ? `<img src="${item.image}" alt="Photo of ${escapeHtml(item.title)}">` : "";
      card.innerHTML = `${image}<div class="item-content">
        <span class="pill">${escapeHtml(item.listingType)}</span>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.category)} · ${escapeHtml(item.location)}</p>
        <p>${escapeHtml(item.description)}</p>
        <p><strong>Status:</strong> ${escapeHtml(item.status)}</p>
        <p><small>Reported by ${escapeHtml(item.postedBy?.name || "Campus user")}</small></p>
        ${token && item.status === "open" ? `<form class="claim-form" data-id="${item._id}">
          <input name="message" placeholder="Explain why this item belongs to you" required>
          <button class="secondary-button" type="submit">Submit claim</button>
        </form>` : ""}
      </div>`;
      grid.appendChild(card);
    });
    grid.querySelectorAll(".claim-form").forEach(form => form.addEventListener("submit", submitClaim));
  } catch (err) {
    document.getElementById("itemsGrid").textContent = err.message;
  }
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

async function submitClaim(e) {
  e.preventDefault();
  const form = e.currentTarget;
  try {
    const body = { message: new FormData(form).get("message") };
    const data = await api(`/claims/${form.dataset.id}`, {
      method: "POST", headers: headers(), body: JSON.stringify(body)
    });
    alert(data.message);
    form.reset();
  } catch (err) { alert(err.message); }
}

document.getElementById("searchForm").addEventListener("submit", (e) => { e.preventDefault(); loadItems(); });
document.getElementById("refreshBtn").addEventListener("click", loadItems);

document.getElementById("itemForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  if (!token) { showMessage(itemMessage, "Please log in before reporting an item."); return; }
  const formData = new FormData(form);
  try {
    const response = await fetch(`${API}/items`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Unable to submit report.");
    showMessage(itemMessage, data.message);
    form.reset();
    loadItems();
  } catch (err) { showMessage(itemMessage, err.message); }
});

async function loadDashboard() {
  if (!token) return;
  try {
    if (!currentUser) {
      const me = await api("/auth/me", { headers: headers(false) });
      currentUser = me.user;
    }
    document.getElementById("dashboard").classList.remove("hidden");
    const [mine, claims] = await Promise.all([
      api("/items/mine", { headers: headers(false) }),
      api("/claims/mine/list", { headers: headers(false) })
    ]);
    document.getElementById("myItems").innerHTML = mine.items.length ?
      mine.items.map(item => `<article class="compact-row"><strong>${escapeHtml(item.title)}</strong><p>${escapeHtml(item.listingType)} · ${escapeHtml(item.status)} · ${escapeHtml(item.location)}</p><button class="secondary-button" data-delete="${item._id}" type="button">Delete</button></article>`).join("") :
      '<p class="muted">No reports yet.</p>';
    document.getElementById("myClaims").innerHTML = claims.claims.length ?
      claims.claims.map(claim => `<article class="compact-row"><strong>${escapeHtml(claim.item?.title || "Deleted item")}</strong><p>${escapeHtml(claim.status)} · ${escapeHtml(claim.message)}</p></article>`).join("") :
      '<p class="muted">No claims yet.</p>';
    document.querySelectorAll("[data-delete]").forEach(button => button.addEventListener("click", deleteItem));

    if (currentUser.role === "admin") {
      await loadAdminDashboard();
    }
  } catch (err) {
    showMessage(authMessage, err.message);
  }
}

async function deleteItem(event) {
  if (!confirm("Delete this report?")) return;
  try {
    await api(`/items/${event.currentTarget.dataset.delete}`, {
      method: "DELETE", headers: headers(false)
    });
    loadDashboard();
    loadItems();
  } catch (err) { alert(err.message); }
}

async function loadAdminDashboard() {
  document.getElementById("adminDashboard").classList.remove("hidden");
  const [statsData, claimsData] = await Promise.all([
    api("/claims/stats", { headers: headers(false) }),
    api("/claims", { headers: headers(false) })
  ]);
  const labels = {
    totalItems: "Total items", openItems: "Open items", claimedItems: "Claimed",
    totalClaims: "Total claims", pendingClaims: "Pending", approvedClaims: "Approved", rejectedClaims: "Rejected"
  };
  document.getElementById("statsGrid").innerHTML = Object.entries(statsData.stats)
    .map(([key, value]) => `<article class="stat-card"><strong>${value}</strong><span>${labels[key]}</span></article>`).join("");
  document.getElementById("adminClaims").innerHTML = claimsData.claims.length ?
    claimsData.claims.map(claim => `<article class="compact-row">
      <strong>${escapeHtml(claim.item?.title || "Deleted item")}</strong>
      <p>Claimant: ${escapeHtml(claim.claimedBy?.name || "Unknown")} · Status: ${escapeHtml(claim.status)}</p>
      <p>${escapeHtml(claim.message)}</p>
      ${claim.status === "pending" ? `<div class="admin-actions">
        <button class="primary-button" data-review="${claim._id}" data-decision="approved" type="button">Approve</button>
        <button class="secondary-button" data-review="${claim._id}" data-decision="rejected" type="button">Reject</button>
      </div>` : ""}
    </article>`).join("") :
    '<p class="muted">No claims submitted.</p>';
  document.querySelectorAll("[data-review]").forEach(button => button.addEventListener("click", reviewClaim));
}

async function reviewClaim(event) {
  const button = event.currentTarget;
  try {
    await api(`/claims/${button.dataset.review}/review`, {
      method: "PATCH", headers: headers(), body: JSON.stringify({ decision: button.dataset.decision })
    });
    loadAdminDashboard();
    loadDashboard();
    loadItems();
  } catch (err) { alert(err.message); }
}

setLoggedIn(Boolean(token));
loadItems();
if (token) loadDashboard();
