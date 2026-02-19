// State Management
let projects = [];
let tasks = [];
let teamMembers = [];
let currentPage = 'dashboard';
let editingProjectId = null;
let editingTaskId = null;
let editingMemberId = null;

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    setupEventListeners();
    loadTheme();
    renderDashboard();
    updateAllViews();
});

// Event Listeners
function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.dataset.page;
            navigateTo(page);
        });
    });

    // Menu Toggle
    document.getElementById('menuToggle').addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('active');
    });

    // Theme Toggle
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);

    // Modal Controls
    document.querySelectorAll('.close-btn, .btn-secondary').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modalId = btn.dataset.modal || e.target.closest('.modal').id;
            closeModal(modalId);
        });
    });

    // Project Actions
    document.getElementById('addProjectBtn').addEventListener('click', () => openProjectModal());
    document.getElementById('saveProjectBtn').addEventListener('click', saveProject);

    // Task Actions
    document.getElementById('addTaskBtn').addEventListener('click', () => openTaskModal());
    document.getElementById('saveTaskBtn').addEventListener('click', saveTask);

    // Team Actions
    document.getElementById('addMemberBtn').addEventListener('click', () => openMemberModal());
    document.getElementById('saveMemberBtn').addEventListener('click', saveMember);
}

// Navigation
function navigateTo(page) {
    currentPage = page;
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.page === page);
    });
    document.querySelectorAll('.page').forEach(p => {
        p.classList.toggle('active', p.id === `${page}-page`);
    });
    
    if (page === 'dashboard') renderDashboard();
    else if (page === 'projects') renderProjects();
    else if (page === 'tasks') renderTasks();
    else if (page === 'team') renderTeam();
}

// Dashboard
function renderDashboard() {
    updateMetrics();
    renderCharts();
    renderUpcomingDeadlines();
}

function updateMetrics() {
    document.getElementById('totalProjects').textContent = projects.length;
    document.getElementById('activeProjects').textContent = projects.filter(p => p.status === 'active').length;
    document.getElementById('completedProjects').textContent = projects.filter(p => p.status === 'completed').length;
    
    const overdue = tasks.filter(t => {
        return !t.completed && t.dueDate && new Date(t.dueDate) < new Date();
    }).length;
    document.getElementById('overdueTasks').textContent = overdue;
}

function renderCharts() {
    // Project Status Chart
    const projectCtx = document.getElementById('projectChart');
    if (projectCtx) {
        const statusCounts = {
            active: projects.filter(p => p.status === 'active').length,
            completed: projects.filter(p => p.status === 'completed').length,
            'on-hold': projects.filter(p => p.status === 'on-hold').length
        };

        new Chart(projectCtx, {
            type: 'doughnut',
            data: {
                labels: ['Active', 'Completed', 'On Hold'],
                datasets: [{
                    data: [statusCounts.active, statusCounts.completed, statusCounts['on-hold']],
                    backgroundColor: ['#48bb78', '#4299e1', '#ed8936']
                }]
            },
            options: { responsive: true, maintainAspectRatio: true }
        });
    }

    // Task Completion Chart
    const taskCtx = document.getElementById('taskChart');
    if (taskCtx) {
        const completed = tasks.filter(t => t.completed).length;
        const pending = tasks.length - completed;

        new Chart(taskCtx, {
            type: 'pie',
            data: {
                labels: ['Completed', 'Pending'],
                datasets: [{
                    data: [completed, pending],
                    backgroundColor: ['#667eea', '#f56565']
                }]
            },
            options: { responsive: true, maintainAspectRatio: true }
        });
    }
}

function renderUpcomingDeadlines() {
    const container = document.getElementById('deadlinesList');
    const upcoming = tasks
        .filter(t => !t.completed && t.dueDate)
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
        .slice(0, 5);

    if (upcoming.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No upcoming deadlines</p></div>';
        return;
    }

    container.innerHTML = upcoming.map(task => {
        const project = projects.find(p => p.id === task.projectId);
        return `
            <div class="deadline-item">
                <div class="deadline-title">${task.title}</div>
                <div class="deadline-date">📅 ${formatDate(task.dueDate)} ${project ? `• ${project.name}` : ''}</div>
            </div>
        `;
    }).join('');
}

// Projects
function renderProjects() {
    const container = document.getElementById('projectsGrid');
    
    if (projects.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-icon">📁</div><p>No projects yet. Create one to get started!</p></div>';
        return;
    }

    container.innerHTML = projects.map(project => {
        const projectTasks = tasks.filter(t => t.projectId === project.id);
        const completedTasks = projectTasks.filter(t => t.completed).length;
        const progress = projectTasks.length > 0 ? Math.round((completedTasks / projectTasks.length) * 100) : 0;
        
        const members = project.teamMembers.map(id => {
            const member = teamMembers.find(m => m.id === id);
            return member ? `<div class="team-avatar" title="${member.name}">${member.name.charAt(0)}</div>` : '';
        }).join('');

        return `
            <div class="project-card">
                <div class="project-header">
                    <div>
                        <div class="project-title">${project.name}</div>
                        <span class="project-status status-${project.status}">${project.status.replace('-', ' ')}</span>
                    </div>
                </div>
                <div class="project-desc">${project.description}</div>
                <div class="project-dates">
                    <span>📅 ${formatDate(project.startDate)}</span>
                    <span>→</span>
                    <span>📅 ${formatDate(project.endDate)}</span>
                </div>
                <div class="project-progress">
                    <div class="progress-label">
                        <span>Progress</span>
                        <span>${progress}%</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${progress}%"></div>
                    </div>
                </div>
                <div class="project-team">${members}</div>
                <div class="project-actions">
                    <button class="btn-icon" onclick="openProjectModal(${project.id})" title="Edit">✏️</button>
                    <button class="btn-icon" onclick="deleteProject(${project.id})" title="Delete">🗑️</button>
                </div>
            </div>
        `;
    }).join('');
}

function openProjectModal(id = null) {
    editingProjectId = id;
    const modal = document.getElementById('projectModal');
    const title = document.getElementById('projectModalTitle');
    
    if (id) {
        const project = projects.find(p => p.id === id);
        title.textContent = 'Edit Project';
        document.getElementById('projectId').value = project.id;
        document.getElementById('projectName').value = project.name;
        document.getElementById('projectDesc').value = project.description;
        document.getElementById('projectStartDate').value = project.startDate;
        document.getElementById('projectEndDate').value = project.endDate;
        document.getElementById('projectStatus').value = project.status;
        renderTeamSelect(project.teamMembers);
    } else {
        title.textContent = 'New Project';
        document.getElementById('projectId').value = '';
        document.getElementById('projectName').value = '';
        document.getElementById('projectDesc').value = '';
        document.getElementById('projectStartDate').value = '';
        document.getElementById('projectEndDate').value = '';
        document.getElementById('projectStatus').value = 'active';
        renderTeamSelect([]);
    }
    
    modal.classList.add('active');
}

function renderTeamSelect(selectedIds = []) {
    const container = document.getElementById('projectTeamSelect');
    container.innerHTML = '<div class="checkbox-group">' + teamMembers.map(member => `
        <label class="checkbox-item">
            <input type="checkbox" value="${member.id}" ${selectedIds.includes(member.id) ? 'checked' : ''}>
            <span>${member.name}</span>
        </label>
    `).join('') + '</div>';
}

function saveProject() {
    const name = document.getElementById('projectName').value.trim();
    const description = document.getElementById('projectDesc').value.trim();
    const startDate = document.getElementById('projectStartDate').value;
    const endDate = document.getElementById('projectEndDate').value;
    const status = document.getElementById('projectStatus').value;
    
    if (!name || !startDate || !endDate) {
        alert('Please fill in all required fields');
        return;
    }

    const selectedMembers = Array.from(document.querySelectorAll('#projectTeamSelect input:checked'))
        .map(cb => parseInt(cb.value));

    const project = {
        id: editingProjectId || Date.now(),
        name,
        description,
        startDate,
        endDate,
        status,
        teamMembers: selectedMembers,
        createdAt: editingProjectId ? projects.find(p => p.id === editingProjectId).createdAt : new Date().toISOString()
    };

    if (editingProjectId) {
        const index = projects.findIndex(p => p.id === editingProjectId);
        projects[index] = project;
    } else {
        projects.push(project);
    }

    saveData();
    closeModal('projectModal');
    updateAllViews();
}

function deleteProject(id) {
    if (confirm('Delete this project? All associated tasks will also be deleted.')) {
        projects = projects.filter(p => p.id !== id);
        tasks = tasks.filter(t => t.projectId !== id);
        saveData();
        updateAllViews();
    }
}

// Tasks
function renderTasks() {
    const container = document.getElementById('tasksList');
    
    if (tasks.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-icon">✓</div><p>No tasks yet. Create one to get started!</p></div>';
        return;
    }

    container.innerHTML = tasks.map(task => {
        const project = projects.find(p => p.id === task.projectId);
        const assignee = teamMembers.find(m => m.id === task.assigneeId);
        const isOverdue = !task.completed && task.dueDate && new Date(task.dueDate) < new Date();

        return `
            <div class="task-item">
                <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} 
                    onchange="toggleTask(${task.id})">
                <div class="task-content">
                    <div class="task-title">${task.title}</div>
                    <div class="task-meta">
                        <span class="priority-${task.priority}">⬤ ${task.priority}</span>
                        ${task.dueDate ? `<span ${isOverdue ? 'style="color: var(--danger)"' : ''}>📅 ${formatDate(task.dueDate)}</span>` : ''}
                        ${project ? `<span>📁 ${project.name}</span>` : ''}
                        ${assignee ? `<span>👤 ${assignee.name}</span>` : ''}
                    </div>
                </div>
                <div class="project-actions">
                    <button class="btn-icon" onclick="openTaskModal(${task.id})">✏️</button>
                    <button class="btn-icon" onclick="deleteTask(${task.id})">🗑️</button>
                </div>
            </div>
        `;
    }).join('');
}

function openTaskModal(id = null) {
    editingTaskId = id;
    const modal = document.getElementById('taskModal');
    const title = document.getElementById('taskModalTitle');
    
    // Populate project dropdown
    document.getElementById('taskProject').innerHTML = '<option value="">Select Project</option>' +
        projects.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
    
    // Populate assignee dropdown
    document.getElementById('taskAssignee').innerHTML = '<option value="">Unassigned</option>' +
        teamMembers.map(m => `<option value="${m.id}">${m.name}</option>`).join('');
    
    if (id) {
        const task = tasks.find(t => t.id === id);
        title.textContent = 'Edit Task';
        document.getElementById('taskId').value = task.id;
        document.getElementById('taskTitle').value = task.title;
        document.getElementById('taskDesc').value = task.description;
        document.getElementById('taskProject').value = task.projectId || '';
        document.getElementById('taskPriority').value = task.priority;
        document.getElementById('taskDueDate').value = task.dueDate || '';
        document.getElementById('taskAssignee').value = task.assigneeId || '';
    } else {
        title.textContent = 'New Task';
        document.getElementById('taskId').value = '';
        document.getElementById('taskTitle').value = '';
        document.getElementById('taskDesc').value = '';
        document.getElementById('taskProject').value = '';
        document.getElementById('taskPriority').value = 'medium';
        document.getElementById('taskDueDate').value = '';
        document.getElementById('taskAssignee').value = '';
    }
    
    modal.classList.add('active');
}

function saveTask() {
    const title = document.getElementById('taskTitle').value.trim();
    const description = document.getElementById('taskDesc').value.trim();
    const projectId = parseInt(document.getElementById('taskProject').value) || null;
    const priority = document.getElementById('taskPriority').value;
    const dueDate = document.getElementById('taskDueDate').value;
    const assigneeId = parseInt(document.getElementById('taskAssignee').value) || null;
    
    if (!title) {
        alert('Please enter a task title');
        return;
    }

    const task = {
        id: editingTaskId || Date.now(),
        title,
        description,
        projectId,
        priority,
        dueDate,
        assigneeId,
        completed: editingTaskId ? tasks.find(t => t.id === editingTaskId).completed : false,
        createdAt: editingTaskId ? tasks.find(t => t.id === editingTaskId).createdAt : new Date().toISOString()
    };

    if (editingTaskId) {
        const index = tasks.findIndex(t => t.id === editingTaskId);
        tasks[index] = task;
    } else {
        tasks.push(task);
    }

    saveData();
    closeModal('taskModal');
    updateAllViews();
}

function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        saveData();
        updateAllViews();
    }
}

function deleteTask(id) {
    if (confirm('Delete this task?')) {
        tasks = tasks.filter(t => t.id !== id);
        saveData();
        updateAllViews();
    }
}

// Team
function renderTeam() {
    const container = document.getElementById('teamGrid');
    
    if (teamMembers.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-icon">👥</div><p>No team members yet. Add one to get started!</p></div>';
        return;
    }

    container.innerHTML = teamMembers.map(member => {
        const memberTasks = tasks.filter(t => t.assigneeId === member.id);
        const completedTasks = memberTasks.filter(t => t.completed).length;
        const memberProjects = projects.filter(p => p.teamMembers.includes(member.id)).length;

        return `
            <div class="member-card">
                <div class="member-avatar">${member.name.charAt(0)}</div>
                <div class="member-name">${member.name}</div>
                <div class="member-role">${member.role}</div>
                <div class="member-email">${member.email}</div>
                <div class="member-stats">
                    <div class="member-stat">
                        <div class="stat-number">${memberProjects}</div>
                        <div class="stat-text">Projects</div>
                    </div>
                    <div class="member-stat">
                        <div class="stat-number">${memberTasks.length}</div>
                        <div class="stat-text">Tasks</div>
                    </div>
                    <div class="member-stat">
                        <div class="stat-number">${completedTasks}</div>
                        <div class="stat-text">Completed</div>
                    </div>
                </div>
                <div class="project-actions" style="margin-top: 15px; justify-content: center;">
                    <button class="btn-icon" onclick="openMemberModal(${member.id})">✏️</button>
                    <button class="btn-icon" onclick="deleteMember(${member.id})">🗑️</button>
                </div>
            </div>
        `;
    }).join('');
}

function openMemberModal(id = null) {
    editingMemberId = id;
    const modal = document.getElementById('memberModal');
    const title = document.getElementById('memberModalTitle');
    
    if (id) {
        const member = teamMembers.find(m => m.id === id);
        title.textContent = 'Edit Team Member';
        document.getElementById('memberId').value = member.id;
        document.getElementById('memberName').value = member.name;
        document.getElementById('memberEmail').value = member.email;
        document.getElementById('memberRole').value = member.role;
    } else {
        title.textContent = 'Add Team Member';
        document.getElementById('memberId').value = '';
        document.getElementById('memberName').value = '';
        document.getElementById('memberEmail').value = '';
        document.getElementById('memberRole').value = '';
    }
    
    modal.classList.add('active');
}

function saveMember() {
    const name = document.getElementById('memberName').value.trim();
    const email = document.getElementById('memberEmail').value.trim();
    const role = document.getElementById('memberRole').value.trim();
    
    if (!name || !email) {
        alert('Please fill in all required fields');
        return;
    }

    const member = {
        id: editingMemberId || Date.now(),
        name,
        email,
        role
    };

    if (editingMemberId) {
        const index = teamMembers.findIndex(m => m.id === editingMemberId);
        teamMembers[index] = member;
    } else {
        teamMembers.push(member);
    }

    saveData();
    closeModal('memberModal');
    updateAllViews();
}

function deleteMember(id) {
    if (confirm('Delete this team member?')) {
        teamMembers = teamMembers.filter(m => m.id !== id);
        projects.forEach(p => {
            p.teamMembers = p.teamMembers.filter(mid => mid !== id);
        });
        tasks.forEach(t => {
            if (t.assigneeId === id) t.assigneeId = null;
        });
        saveData();
        updateAllViews();
    }
}

// Utilities
function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function updateAllViews() {
    if (currentPage === 'dashboard') renderDashboard();
    else if (currentPage === 'projects') renderProjects();
    else if (currentPage === 'tasks') renderTasks();
    else if (currentPage === 'team') renderTeam();
}

// Theme
function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    document.getElementById('themeToggle').textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
}

function loadTheme() {
    if (localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark-mode');
        document.getElementById('themeToggle').textContent = '☀️';
    }
}

// Local Storage
function saveData() {
    localStorage.setItem('projects', JSON.stringify(projects));
    localStorage.setItem('tasks', JSON.stringify(tasks));
    localStorage.setItem('teamMembers', JSON.stringify(teamMembers));
}

function loadData() {
    try {
        projects = JSON.parse(localStorage.getItem('projects')) || [];
        tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        teamMembers = JSON.parse(localStorage.getItem('teamMembers')) || [];
    } catch (error) {
        console.error('Failed to load data:', error);
        projects = [];
        tasks = [];
        teamMembers = [];
    }
}


// Additional State
let activities = [];
let notifications = [];
let currentMonth = new Date();
let draggedTask = null;

// Enhanced Event Listeners
function setupEnhancedListeners() {
    // Global Search
    const searchInput = document.getElementById('globalSearch');
    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => performSearch(e.target.value), 300);
        });
    }

    // Notifications
    document.getElementById('notificationBtn')?.addEventListener('click', toggleNotificationPanel);
    document.getElementById('closeNotifications')?.addEventListener('click', () => {
        document.getElementById('notificationPanel').classList.remove('active');
    });

    // Export/Import
    document.getElementById('exportAllBtn')?.addEventListener('click', exportAllData);
    document.getElementById('importAllBtn')?.addEventListener('click', () => {
        document.getElementById('importFile').click();
    });
    document.getElementById('importFile')?.addEventListener('change', importAllData);

    // Kanban
    document.getElementById('kanbanProjectFilter')?.addEventListener('change', renderKanban);
    
    // Calendar
    document.getElementById('prevMonth')?.addEventListener('click', () => changeMonth(-1));
    document.getElementById('nextMonth')?.addEventListener('click', () => changeMonth(1));
    document.getElementById('todayBtn')?.addEventListener('click', () => {
        currentMonth = new Date();
        renderCalendar();
    });

    // Activity
    document.getElementById('clearActivityBtn')?.addEventListener('click', clearActivities);
}

// Call enhanced listeners
setupEnhancedListeners();

// Global Search
function performSearch(query) {
    if (!query.trim()) return;
    
    query = query.toLowerCase();
    const results = [];

    projects.forEach(p => {
        if (p.name.toLowerCase().includes(query) || p.description.toLowerCase().includes(query)) {
            results.push({ type: 'Project', title: p.name, id: p.id, page: 'projects' });
        }
    });

    tasks.forEach(t => {
        if (t.title.toLowerCase().includes(query) || t.description.toLowerCase().includes(query)) {
            results.push({ type: 'Task', title: t.title, id: t.id, page: 'tasks' });
        }
    });

    teamMembers.forEach(m => {
        if (m.name.toLowerCase().includes(query) || m.email.toLowerCase().includes(query)) {
            results.push({ type: 'Team Member', title: m.name, id: m.id, page: 'team' });
        }
    });

    showSearchResults(results);
}

function showSearchResults(results) {
    // Implementation for showing search results dropdown
    showToast(`Found ${results.length} results`);
}

// Notifications
function toggleNotificationPanel() {
    const panel = document.getElementById('notificationPanel');
    panel.classList.toggle('active');
    renderNotifications();
}

function renderNotifications() {
    const container = document.getElementById('notificationContent');
    
    if (notifications.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No notifications</p></div>';
        return;
    }

    container.innerHTML = notifications.map(notif => `
        <div class="notification-item ${notif.type}">
            <div class="notification-title">${notif.title}</div>
            <div class="notification-desc">${notif.message}</div>
            <div class="notification-time">${formatTimeAgo(notif.timestamp)}</div>
        </div>
    `).join('');
}

function addNotification(title, message, type = 'info') {
    notifications.unshift({
        id: Date.now(),
        title,
        message,
        type,
        timestamp: new Date().toISOString()
    });
    
    if (notifications.length > 50) notifications.pop();
    
    updateNotificationBadge();
    saveNotifications();
}

function updateNotificationBadge() {
    const badge = document.getElementById('notificationBadge');
    if (badge) {
        badge.textContent = notifications.length;
        badge.style.display = notifications.length > 0 ? 'block' : 'none';
    }
}

// Kanban Board
function renderKanban() {
    const filterProjectId = document.getElementById('kanbanProjectFilter')?.value;
    let filteredTasks = tasks;
    
    if (filterProjectId) {
        filteredTasks = tasks.filter(t => t.projectId === parseInt(filterProjectId));
    }

    ['todo', 'in-progress', 'review', 'done'].forEach(status => {
        const column = document.getElementById(`${status === 'in-progress' ? 'progress' : status === 'todo' ? 'todo' : status === 'review' ? 'review' : 'done'}Column`);
        const statusTasks = filteredTasks.filter(t => (t.status || 'todo') === status);
        
        if (column) {
            column.innerHTML = statusTasks.map(task => {
                const project = projects.find(p => p.id === task.projectId);
                const assignee = teamMembers.find(m => m.id === task.assigneeId);
                const tags = task.tags || [];
                
                return `
                    <div class="kanban-card" draggable="true" data-task-id="${task.id}">
                        <div class="kanban-card-title">${task.title}</div>
                        <div class="kanban-card-meta">
                            <span class="priority-${task.priority}">⬤ ${task.priority}</span>
                            ${task.dueDate ? `<span>📅 ${formatDate(task.dueDate)}</span>` : ''}
                            ${assignee ? `<span>👤 ${assignee.name}</span>` : ''}
                        </div>
                        ${tags.length > 0 ? `<div class="kanban-card-tags">${tags.map(tag => `<span class="tag">${tag}</span>`).join('')}</div>` : ''}
                    </div>
                `;
            }).join('');

            // Update count
            const countEl = document.getElementById(`${status === 'in-progress' ? 'progress' : status}Count`);
            if (countEl) countEl.textContent = statusTasks.length;

            // Add drag and drop
            setupKanbanDragDrop(column);
        }
    });

    // Populate project filter
    const filterSelect = document.getElementById('kanbanProjectFilter');
    if (filterSelect && filterSelect.options.length === 1) {
        projects.forEach(p => {
            const option = document.createElement('option');
            option.value = p.id;
            option.textContent = p.name;
            filterSelect.appendChild(option);
        });
    }
}

function setupKanbanDragDrop(column) {
    const cards = column.querySelectorAll('.kanban-card');
    
    cards.forEach(card => {
        card.addEventListener('dragstart', (e) => {
            draggedTask = parseInt(e.target.dataset.taskId);
            e.target.classList.add('dragging');
        });

        card.addEventListener('dragend', (e) => {
            e.target.classList.remove('dragging');
        });
    });

    column.addEventListener('dragover', (e) => {
        e.preventDefault();
    });

    column.addEventListener('drop', (e) => {
        e.preventDefault();
        const newStatus = column.parentElement.dataset.status;
        updateTaskStatus(draggedTask, newStatus);
    });
}

function updateTaskStatus(taskId, newStatus) {
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        const oldStatus = task.status || 'todo';
        task.status = newStatus;
        if (newStatus === 'done') task.completed = true;
        else task.completed = false;
        
        saveData();
        renderKanban();
        logActivity('update', 'task', `Moved task "${task.title}" from ${oldStatus} to ${newStatus}`);
        showToast('Task status updated');
    }
}

// Calendar
function renderCalendar() {
    const calendar = document.getElementById('calendar');
    if (!calendar) return;

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    
    document.getElementById('currentMonth').textContent = 
        currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    let calendarHTML = '<div class="calendar-header">';
    ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(day => {
        calendarHTML += `<div class="calendar-day-name">${day}</div>`;
    });
    calendarHTML += '</div><div class="calendar-grid">';

    // Previous month days
    for (let i = firstDay - 1; i >= 0; i--) {
        calendarHTML += `<div class="calendar-day other-month"><div class="calendar-day-number">${daysInPrevMonth - i}</div></div>`;
    }

    // Current month days
    const today = new Date();
    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        const dateStr = date.toISOString().split('T')[0];
        const dayTasks = tasks.filter(t => t.dueDate === dateStr);
        const isToday = date.toDateString() === today.toDateString();
        
        calendarHTML += `
            <div class="calendar-day ${isToday ? 'today' : ''} ${dayTasks.length > 0 ? 'has-tasks' : ''}">
                <div class="calendar-day-number">${day}</div>
                ${dayTasks.length > 0 ? `<div class="calendar-day-tasks">${dayTasks.length} task${dayTasks.length > 1 ? 's' : ''}</div>` : ''}
            </div>
        `;
    }

    // Next month days
    const remainingDays = 42 - (firstDay + daysInMonth);
    for (let day = 1; day <= remainingDays; day++) {
        calendarHTML += `<div class="calendar-day other-month"><div class="calendar-day-number">${day}</div></div>`;
    }

    calendarHTML += '</div>';
    calendar.innerHTML = calendarHTML;
}

function changeMonth(delta) {
    currentMonth.setMonth(currentMonth.getMonth() + delta);
    renderCalendar();
}

// Activity Log
function logActivity(action, type, description) {
    activities.unshift({
        id: Date.now(),
        action,
        type,
        description,
        timestamp: new Date().toISOString()
    });
    
    if (activities.length > 100) activities.pop();
    saveActivities();
}

function renderActivityLog() {
    const container = document.getElementById('activityTimeline');
    if (!container) return;

    if (activities.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-icon">📊</div><p>No activity yet</p></div>';
        return;
    }

    container.innerHTML = activities.map(activity => {
        const icons = { create: '➕', update: '✏️', delete: '🗑️' };
        return `
            <div class="activity-item ${activity.action}">
                <div class="activity-icon">${icons[activity.action] || '📌'}</div>
                <div class="activity-content">
                    <div class="activity-title">${activity.action.toUpperCase()} ${activity.type.toUpperCase()}</div>
                    <div class="activity-desc">${activity.description}</div>
                    <div class="activity-time">${formatTimeAgo(activity.timestamp)}</div>
                </div>
            </div>
        `;
    }).join('');
}

function clearActivities() {
    if (confirm('Clear all activity history?')) {
        activities = [];
        saveActivities();
        renderActivityLog();
        showToast('Activity history cleared');
    }
}

// Export/Import
function exportAllData() {
    const data = {
        projects,
        tasks,
        teamMembers,
        activities,
        notifications,
        exportDate: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pm-dashboard-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    
    showToast('Data exported successfully');
    logActivity('create', 'export', 'Exported all dashboard data');
}

function importAllData(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const data = JSON.parse(event.target.result);
            
            if (confirm('Import data? This will replace all existing data.')) {
                projects = data.projects || [];
                tasks = data.tasks || [];
                teamMembers = data.teamMembers || [];
                activities = data.activities || [];
                notifications = data.notifications || [];
                
                saveData();
                saveActivities();
                saveNotifications();
                updateAllViews();
                
                showToast('Data imported successfully');
                logActivity('create', 'import', 'Imported dashboard data');
            }
        } catch (error) {
            showToast('Failed to import data. Invalid file format.', 'error');
        }
    };
    reader.readAsText(file);
    e.target.value = '';
}

// Enhanced Task Save
const originalSaveTask = saveTask;
saveTask = function() {
    const tags = document.getElementById('taskTags')?.value.split(',').map(t => t.trim()).filter(t => t) || [];
    const status = document.getElementById('taskStatus')?.value || 'todo';
    
    // Call original function
    originalSaveTask();
    
    // Add tags and status to the last saved task
    if (tasks.length > 0) {
        const lastTask = tasks[0];
        lastTask.tags = tags;
        lastTask.status = status;
        saveData();
    }
};

// Toast Notifications
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideInRight 0.3s reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Utility Functions
function formatTimeAgo(timestamp) {
    const now = new Date();
    const date = new Date(timestamp);
    const seconds = Math.floor((now - date) / 1000);
    
    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
    return date.toLocaleDateString();
}

// Enhanced Navigation
const originalNavigateTo = navigateTo;
navigateTo = function(page) {
    originalNavigateTo(page);
    
    if (page === 'kanban') renderKanban();
    else if (page === 'calendar') renderCalendar();
    else if (page === 'activity') renderActivityLog();
};

// Enhanced Save/Delete with Activity Logging
const originalSaveProject = saveProject;
saveProject = function() {
    const isEdit = !!editingProjectId;
    const projectName = document.getElementById('projectName').value.trim();
    
    originalSaveProject();
    
    logActivity(isEdit ? 'update' : 'create', 'project', `${isEdit ? 'Updated' : 'Created'} project "${projectName}"`);
    addNotification(
        `Project ${isEdit ? 'Updated' : 'Created'}`,
        `Project "${projectName}" has been ${isEdit ? 'updated' : 'created'} successfully`,
        'info'
    );
};

const originalDeleteProject = deleteProject;
deleteProject = function(id) {
    const project = projects.find(p => p.id === id);
    if (project) {
        originalDeleteProject(id);
        logActivity('delete', 'project', `Deleted project "${project.name}"`);
        addNotification('Project Deleted', `Project "${project.name}" has been deleted`, 'warning');
    }
};

// Check for overdue tasks and create notifications
function checkOverdueTasks() {
    const now = new Date();
    tasks.forEach(task => {
        if (!task.completed && task.dueDate) {
            const dueDate = new Date(task.dueDate);
            if (dueDate < now && !task.notified) {
                addNotification(
                    'Overdue Task',
                    `Task "${task.title}" is overdue!`,
                    'danger'
                );
                task.notified = true;
            }
        }
    });
    saveData();
}

// Storage for new features
function saveActivities() {
    localStorage.setItem('activities', JSON.stringify(activities));
}

function loadActivities() {
    try {
        activities = JSON.parse(localStorage.getItem('activities')) || [];
    } catch (error) {
        activities = [];
    }
}

function saveNotifications() {
    localStorage.setItem('notifications', JSON.stringify(notifications));
}

function loadNotifications() {
    try {
        notifications = JSON.parse(localStorage.getItem('notifications')) || [];
    } catch (error) {
        notifications = [];
    }
}

// Enhanced initialization
const originalLoadData = loadData;
loadData = function() {
    originalLoadData();
    loadActivities();
    loadNotifications();
    updateNotificationBadge();
    checkOverdueTasks();
};

// Initialize new features
loadActivities();
loadNotifications();
updateNotificationBadge();
checkOverdueTasks();
