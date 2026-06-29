const getToken = () => localStorage.getItem("tf_token");
const getUsername = () => localStorage.getItem("tf_username");
const saveAuth = (token, username) => 
{
  localStorage.setItem("tf_token", token);
  localStorage.setItem("tf_username", username);
};
const clearAuth = () => 
{
  localStorage.removeItem("tf_token");
  localStorage.removeItem("tf_username");
};
const apiRequest = async (method, endpoint, body = null) => 
{
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const config = { method, headers };
  if (body) config.body = JSON.stringify(body);
  const res = await fetch(endpoint, config);
  const data = await res.json();
  if (!res.ok) 
  {
    throw new Error(data.error || "Something went wrong. Please try again.");
  }
  return data;
};
const showAlert = (el, msg, type = "error") => 
{
  el.textContent = msg;
  el.className = `alert ${type}`;
};
const hideAlert = (el) => 
{
  el.className = "alert hidden";
  el.textContent = "";
};
const setLoading = (btn, loading) => 
{
  const textEl = btn.querySelector(".btn-text");
  const spinnerEl = btn.querySelector(".btn-spinner");
  btn.disabled = loading;
  if (textEl) textEl.classList.toggle("hidden", loading);
  if (spinnerEl) spinnerEl.classList.toggle("hidden", !loading);
};
const showFieldError = (id, msg) => 
{
  const el = document.getElementById(id);
  if (el) el.textContent = msg;
};
const clearFieldErrors = (form) => 
{
  form.querySelectorAll(".field-error").forEach(el => { el.textContent = ""; });
  form.querySelectorAll(".form-input").forEach(el => el.classList.remove("error"));
};
const markFieldInvalid = (inputEl, errId, msg) => 
{
  if (inputEl) inputEl.classList.add("error");
  showFieldError(errId, msg);
};
document.addEventListener("DOMContentLoaded", () => 
{
  const body = document.body;
  if (body.classList.contains("auth-page")) 
  {
    if (getToken()) 
    {
      window.location.replace("dashboard.html");
      return;
    }
    if (document.getElementById("login-form")) initLoginPage();
    if (document.getElementById("register-form")) initRegisterPage();
  }
  if (body.classList.contains("dashboard-page")) 
  {
    if (!getToken()) 
    {
      window.location.replace("login.html");
      return;
    }
    initDashboard();
  }
});
function initLoginPage() 
{
  const form = document.getElementById("login-form");
  const alertEl = document.getElementById("login-alert");
  const submitBtn = document.getElementById("login-btn");
  const pwInput = document.getElementById("login-password");
  const togglePwBtn = document.getElementById("toggle-login-pw");
  togglePwBtn.addEventListener("click", () => togglePasswordVisibility(pwInput));
  form.addEventListener("submit", async (e) => 
  {
    e.preventDefault();
    hideAlert(alertEl);
    clearFieldErrors(form);
    const username = document.getElementById("login-username").value.trim();
    const password = pwInput.value;
    let valid = true;
    if (!username) 
    {
      markFieldInvalid(document.getElementById("login-username"), "login-username-err", "Username is required.");
      valid = false;
    }
    if (!password) 
    {
      markFieldInvalid(pwInput, "login-password-err", "Password is required.");
      valid = false;
    }
    if (!valid) return;
    setLoading(submitBtn, true);
    try 
    {
      const data = await apiRequest("POST", "/auth/login", { username, password });
      saveAuth(data.token, data.user.username);
      window.location.replace("dashboard.html");
    } 
    catch (err) 
    {
      showAlert(alertEl, err.message, "error");
    } 
    finally 
    {
      setLoading(submitBtn, false);
    }
  });
}
function initRegisterPage() 
{
  const form = document.getElementById("register-form");
  const alertEl = document.getElementById("register-alert");
  const submitBtn = document.getElementById("register-btn");
  const pwInput = document.getElementById("reg-password");
  const togglePwBtn = document.getElementById("toggle-reg-pw");
  togglePwBtn.addEventListener("click", () => togglePasswordVisibility(pwInput));
  form.addEventListener("submit", async (e) => 
  {
    e.preventDefault();
    hideAlert(alertEl);
    clearFieldErrors(form);
    const username = document.getElementById("reg-username").value.trim();
    const password = pwInput.value;
    let valid = true;
    if (!username) 
    {
      markFieldInvalid(document.getElementById("reg-username"), "reg-username-err", "Username is required.");
      valid = false;
    } 
    else if (username.length < 3) 
    {
      markFieldInvalid(document.getElementById("reg-username"), "reg-username-err", "Username must be at least 3 characters.");
      valid = false;
    }
    if (!password) 
    {
      markFieldInvalid(pwInput, "reg-password-err", "Password is required.");
      valid = false;
    } 
    else if (password.length < 6) 
    {
      markFieldInvalid(pwInput, "reg-password-err", "Password must be at least 6 characters.");
      valid = false;
    }
    if (!valid) return;
    setLoading(submitBtn, true);
    try 
    {
      await apiRequest("POST", "/auth/register", { username, password });
      showAlert(alertEl, "Redirecting you to login page…", "success");
      setTimeout(() => window.location.replace("login.html"), 1800);
    } 
    catch (err) 
    {
      showAlert(alertEl, err.message, "error");
    } 
    finally 
    {
      setLoading(submitBtn, false);
    }
  });
}
function togglePasswordVisibility(inputEl) 
{
  inputEl.type = inputEl.type === "password" ? "text" : "password";
}
let allTodos = [];
let activeFilter = "ALL";
let searchQuery = "";
let pendingDeleteId = null;
function initDashboard() 
{
  const username = getUsername() || "User";
  const navUsernameEl = document.getElementById("nav-username");
  const avatarEl = document.getElementById("user-avatar");
  if (navUsernameEl) navUsernameEl.textContent = username;
  if (avatarEl) avatarEl.textContent = username.charAt(0).toUpperCase();
  document.getElementById("logout-btn").addEventListener("click", handleLogout);
  document.getElementById("create-todo-form").addEventListener("submit", handleCreateTodo);
  document.querySelectorAll(".filter-btn").forEach(btn => 
  {
    btn.addEventListener("click", () => 
    {
      document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.dataset.filter;
      renderTodos();
    });
  });
  document.getElementById("todo-search").addEventListener("input", (e) => 
  {
    searchQuery = e.target.value.toLowerCase();
    renderTodos();
  });
  document.getElementById("modal-cancel").addEventListener("click", closeDeleteModal);
  document.getElementById("modal-confirm").addEventListener("click", confirmDelete);
  document.getElementById("delete-modal").addEventListener("click", (e) => 
  {
    if (e.target === e.currentTarget) closeDeleteModal();
  });
  loadTodos();
}
function handleLogout() 
{
  clearAuth();
  window.location.replace("login.html");
}
async function loadTodos() 
{
  showTodosLoading();
  try 
  {
    const data = await apiRequest("GET", "/todos");
    allTodos = data.todos || [];
    renderTodos();
  } 
  catch (err) 
  {
    if (err.message.includes("token") || err.message.includes("log in")) 
    {
      clearAuth();
      window.location.replace("login.html");
    } 
    else 
    {
      hideTodosLoading();
      showDashboardAlert("Failed to load tasks. Please refresh.", "error");
    }
  }
}
function renderTodos() 
{
  let visible = activeFilter === "ALL" ? allTodos : allTodos.filter(t=>t.status===activeFilter);
  if (searchQuery) 
  {
    visible = visible.filter(t =>t.title.toLowerCase().includes(searchQuery) || (t.description || "").toLowerCase().includes(searchQuery));
  }
  updateStats();
  hideTodosLoading();
  const container = document.getElementById("todos-container");
  const emptyEl = document.getElementById("todos-empty");
  if (visible.length === 0) 
  {
    container.classList.add("hidden");
    emptyEl.classList.remove("hidden");
    return;
  }
  emptyEl.classList.add("hidden");
  container.classList.remove("hidden");
  container.innerHTML = "";
  visible.forEach(todo => 
  {
    const card = buildTodoCard(todo);
    container.appendChild(card);
  });
}
function updateStats() 
{
  const total = allTodos.length;
  const ns = allTodos.filter(t => t.status === "NOT_STARTED").length;
  const ongoing = allTodos.filter(t => t.status === "ONGOING").length;
  const completed = allTodos.filter(t => t.status === "COMPLETED").length;
  document.getElementById("count-total").textContent = total;
  document.getElementById("count-ns").textContent = ns;
  document.getElementById("count-ongoing").textContent = ongoing;
  document.getElementById("count-completed").textContent = completed;
}
function showTodosLoading() 
{
  document.getElementById("todos-loading").style.display = "grid";
  document.getElementById("todos-container").classList.add("hidden");
  document.getElementById("todos-empty").classList.add("hidden");
}
function hideTodosLoading() 
{
  document.getElementById("todos-loading").style.display = "none";
}
function buildTodoCard(todo) 
{
  const card = document.createElement("article");
  card.className = "todo-card";
  card.dataset.id = todo.id;
  card.dataset.status = todo.status;
  card.setAttribute("role", "listitem");
  const badgeClass = {NOT_STARTED: "badge-ns", ONGOING: "badge-ongoing", COMPLETED: "badge-completed"}[todo.status] || "badge-ns";
  const dueDateHtml = todo.dueDate
    ? `<div class="card-due">
        <svg viewBox="0 0 20 20" fill="none">
          <rect x="3" y="4" width="14" height="14" rx="2" stroke="currentColor" stroke-width="1.5"/>
          <path d="M7 2v4M13 2v4M3 9h14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        Due ${formatDate(todo.dueDate)}
       </div>`
    : "";
  const isCompleted = todo.status === "COMPLETED";
  card.innerHTML = `
    <div class="card-header">
      <span class="todo-status-badge ${badgeClass}" id="badge-${todo.id}">
        <span class="badge-dot"></span>
        <span class="badge-text">${escHtml(todo.statusLabel)}</span>
      </span>
    </div>
    <div class="card-body" id="view-${todo.id}">
      <h3 class="card-title" id="title-${todo.id}">${escHtml(todo.title)}</h3>
      ${todo.description
        ? `<p class="card-desc" id="desc-${todo.id}">${escHtml(todo.description)}</p>`
        : `<p class="card-desc" id="desc-${todo.id}" style="display:none"></p>`}
      ${dueDateHtml}
    </div>
    <div class="card-edit-body" id="edit-${todo.id}">
      <input
        type="text"
        class="card-edit-input"
        id="edit-title-${todo.id}"
        value="${escHtml(todo.title)}"
        placeholder="Task title"
        maxlength="120"
        aria-label="Edit title"
      />
      <textarea
        class="card-edit-input card-edit-textarea"
        id="edit-desc-${todo.id}"
        placeholder="Description (optional)"
        maxlength="500"
        aria-label="Edit description"
      >${escHtml(todo.description || "")}</textarea>
      <select class="card-edit-input" id="edit-status-${todo.id}" aria-label="Edit status">
        <option value="NOT_STARTED" ${todo.status === 'NOT_STARTED' ? 'selected' : ''}>Not Started Yet</option>
        <option value="ONGOING" ${todo.status === 'ONGOING' ? 'selected' : ''}>Ongoing</option>
        <option value="COMPLETED" ${todo.status === 'COMPLETED' ? 'selected' : ''}>Completed</option>
      </select>
      <div class="edit-actions">
        <button class="btn btn-outline btn-sm" id="cancel-edit-${todo.id}">Cancel</button>
        <button class="btn btn-primary btn-sm" id="save-edit-${todo.id}">
          <span class="btn-text">Save</span>
          <span class="btn-spinner hidden" aria-hidden="true"></span>
        </button>
      </div>
    </div>
    <div class="card-footer">
      <button class="btn btn-edit" id="edit-btn-${todo.id}">
        <svg viewBox="0 0 20 20" fill="none" width="14" height="14">
          <path d="M13.586 3.586a2 2 0 112.828 2.828L6.5 16.328l-4 1 1-4 9.086-9.742z"
            stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        Edit
      </button>
      <button class="btn btn-complete" id="complete-btn-${todo.id}" ${isCompleted ? "disabled" : ""}>
        <svg viewBox="0 0 20 20" fill="none" width="14" height="14">
          <path d="M5 10l4 4 6-7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        ${isCompleted ? "Done" : "Complete"}
      </button>
      <button class="btn btn-delete" id="delete-btn-${todo.id}">
        <svg viewBox="0 0 20 20" fill="none" width="14" height="14">
          <path d="M6 6l8 8M14 6l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
        </svg>
        Delete
      </button>
    </div>
  `;
  card.querySelector(`#edit-btn-${todo.id}`).addEventListener("click", () => startEditing(todo.id));
  card.querySelector(`#cancel-edit-${todo.id}`).addEventListener("click", () => cancelEditing(todo.id));
  card.querySelector(`#save-edit-${todo.id}`).addEventListener("click", () => saveEdit(todo.id));
  card.querySelector(`#complete-btn-${todo.id}`).addEventListener("click", () => handleComplete(todo.id));
  card.querySelector(`#delete-btn-${todo.id}`).addEventListener("click", () => openDeleteModal(todo.id));
  return card;
}
async function handleCreateTodo(e) 
{
  e.preventDefault();
  const alertEl = document.getElementById("create-alert");
  const submitBtn = document.getElementById("create-todo-btn");
  const titleInput = document.getElementById("todo-title");
  const descInput = document.getElementById("todo-desc");
  const dueInput = document.getElementById("todo-due");
  hideAlert(alertEl);
  showFieldError("todo-title-err", "");
  titleInput.classList.remove("error");
  const title = titleInput.value.trim();
  const description = descInput.value.trim();
  const dueDate = dueInput.value || null;
  if (!title) 
  {
    markFieldInvalid(titleInput, "todo-title-err", "Title is required.");
    titleInput.focus();
    return;
  }
  setLoading(submitBtn, true);
  try 
  {
    const data = await apiRequest("POST", "/todos", { title, description, dueDate });
    allTodos.unshift(data.todo);
    renderTodos();
    titleInput.value = "";
    descInput.value = "";
    dueInput.value = "";
    showAlert(alertEl, "Task created successfully!", "success");
    setTimeout(() => hideAlert(alertEl), 3000);
  } 
  catch (err) 
  {
    showAlert(alertEl, err.message, "error");
  } 
  finally 
  {
    setLoading(submitBtn, false);
  }
}
function startEditing(id) 
{
  const viewEl = document.getElementById(`view-${id}`);
  const editEl = document.getElementById(`edit-${id}`);
  if (!viewEl || !editEl) return;
  viewEl.style.display = "none";
  editEl.classList.add("active");
  document.getElementById(`edit-title-${id}`)?.focus();
}
function cancelEditing(id) 
{
  const todo = allTodos.find(t => t.id === id);
  const viewEl = document.getElementById(`view-${id}`);
  const editEl = document.getElementById(`edit-${id}`);
  if (!viewEl || !editEl) return;
  if (todo) 
  {
    document.getElementById(`edit-title-${id}`).value = todo.title;
    document.getElementById(`edit-desc-${id}`).value = todo.description || "";
    const statusSelect = document.getElementById(`edit-status-${id}`);
    if (statusSelect) statusSelect.value = todo.status;
  }
  editEl.classList.remove("active");
  viewEl.style.display = "";
}
async function saveEdit(id) 
{
  const todo = allTodos.find(t => t.id === id);
  if (!todo) return;

  const titleInput = document.getElementById(`edit-title-${id}`);
  const descInput = document.getElementById(`edit-desc-${id}`);
  const statusSelect = document.getElementById(`edit-status-${id}`);
  const saveBtn = document.getElementById(`save-edit-${id}`);
  
  const newTitle = titleInput.value.trim();
  const newDesc = descInput.value.trim();
  const newStatus = statusSelect ? statusSelect.value : todo.status;
  
  if (!newTitle) 
  {
    titleInput.classList.add("error");
    titleInput.focus();
    return;
  }
  titleInput.classList.remove("error");
  setLoading(saveBtn, true);
  try 
  {
    const data = await apiRequest("PUT", `/todos/${id}`, {title:newTitle,description:newDesc,});
    let updatedTodo = data.todo;
    
    if (newStatus !== todo.status) {
      const statusData = await apiRequest("PATCH", `/todos/${id}/status`, { status: newStatus });
      updatedTodo = statusData.todo;
    }

    const idx = allTodos.findIndex(t => t.id === id);
    if (idx !== -1) allTodos[idx] = updatedTodo;
    renderTodos();
  } 
  catch (err) 
  {
    showDashboardAlert(err.message, "error");
  } 
  finally 
  {
    setLoading(saveBtn, false);
  }
}
async function handleComplete(id) 
{
  const btn = document.getElementById(`complete-btn-${id}`);
  if (btn) btn.disabled = true;
  try 
  {
    const data = await apiRequest("PATCH", `/todos/${id}/complete`);
    const idx = allTodos.findIndex(t => t.id === id);
    if (idx !== -1) allTodos[idx] = data.todo;
    renderTodos();
  } 
  catch (err) 
  {
    if (btn) btn.disabled = false;
    showDashboardAlert(err.message, "error");
  }
}
function openDeleteModal(id) 
{
  pendingDeleteId = id;
  document.getElementById("delete-modal").classList.remove("hidden");
}
function closeDeleteModal() 
{
  pendingDeleteId = null;
  document.getElementById("delete-modal").classList.add("hidden");
  const confirmBtn = document.getElementById("modal-confirm");
  setLoading(confirmBtn, false);
}
async function confirmDelete() 
{
  if (!pendingDeleteId) return;
  const id = pendingDeleteId;
  const confirmBtn = document.getElementById("modal-confirm");
  setLoading(confirmBtn, true);
  try 
  {
    await apiRequest("DELETE", `/todos/${id}`);
    allTodos = allTodos.filter(t => t.id !== id);
    renderTodos();
    closeDeleteModal();
  } 
  catch (err) 
  {
    setLoading(confirmBtn, false);
    showDashboardAlert(err.message, "error");
    closeDeleteModal();
  }
}
function showDashboardAlert(msg, type = "error") 
{
  const el = document.getElementById("create-alert");
  if (!el) return;
  showAlert(el, msg, type);
  setTimeout(() => hideAlert(el), 4000);
}
function escHtml(str) 
{
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
function formatDate(dateStr) 
{
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}