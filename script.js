const STORAGE_KEY = "simple-todo-list";

const form = document.querySelector("#todo-form");
const input = document.querySelector("#todo-input");
const prioritySelect = document.querySelector("#priority-select");
const list = document.querySelector("#todo-list");
const emptyState = document.querySelector("#empty-state");
const activeCount = document.querySelector("#active-count");
const completedCount = document.querySelector("#completed-count");
const clearCompletedButton = document.querySelector("#clear-completed");
const clearAllButton = document.querySelector("#clear-all");

let todos = loadTodos();
let editingTodoId = null;

const priorityLabels = {
  high: "高",
  medium: "中",
  low: "低"
};

function normalizePriority(priority) {
  return priorityLabels[priority] ? priority : "medium";
}

function loadTodos() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return parsed.map((todo) => ({
      ...todo,
      priority: normalizePriority(todo.priority)
    }));
  } catch (error) {
    return [];
  }
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function createTodo(text, priority) {
  return {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2),
    text,
    priority,
    completed: false
  };
}

function updateStats() {
  const completed = todos.filter((todo) => todo.completed).length;
  completedCount.textContent = completed;
  activeCount.textContent = todos.length - completed;
  clearCompletedButton.disabled = completed === 0;
  clearAllButton.disabled = todos.length === 0;
}

function renderTodos() {
  list.innerHTML = "";

  todos.forEach((todo) => {
    const item = document.createElement("li");
    item.className = `todo-item priority-${todo.priority}${todo.completed ? " is-completed" : ""}`;
    item.dataset.id = todo.id;

    const checkbox = document.createElement("input");
    checkbox.className = "todo-check";
    checkbox.type = "checkbox";
    checkbox.checked = todo.completed;
    checkbox.setAttribute("aria-label", `标记任务：${todo.text}`);

    const content = document.createElement("div");
    content.className = "todo-content";

    if (editingTodoId === todo.id) {
      const editPanel = document.createElement("div");
      editPanel.className = "edit-panel";

      const editInput = document.createElement("input");
      editInput.className = "edit-input";
      editInput.type = "text";
      editInput.value = todo.text;
      editInput.maxLength = 80;
      editInput.setAttribute("aria-label", "编辑任务内容");

      const editPriority = document.createElement("select");
      editPriority.className = "edit-priority";
      editPriority.setAttribute("aria-label", "编辑优先级");
      editPriority.innerHTML = `
        <option value="high">高优先级</option>
        <option value="medium">中优先级</option>
        <option value="low">低优先级</option>
      `;
      editPriority.value = todo.priority;

      const editActions = document.createElement("div");
      editActions.className = "edit-actions";

      const saveButton = document.createElement("button");
      saveButton.className = "save-button";
      saveButton.type = "button";
      saveButton.dataset.action = "save";
      saveButton.textContent = "保存";

      const cancelButton = document.createElement("button");
      cancelButton.className = "cancel-button";
      cancelButton.type = "button";
      cancelButton.dataset.action = "cancel";
      cancelButton.textContent = "取消";

      editActions.append(saveButton, cancelButton);
      editPanel.append(editInput, editPriority, editActions);
      content.appendChild(editPanel);
    } else {
      const main = document.createElement("div");
      main.className = "todo-main";

      const badge = document.createElement("span");
      badge.className = `priority-badge priority-${todo.priority}`;
      badge.textContent = priorityLabels[todo.priority];

      const text = document.createElement("span");
      text.className = "todo-text";
      text.textContent = todo.text;

      main.append(text, badge);
      content.appendChild(main);
    }

    const actions = document.createElement("div");
    actions.className = "todo-actions";

    const editButton = document.createElement("button");
    editButton.className = "edit-button";
    editButton.type = "button";
    editButton.dataset.action = "edit";
    editButton.textContent = "编辑";
    editButton.setAttribute("aria-label", `编辑任务：${todo.text}`);

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.dataset.action = "delete";
    deleteButton.textContent = "删除";
    deleteButton.setAttribute("aria-label", `删除任务：${todo.text}`);

    if (editingTodoId !== todo.id) {
      actions.appendChild(editButton);
    }
    actions.appendChild(deleteButton);
    item.append(checkbox, content, actions);
    list.appendChild(item);
  });

  emptyState.classList.toggle("is-visible", todos.length === 0);
  updateStats();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const text = input.value.trim();
  if (!text) {
    input.focus();
    return;
  }

  todos.unshift(createTodo(text, prioritySelect.value));
  input.value = "";
  prioritySelect.value = "medium";
  saveTodos();
  renderTodos();
  input.focus();
});

list.addEventListener("change", (event) => {
  if (!event.target.classList.contains("todo-check")) {
    return;
  }

  const item = event.target.closest(".todo-item");
  const todo = todos.find((current) => current.id === item.dataset.id);

  if (todo) {
    todo.completed = event.target.checked;
    saveTodos();
    renderTodos();
  }
});

list.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) {
    return;
  }

  const item = button.closest(".todo-item");
  const todo = todos.find((current) => current.id === item.dataset.id);

  if (!todo) {
    return;
  }

  if (button.dataset.action === "delete") {
    todos = todos.filter((current) => current.id !== todo.id);
    if (editingTodoId === todo.id) {
      editingTodoId = null;
    }
    saveTodos();
    renderTodos();
  }

  if (button.dataset.action === "edit") {
    editingTodoId = todo.id;
    renderTodos();
    const editInput = list.querySelector(`[data-id="${todo.id}"] .edit-input`);
    if (editInput) {
      editInput.focus();
      editInput.select();
    }
  }

  if (button.dataset.action === "cancel") {
    editingTodoId = null;
    renderTodos();
  }

  if (button.dataset.action === "save") {
    const editInput = item.querySelector(".edit-input");
    const editPriority = item.querySelector(".edit-priority");
    const nextText = editInput.value.trim();

    if (!nextText) {
      editInput.focus();
      return;
    }

    todo.text = nextText;
    todo.priority = editPriority.value;
    editingTodoId = null;
    saveTodos();
    renderTodos();
  }
});

clearCompletedButton.addEventListener("click", () => {
  todos = todos.filter((todo) => !todo.completed);
  if (!todos.some((todo) => todo.id === editingTodoId)) {
    editingTodoId = null;
  }
  saveTodos();
  renderTodos();
});

clearAllButton.addEventListener("click", () => {
  if (!window.confirm("确定要清空所有任务吗？这个操作不能撤销。")) {
    return;
  }

  todos = [];
  editingTodoId = null;
  saveTodos();
  renderTodos();
});

renderTodos();
