const API = "/api";
let token = localStorage.getItem("campusToken");
let currentUser = JSON.parse(localStorage.getItem("campusUser") || "null");

function headers(json = false) {
  const result = {};
  if (json) result["Content-Type"] = "application/json";
  if (token) result.Authorization = `Bearer ${token}`;
  return result;
}

async function api(path, options = {}) {
  const response = await fetch(API + path, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}

function toast(message) {
  const element = document.getElementById("toast");
  element.textContent = message;
  element.classList.add("show");
  setTimeout(() => element.classList.remove("show"), 3000);
}

function showPage(name) {
  document.querySelectorAll(".page").forEach(page => page.classList.remove("active"));
  document.getElementById(name + "Page").classList.add("active");
  if (name === "browse") loadItems();
  if (name === "dashboard") loadDashboard();
  if (name === "admin") loadAdmin();
}

function updateNavigation() {
  document.querySelectorAll(".auth-only").forEach(el => el.classList.toggle("hidden", !token));
  document.querySelectorAll(".guest-only").forEach(el => el.classList.toggle("hidden", !!token));
  document.querySelectorAll(".admin-only").forEach(el => el.classList.toggle("hidden", currentUser?.role !== "admin"));
}

async function loadItems(event) {
  if (event) event.preventEvent?.();
  if (event) event.preventDefault();
  const params = new URLSearchParams();
  const values = {
    keyword: document.getElementById("keyword").value,
    category: document.getElementById("category").value,
    location: document.getElementById("location").value,
    listingType: document.getElementById("listingType").value,
    sort: document.getElementById("sort").value
  };
  Object.entries(values).forEach(([key, value]) => { if (value) params.set(key, value); });
  try {
    const data = await api("/items?" + params);
    const grid = document.getElementById("itemGrid");
    if (!data.items.length) {
      grid.innerHTML = '<p class="muted">No matching reports found.</p>';
      return;
    }
    grid.innerHTML = data.items.map(item => `
      <article class="item-card">
        ${item.image ? `<img src="${item.image}" alt="${escapeHtml(item.title)}">` : '<div style="height:180px;background:#dde5ed"></div>'}
        <div class="item-card-body">
          <span class="tag">${item.listingType}</span><span class="tag">${escapeHtml(item.status)}</span>
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.description)}</p>
          <p class="muted">${escapeHtml(item.location)} &middot; ${new Date(item.date).toLocaleDateString()}</p>
          ${token ? `<div class="item-actions"><button data-claim="${item._id}" type="button">Submit claim</button></div>` : ""}
        </div>
      </article>`).join("");
  } catch (error) { toast(error.message); }
}

async function loadDashboard() {
  try {
    const [mine, claims] = await Promise.all([
      api("/items/mine", { headers: headers() }),
      api("/claims/mine/list", { headers: headers() })
    ]);
    document.getElementById("myItems").innerHTML = mine.items.map(item => `
      <article class="item-card">
        ${item.image ? `<img src="${item.image}" alt="${escapeHtml(item.title)}">` : '<div style="height:180px;background:#dde5ed"></div>'}
        <div class="item-card-body"><span class="tag">${item.status}</span><h3>${escapeHtml(item.title)}</h3>
        <p class="muted">${escapeHtml(item.location)}</p>
        <div class="item-actions"><button class="danger" data-delete="${item._id}" type="button">Delete</button></div></div>
      </article>`).join("") || "<p class='muted'>No reports yet.</p>";
    document.getElementById("myClaims").innerHTML = claims.claims.length ? `
      <table><thead><tr><th>Item</th><th>Message</th><th>Status</th></tr></thead><tbody>
      ${claims.claims.map(claim => `<tr><td>${escapeHtml(claim.item?.title || "Deleted item")}</td><td>${escapeHtml(claim.message)}</td><td>${claim.status}</td></tr>`).join("")}
      </tbody></table>` : "<p class='muted'>No claims submitted.</p>";
  } catch (error) { toast(error.message); }
}

async function loadAdmin() {
  if (currentUser?.role !== "admin") return showPage("browse");
  try {
    const [stats, claims] = await Promise.all([
      api("/claims/stats", { headers: headers() }),
      api("/claims", { headers: headers() })
    ]);
    document.getElementById("stats").innerHTML = `
      <div class="stat"><strong>${stats.items}</strong>Items</div>
      <div class="stat"><strong>${stats.users}</strong>Users</div>
      <div class="stat"><strong>${stats.claims.pending}</strong>Pending claims</div>
      <div class="stat"><strong>${stats.claims.approved}</strong>Approved claims</div>`;
    document.getElementById("adminClaims").innerHTML = claims.claims.length ? `
      <table><thead><tr><th>Item</th><th>Claimant</th><th>Message</th><th>Status</th><th>Action</th></tr></thead><tbody>
      ${claims.claims.map(claim => `<tr><td>${escapeHtml(claim.item?.title || "Deleted item")}</td>
      <td>${escapeHtml(claim.claimedBy?.name || "")}</td><td>${escapeHtml(claim.message)}</td><td>${claim.status}</td>
      <td>${claim.status === "pending" ? `<button data-review="${claim._id}" data-decision="approved">Approve</button>
      <button data-review="${claim._id}" data-decision="rejected">Reject</button>` : "-"}</td></tr>`).join("")}
      </tbody></table>` : "<p class='muted'>No claims submitted.</p>";
  } catch (error) { toast(error.message); }
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value == null ? "" : String(value);
  return div.innerHTML;
}

document.querySelectorAll("[data-page]").forEach(button => button.addEventListener("click", () => showPage(button.dataset.page)));
document.getElementById("homeButton").addEventListener("click", () => showPage("browse"));
document.getElementById("logoutButton").addEventListener("click", () => {
  token = null; currentUser = null;
  localStorage.removeItem("campusToken"); localStorage.removeItem("campusUser");
  updateNavigation(); showPage("browse"); toast("Logged out.");
});
document.getElementById("searchForm").addEventListener("submit", loadItems);

document.getElementById("registerForm").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    const data = await api("/auth/register", { method:"POST", headers:headers(true), body:JSON.stringify(Object.fromEntries(new FormData(event.target))) });
    token = data.token; currentUser = data.user;
    localStorage.setItem("campusToken", token); localStorage.setItem("campusUser", JSON.stringify(currentUser));
    updateNavigation(); showPage("browse"); toast("Account created.");
  } catch (error) { toast(error.message); }
});

document.getElementById("loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    const data = await api("/auth/login", { method:"POST", headers:headers(true), body:JSON.stringify(Object.fromEntries(new FormData(event.target))) });
    token = data.token; currentUser = data.user;
    localStorage.setItem("campusToken", token); localStorage.setItem("campusUser", JSON.stringify(currentUser));
    updateNavigation(); showPage("browse"); toast("Login successful.");
  } catch (error) { toast(error.message); }
});

document.getElementById("itemForm").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    const headersOnly = token ? { Authorization:`Bearer ${token}` } : {};
    const data = await api("/items", { method:"POST", headers:headersOnly, body:new FormData(event.target) });
    event.target.reset(); showPage("dashboard"); toast(data.message);
  } catch (error) { toast(error.message); }
});

document.addEventListener("click", async event => {
  const claimButton = event.target.closest("[data-claim]");
  if (claimButton) {
    const message = prompt("Describe why this item belongs to you:");
    if (!message) return;
    try {
      await api("/claims/" + claimButton.dataset.claim, { method:"POST", headers:headers(true), body:JSON.stringify({ message }) });
      toast("Claim submitted.");
    } catch (error) { toast(error.message); }
  }
  const deleteButton = event.target.closest("[data-delete]");
  if (deleteButton) {
    if (!confirm("Delete this report?")) return;
    try {
      await api("/items/" + deleteButton.dataset.delete, { method:"DELETE", headers:headers() });
      loadDashboard(); toast("Report deleted.");
    } catch (error) { toast(error.message); }
  }
  const reviewButton = event.target.closest("[data-review]");
  if (reviewButton) {
    try {
      await api("/claims/" + reviewButton.dataset.review + "/review", {
        method:"PATCH", headers:headers(true), body:JSON.stringify({ decision:reviewButton.dataset.decision })
      });
      loadAdmin(); toast("Claim reviewed.");
    } catch (error) { toast(error.message); }
  }
});

updateNavigation();
loadItems();
