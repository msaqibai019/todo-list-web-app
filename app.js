/**
 * Task 2 — To-Do List Web App
 * Stage 2 & 3 Complete Implementation
 * Author: Muhammad Saqib (Arch Technologies Internship)
 */

(function () {
  'use strict';

  // ==========================================================================
  // 1. CONSTANTS & DOM REFERENCES
  // ==========================================================================

  const STORAGE_TASKS_KEY = 'arch_tasks_items';
  const STORAGE_THEME_KEY = 'arch_tasks_theme';
  const UNDO_DURATION_MS = 8000;

  // DOM Elements
  const htmlElement = document.documentElement;
  const themeToggleBtn = document.getElementById('theme-toggle');
  const themeIcon = document.getElementById('theme-icon');
  const themeLabel = document.getElementById('theme-label');
  const storageErrorEl = document.getElementById('storage-error');

  const taskForm = document.getElementById('add-task-form');
  const taskInput = document.getElementById('task-input');
  const inputError = document.getElementById('input-error');
  const filterBtns = document.querySelectorAll('.filter-btn');
  const taskCountEl = document.getElementById('task-count');
  const taskListEl = document.getElementById('task-list');
  const emptyStateEl = document.getElementById('empty-state');
  const emptyStateText = document.getElementById('empty-state-text');
  const emptyStateSubtext = document.getElementById('empty-state-subtext');

  const toastRegion = document.getElementById('toast-region');
  const undoToast = document.getElementById('undo-toast');
  const toastMessage = document.getElementById('toast-message');
  const undoBtn = document.getElementById('undo-btn');
  const srAnnouncer = document.getElementById('sr-announcer');

  // ==========================================================================
  // 2. APPLICATION STATE
  // ==========================================================================

  let tasks = [];
  let currentFilter = 'all'; // 'all' | 'active' | 'completed'
  let editingTaskId = null;

  // Undo notification state
  let lastDeletedTask = null;
  let lastDeletedIndex = -1;
  let undoTimeoutId = null;
  let undoStartTime = 0;
  let undoRemainingTime = UNDO_DURATION_MS;
  let isUndoPaused = false;
  let isPointerOverToast = false;
  let isToastFocusInside = false;

  // ==========================================================================
  // 3. STORAGE LAYER & RESILIENCE
  // ==========================================================================

  function isStorageAvailable() {
    try {
      const testKey = '__arch_storage_test__';
      localStorage.setItem(testKey, testKey);
      localStorage.removeItem(testKey);
      return true;
    } catch (e) {
      return false;
    }
  }

  function showStorageError() {
    if (storageErrorEl) storageErrorEl.hidden = false;
  }

  function hideStorageError() {
    if (storageErrorEl) storageErrorEl.hidden = true;
  }

  function loadTasksFromStorage() {
    if (!isStorageAvailable()) {
      showStorageError();
      return [];
    }

    try {
      const serialized = localStorage.getItem(STORAGE_TASKS_KEY);
      if (!serialized) {
        hideStorageError();
        return [];
      }
      const parsed = JSON.parse(serialized);
      if (Array.isArray(parsed)) {
        // Validate each task object structure
        const validTasks = parsed.filter(
          (t) =>
            t &&
            typeof t.id === 'string' &&
            typeof t.title === 'string' &&
            typeof t.completed === 'boolean'
        );
        hideStorageError();
        return validTasks;
      }
      // If parsed was not an array (e.g. malformed JSON primitive), reset gracefully
      return [];
    } catch (e) {
      console.warn('Malformed or unreadable task data in localStorage; defaulting to empty list:', e);
      return [];
    }
  }

  function saveTasksToStorage() {
    if (!isStorageAvailable()) {
      showStorageError();
      return false;
    }

    try {
      localStorage.setItem(STORAGE_TASKS_KEY, JSON.stringify(tasks));
      hideStorageError();
      return true;
    } catch (e) {
      console.warn('Unable to save tasks to storage:', e);
      showStorageError();
      return false;
    }
  }

  // ==========================================================================
  // 4. THEME SWITCH & PREFERENCES
  // ==========================================================================

  function getInitialTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_KEY);
      if (saved === 'dark' || saved === 'light') {
        return saved;
      }
    } catch (e) {
      // Storage restricted
    }
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  const SUN_ICON_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;
  const MOON_ICON_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;

  function applyTheme(theme, save = false) {
    const isDark = theme === 'dark';
    htmlElement.setAttribute('data-theme', theme);

    if (themeIcon && themeLabel && themeToggleBtn) {
      if (isDark) {
        themeIcon.innerHTML = SUN_ICON_SVG;
        themeLabel.textContent = 'Light mode';
        themeToggleBtn.setAttribute('aria-label', 'Switch to light theme');
      } else {
        themeIcon.innerHTML = MOON_ICON_SVG;
        themeLabel.textContent = 'Dark mode';
        themeToggleBtn.setAttribute('aria-label', 'Switch to dark theme');
      }
    }

    if (save && isStorageAvailable()) {
      try {
        localStorage.setItem(STORAGE_THEME_KEY, theme);
        announce(`Theme changed to ${theme} mode`);
      } catch (e) {
        console.warn('Unable to save theme preference:', e);
      }
    }
  }

  function toggleTheme() {
    const currentTheme = htmlElement.getAttribute('data-theme') || 'light';
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme, true);
  }

  // ==========================================================================
  // 5. ACCESSIBLE ANNOUNCEMENTS & UTILITIES
  // ==========================================================================

  function announce(message) {
    if (srAnnouncer) {
      srAnnouncer.textContent = '';
      setTimeout(() => {
        srAnnouncer.textContent = message;
      }, 50);
    }
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function generateUniqueId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return 'task-' + crypto.randomUUID();
    }
    return 'task-' + Date.now() + '-' + Math.random().toString(36).slice(2, 9);
  }

  // ==========================================================================
  // 6. TASK CRUD ACTIONS & FOCUS MANAGEMENT
  // ==========================================================================

  function addTask(title) {
    const trimmed = title.trim();
    if (!trimmed) {
      showInputError('Please enter a task title.');
      taskInput.focus();
      return false;
    }

    hideInputError();
    const newTask = {
      id: generateUniqueId(),
      title: trimmed,
      completed: false,
      createdAt: Date.now(),
    };

    tasks.push(newTask);
    saveTasksToStorage();
    render();
    announce(`Task "${newTask.title}" added.`);
    taskInput.value = '';
    taskInput.focus();
    return true;
  }

  function toggleTaskCompletion(taskId) {
    // Record index in current filtered view before state change
    const filteredBefore = getFilteredTasks();
    const taskIndexInFiltered = filteredBefore.findIndex((t) => t.id === taskId);

    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    task.completed = !task.completed;
    saveTasksToStorage();
    render();
    announce(`Task "${task.title}" marked as ${task.completed ? 'completed' : 'active'}.`);

    // Focus preservation: If the task disappears from view (Active or Completed filter),
    // ensure keyboard focus moves gracefully to the next sensible control
    if (currentFilter !== 'all') {
      const filteredAfter = getFilteredTasks();
      if (filteredAfter.length > 0) {
        const nextIndex = Math.min(taskIndexInFiltered, filteredAfter.length - 1);
        const targetTask = filteredAfter[Math.max(0, nextIndex)];
        const targetRow = document.getElementById(`task-row-${targetTask.id}`);
        if (targetRow) {
          const focusTarget = targetRow.querySelector('.task-checkbox') || targetRow.querySelector('.edit-btn');
          if (focusTarget) focusTarget.focus();
        }
      } else {
        // No items remaining in this filter view - move focus to the active filter button
        const activeFilterBtn = document.querySelector(`.filter-btn[data-filter="${currentFilter}"]`);
        if (activeFilterBtn) activeFilterBtn.focus();
      }
    } else {
      // In 'all' filter, keep focus on the same task's checkbox
      const row = document.getElementById(`task-row-${taskId}`);
      if (row) {
        const checkbox = row.querySelector('.task-checkbox');
        if (checkbox) checkbox.focus();
      }
    }
  }

  function deleteTask(taskId) {
    const index = tasks.findIndex((t) => t.id === taskId);
    if (index === -1) return;

    const [deleted] = tasks.splice(index, 1);
    saveTasksToStorage();

    // Trigger Undo Banner (8-second window, pauses on hover/focus, replaces previous offer)
    triggerUndoOffer(deleted, index);

    render();
    announce(`Task "${deleted.title}" deleted. Undo is available for 8 seconds.`);

    // Focus nearby control so keyboard focus is not lost
    const remainingTasks = getFilteredTasks();
    if (remainingTasks.length > 0) {
      const nextIndex = Math.min(index, remainingTasks.length - 1);
      const nextId = remainingTasks[nextIndex].id;
      const nextRow = document.getElementById(`task-row-${nextId}`);
      if (nextRow) {
        const focusTarget = nextRow.querySelector('.edit-btn') || nextRow.querySelector('.task-checkbox');
        if (focusTarget) focusTarget.focus();
      }
    } else {
      taskInput.focus();
    }
  }

  function startEditingTask(taskId) {
    editingTaskId = taskId;
    render();

    // Set focus to the edit input with cursor at end
    const editInput = document.getElementById(`edit-input-${taskId}`);
    if (editInput) {
      editInput.focus();
      const valLen = editInput.value.length;
      editInput.setSelectionRange(valLen, valLen);
    }
  }

  function saveTaskEdit(taskId, newTitle) {
    const trimmed = newTitle.trim();
    const errorEl = document.getElementById(`edit-error-${taskId}`);

    if (!trimmed) {
      if (errorEl) {
        errorEl.textContent = 'Task title cannot be empty.';
        errorEl.hidden = false;
      }
      const editInput = document.getElementById(`edit-input-${taskId}`);
      if (editInput) editInput.focus();
      return;
    }

    const task = tasks.find((t) => t.id === taskId);
    if (task) {
      task.title = trimmed;
      saveTasksToStorage();
      announce(`Task "${task.title}" updated.`);
    }

    editingTaskId = null;
    render();

    // Return focus to the task's edit button
    const row = document.getElementById(`task-row-${taskId}`);
    if (row) {
      const editBtn = row.querySelector('.edit-btn');
      if (editBtn) editBtn.focus();
    }
  }

  function cancelTaskEdit(taskId) {
    editingTaskId = null;
    render();
    announce('Editing canceled.');

    // Return focus to the task's edit button
    const row = document.getElementById(`task-row-${taskId}`);
    if (row) {
      const editBtn = row.querySelector('.edit-btn');
      if (editBtn) editBtn.focus();
    }
  }

  // ==========================================================================
  // 7. UNDO MANAGER (8-Second Timer with Pause on Hover/Focus)
  // ==========================================================================

  function triggerUndoOffer(task, originalIndex) {
    // If an existing undo is active, replace it immediately
    clearUndoTimer();

    lastDeletedTask = task;
    lastDeletedIndex = originalIndex;
    undoRemainingTime = UNDO_DURATION_MS;
    isUndoPaused = false;
    isPointerOverToast = false;
    isToastFocusInside = false;

    if (toastMessage) {
      const displayTitle = task.title.length > 28 ? task.title.slice(0, 25) + '...' : task.title;
      toastMessage.textContent = `Task "${displayTitle}" deleted`;
    }

    toastRegion.hidden = false;
    startUndoTimer(undoRemainingTime);
  }

  function startUndoTimer(duration) {
    clearTimeout(undoTimeoutId);
    undoStartTime = Date.now();
    undoRemainingTime = duration;
    undoTimeoutId = setTimeout(dismissUndoOffer, duration);
  }

  function clearUndoTimer() {
    if (undoTimeoutId) {
      clearTimeout(undoTimeoutId);
      undoTimeoutId = null;
    }
  }

  function pauseUndoTimer() {
    if (!isUndoPaused && toastRegion && !toastRegion.hidden) {
      clearUndoTimer();
      const elapsed = Date.now() - undoStartTime;
      undoRemainingTime = Math.max(0, undoRemainingTime - elapsed);
      isUndoPaused = true;
    }
  }

  function resumeUndoTimer() {
    // Only resume if neither pointer is over nor keyboard focus is inside
    if (isUndoPaused && !isPointerOverToast && !isToastFocusInside && undoRemainingTime > 0) {
      isUndoPaused = false;
      startUndoTimer(undoRemainingTime);
    }
  }

  function dismissUndoOffer() {
    clearUndoTimer();
    toastRegion.hidden = true;
    lastDeletedTask = null;
    lastDeletedIndex = -1;
  }

  function executeUndo() {
    if (!lastDeletedTask) return;

    const restoredTask = lastDeletedTask;
    const targetIndex = Math.min(Math.max(0, lastDeletedIndex), tasks.length);

    tasks.splice(targetIndex, 0, restoredTask);
    saveTasksToStorage();
    dismissUndoOffer();
    render();

    announce(`Task "${restoredTask.title}" restored.`);

    // Focus restored task row edit button
    const restoredRow = document.getElementById(`task-row-${restoredTask.id}`);
    if (restoredRow) {
      const editBtn = restoredRow.querySelector('.edit-btn') || restoredRow.querySelector('.task-checkbox');
      if (editBtn) editBtn.focus();
    } else {
      taskInput.focus();
    }
  }

  // ==========================================================================
  // 8. FILTER & COUNT LOGIC
  // ==========================================================================

  function getFilteredTasks() {
    if (currentFilter === 'active') {
      return tasks.filter((t) => !t.completed);
    }
    if (currentFilter === 'completed') {
      return tasks.filter((t) => t.completed);
    }
    return tasks;
  }

  function updateTaskCounter() {
    if (!taskCountEl) return;
    // Always shows total unfinished tasks across the entire list, including in Completed view
    const unfinishedTotal = tasks.filter((t) => !t.completed).length;
    if (unfinishedTotal === 1) {
      taskCountEl.textContent = '1 task left';
    } else {
      taskCountEl.textContent = `${unfinishedTotal} tasks left`;
    }
  }

  function setFilter(newFilter) {
    if (newFilter !== 'all' && newFilter !== 'active' && newFilter !== 'completed') return;
    currentFilter = newFilter;

    filterBtns.forEach((btn) => {
      const isTarget = btn.getAttribute('data-filter') === newFilter;
      btn.classList.toggle('is-active', isTarget);
      btn.setAttribute('aria-pressed', isTarget ? 'true' : 'false');
    });

    render();
    const count = tasks.filter((t) => !t.completed).length;
    announce(`Showing ${newFilter} tasks. ${count} task${count === 1 ? '' : 's'} left.`);
  }

  // ==========================================================================
  // 9. RENDERING
  // ==========================================================================

  function render() {
    updateTaskCounter();

    const filtered = getFilteredTasks();
    taskListEl.innerHTML = '';

    // Handle Empty States
    if (filtered.length === 0) {
      emptyStateEl.classList.remove('is-hidden');
      if (tasks.length === 0) {
        // Entire list is empty
        emptyStateText.textContent = 'Add your first task';
        emptyStateSubtext.textContent = 'Stay organized and get things done.';
      } else if (currentFilter === 'active') {
        // Active filter has no tasks
        emptyStateText.textContent = 'No active tasks';
        emptyStateSubtext.textContent = 'All tasks are completed! Great work.';
      } else if (currentFilter === 'completed') {
        // Completed filter has no tasks
        emptyStateText.textContent = 'No completed tasks yet';
        emptyStateSubtext.textContent = 'Complete a task to see it here.';
      }
      return;
    }

    emptyStateEl.classList.add('is-hidden');

    filtered.forEach((task, index) => {
      const displayNumber = index + 1;
      const li = document.createElement('li');
      li.id = `task-row-${task.id}`;
      li.className = `task-item ${task.completed ? 'is-completed' : ''}`;

      if (editingTaskId === task.id) {
        // Inline Edit Mode
        li.classList.add('is-editing');
        li.innerHTML = `
          <form class="task-edit-form" id="edit-form-${task.id}" novalidate>
            <div class="task-edit-row">
              <input
                type="text"
                id="edit-input-${task.id}"
                class="task-edit-input"
                value="${escapeHtml(task.title)}"
                maxlength="250"
                aria-label="Edit task title"
              >
              <div class="task-edit-end">
                <div class="task-edit-actions">
                  <button type="submit" class="btn btn-primary save-btn" id="save-btn-${task.id}">Save</button>
                  <button type="button" class="btn btn-secondary cancel-btn" id="cancel-btn-${task.id}">Cancel</button>
                </div>
                <span class="task-serial" aria-hidden="true">${displayNumber}</span>
              </div>
            </div>
            <div id="edit-error-${task.id}" class="edit-error" role="alert" hidden></div>
          </form>
        `;

        const editForm = li.querySelector(`#edit-form-${task.id}`);
        const editInput = li.querySelector(`#edit-input-${task.id}`);
        const cancelBtn = li.querySelector(`#cancel-btn-${task.id}`);
        const editError = li.querySelector(`#edit-error-${task.id}`);

        editForm.addEventListener('submit', (e) => {
          e.preventDefault();
          saveTaskEdit(task.id, editInput.value);
        });

        editInput.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            cancelTaskEdit(task.id);
          }
        });

        editInput.addEventListener('input', () => {
          if (editError && !editError.hidden) {
            editError.textContent = '';
            editError.hidden = true;
          }
        });

        cancelBtn.addEventListener('click', () => {
          cancelTaskEdit(task.id);
        });
      } else {
        // Normal Display Mode
        li.innerHTML = `
          <div class="task-main">
            <label class="task-checkbox-label" for="check-${task.id}">
              <input
                type="checkbox"
                id="check-${task.id}"
                class="task-checkbox"
                ${task.completed ? 'checked' : ''}
                aria-label="Mark '${escapeHtml(task.title)}' as ${task.completed ? 'incomplete' : 'complete'}"
              >
            </label>
            <span class="task-text">${escapeHtml(task.title)}</span>
          </div>
          <div class="task-end">
            <div class="task-actions">
              <button
                type="button"
                class="btn btn-secondary edit-btn"
                data-id="${task.id}"
                aria-label="Edit '${escapeHtml(task.title)}'"
              >
                Edit
              </button>
              <button
                type="button"
                class="btn btn-danger delete-btn"
                data-id="${task.id}"
                aria-label="Delete '${escapeHtml(task.title)}'"
              >
                Delete
              </button>
            </div>
            <span class="task-serial" aria-hidden="true">${displayNumber}</span>
          </div>
        `;

        const checkbox = li.querySelector('.task-checkbox');
        const editBtn = li.querySelector('.edit-btn');
        const deleteBtn = li.querySelector('.delete-btn');

        checkbox.addEventListener('change', () => {
          toggleTaskCompletion(task.id);
        });

        editBtn.addEventListener('click', () => {
          startEditingTask(task.id);
        });

        deleteBtn.addEventListener('click', () => {
          deleteTask(task.id);
        });
      }

      taskListEl.appendChild(li);
    });
  }

  // ==========================================================================
  // 10. FORM VALIDATION HELPERS
  // ==========================================================================

  function showInputError(msg) {
    if (inputError) {
      inputError.textContent = msg;
      inputError.hidden = false;
    }
  }

  function hideInputError() {
    if (inputError) {
      inputError.textContent = '';
      inputError.hidden = true;
    }
  }

  // ==========================================================================
  // 11. EVENT LISTENERS
  // ==========================================================================

  function initEventListeners() {
    // Theme Switch
    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', toggleTheme);
    }

    // System theme sync listener
    if (window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      mediaQuery.addEventListener('change', (e) => {
        try {
          const hasManual = localStorage.getItem(STORAGE_THEME_KEY);
          if (!hasManual) {
            applyTheme(e.matches ? 'dark' : 'light', false);
          }
        } catch (err) {}
      });
    }

    // Task Add Form
    if (taskForm) {
      taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        addTask(taskInput.value);
      });
    }

    if (taskInput) {
      taskInput.addEventListener('input', () => {
        if (inputError && !inputError.hidden) {
          hideInputError();
        }
      });
    }

    // Filter Buttons
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-filter');
        setFilter(filter);
      });
    });

    // Undo Banner Interactions (Pause on Hover and Focus)
    if (undoBtn) {
      undoBtn.addEventListener('click', () => {
        executeUndo();
      });
    }

    if (undoToast) {
      const onEnter = () => {
        isPointerOverToast = true;
        pauseUndoTimer();
      };
      const onLeave = () => {
        isPointerOverToast = false;
        resumeUndoTimer();
      };

      // Pointer & Mouse event listeners for cross-browser reliability
      undoToast.addEventListener('pointerenter', onEnter);
      undoToast.addEventListener('pointerleave', onLeave);
      undoToast.addEventListener('mouseenter', onEnter);
      undoToast.addEventListener('mouseleave', onLeave);

      // Keyboard Focus pause / resume
      undoToast.addEventListener('focusin', () => {
        isToastFocusInside = true;
        pauseUndoTimer();
      });

      undoToast.addEventListener('focusout', (e) => {
        if (!undoToast.contains(e.relatedTarget)) {
          isToastFocusInside = false;
          resumeUndoTimer();
        }
      });
    }
  }

  // ==========================================================================
  // 12. INITIALIZATION
  // ==========================================================================

  function init() {
    // 1. Initialize Theme
    const currentTheme = getInitialTheme();
    applyTheme(currentTheme, false);

    // 2. Load Persisted Tasks (Defaults to empty list for new user)
    tasks = loadTasksFromStorage();

    // 3. Render Initial State
    render();

    // 4. Attach Event Handlers
    initEventListeners();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
