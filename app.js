
/* =====================================
   MY TASKS PREMIUM - SMART EDITION
===================================== */

const STORAGE_KEY = "my_tasks_premium_v3";

let tasks = [];
let currentFilter = "all";
let editingId = null;
let notifiedTasks = new Set();

const $ = id => document.getElementById(id);

const taskList = $("taskList");
const modal = $("modal");
const openForm = $("openForm");
const closeForm = $("closeForm");
const saveTask = $("saveTask");
const taskName = $("taskName");
const category = $("category");
const priority = $("priority");
const dueDate = $("dueDate");
const search = $("search");

/* STORAGE */

function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const oldSaved = localStorage.getItem("my_tasks_premium_v2");

    tasks = JSON.parse(saved || oldSaved || "[]");

    if (!Array.isArray(tasks)) tasks = [];
  } catch {
    tasks = [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

/* DATE */

function formatDate(date) {
  if (!date) return "بدون موعد";

  const d = new Date(date + "T00:00:00");

  if (isNaN(d.getTime())) return "بدون موعد";

  return d.toLocaleDateString("ar-IQ");
}

function getStatus(task) {
  if (task.completed) return "مكتملة";

  if (task.dueDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const deadline = new Date(task.dueDate + "T00:00:00");

    if (deadline < today) return "متأخرة";
    if (deadline.getTime() === today.getTime()) return "مستحقة اليوم";
  }

  return "قيد التنفيذ";
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

/* MODAL */

function showModal() {
  editingId = null;

  $("formTitle").textContent = "إضافة مهمة جديدة";

  taskName.value = "";
  category.value = "عمل";
  priority.value = "عادية";
  dueDate.value = "";

  modal.classList.remove("hidden");
}

function hideModal() {
  modal.classList.add("hidden");
  editingId = null;
}

function submitTask() {
  const name = taskName.value.trim();

  if (!name) {
    alert("اكتب اسم المهمة أولاً");
    taskName.focus();
    return;
  }

  if (editingId !== null) {
    const task = tasks.find(t => t.id === editingId);

    if (task) {
      task.name = name;
      task.category = category.value;
      task.priority = priority.value;
      task.dueDate = dueDate.value;
    }
  } else {
    tasks.unshift({
      id: Date.now().toString(),
      name,
      category: category.value,
      priority: priority.value,
      dueDate: dueDate.value,
      completed: false,
      createdAt: new Date().toISOString()
    });
  }

  saveTasks();
  hideModal();
  render();
}

/* TASK ACTIONS */

function editTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  editingId = id;

  $("formTitle").textContent = "تعديل المهمة";

  taskName.value = task.name;
  category.value = task.category;
  priority.value = task.priority;
  dueDate.value = task.dueDate || "";

  modal.classList.remove("hidden");
}

function deleteTask(id) {
  if (!confirm("هل تريد حذف هذه المهمة؟")) return;

  tasks = tasks.filter(t => t.id !== id);

  saveTasks();
  render();
}

function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  task.completed = !task.completed;

  saveTasks();
  render();
}

/* FILTER */

function setFilter(filter) {
  currentFilter = filter;

  document.querySelectorAll(".filter").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.filter === filter
    );
  });

  render();
}

/* STATISTICS */

function updateStatistics() {
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const remaining = total - completed;

  const percentage = total
    ? Math.round(completed / total * 100)
    : 0;

  $("total").textContent = total;
  $("completed").textContent = completed;
  $("remaining").textContent = remaining;
  $("percentage").textContent = percentage + "%";

  $("progressBar").style.width = percentage + "%";

  $("progressText").textContent = total
    ? `أنجزت ${completed} من أصل ${total} مهمة.`
    : "ابدأ بإضافة أول مهمة لك.";
}

/* TASK RENDERING */

function render() {
  const keyword = search.value.trim().toLowerCase();

  const filtered = tasks.filter(task => {
    const matchesSearch = task.name.toLowerCase().includes(keyword);

    const matchesFilter =
      currentFilter === "all" ||
      (currentFilter === "pending" && !task.completed) ||
      (currentFilter === "done" && task.completed);

    return matchesSearch && matchesFilter;
  });

  const priorityOrder = {
    "عالية": 0,
    "متوسطة": 1,
    "عادية": 2
  };

  filtered.sort((a, b) => {
    if (a.completed !== b.completed) {
      return Number(a.completed) - Number(b.completed);
    }

    const p = (priorityOrder[a.priority] ?? 2) -
      (priorityOrder[b.priority] ?? 2);

    if (p !== 0) return p;

    return (a.dueDate || "9999").localeCompare(
      b.dueDate || "9999"
    );
  });

  if (!filtered.length) {
    taskList.innerHTML = `
      <div class="task-card" style="text-align:center;padding:30px">
        <div style="font-size:38px">📋</div>
        <h3>لا توجد مهام هنا</h3>
        <p>أضف مهمة جديدة وابدأ الإنجاز.</p>
      </div>
    `;
  } else {
    taskList.innerHTML = filtered.map(task => {
      const status = getStatus(task);

      const color = task.completed
        ? "#38e5b0"
        : status === "متأخرة"
        ? "#ff7373"
        : status === "مستحقة اليوم"
        ? "#ffc76b"
        : "#91a2b5";

      return `
        <article class="task-card"
          style="${task.completed ? "opacity:.7" : ""}">

          <div style="display:flex;justify-content:space-between;gap:10px">

            <div style="flex:1;min-width:0">

              <h3 style="${task.completed ? "text-decoration:line-through" : ""}">
                ${escapeHTML(task.name)}
              </h3>

              <p>
                📁 ${escapeHTML(task.category)}
                · ⭐ ${escapeHTML(task.priority)}
              </p>

              <p>📅 ${formatDate(task.dueDate)}</p>

              <span style="color:${color};font-size:12px;font-weight:800">
                ● ${status}
              </span>

            </div>

            <div style="font-size:25px">
              ${task.completed ? "✅" : "📝"}
            </div>

          </div>

          <div style="display:flex;flex-wrap:wrap;margin-top:14px">

            <button data-action="toggle" data-id="${task.id}">
              ${task.completed ? "↩️ استرجاع" : "✓ إنجاز"}
            </button>

            <button data-action="edit" data-id="${task.id}">
              ✏️ تعديل
            </button>

            <button data-action="delete" data-id="${task.id}"
              style="color:#ff8585">
              🗑 حذف
            </button>

          </div>
        </article>
      `;
    }).join("");
  }

  updateStatistics();
  updateSmartDashboard();
}

/* SMART DASHBOARD */

function updateSmartDashboard() {
  const pending = tasks.filter(t => !t.completed);

  const overdue = pending.filter(t => getStatus(t) === "متأخرة");
  const today = pending.filter(t => getStatus(t) === "مستحقة اليوم");

  const area = $("smartDashboard");

  if (area) {
    area.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px">

        <div class="task-card">
          <div style="font-size:24px">⏰</div>
          <div style="font-size:13px;color:#91a2b5">مواعيد اليوم</div>
          <strong style="font-size:25px;color:#ffc76b">${today.length}</strong>
        </div>

        <div class="task-card">
          <div style="font-size:24px">⚠️</div>
          <div style="font-size:13px;color:#91a2b5">مهام متأخرة</div>
          <strong style="font-size:25px;color:#ff7373">${overdue.length}</strong>
        </div>

      </div>
    `;
  }
}

/* BACKUP EXPORT */

function exportBackup() {
  const backup = {
    application: "MY TASKS PREMIUM",
    version: 3,
    exportedAt: new Date().toISOString(),
    tasks
  };

  const blob = new Blob(
    [JSON.stringify(backup, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "MY_TASKS_BACKUP.json";

  link.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* BACKUP IMPORT */

function importBackup(file) {
  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);

      const imported = Array.isArray(data)
        ? data
        : data.tasks;

      if (!Array.isArray(imported)) {
        throw new Error("Invalid backup");
      }

      const valid = imported.every(t =>
        t &&
        typeof t.name === "string" &&
        typeof t.completed === "boolean"
      );

      if (!valid) throw new Error("Invalid tasks");

      if (!confirm("سيتم استبدال قائمة المهام الحالية. هل تريد المتابعة؟")) {
        return;
      }

      tasks = imported.map(t => ({
        ...t,
        id: String(t.id || Date.now() + Math.random())
      }));

      saveTasks();
      render();

      alert("تم استيراد النسخة الاحتياطية بنجاح.");

    } catch {
      alert("ملف النسخة الاحتياطية غير صالح.");
    }
  };

  reader.readAsText(file);
}

/* NOTIFICATIONS */

async function enableNotifications() {
  if (!("Notification" in window)) {
    alert("المتصفح لا يدعم الإشعارات.");
    return;
  }

  const permission = await Notification.requestPermission();

  if (permission === "granted") {
    alert("تم تفعيل صلاحية الإشعارات.");
    checkReminders();
  } else {
    alert("لم يتم السماح بالإشعارات.");
  }
}

function checkReminders() {
  if (!("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  tasks.forEach(task => {
    if (task.completed || !task.dueDate) return;

    const status = getStatus(task);

    if (status !== "متأخرة" && status !== "مستحقة اليوم") return;

    if (notifiedTasks.has(task.id)) return;

    notifiedTasks.add(task.id);

    new Notification("MY TASKS | تذكير", {
      body: status + ": " + task.name,
      tag: "task-" + task.id
    });
  });
}

/* TOP TOOLBAR */

function createSmartTools() {
  const header = document.querySelector(".topbar");
  if (!header) return;

  if ($("smartTools")) return;

  const tools = document.createElement("div");

  tools.id = "smartTools";

  tools.style.cssText = `
    display:flex;
    flex-wrap:wrap;
    gap:8px;
    margin:0 0 20px;
  `;

  tools.innerHTML = `
    <button id="exportBtn" class="filter">📥 تصدير نسخة</button>
    <button id="importBtn" class="filter">📤 استيراد نسخة</button>
    <button id="notifyBtn" class="filter">🔔 تفعيل التذكير</button>
    <input id="backupFile" type="file" accept=".json,application/json" hidden>
  `;

  header.insertAdjacentElement("afterend", tools);

  $("exportBtn").addEventListener("click", exportBackup);

  $("importBtn").addEventListener("click", () => {
    $("backupFile").click();
  });

  $("backupFile").addEventListener("change", event => {
    importBackup(event.target.files[0]);
    event.target.value = "";
  });

  $("notifyBtn").addEventListener("click", enableNotifications);
}

/* TODAY DATE */

function showTodayDate() {
  if ($("todayDate")) return;

  const date = document.createElement("div");

  date.id = "todayDate";
  date.style.cssText = `
    color:#91a2b5;
    font-size:12px;
    margin:0 4px 18px;
  `;

  date.textContent = "📅 " +
    new Date().toLocaleDateString("ar-IQ", {
      weekday:"long",
      year:"numeric",
      month:"long",
      day:"numeric"
    });

  const tools = $("smartTools");

  if (tools) tools.insertAdjacentElement("afterend", date);
}

/* EVENTS */

openForm.addEventListener("click", showModal);
closeForm.addEventListener("click", hideModal);
saveTask.addEventListener("click", submitTask);

search.addEventListener("input", render);

document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", () => {
    if (button.dataset.filter) {
      setFilter(button.dataset.filter);
    }
  });
});

taskList.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const id = button.dataset.id;

  if (button.dataset.action === "toggle") toggleTask(id);
  if (button.dataset.action === "edit") editTask(id);
  if (button.dataset.action === "delete") deleteTask(id);
});

modal.addEventListener("click", event => {
  if (event.target === modal) hideModal();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") hideModal();

  if (
    event.key === "Enter" &&
    !modal.classList.contains("hidden") &&
    document.activeElement === taskName
  ) {
    submitTask();
  }
});

/* START */

loadTasks();
createSmartTools();
showTodayDate();

if (!document.getElementById("smartDashboard")) {
  const dashboard = document.createElement("section");

  dashboard.id = "smartDashboard";
  dashboard.style.marginBottom = "22px";

  const welcome = document.querySelector(".welcome");

  if (welcome) welcome.insertAdjacentElement("afterend", dashboard);
}

render();
checkReminders();

setInterval(checkReminders, 60000);

console.log("MY TASKS PREMIUM SMART EDITION READY");
