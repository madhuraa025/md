// Dashboard functionality
let currentUser = null;
let currentDate = new Date();
let selectedDate = new Date();
let currentFilter = 'all';
let timerInterval = null;
let timerSeconds = 25 * 60;
let isTimerRunning = false;
let currentTimerMode = 'focus'; // focus, shortBreak, longBreak
let sessionsCompleted = 0;

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    const userStr = localStorage.getItem('currentUser');
    if (!userStr) {
        window.location.href = 'index.html';
        return;
    }
    
    currentUser = JSON.parse(userStr);
    initializeDashboard();
});

function initializeDashboard() {
    // Display user greeting
    const greeting = getGreeting();
    document.getElementById('userGreeting').textContent = `${greeting}, ${currentUser.name}!`;
    
    // Display current date
    document.getElementById('currentDate').textContent = formatDate(new Date());
    
    // Load theme preference
    loadTheme();
    
    // Initialize all sections
    updateOverview();
    initializeCalendar();
    loadTodos();
    initializePomodoro();
    loadDeadlines();
    initializeStatistics();
    loadNotes();
    initializeAchievements();
    
    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const section = this.getAttribute('data-section');
            showSection(section);
        });
    });
    
    // Theme toggle
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
    
    // Logout
    document.getElementById('logoutBtn').addEventListener('click', logout);
    
    // Todo filters
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentFilter = this.getAttribute('data-filter');
            loadTodos();
        });
    });
    
    // Statistics period filters
    document.querySelectorAll('.period-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            updateStatistics();
        });
    });
    
    // Initialize toolbar features
    initializeToolbar();
}

// Utility functions
function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
}

function formatDate(date) {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
}

function showSection(section) {
    // Update navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-section') === section) {
            btn.classList.add('active');
        }
    });
    
    // Show section
    document.querySelectorAll('.content-section').forEach(sec => {
        sec.classList.remove('active');
    });
    document.getElementById(section).classList.add('active');
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('currentUser');
        window.location.href = 'index.html';
    }
}

// ===== OVERVIEW SECTION =====
function updateOverview() {
    const todos = getTodos();
    const activeTasks = todos.filter(t => !t.completed).length;
    const completedToday = todos.filter(t => {
        if (!t.completed || !t.completedAt) return false;
        const completedDate = new Date(t.completedAt);
        const today = new Date();
        return completedDate.toDateString() === today.toDateString();
    }).length;
    
    document.getElementById('activeTasks').textContent = activeTasks;
    document.getElementById('completedTasks').textContent = completedToday;
    document.getElementById('studySessions').textContent = getSessionsToday();
    document.getElementById('studyStreak').textContent = `${getStudyStreak()} days`;
}

function getSessionsToday() {
    const sessions = JSON.parse(localStorage.getItem(`sessions_${currentUser.id}`)) || [];
    const today = new Date().toDateString();
    return sessions.filter(s => new Date(s.date).toDateString() === today).length;
}

function getStudyStreak() {
    const sessions = JSON.parse(localStorage.getItem(`sessions_${currentUser.id}`)) || [];
    if (sessions.length === 0) return 0;
    
    let streak = 0;
    let checkDate = new Date();
    
    while (true) {
        const hasSession = sessions.some(s => 
            new Date(s.date).toDateString() === checkDate.toDateString()
        );
        
        if (hasSession) {
            streak++;
            checkDate.setDate(checkDate.getDate() - 1);
        } else {
            break;
        }
    }
    
    return streak;
}

// ===== CALENDAR SECTION =====
function initializeCalendar() {
    renderCalendar();
    
    document.getElementById('prevMonth').addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    });
    
    document.getElementById('nextMonth').addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    });
    
    updateSelectedDateDisplay();
}

function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    // Update month display
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                       'July', 'August', 'September', 'October', 'November', 'December'];
    document.getElementById('currentMonth').textContent = `${monthNames[month]} ${year}`;
    
    // Get first day of month and number of days
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    
    const calendarGrid = document.getElementById('calendarGrid');
    calendarGrid.innerHTML = '';
    
    // Previous month days
    for (let i = firstDay - 1; i >= 0; i--) {
        const day = daysInPrevMonth - i;
        const dayEl = createDayElement(day, true);
        calendarGrid.appendChild(dayEl);
    }
    
    // Current month days
    const today = new Date();
    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        const isToday = date.toDateString() === today.toDateString();
        const isSelected = date.toDateString() === selectedDate.toDateString();
        const hasEvents = getEventsForDate(date).length > 0;
        
        const dayEl = createDayElement(day, false, isToday, isSelected, hasEvents);
        dayEl.addEventListener('click', () => {
            selectedDate = date;
            renderCalendar();
            updateSelectedDateDisplay();
        });
        calendarGrid.appendChild(dayEl);
    }
    
    // Next month days
    const remainingDays = 42 - (firstDay + daysInMonth);
    for (let day = 1; day <= remainingDays; day++) {
        const dayEl = createDayElement(day, true);
        calendarGrid.appendChild(dayEl);
    }
}

function createDayElement(day, otherMonth, isToday = false, isSelected = false, hasEvents = false) {
    const dayEl = document.createElement('div');
    dayEl.className = 'calendar-day';
    if (otherMonth) dayEl.classList.add('other-month');
    if (isToday) dayEl.classList.add('today');
    if (isSelected) dayEl.classList.add('selected');
    if (hasEvents) dayEl.classList.add('has-event');
    dayEl.textContent = day;
    return dayEl;
}

function updateSelectedDateDisplay() {
    document.getElementById('selectedDate').textContent = formatDate(selectedDate);
    loadEvents();
}

function getEventsForDate(date) {
    const events = JSON.parse(localStorage.getItem(`events_${currentUser.id}`)) || [];
    return events.filter(e => new Date(e.date).toDateString() === date.toDateString());
}

function loadEvents() {
    const events = getEventsForDate(selectedDate);
    const eventsList = document.getElementById('eventsList');
    
    if (events.length === 0) {
        eventsList.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 20px;">No events for this date</p>';
        return;
    }
    
    eventsList.innerHTML = events.map(event => `
        <div class="event-item">
            <div class="event-info">
                <div class="event-title">${event.title}</div>
                <div class="event-time">${event.time}</div>
            </div>
            <button class="event-delete" onclick="deleteEvent('${event.id}')">Delete</button>
        </div>
    `).join('');
}

function addEvent() {
    const title = document.getElementById('eventTitle').value.trim();
    const time = document.getElementById('eventTime').value;
    
    if (!title) {
        alert('Please enter an event title');
        return;
    }
    
    const events = JSON.parse(localStorage.getItem(`events_${currentUser.id}`)) || [];
    
    const newEvent = {
        id: Date.now().toString(),
        title: title,
        time: time || 'All day',
        date: selectedDate.toISOString(),
        userId: currentUser.id
    };
    
    events.push(newEvent);
    localStorage.setItem(`events_${currentUser.id}`, JSON.stringify(events));
    
    document.getElementById('eventTitle').value = '';
    document.getElementById('eventTime').value = '';
    
    loadEvents();
    renderCalendar();
}

function deleteEvent(id) {
    const events = JSON.parse(localStorage.getItem(`events_${currentUser.id}`)) || [];
    const filtered = events.filter(e => e.id !== id);
    localStorage.setItem(`events_${currentUser.id}`, JSON.stringify(filtered));
    loadEvents();
    renderCalendar();
}

// ===== TODO SECTION =====
function getTodos() {
    return JSON.parse(localStorage.getItem(`todos_${currentUser.id}`)) || [];
}

function loadTodos() {
    let todos = getTodos();
    
    // Filter todos
    if (currentFilter === 'active') {
        todos = todos.filter(t => !t.completed);
    } else if (currentFilter === 'completed') {
        todos = todos.filter(t => t.completed);
    }
    
    const todoList = document.getElementById('todoList');
    
    if (todos.length === 0) {
        todoList.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 40px;">No tasks found</p>';
        return;
    }
    
    todoList.innerHTML = todos.map(todo => `
        <div class="todo-item ${todo.completed ? 'completed' : ''}">
            <input type="checkbox" class="todo-checkbox" ${todo.completed ? 'checked' : ''} 
                   onchange="toggleTodo('${todo.id}')">
            <div class="todo-content">
                <div class="todo-text">${todo.text}</div>
                <span class="todo-priority ${todo.priority}">${todo.priority.toUpperCase()}</span>
            </div>
            <button class="todo-delete" onclick="deleteTodo('${todo.id}')">Delete</button>
        </div>
    `).join('');
    
    updateOverview();
}

function addTodo() {
    const input = document.getElementById('todoInput');
    const priority = document.getElementById('todoPriority').value;
    const subject = document.getElementById('todoSubject').value;
    const text = input.value.trim();
    
    if (!text) {
        alert('Please enter a task');
        return;
    }
    
    const todos = getTodos();
    
    const newTodo = {
        id: Date.now().toString(),
        text: text,
        priority: priority,
        subject: subject,
        completed: false,
        createdAt: new Date().toISOString(),
        userId: currentUser.id
    };
    
    todos.push(newTodo);
    localStorage.setItem(`todos_${currentUser.id}`, JSON.stringify(todos));
    
    input.value = '';
    loadTodos();
}

function toggleTodo(id) {
    const todos = getTodos();
    const todo = todos.find(t => t.id === id);
    
    if (todo) {
        todo.completed = !todo.completed;
        if (todo.completed) {
            todo.completedAt = new Date().toISOString();
        } else {
            delete todo.completedAt;
        }
        localStorage.setItem(`todos_${currentUser.id}`, JSON.stringify(todos));
        loadTodos();
    }
}

function deleteTodo(id) {
    const todos = getTodos();
    const filtered = todos.filter(t => t.id !== id);
    localStorage.setItem(`todos_${currentUser.id}`, JSON.stringify(filtered));
    loadTodos();
}

// ===== POMODORO TIMER =====
function initializePomodoro() {
    loadPomodoroSettings();
    updateTimerDisplay();
    
    document.getElementById('startBtn').addEventListener('click', startTimer);
    document.getElementById('pauseBtn').addEventListener('click', pauseTimer);
    document.getElementById('resetBtn').addEventListener('click', resetTimer);
    
    // Settings listeners
    ['focusTime', 'shortBreak', 'longBreak'].forEach(id => {
        document.getElementById(id).addEventListener('change', () => {
            if (!isTimerRunning) {
                savePomodoroSettings();
                resetTimer();
            }
        });
    });
    
    // Load today's sessions
    updateSessionCount();
}

function loadPomodoroSettings() {
    const settings = JSON.parse(localStorage.getItem(`pomodoro_${currentUser.id}`)) || {
        focusTime: 25,
        shortBreak: 5,
        longBreak: 15
    };
    
    document.getElementById('focusTime').value = settings.focusTime;
    document.getElementById('shortBreak').value = settings.shortBreak;
    document.getElementById('longBreak').value = settings.longBreak;
}

function savePomodoroSettings() {
    const settings = {
        focusTime: parseInt(document.getElementById('focusTime').value),
        shortBreak: parseInt(document.getElementById('shortBreak').value),
        longBreak: parseInt(document.getElementById('longBreak').value)
    };
    localStorage.setItem(`pomodoro_${currentUser.id}`, JSON.stringify(settings));
}

function startTimer() {
    if (isTimerRunning) return;
    
    isTimerRunning = true;
    document.getElementById('startBtn').disabled = true;
    document.getElementById('pauseBtn').disabled = false;
    
    timerInterval = setInterval(() => {
        timerSeconds--;
        updateTimerDisplay();
        
        if (timerSeconds <= 0) {
            timerComplete();
        }
    }, 1000);
}

function pauseTimer() {
    isTimerRunning = false;
    clearInterval(timerInterval);
    document.getElementById('startBtn').disabled = false;
    document.getElementById('pauseBtn').disabled = true;
}

function resetTimer() {
    pauseTimer();
    
    const settings = JSON.parse(localStorage.getItem(`pomodoro_${currentUser.id}`)) || {
        focusTime: 25,
        shortBreak: 5,
        longBreak: 15
    };
    
    if (currentTimerMode === 'focus') {
        timerSeconds = settings.focusTime * 60;
    } else if (currentTimerMode === 'shortBreak') {
        timerSeconds = settings.shortBreak * 60;
    } else {
        timerSeconds = settings.longBreak * 60;
    }
    
    updateTimerDisplay();
}

function timerComplete() {
    pauseTimer();
    
    // Play notification sound (optional - browser will show notification)
    if (currentTimerMode === 'focus') {
        // Save completed session
        const sessions = JSON.parse(localStorage.getItem(`sessions_${currentUser.id}`)) || [];
        sessions.push({
            date: new Date().toISOString(),
            type: 'focus',
            duration: parseInt(document.getElementById('focusTime').value)
        });
        localStorage.setItem(`sessions_${currentUser.id}`, JSON.stringify(sessions));
        
        sessionsCompleted++;
        updateSessionCount();
        updateOverview();
        
        // Switch to break
        alert('Focus session complete! Time for a break.');
        currentTimerMode = sessionsCompleted % 4 === 0 ? 'longBreak' : 'shortBreak';
    } else {
        alert('Break is over! Ready for another focus session?');
        currentTimerMode = 'focus';
    }
    
    resetTimer();
}

function updateTimerDisplay() {
    const minutes = Math.floor(timerSeconds / 60);
    const seconds = timerSeconds % 60;
    
    document.getElementById('timerDisplay').textContent = 
        `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    
    // Update mode text
    const modeText = {
        'focus': 'Focus Time',
        'shortBreak': 'Short Break',
        'longBreak': 'Long Break'
    };
    document.getElementById('timerMode').textContent = modeText[currentTimerMode];
    
    // Update progress circle
    const settings = JSON.parse(localStorage.getItem(`pomodoro_${currentUser.id}`)) || {
        focusTime: 25,
        shortBreak: 5,
        longBreak: 15
    };
    
    let totalSeconds;
    if (currentTimerMode === 'focus') {
        totalSeconds = settings.focusTime * 60;
    } else if (currentTimerMode === 'shortBreak') {
        totalSeconds = settings.shortBreak * 60;
    } else {
        totalSeconds = settings.longBreak * 60;
    }
    
    const progress = (totalSeconds - timerSeconds) / totalSeconds;
    const circumference = 565.48;
    const offset = circumference * (1 - progress);
    
    document.getElementById('timerProgress').style.strokeDashoffset = offset;
}

function updateSessionCount() {
    const count = getSessionsToday();
    document.getElementById('sessionCount').textContent = count;
}

// Allow Enter key for adding todos
document.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        const activeElement = document.activeElement;
        if (activeElement.id === 'todoInput') {
            addTodo();
        } else if (activeElement.id === 'eventTitle') {
            addEvent();
        }
    }
});

// ===== THEME TOGGLE =====
function loadTheme() {
    const theme = localStorage.getItem('theme') || 'light';
    if (theme === 'dark') {
        document.body.classList.add('dark-mode');
        document.getElementById('themeToggle').textContent = '☀️';
    }
}

function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    document.getElementById('themeToggle').textContent = isDark ? '☀️' : '🌙';
}

// ===== DEADLINES =====
function getDeadlines() {
    return JSON.parse(localStorage.getItem(`deadlines_${currentUser.id}`)) || [];
}

function loadDeadlines() {
    const deadlines = getDeadlines().sort((a, b) => new Date(a.date) - new Date(b.date));
    const deadlinesList = document.getElementById('deadlinesList');
    
    if (deadlines.length === 0) {
        deadlinesList.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 40px;">No deadlines yet. Add one to get started!</p>';
        return;
    }
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    deadlinesList.innerHTML = deadlines.map(deadline => {
        const deadlineDate = new Date(deadline.date);
        deadlineDate.setHours(0, 0, 0, 0);
        const daysUntil = Math.ceil((deadlineDate - today) / (1000 * 60 * 60 * 24));
        
        let urgencyClass = '';
        let daysText = '';
        
        if (daysUntil < 0) {
            urgencyClass = 'urgent';
            daysText = 'Overdue';
        } else if (daysUntil === 0) {
            urgencyClass = 'urgent';
            daysText = 'Today!';
        } else if (daysUntil === 1) {
            urgencyClass = 'urgent';
            daysText = 'Tomorrow';
        } else if (daysUntil <= 3) {
            urgencyClass = 'urgent';
            daysText = `${daysUntil} days`;
        } else if (daysUntil <= 7) {
            urgencyClass = 'soon';
            daysText = `${daysUntil} days`;
        } else {
            daysText = `${daysUntil} days`;
        }
        
        return `
            <div class="deadline-item ${urgencyClass}">
                <div class="deadline-info">
                    <div class="deadline-title">${deadline.title}</div>
                    <div class="deadline-meta">
                        <span>📚 ${deadline.subject}</span>
                        <span>📅 ${new Date(deadline.date).toLocaleDateString()}</span>
                    </div>
                </div>
                <div class="deadline-countdown">
                    <div class="deadline-days">${daysText}</div>
                    <div class="deadline-label">until due</div>
                </div>
                <button class="deadline-delete" onclick="deleteDeadline('${deadline.id}')">Delete</button>
            </div>
        `;
    }).join('');
}

function addDeadline() {
    const title = document.getElementById('deadlineTitle').value.trim();
    const date = document.getElementById('deadlineDate').value;
    const subject = document.getElementById('deadlineSubject').value;
    
    if (!title || !date) {
        alert('Please enter both a title and date');
        return;
    }
    
    const deadlines = getDeadlines();
    
    const newDeadline = {
        id: Date.now().toString(),
        title: title,
        date: date,
        subject: subject,
        userId: currentUser.id
    };
    
    deadlines.push(newDeadline);
    localStorage.setItem(`deadlines_${currentUser.id}`, JSON.stringify(deadlines));
    
    document.getElementById('deadlineTitle').value = '';
    document.getElementById('deadlineDate').value = '';
    
    loadDeadlines();
    checkAchievements();
}

function deleteDeadline(id) {
    const deadlines = getDeadlines();
    const filtered = deadlines.filter(d => d.id !== id);
    localStorage.setItem(`deadlines_${currentUser.id}`, JSON.stringify(filtered));
    loadDeadlines();
}

// ===== STATISTICS =====
function initializeStatistics() {
    updateStatistics();
    
    // Report tabs
    document.querySelectorAll('.report-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            document.querySelectorAll('.report-tab').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            generateReport(this.getAttribute('data-report'));
        });
    });
    
    // Generate initial report
    generateReport('weekly');
}

function updateStatistics() {
    updateAnalyticsSummary();
    updateCompletionRate();
    updateProductivityHeatmap();
    drawCharts();
}

function updateAnalyticsSummary() {
    const sessions = JSON.parse(localStorage.getItem(`sessions_${currentUser.id}`)) || [];
    const todos = getTodos();
    
    // Calculate total study hours (assuming 25 min per session)
    const totalMinutes = sessions.length * 25;
    const totalHours = (totalMinutes / 60).toFixed(1);
    document.getElementById('totalStudyHours').textContent = `${totalHours}h`;
    
    // Completion rate
    const completed = todos.filter(t => t.completed).length;
    const total = todos.length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
    document.getElementById('completionRatePercent').textContent = `${rate}%`;
    
    // Productivity trend (compare last week to previous week)
    const today = new Date();
    const lastWeekSessions = sessions.filter(s => {
        const date = new Date(s.date);
        const daysAgo = Math.floor((today - date) / (1000 * 60 * 60 * 24));
        return daysAgo <= 7;
    }).length;
    
    const prevWeekSessions = sessions.filter(s => {
        const date = new Date(s.date);
        const daysAgo = Math.floor((today - date) / (1000 * 60 * 60 * 24));
        return daysAgo > 7 && daysAgo <= 14;
    }).length;
    
    let trendText = '→';
    if (lastWeekSessions > prevWeekSessions) {
        trendText = `↑ ${((lastWeekSessions - prevWeekSessions) / Math.max(prevWeekSessions, 1) * 100).toFixed(0)}%`;
    } else if (lastWeekSessions < prevWeekSessions) {
        trendText = `↓ ${((prevWeekSessions - lastWeekSessions) / Math.max(prevWeekSessions, 1) * 100).toFixed(0)}%`;
    }
    document.getElementById('productivityTrend').textContent = trendText;
    
    // Average sessions per day
    const daysTracked = Math.max(1, Math.ceil((today - new Date(sessions[0]?.date || today)) / (1000 * 60 * 60 * 24)));
    const avgSessions = (sessions.length / daysTracked).toFixed(1);
    document.getElementById('avgSessionsPerDay').textContent = avgSessions;
}

function updateCompletionRate() {
    const todos = getTodos();
    const completed = todos.filter(t => t.completed).length;
    const total = todos.length;
    const active = todos.filter(t => !t.completed).length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    document.getElementById('completionRate').textContent = `${rate}%`;
    document.getElementById('totalCompleted').textContent = completed;
    document.getElementById('totalCreated').textContent = total;
    document.getElementById('totalActive').textContent = active;
    
    const circumference = 314.16;
    const offset = circumference * (1 - rate / 100);
    document.getElementById('completionCircle').style.strokeDashoffset = offset;
}

function updateProductivityHeatmap() {
    const sessions = JSON.parse(localStorage.getItem(`sessions_${currentUser.id}`)) || [];
    const container = document.getElementById('heatmapContainer');
    
    // Last 28 days (4 weeks)
    const days = [];
    for (let i = 27; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toDateString();
        const sessionsCount = sessions.filter(s => new Date(s.date).toDateString() === dateStr).length;
        
        let level = 0;
        if (sessionsCount > 0) level = 1;
        if (sessionsCount >= 2) level = 2;
        if (sessionsCount >= 4) level = 3;
        if (sessionsCount >= 6) level = 4;
        if (sessionsCount >= 8) level = 5;
        
        days.push({ date: dateStr, level: level, count: sessionsCount });
    }
    
    container.innerHTML = days.map(day => 
        `<div class="heatmap-day level-${day.level}" title="${day.date}: ${day.count} sessions"></div>`
    ).join('');
}

function drawCharts() {
    // Draw all charts
    drawPerformanceTrendChart();
    drawSubjectTimeChart();
    drawSessionsChart();
}

function drawPerformanceTrendChart() {
    const canvas = document.getElementById('performanceTrendChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = canvas.offsetHeight;
    
    ctx.clearRect(0, 0, width, height);
    
    const sessions = JSON.parse(localStorage.getItem(`sessions_${currentUser.id}`)) || [];
    const todos = getTodos();
    
    // Get last 30 days data
    const days = [];
    for (let i = 29; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toDateString();
        
        const daySessions = sessions.filter(s => new Date(s.date).toDateString() === dateStr).length;
        const dayCompleted = todos.filter(t => t.completedAt && new Date(t.completedAt).toDateString() === dateStr).length;
        
        days.push({ 
            date: date.getDate(), 
            sessions: daySessions,
            completed: dayCompleted
        });
    }
    
    const maxValue = Math.max(...days.map(d => Math.max(d.sessions, d.completed)), 1);
    const padding = 40;
    const chartHeight = height - padding * 2;
    const chartWidth = width - padding * 2;
    const stepX = chartWidth / (days.length - 1);
    
    // Draw grid lines
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.2)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
        const y = padding + (chartHeight / 5) * i;
        ctx.beginPath();
        ctx.moveTo(padding, y);
        ctx.lineTo(width - padding, y);
        ctx.stroke();
    }
    
    // Draw sessions line
    ctx.strokeStyle = '#8b5cf6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    days.forEach((day, i) => {
        const x = padding + stepX * i;
        const y = padding + chartHeight - (day.sessions / maxValue) * chartHeight;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });
    ctx.stroke();
    
    // Draw completed tasks line
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 3;
    ctx.beginPath();
    days.forEach((day, i) => {
        const x = padding + stepX * i;
        const y = padding + chartHeight - (day.completed / maxValue) * chartHeight;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });
    ctx.stroke();
    
    // Draw legend
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#8b5cf6';
    ctx.fillText('● Focus Sessions', padding, 20);
    ctx.fillStyle = '#10b981';
    ctx.fillText('● Tasks Completed', padding + 120, 20);
    
    // Draw axis labels
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'center';
    const labelStep = Math.floor(days.length / 6);
    for (let i = 0; i < days.length; i += labelStep) {
        const x = padding + stepX * i;
        ctx.fillText(days[i].date.toString(), x, height - 10);
    }
}

function drawSubjectTimeChart() {
    const canvas = document.getElementById('subjectTimeChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = canvas.offsetHeight;
    
    ctx.clearRect(0, 0, width, height);
    
    const todos = getTodos();
    const sessions = JSON.parse(localStorage.getItem(`sessions_${currentUser.id}`)) || [];
    
    // Calculate time and tasks per subject
    const subjects = {};
    const subjectColors = {
        'Math': '#6366f1',
        'Science': '#8b5cf6',
        'English': '#ec4899',
        'History': '#f59e0b',
        'Other': '#64748b'
    };
    
    ['Math', 'Science', 'English', 'History', 'Other'].forEach(subject => {
        const subjectTodos = todos.filter(t => t.subject === subject);
        const completedTodos = subjectTodos.filter(t => t.completed).length;
        // Estimate: each completed task = 1 session (~25 min)
        subjects[subject] = {
            tasks: subjectTodos.length,
            completed: completedTodos,
            hours: (completedTodos * 0.42).toFixed(1) // 25 min = 0.42 hours
        };
    });
    
    const subjectList = Object.entries(subjects).sort((a, b) => b[1].completed - a[1].completed);
    const maxHours = Math.max(...subjectList.map(s => parseFloat(s[1].hours)), 1);
    
    const barHeight = 40;
    const barSpacing = 20;
    const padding = 60;
    
    subjectList.forEach((subject, i) => {
        const [name, data] = subject;
        const y = padding + i * (barHeight + barSpacing);
        const barWidth = (parseFloat(data.hours) / maxHours) * (width - padding * 2);
        
        // Draw bar
        ctx.fillStyle = subjectColors[name];
        ctx.fillRect(padding, y, barWidth, barHeight);
        
        // Draw label
        ctx.fillStyle = '#64748b';
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(name, padding - 10, y + barHeight / 2 + 5);
        
        // Draw value
        ctx.fillStyle = '#1e293b';
        ctx.textAlign = 'left';
        ctx.fillText(`${data.hours}h`, padding + barWidth + 10, y + barHeight / 2 + 5);
    });
    
    // Update subject breakdown
    const breakdown = document.getElementById('subjectBreakdown');
    breakdown.innerHTML = subjectList.map(([name, data]) => `
        <div class="subject-item">
            <span class="subject-name">${name}</span>
            <div class="subject-stats">
                <span>⏱️ ${data.hours}h</span>
                <span>✓ ${data.completed}/${data.tasks}</span>
            </div>
        </div>
    `).join('');
}

function drawStudyTimeChart() {
    const canvas = document.getElementById('studyTimeChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = canvas.offsetHeight;
    
    ctx.clearRect(0, 0, width, height);
    
    // Mock data - in a real app, calculate from actual session data
    const subjects = ['Math', 'Science', 'English', 'History', 'Other'];
    const hours = [5, 4, 3, 2, 1];
    const maxHours = Math.max(...hours);
    
    const barWidth = width / subjects.length - 20;
    const maxBarHeight = height - 60;
    
    subjects.forEach((subject, i) => {
        const x = i * (width / subjects.length) + 10;
        const barHeight = (hours[i] / maxHours) * maxBarHeight;
        const y = height - barHeight - 30;
        
        // Draw bar
        ctx.fillStyle = '#6366f1';
        ctx.fillRect(x, y, barWidth, barHeight);
        
        // Draw label
        ctx.fillStyle = '#64748b';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(subject, x + barWidth / 2, height - 10);
        
        // Draw value
        ctx.fillStyle = '#1e293b';
        ctx.fillText(`${hours[i]}h`, x + barWidth / 2, y - 5);
    });
}

function drawSessionsChart() {
    const canvas = document.getElementById('sessionsChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = canvas.offsetHeight;
    
    ctx.clearRect(0, 0, width, height);
    
    // Last 7 days
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const sessions = JSON.parse(localStorage.getItem(`sessions_${currentUser.id}`)) || [];
    
    const sessionsPerDay = days.map((day, i) => {
        const date = new Date();
        date.setDate(date.getDate() - (6 - i));
        const dateStr = date.toDateString();
        return sessions.filter(s => new Date(s.date).toDateString() === dateStr).length;
    });
    
    const maxSessions = Math.max(...sessionsPerDay, 1);
    const barWidth = width / days.length - 20;
    const maxBarHeight = height - 60;
    
    days.forEach((day, i) => {
        const x = i * (width / days.length) + 10;
        const barHeight = (sessionsPerDay[i] / maxSessions) * maxBarHeight;
        const y = height - barHeight - 30;
        
        // Draw bar
        ctx.fillStyle = '#8b5cf6';
        ctx.fillRect(x, y, barWidth, barHeight);
        
        // Draw label
        ctx.fillStyle = '#64748b';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(day, x + barWidth / 2, height - 10);
        
        // Draw value
        ctx.fillStyle = '#1e293b';
        ctx.fillText(sessionsPerDay[i].toString(), x + barWidth / 2, y - 5);
    });
}

// ===== NOTES =====
function getNotes() {
    return JSON.parse(localStorage.getItem(`notes_${currentUser.id}`)) || [];
}

function loadNotes() {
    const notes = getNotes();
    const notesGrid = document.getElementById('notesGrid');
    
    if (notes.length === 0) {
        notesGrid.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 40px; grid-column: 1/-1;">No notes yet. Create your first note!</p>';
        return;
    }
    
    notesGrid.innerHTML = notes.map(note => `
        <div class="note-card">
            <div class="note-header">
                <div>
                    <div class="note-title">${note.title}</div>
                    <span class="note-subject">${note.subject}</span>
                </div>
            </div>
            <div class="note-content">${note.content.substring(0, 150)}${note.content.length > 150 ? '...' : ''}</div>
            <div class="note-actions">
                <button class="note-btn note-edit" onclick="editNote('${note.id}')">Edit</button>
                <button class="note-btn note-delete" onclick="deleteNote('${note.id}')">Delete</button>
            </div>
        </div>
    `).join('');
}

function toggleNoteForm() {
    const form = document.getElementById('noteForm');
    form.classList.toggle('hidden');
    
    if (!form.classList.contains('hidden')) {
        document.getElementById('noteTitle').value = '';
        document.getElementById('noteContent').value = '';
        document.getElementById('noteTitle').focus();
    }
}

function saveNote() {
    const title = document.getElementById('noteTitle').value.trim();
    const content = document.getElementById('noteContent').value.trim();
    const subject = document.getElementById('noteSubject').value;
    
    if (!title || !content) {
        alert('Please enter both a title and content');
        return;
    }
    
    const notes = getNotes();
    
    const newNote = {
        id: Date.now().toString(),
        title: title,
        content: content,
        subject: subject,
        createdAt: new Date().toISOString(),
        userId: currentUser.id
    };
    
    notes.push(newNote);
    localStorage.setItem(`notes_${currentUser.id}`, JSON.stringify(notes));
    
    toggleNoteForm();
    loadNotes();
    addPoints(10);
    checkAchievements();
}

function editNote(id) {
    const notes = getNotes();
    const note = notes.find(n => n.id === id);
    
    if (note) {
        document.getElementById('noteTitle').value = note.title;
        document.getElementById('noteContent').value = note.content;
        document.getElementById('noteSubject').value = note.subject;
        document.getElementById('noteForm').classList.remove('hidden');
        
        // Delete old note and will save as new when user clicks save
        deleteNote(id);
    }
}

function deleteNote(id) {
    const notes = getNotes();
    const filtered = notes.filter(n => n.id !== id);
    localStorage.setItem(`notes_${currentUser.id}`, JSON.stringify(filtered));
    loadNotes();
}

// ===== ACHIEVEMENTS =====
const badges = [
    { id: 'first_task', name: 'First Steps', description: 'Complete your first task', icon: '🎯', requirement: 'completedTasks', value: 1 },
    { id: 'task_master', name: 'Task Master', description: 'Complete 10 tasks', icon: '✅', requirement: 'completedTasks', value: 10 },
    { id: 'task_legend', name: 'Task Legend', description: 'Complete 50 tasks', icon: '🏆', requirement: 'completedTasks', value: 50 },
    { id: 'first_session', name: 'Focus Beginner', description: 'Complete your first study session', icon: '🎓', requirement: 'sessions', value: 1 },
    { id: 'focused', name: 'Focused Student', description: 'Complete 10 study sessions', icon: '🔥', requirement: 'sessions', value: 10 },
    { id: 'study_master', name: 'Study Master', description: 'Complete 50 study sessions', icon: '🌟', requirement: 'sessions', value: 50 },
    { id: 'streak_3', name: 'On Fire', description: '3 day study streak', icon: '🔥', requirement: 'streak', value: 3 },
    { id: 'streak_7', name: 'Unstoppable', description: '7 day study streak', icon: '💪', requirement: 'streak', value: 7 },
    { id: 'streak_30', name: 'Legendary', description: '30 day study streak', icon: '👑', requirement: 'streak', value: 30 },
    { id: 'note_taker', name: 'Note Taker', description: 'Create 5 notes', icon: '📝', requirement: 'notes', value: 5 },
    { id: 'organized', name: 'Super Organized', description: 'Have 10 active tasks', icon: '📋', requirement: 'activeTasks', value: 10 },
    { id: 'planner', name: 'Master Planner', description: 'Add 5 deadlines', icon: '📅', requirement: 'deadlines', value: 5 }
];

function initializeAchievements() {
    updateAchievements();
}

function getAchievementData() {
    return JSON.parse(localStorage.getItem(`achievements_${currentUser.id}`)) || {
        unlockedBadges: [],
        points: 0,
        level: 1
    };
}

function saveAchievementData(data) {
    localStorage.setItem(`achievements_${currentUser.id}`, JSON.stringify(data));
}

function updateAchievements() {
    const data = getAchievementData();
    const todos = getTodos();
    const sessions = JSON.parse(localStorage.getItem(`sessions_${currentUser.id}`)) || [];
    const notes = getNotes();
    const deadlines = getDeadlines();
    
    const stats = {
        completedTasks: todos.filter(t => t.completed).length,
        sessions: sessions.length,
        streak: getStudyStreak(),
        notes: notes.length,
        activeTasks: todos.filter(t => !t.completed).length,
        deadlines: deadlines.length
    };
    
    // Check each badge
    badges.forEach(badge => {
        if (!data.unlockedBadges.includes(badge.id)) {
            if (stats[badge.requirement] >= badge.value) {
                data.unlockedBadges.push(badge.id);
                data.points += 50;
                showBadgeNotification(badge);
            }
        }
    });
    
    // Calculate level
    data.level = Math.floor(data.points / 100) + 1;
    
    saveAchievementData(data);
    displayAchievements(data);
}

function displayAchievements(data) {
    document.getElementById('totalBadges').textContent = data.unlockedBadges.length;
    document.getElementById('totalPoints').textContent = data.points;
    document.getElementById('currentLevel').textContent = data.level;
    
    const currentLevelPoints = (data.level - 1) * 100;
    const nextLevelPoints = data.level * 100;
    const progressPoints = data.points - currentLevelPoints;
    const progressPercentage = (progressPoints / 100) * 100;
    
    document.getElementById('levelProgressBar').style.width = `${progressPercentage}%`;
    document.getElementById('currentPoints').textContent = progressPoints;
    document.getElementById('nextLevelPoints').textContent = 100;
    
    // Display badges
    const badgesGrid = document.getElementById('badgesGrid');
    badgesGrid.innerHTML = badges.map(badge => {
        const isUnlocked = data.unlockedBadges.includes(badge.id);
        return `
            <div class="badge-item ${isUnlocked ? '' : 'locked'}">
                <div class="badge-icon">${badge.icon}</div>
                <div class="badge-name">${badge.name}</div>
                <div class="badge-description">${badge.description}</div>
            </div>
        `;
    }).join('');
}

function addPoints(points) {
    const data = getAchievementData();
    data.points += points;
    data.level = Math.floor(data.points / 100) + 1;
    saveAchievementData(data);
    displayAchievements(data);
}

function checkAchievements() {
    updateAchievements();
}

function showBadgeNotification(badge) {
    alert(`🎉 Achievement Unlocked!\n\n${badge.icon} ${badge.name}\n${badge.description}\n\n+50 XP`);
}

// ===== REPORTS GENERATION =====
function generateReport(type) {
    const reportContent = document.getElementById('reportContent');
    const sessions = JSON.parse(localStorage.getItem(`sessions_${currentUser.id}`)) || [];
    const todos = getTodos();
    const today = new Date();
    
    let startDate, periodName;
    
    if (type === 'weekly') {
        startDate = new Date(today);
        startDate.setDate(today.getDate() - 7);
        periodName = 'This Week';
    } else {
        startDate = new Date(today);
        startDate.setDate(today.getDate() - 30);
        periodName = 'This Month';
    }
    
    // Filter data for period
    const periodSessions = sessions.filter(s => new Date(s.date) >= startDate);
    const periodCompleted = todos.filter(t => t.completedAt && new Date(t.completedAt) >= startDate);
    const periodCreated = todos.filter(t => new Date(t.createdAt) >= startDate);
    
    // Calculate metrics
    const totalSessions = periodSessions.length;
    const totalStudyHours = (totalSessions * 25 / 60).toFixed(1);
    const tasksCompleted = periodCompleted.length;
    const tasksCreated = periodCreated.length;
    const completionRate = tasksCreated > 0 ? Math.round((tasksCompleted / tasksCreated) * 100) : 0;
    
    // Best day
    const dayStats = {};
    periodSessions.forEach(s => {
        const day = new Date(s.date).toLocaleDateString();
        dayStats[day] = (dayStats[day] || 0) + 1;
    });
    const bestDay = Object.entries(dayStats).sort((a, b) => b[1] - a[1])[0];
    
    // Subject breakdown
    const subjectStats = {};
    periodCompleted.forEach(t => {
        const subject = t.subject || 'Other';
        subjectStats[subject] = (subjectStats[subject] || 0) + 1;
    });
    const topSubject = Object.entries(subjectStats).sort((a, b) => b[1] - a[1])[0];
    
    // Streak info
    const currentStreak = getStudyStreak();
    
    reportContent.innerHTML = `
        <div class="report-section">
            <h4>📊 ${periodName} Overview</h4>
            <div class="report-grid">
                <div class="report-metric">
                    <div class="report-metric-value">${totalStudyHours}</div>
                    <div class="report-metric-label">Study Hours</div>
                </div>
                <div class="report-metric">
                    <div class="report-metric-value">${totalSessions}</div>
                    <div class="report-metric-label">Focus Sessions</div>
                </div>
                <div class="report-metric">
                    <div class="report-metric-value">${tasksCompleted}</div>
                    <div class="report-metric-label">Tasks Completed</div>
                </div>
                <div class="report-metric">
                    <div class="report-metric-value">${completionRate}%</div>
                    <div class="report-metric-label">Completion Rate</div>
                </div>
            </div>
        </div>
        
        <div class="report-section">
            <h4>🎯 Performance Highlights</h4>
            <div class="achievement-highlight">
                <p><strong>Best Study Day:</strong> ${bestDay ? `${bestDay[0]} with ${bestDay[1]} sessions` : 'No data yet'}</p>
                <p><strong>Top Subject:</strong> ${topSubject ? `${topSubject[0]} (${topSubject[1]} tasks)` : 'No data yet'}</p>
                <p><strong>Current Streak:</strong> ${currentStreak} days 🔥</p>
                <p><strong>Average Daily Sessions:</strong> ${(totalSessions / (type === 'weekly' ? 7 : 30)).toFixed(1)}</p>
            </div>
        </div>
        
        <div class="report-section">
            <h4>📚 Subject Breakdown</h4>
            <div class="report-list">
                ${Object.entries(subjectStats).sort((a, b) => b[1] - a[1]).map(([subject, count]) => `
                    <div class="report-list-item">
                        <span class="report-item-label">${subject}</span>
                        <span class="report-item-value">${count} tasks completed</span>
                    </div>
                `).join('') || '<p style="text-align:center; color: var(--text-secondary); padding: 20px;">No tasks completed yet</p>'}
            </div>
        </div>
        
        <div class="report-section">
            <h4>💡 Insights & Recommendations</h4>
            <div class="report-list">
                ${generateInsights(totalSessions, completionRate, currentStreak, subjectStats)}
            </div>
        </div>
    `;
}

function generateInsights(sessions, completionRate, streak, subjectStats) {
    const insights = [];
    
    if (sessions === 0) {
        insights.push({
            icon: '🎯',
            text: 'Start your first focus session to build momentum!',
            type: 'tip'
        });
    } else if (sessions < 7) {
        insights.push({
            icon: '📈',
            text: 'Try to complete at least 2 sessions per day for better results.',
            type: 'tip'
        });
    } else {
        insights.push({
            icon: '🌟',
            text: 'Great job! You\'re maintaining consistent study habits.',
            type: 'praise'
        });
    }
    
    if (completionRate < 50) {
        insights.push({
            icon: '⚡',
            text: 'Break down large tasks into smaller, manageable chunks.',
            type: 'tip'
        });
    } else if (completionRate >= 80) {
        insights.push({
            icon: '🏆',
            text: 'Excellent completion rate! You\'re crushing your goals!',
            type: 'praise'
        });
    }
    
    if (streak === 0) {
        insights.push({
            icon: '🔥',
            text: 'Start a study streak today! Consistency is key to success.',
            type: 'tip'
        });
    } else if (streak >= 7) {
        insights.push({
            icon: '💪',
            text: `${streak} day streak! Keep up the amazing work!`,
            type: 'praise'
        });
    }
    
    const subjects = Object.keys(subjectStats);
    if (subjects.length === 1) {
        insights.push({
            icon: '📚',
            text: 'Consider diversifying your study subjects for balanced learning.',
            type: 'tip'
        });
    }
    
    return insights.map(insight => `
        <div class="report-list-item">
            <span class="report-item-label">${insight.icon} ${insight.text}</span>
        </div>
    `).join('');
}

// Update existing functions to trigger achievements
const originalAddTodo = addTodo;
addTodo = function() {
    originalAddTodo();
    addPoints(5);
};

const originalToggleTodo = toggleTodo;
toggleTodo = function(id) {
    const todos = getTodos();
    const todo = todos.find(t => t.id === id);
    const wasCompleted = todo.completed;
    
    originalToggleTodo(id);
    
    if (!wasCompleted) {
        addPoints(10);
        checkAchievements();
    }
};

// ===== BROWSER NOTIFICATIONS =====
function requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().then(permission => {
            updateNotificationButton();
            if (permission === 'granted') {
                showNotification('Notifications Enabled!', 'You will now receive study reminders');
            }
        });
    }
}

function updateNotificationButton() {
    const btn = document.getElementById('notificationStatus');
    if ('Notification' in window) {
        if (Notification.permission === 'granted') {
            btn.textContent = 'Enabled';
            btn.parentElement.style.borderColor = 'var(--success-color)';
        } else {
            btn.textContent = 'Enable';
        }
    }
}

function showNotification(title, body) {
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, {
            body: body,
            icon: '📚',
            badge: '📚'
        });
    }
}

// Update timer complete to use notifications
const originalTimerComplete = timerComplete;
timerComplete = function() {
    if (currentTimerMode === 'focus') {
        showNotification('Focus Session Complete!', 'Great work! Time for a break.');
    } else {
        showNotification('Break Over!', 'Ready for another focus session?');
    }
    originalTimerComplete();
};

// ===== EXPORT FUNCTIONS =====
function downloadCSV(data, filename) {
    const csv = data.map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

function exportTodos() {
    const todos = getTodos();
    const data = [
        ['Task', 'Subject', 'Priority', 'Status', 'Created', 'Completed'],
        ...todos.map(t => [
            t.text,
            t.subject || 'N/A',
            t.priority,
            t.completed ? 'Completed' : 'Active',
            new Date(t.createdAt).toLocaleDateString(),
            t.completedAt ? new Date(t.completedAt).toLocaleDateString() : 'N/A'
        ])
    ];
    downloadCSV(data, 'studyhub-todos.csv');
    closeModal('exportModal');
    showNotification('Export Complete', 'Todo list exported successfully!');
}

function exportCalendar() {
    const events = JSON.parse(localStorage.getItem(`events_${currentUser.id}`)) || [];
    const data = [
        ['Title', 'Date', 'Time'],
        ...events.map(e => [
            e.title,
            new Date(e.date).toLocaleDateString(),
            e.time
        ])
    ];
    downloadCSV(data, 'studyhub-calendar.csv');
    closeModal('exportModal');
    showNotification('Export Complete', 'Calendar exported successfully!');
}

function exportDeadlines() {
    const deadlines = getDeadlines();
    const data = [
        ['Title', 'Subject', 'Due Date', 'Days Until'],
        ...deadlines.map(d => {
            const daysUntil = Math.ceil((new Date(d.date) - new Date()) / (1000 * 60 * 60 * 24));
            return [
                d.title,
                d.subject,
                new Date(d.date).toLocaleDateString(),
                daysUntil
            ];
        })
    ];
    downloadCSV(data, 'studyhub-deadlines.csv');
    closeModal('exportModal');
    showNotification('Export Complete', 'Deadlines exported successfully!');
}

function exportAllData() {
    const allData = {
        user: currentUser,
        todos: getTodos(),
        events: JSON.parse(localStorage.getItem(`events_${currentUser.id}`)) || [],
        deadlines: getDeadlines(),
        notes: getNotes(),
        sessions: JSON.parse(localStorage.getItem(`sessions_${currentUser.id}`)) || [],
        achievements: getAchievementData(),
        exportDate: new Date().toISOString()
    };
    
    const json = JSON.stringify(allData, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'studyhub-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    closeModal('exportModal');
    showNotification('Export Complete', 'All data backed up successfully!');
}

// ===== VOICE RECOGNITION =====
let recognition = null;
let isListening = false;

function initializeVoiceRecognition() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';
        
        recognition.onresult = function(event) {
            const transcript = event.results[0][0].transcript.toLowerCase();
            document.getElementById('voiceTranscript').textContent = transcript;
            processVoiceCommand(transcript);
        };
        
        recognition.onerror = function(event) {
            console.error('Speech recognition error:', event.error);
            stopVoiceRecognition();
        };
        
        recognition.onend = function() {
            stopVoiceRecognition();
        };
    }
}

function toggleVoiceRecognition() {
    if (!recognition) {
        alert('Voice recognition is not supported in your browser. Please use Chrome or Edge.');
        return;
    }
    
    if (isListening) {
        stopVoiceRecognition();
    } else {
        startVoiceRecognition();
    }
}

function startVoiceRecognition() {
    recognition.start();
    isListening = true;
    document.getElementById('voiceActivateBtn').textContent = 'Listening...';
    document.getElementById('voiceActivateBtn').classList.add('listening');
    document.getElementById('voiceStatus').querySelector('p').textContent = 'Listening... Speak now';
}

function stopVoiceRecognition() {
    if (recognition && isListening) {
        recognition.stop();
    }
    isListening = false;
    document.getElementById('voiceActivateBtn').textContent = 'Start Listening';
    document.getElementById('voiceActivateBtn').classList.remove('listening');
    document.getElementById('voiceStatus').querySelector('p').textContent = 'Click to start';
}

function processVoiceCommand(command) {
    if (command.includes('add task') || command.includes('create task')) {
        const taskName = command.replace(/add task|create task/g, '').trim();
        if (taskName) {
            document.getElementById('todoInput').value = taskName;
            showSection('todos');
            closeVoiceModal();
            showNotification('Task Ready', `"${taskName}" - Click Add Task to save`);
        }
    } else if (command.includes('create note')) {
        const noteTitle = command.replace('create note', '').trim();
        if (noteTitle) {
            showSection('notes');
            toggleNoteForm();
            document.getElementById('noteTitle').value = noteTitle;
            closeVoiceModal();
            showNotification('Note Ready', `"${noteTitle}" - Add content and save`);
        }
    } else if (command.includes('start timer')) {
        showSection('pomodoro');
        if (!isTimerRunning) {
            startTimer();
        }
        closeVoiceModal();
        showNotification('Timer Started', 'Focus session has begun!');
    } else if (command.includes('stop timer') || command.includes('pause timer')) {
        if (isTimerRunning) {
            pauseTimer();
        }
        closeVoiceModal();
        showNotification('Timer Paused', 'Take a moment to rest');
    } else if (command.includes('go to calendar') || command.includes('show calendar')) {
        showSection('calendar');
        closeVoiceModal();
    } else if (command.includes('show statistics') || command.includes('show stats')) {
        showSection('statistics');
        closeVoiceModal();
    } else if (command.includes('go to overview') || command.includes('show overview')) {
        showSection('overview');
        closeVoiceModal();
    } else {
        showNotification('Command Not Recognized', 'Try: "Add task", "Start timer", or "Go to calendar"');
    }
}

function closeVoiceModal() {
    stopVoiceRecognition();
    closeModal('voiceModal');
}

// ===== KEYBOARD SHORTCUTS =====
function initializeKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        // Alt + Number for navigation
        if (e.altKey && !e.ctrlKey && !e.shiftKey) {
            switch(e.key) {
                case '1':
                    e.preventDefault();
                    showSection('overview');
                    break;
                case '2':
                    e.preventDefault();
                    showSection('calendar');
                    break;
                case '3':
                    e.preventDefault();
                    showSection('todos');
                    break;
                case '4':
                    e.preventDefault();
                    showSection('pomodoro');
                    break;
                case '5':
                    e.preventDefault();
                    showSection('deadlines');
                    break;
                case '6':
                    e.preventDefault();
                    showSection('statistics');
                    break;
                case '7':
                    e.preventDefault();
                    showSection('notes');
                    break;
                case '8':
                    e.preventDefault();
                    showSection('achievements');
                    break;
            }
        }
        
        // Ctrl combinations
        if (e.ctrlKey && !e.altKey) {
            if (e.key === 'n' && !e.shiftKey) {
                e.preventDefault();
                showSection('todos');
                document.getElementById('todoInput').focus();
            } else if (e.key === 'N' && e.shiftKey) {
                e.preventDefault();
                showSection('notes');
                toggleNoteForm();
            } else if (e.key === 'p' && !e.shiftKey) {
                e.preventDefault();
                window.print();
            } else if (e.key === 'd') {
                e.preventDefault();
                toggleTheme();
            } else if (e.key === 'V' && e.shiftKey) {
                e.preventDefault();
                openModal('voiceModal');
            }
        }
        
        // Space for timer (only when on pomodoro section and not typing)
        if (e.code === 'Space' && !e.target.matches('input, textarea')) {
            const currentSection = document.querySelector('.content-section.active');
            if (currentSection && currentSection.id === 'pomodoro') {
                e.preventDefault();
                if (isTimerRunning) {
                    pauseTimer();
                } else {
                    startTimer();
                }
            }
        }
        
        // Escape to close modals
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal:not(.hidden)').forEach(modal => {
                modal.classList.add('hidden');
            });
        }
        
        // ? for shortcuts
        if (e.key === '?' && !e.target.matches('input, textarea')) {
            e.preventDefault();
            openModal('shortcutsModal');
        }
    });
}

// ===== MODAL FUNCTIONS =====
function openModal(modalId) {
    document.getElementById(modalId).classList.remove('hidden');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
}

// ===== TOOLBAR INITIALIZATION =====
function initializeToolbar() {
    document.getElementById('exportBtn').addEventListener('click', () => openModal('exportModal'));
    document.getElementById('printBtn').addEventListener('click', () => window.print());
    document.getElementById('shortcutsBtn').addEventListener('click', () => openModal('shortcutsModal'));
    document.getElementById('notificationsBtn').addEventListener('click', requestNotificationPermission);
    document.getElementById('voiceBtn').addEventListener('click', () => openModal('voiceModal'));
    document.getElementById('categoriesBtn').addEventListener('click', () => {
        openModal('categoriesModal');
        loadCategories();
    });
    document.getElementById('accessibilityBtn').addEventListener('click', () => {
        openModal('accessibilityModal');
        loadAccessibilitySettings();
    });
    document.getElementById('customizeBtn').addEventListener('click', () => {
        openModal('customizeModal');
        loadCustomizeSettings();
    });
    
    updateNotificationButton();
    initializeVoiceRecognition();
    initializeKeyboardShortcuts();
    initializeDragAndDrop();
    loadDashboardLayout();
}

// ===== CUSTOM CATEGORIES =====
function getCategories() {
    const defaultCategories = [
        { id: 'math', name: 'Math', color: '#6366f1' },
        { id: 'science', name: 'Science', color: '#8b5cf6' },
        { id: 'english', name: 'English', color: '#ec4899' },
        { id: 'history', name: 'History', color: '#f59e0b' },
        { id: 'other', name: 'Other', color: '#64748b' }
    ];
    
    const categories = JSON.parse(localStorage.getItem(`categories_${currentUser.id}`));
    return categories || defaultCategories;
}

function saveCategories(categories) {
    localStorage.setItem(`categories_${currentUser.id}`, JSON.stringify(categories));
}

function loadCategories() {
    const categories = getCategories();
    const categoriesList = document.getElementById('categoriesList');
    
    categoriesList.innerHTML = categories.map(cat => `
        <div class="category-item" style="border-left-color: ${cat.color}">
            <div class="category-info">
                <div class="category-color-badge" style="background: ${cat.color}"></div>
                <span class="category-name">${cat.name}</span>
            </div>
            ${cat.id.startsWith('custom_') ? 
                `<button class="category-delete" onclick="deleteCategory('${cat.id}')">Delete</button>` : 
                '<span style="color: var(--text-secondary); font-size: 0.9rem;">Default</span>'}
        </div>
    `).join('');
    
    // Update all category dropdowns
    updateCategoryDropdowns();
}

function addCategory() {
    const input = document.getElementById('newCategoryInput');
    const colorInput = document.getElementById('newCategoryColor');
    const name = input.value.trim();
    const color = colorInput.value;
    
    if (!name) {
        alert('Please enter a category name');
        return;
    }
    
    const categories = getCategories();
    const newCategory = {
        id: `custom_${Date.now()}`,
        name: name,
        color: color
    };
    
    categories.push(newCategory);
    saveCategories(categories);
    
    input.value = '';
    loadCategories();
    showNotification('Category Added', `"${name}" category created successfully!`);
}

function deleteCategory(id) {
    if (confirm('Delete this category? Tasks using it will be moved to "Other".')) {
        const categories = getCategories();
        const filtered = categories.filter(c => c.id !== id);
        saveCategories(filtered);
        loadCategories();
        showNotification('Category Deleted', 'Category removed successfully');
    }
}

function updateCategoryDropdowns() {
    const categories = getCategories();
    const dropdowns = ['todoSubject', 'noteSubject', 'deadlineSubject'];
    
    dropdowns.forEach(dropdownId => {
        const dropdown = document.getElementById(dropdownId);
        if (dropdown) {
            const selectedValue = dropdown.value;
            dropdown.innerHTML = categories.map(cat => 
                `<option value="${cat.name}">${cat.name}</option>`
            ).join('');
            
            // Restore selection if it exists
            if (selectedValue && Array.from(dropdown.options).some(opt => opt.value === selectedValue)) {
                dropdown.value = selectedValue;
            }
        }
    });
}

// ===== ACCESSIBILITY =====
function loadAccessibilitySettings() {
    const settings = JSON.parse(localStorage.getItem(`accessibility_${currentUser.id}`)) || {
        fontSize: 'medium',
        highContrast: false,
        reduceMotion: false,
        dyslexicFont: false
    };
    
    // Update UI
    document.getElementById('currentFontSize').textContent = 
        settings.fontSize.charAt(0).toUpperCase() + settings.fontSize.slice(1);
    document.getElementById('highContrastToggle').checked = settings.highContrast;
    document.getElementById('reduceMotionToggle').checked = settings.reduceMotion;
    document.getElementById('dyslexicFontToggle').checked = settings.dyslexicFont;
    
    // Apply settings
    applyAccessibilitySettings(settings);
}

function applyAccessibilitySettings(settings) {
    // Font size
    document.body.classList.remove('font-small', 'font-medium', 'font-large');
    document.body.classList.add(`font-${settings.fontSize}`);
    
    // High contrast
    if (settings.highContrast) {
        document.body.classList.add('high-contrast');
    } else {
        document.body.classList.remove('high-contrast');
    }
    
    // Reduce motion
    if (settings.reduceMotion) {
        document.body.classList.add('reduce-motion');
    } else {
        document.body.classList.remove('reduce-motion');
    }
    
    // Dyslexic font
    if (settings.dyslexicFont) {
        document.body.classList.add('dyslexic-font');
    } else {
        document.body.classList.remove('dyslexic-font');
    }
}

function saveAccessibilitySetting(key, value) {
    const settings = JSON.parse(localStorage.getItem(`accessibility_${currentUser.id}`)) || {
        fontSize: 'medium',
        highContrast: false,
        reduceMotion: false,
        dyslexicFont: false
    };
    
    settings[key] = value;
    localStorage.setItem(`accessibility_${currentUser.id}`, JSON.stringify(settings));
    applyAccessibilitySettings(settings);
}

function changeFontSize(size) {
    saveAccessibilitySetting('fontSize', size);
    document.getElementById('currentFontSize').textContent = 
        size.charAt(0).toUpperCase() + size.slice(1);
    
    // Update button states
    document.querySelectorAll('.size-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
}

function toggleHighContrast() {
    const checked = document.getElementById('highContrastToggle').checked;
    saveAccessibilitySetting('highContrast', checked);
    showNotification('Settings Updated', checked ? 'High contrast enabled' : 'High contrast disabled');
}

function toggleReduceMotion() {
    const checked = document.getElementById('reduceMotionToggle').checked;
    saveAccessibilitySetting('reduceMotion', checked);
    showNotification('Settings Updated', checked ? 'Animations reduced' : 'Animations enabled');
}

function toggleDyslexicFont() {
    const checked = document.getElementById('dyslexicFontToggle').checked;
    saveAccessibilitySetting('dyslexicFont', checked);
    showNotification('Settings Updated', checked ? 'Dyslexia-friendly font enabled' : 'Default font restored');
}

// ===== DRAG AND DROP =====
let draggedElement = null;

function initializeDragAndDrop() {
    const overviewGrid = document.getElementById('overviewGrid');
    const cards = overviewGrid.querySelectorAll('.overview-card');
    
    cards.forEach(card => {
        card.addEventListener('dragstart', handleDragStart);
        card.addEventListener('dragend', handleDragEnd);
        card.addEventListener('dragover', handleDragOver);
        card.addEventListener('drop', handleDrop);
        card.addEventListener('dragenter', handleDragEnter);
        card.addEventListener('dragleave', handleDragLeave);
    });
}

function handleDragStart(e) {
    draggedElement = this;
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', this.innerHTML);
}

function handleDragEnd(e) {
    this.classList.remove('dragging');
    document.querySelectorAll('.overview-card').forEach(card => {
        card.classList.remove('drag-over');
    });
    
    saveDashboardLayout();
}

function handleDragOver(e) {
    if (e.preventDefault) {
        e.preventDefault();
    }
    e.dataTransfer.dropEffect = 'move';
    return false;
}

function handleDragEnter(e) {
    if (this !== draggedElement) {
        this.classList.add('drag-over');
    }
}

function handleDragLeave(e) {
    this.classList.remove('drag-over');
}

function handleDrop(e) {
    if (e.stopPropagation) {
        e.stopPropagation();
    }
    
    if (draggedElement !== this) {
        const overviewGrid = document.getElementById('overviewGrid');
        const allCards = [...overviewGrid.children];
        const draggedIndex = allCards.indexOf(draggedElement);
        const targetIndex = allCards.indexOf(this);
        
        if (draggedIndex < targetIndex) {
            this.parentNode.insertBefore(draggedElement, this.nextSibling);
        } else {
            this.parentNode.insertBefore(draggedElement, this);
        }
    }
    
    return false;
}

function saveDashboardLayout() {
    const overviewGrid = document.getElementById('overviewGrid');
    const order = [...overviewGrid.children].map(card => card.getAttribute('data-widget'));
    localStorage.setItem(`dashboard_layout_${currentUser.id}`, JSON.stringify(order));
}

function loadDashboardLayout() {
    const savedOrder = JSON.parse(localStorage.getItem(`dashboard_layout_${currentUser.id}`));
    if (!savedOrder) return;
    
    const overviewGrid = document.getElementById('overviewGrid');
    const cards = {};
    
    overviewGrid.querySelectorAll('.overview-card').forEach(card => {
        cards[card.getAttribute('data-widget')] = card;
    });
    
    savedOrder.forEach(widgetId => {
        if (cards[widgetId]) {
            overviewGrid.appendChild(cards[widgetId]);
        }
    });
}

function loadCustomizeSettings() {
    const visibility = JSON.parse(localStorage.getItem(`widget_visibility_${currentUser.id}`)) || {
        activeTasks: true,
        completedTasks: true,
        studySessions: true,
        studyStreak: true
    };
    
    // Update checkboxes
    Object.keys(visibility).forEach(widget => {
        const checkbox = document.getElementById(`show${widget.charAt(0).toUpperCase() + widget.slice(1)}`);
        if (checkbox) {
            checkbox.checked = visibility[widget];
        }
    });
}

function toggleWidget(widgetId) {
    const visibility = JSON.parse(localStorage.getItem(`widget_visibility_${currentUser.id}`)) || {
        activeTasks: true,
        completedTasks: true,
        studySessions: true,
        studyStreak: true
    };
    
    const checkbox = document.getElementById(`show${widgetId.charAt(0).toUpperCase() + widgetId.slice(1)}`);
    visibility[widgetId] = checkbox.checked;
    localStorage.setItem(`widget_visibility_${currentUser.id}`, JSON.stringify(visibility));
    
    // Apply visibility
    const card = document.querySelector(`[data-widget="${widgetId}"]`);
    if (card) {
        if (checkbox.checked) {
            card.classList.remove('hidden');
        } else {
            card.classList.add('hidden');
        }
    }
}

function resetDashboard() {
    if (confirm('Reset dashboard to default layout?')) {
        localStorage.removeItem(`dashboard_layout_${currentUser.id}`);
        localStorage.removeItem(`widget_visibility_${currentUser.id}`);
        
        // Reset visibility
        document.querySelectorAll('.overview-card').forEach(card => {
            card.classList.remove('hidden');
        });
        
        // Reset checkboxes
        document.querySelectorAll('.customize-section input[type="checkbox"]').forEach(cb => {
            cb.checked = true;
        });
        
        location.reload();
    }
}

// ===== COURSES SECTION =====
function getCourses() {
    return JSON.parse(localStorage.getItem(`courses_${currentUser.id}`)) || [];
}

function saveCourses(courses) {
    localStorage.setItem(`courses_${currentUser.id}`, JSON.stringify(courses));
}

function loadCourses() {
    const courses = getCourses();
    const coursesGrid = document.getElementById('coursesGrid');
    
    if (courses.length === 0) {
        coursesGrid.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 40px; grid-column: 1/-1;">No courses yet. Add your first course!</p>';
        return;
    }
    
    coursesGrid.innerHTML = courses.map(course => `
        <div class="course-card" style="border-left-color: ${course.color}">
            <div class="course-header">
                <div>
                    <div class="course-name">${course.name}</div>
                    <div class="course-code">${course.code}</div>
                </div>
            </div>
            <div class="course-details">
                <div class="course-detail-item">
                    <span>Instructor:</span>
                    <strong>${course.instructor}</strong>
                </div>
                <div class="course-detail-item">
                    <span>Credits:</span>
                    <strong>${course.credits}</strong>
                </div>
                <div class="course-detail-item">
                    <span>Tasks:</span>
                    <strong>${getCourseTasks(course.name)}</strong>
                </div>
            </div>
            <div class="course-actions">
                <button class="course-btn course-view" onclick="viewCourseDetails('${course.id}')">View</button>
                <button class="course-btn course-delete" onclick="deleteCourse('${course.id}')">Delete</button>
            </div>
        </div>
    `).join('');
    
    updateGradeCourseDropdown();
}

function toggleCourseForm() {
    const form = document.getElementById('courseForm');
    form.classList.toggle('hidden');
    if (!form.classList.contains('hidden')) {
        document.getElementById('courseName').focus();
    }
}

function saveCourse() {
    const name = document.getElementById('courseName').value.trim();
    const code = document.getElementById('courseCode').value.trim();
    const instructor = document.getElementById('instructor').value.trim();
    const credits = document.getElementById('credits').value;
    const color = document.getElementById('courseColor').value;
    
    if (!name || !code) {
        alert('Please enter course name and code');
        return;
    }
    
    const courses = getCourses();
    const newCourse = {
        id: Date.now().toString(),
        name: name,
        code: code,
        instructor: instructor || 'N/A',
        credits: parseInt(credits),
        color: color,
        userId: currentUser.id
    };
    
    courses.push(newCourse);
    saveCourses(courses);
    
    // Clear form
    document.getElementById('courseName').value = '';
    document.getElementById('courseCode').value = '';
    document.getElementById('instructor').value = '';
    document.getElementById('credits').value = '3';
    
    toggleCourseForm();
    loadCourses();
    showNotification('Course Added', `${name} added successfully!`);
}

function deleteCourse(id) {
    if (confirm('Delete this course?')) {
        const courses = getCourses();
        const filtered = courses.filter(c => c.id !== id);
        saveCourses(filtered);
        loadCourses();
        showNotification('Course Deleted', 'Course removed successfully');
    }
}

function getCourseTasks(courseName) {
    const todos = getTodos();
    return todos.filter(t => t.subject === courseName && !t.completed).length;
}

function viewCourseDetails(id) {
    const courses = getCourses();
    const course = courses.find(c => c.id === id);
    if (course) {
        alert(`Course: ${course.name}\nCode: ${course.code}\nInstructor: ${course.instructor}\nCredits: ${course.credits}`);
    }
}

// ===== GRADES SECTION =====
function getGrades() {
    return JSON.parse(localStorage.getItem(`grades_${currentUser.id}`)) || [];
}

function saveGrades(grades) {
    localStorage.setItem(`grades_${currentUser.id}`, JSON.stringify(grades));
}

function loadGrades() {
    const grades = getGrades();
    const courses = getCourses();
    const gradesTable = document.getElementById('gradesTable');
    
    // Group grades by course
    const gradesByCourse = {};
    grades.forEach(grade => {
        if (!gradesByCourse[grade.course]) {
            gradesByCourse[grade.course] = [];
        }
        gradesByCourse[grade.course].push(grade);
    });
    
    if (Object.keys(gradesByCourse).length === 0) {
        gradesTable.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 40px;">No grades yet. Add your first grade!</p>';
        calculateGPA();
        return;
    }
    
    gradesTable.innerHTML = Object.entries(gradesByCourse).map(([courseName, courseGrades]) => {
        const average = calculateCourseAverage(courseGrades);
        return `
            <div class="grade-course-section">
                <div class="grade-course-header">
                    <span class="grade-course-name">${courseName}</span>
                    <span class="grade-course-average">${average.toFixed(1)}%</span>
                </div>
                ${courseGrades.map(grade => `
                    <div class="grade-item">
                        <span class="grade-item-name">${grade.name}</span>
                        <span class="grade-score">${grade.score}/${grade.total}</span>
                        <span>${((grade.score / grade.total) * 100).toFixed(1)}%</span>
                        <span>${grade.weight}%</span>
                        <button class="course-delete" onclick="deleteGrade('${grade.id}')">Delete</button>
                    </div>
                `).join('')}
            </div>
        `;
    }).join('');
    
    calculateGPA();
}

function updateGradeCourseDropdown() {
    const courses = getCourses();
    const dropdown = document.getElementById('gradeCourse');
    dropdown.innerHTML = '<option value="">Select Course</option>' + 
        courses.map(c => `<option value="${c.name}">${c.name}</option>`).join('');
}

function addGrade() {
    const course = document.getElementById('gradeCourse').value;
    const name = document.getElementById('assignmentName').value.trim();
    const score = parseFloat(document.getElementById('assignmentScore').value);
    const total = parseFloat(document.getElementById('assignmentTotal').value);
    const weight = parseFloat(document.getElementById('assignmentWeight').value);
    
    if (!course || !name || isNaN(score) || isNaN(total)) {
        alert('Please fill all fields');
        return;
    }
    
    const grades = getGrades();
    const newGrade = {
        id: Date.now().toString(),
        course: course,
        name: name,
        score: score,
        total: total,
        weight: weight,
        userId: currentUser.id
    };
    
    grades.push(newGrade);
    saveGrades(grades);
    
    // Clear form
    document.getElementById('assignmentName').value = '';
    document.getElementById('assignmentScore').value = '';
    
    loadGrades();
    showNotification('Grade Added', `${name} grade recorded!`);
}

function deleteGrade(id) {
    const grades = getGrades();
    const filtered = grades.filter(g => g.id !== id);
    saveGrades(filtered);
    loadGrades();
}

function calculateCourseAverage(courseGrades) {
    let totalWeightedScore = 0;
    let totalWeight = 0;
    
    courseGrades.forEach(grade => {
        const percentage = (grade.score / grade.total) * 100;
        totalWeightedScore += (percentage * grade.weight);
        totalWeight += grade.weight;
    });
    
    return totalWeight > 0 ? totalWeightedScore / totalWeight : 0;
}

function calculateGPA() {
    const courses = getCourses();
    const grades = getGrades();
    
    if (courses.length === 0) {
        document.getElementById('currentGPA').textContent = '0.00';
        document.getElementById('totalCredits').textContent = '0';
        document.getElementById('totalCourses').textContent = '0';
        return;
    }
    
    let totalGradePoints = 0;
    let totalCredits = 0;
    let coursesWithGrades = 0;
    
    courses.forEach(course => {
        const courseGrades = grades.filter(g => g.course === course.name);
        if (courseGrades.length > 0) {
            const average = calculateCourseAverage(courseGrades);
            const gradePoint = percentageToGPA(average);
            totalGradePoints += gradePoint * course.credits;
            totalCredits += course.credits;
            coursesWithGrades++;
        }
    });
    
    const gpa = totalCredits > 0 ? (totalGradePoints / totalCredits) : 0;
    
    document.getElementById('currentGPA').textContent = gpa.toFixed(2);
    document.getElementById('totalCredits').textContent = totalCredits;
    document.getElementById('totalCourses').textContent = coursesWithGrades;
}

function percentageToGPA(percentage) {
    if (percentage >= 93) return 4.0;
    if (percentage >= 90) return 3.7;
    if (percentage >= 87) return 3.3;
    if (percentage >= 83) return 3.0;
    if (percentage >= 80) return 2.7;
    if (percentage >= 77) return 2.3;
    if (percentage >= 73) return 2.0;
    if (percentage >= 70) return 1.7;
    if (percentage >= 67) return 1.3;
    if (percentage >= 65) return 1.0;
    return 0.0;
}

// ===== GOALS SECTION =====
function getGoals() {
    return JSON.parse(localStorage.getItem(`goals_${currentUser.id}`)) || [];
}

function saveGoals(goals) {
    localStorage.setItem(`goals_${currentUser.id}`, JSON.stringify(goals));
}

function loadGoals() {
    const goals = getGoals();
    const goalsGrid = document.getElementById('goalsGrid');
    
    if (goals.length === 0) {
        goalsGrid.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 40px; grid-column: 1/-1;">No goals yet. Set your first study goal!</p>';
        return;
    }
    
    goalsGrid.innerHTML = goals.map(goal => {
        const progress = calculateGoalProgress(goal);
        return `
            <div class="goal-card">
                <div class="goal-header">
                    <span class="goal-type">${goal.type.charAt(0).toUpperCase() + goal.type.slice(1)}</span>
                    <button class="course-delete" onclick="deleteGoal('${goal.id}')">Delete</button>
                </div>
                <div class="goal-target">${goal.hours} hours</div>
                <div class="goal-progress-bar">
                    <div class="goal-progress-fill" style="width: ${Math.min(progress.percentage, 100)}%"></div>
                </div>
                <div class="goal-progress-text">
                    <span>${progress.current.toFixed(1)}h completed</span>
                    <span>${progress.percentage.toFixed(0)}%</span>
                </div>
                ${goal.description ? `<div class="goal-description">${goal.description}</div>` : ''}
            </div>
        `;
    }).join('');
    
    drawGoalsChart();
}

function toggleGoalForm() {
    const form = document.getElementById('goalForm');
    form.classList.toggle('hidden');
    if (!form.classList.contains('hidden')) {
        document.getElementById('goalHours').focus();
    }
}

function saveGoal() {
    const type = document.getElementById('goalType').value;
    const hours = parseFloat(document.getElementById('goalHours').value);
    const description = document.getElementById('goalDescription').value.trim();
    
    if (!hours || hours <= 0) {
        alert('Please enter a valid target hours');
        return;
    }
    
    const goals = getGoals();
    const newGoal = {
        id: Date.now().toString(),
        type: type,
        hours: hours,
        description: description,
        createdAt: new Date().toISOString(),
        userId: currentUser.id
    };
    
    goals.push(newGoal);
    saveGoals(goals);
    
    // Clear form
    document.getElementById('goalHours').value = '';
    document.getElementById('goalDescription').value = '';
    
    toggleGoalForm();
    loadGoals();
    showNotification('Goal Created', `${type} goal set for ${hours} hours!`);
}

function deleteGoal(id) {
    if (confirm('Delete this goal?')) {
        const goals = getGoals();
        const filtered = goals.filter(g => g.id !== id);
        saveGoals(filtered);
        loadGoals();
    }
}

function calculateGoalProgress(goal) {
    const sessions = JSON.parse(localStorage.getItem(`sessions_${currentUser.id}`)) || [];
    const now = new Date();
    let startDate;
    
    if (goal.type === 'daily') {
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (goal.type === 'weekly') {
        const dayOfWeek = now.getDay();
        startDate = new Date(now);
        startDate.setDate(now.getDate() - dayOfWeek);
        startDate.setHours(0, 0, 0, 0);
    } else {
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }
    
    const relevantSessions = sessions.filter(s => new Date(s.date) >= startDate);
    const totalMinutes = relevantSessions.length * 25;
    const totalHours = totalMinutes / 60;
    
    return {
        current: totalHours,
        target: goal.hours,
        percentage: (totalHours / goal.hours) * 100
    };
}

function drawGoalsChart() {
    const canvas = document.getElementById('goalsChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = canvas.offsetHeight;
    
    ctx.clearRect(0, 0, width, height);
    
    const goals = getGoals();
    if (goals.length === 0) return;
    
    const data = goals.map(g => ({
        type: g.type,
        progress: calculateGoalProgress(g)
    }));
    
    const barWidth = (width - 80) / data.length - 20;
    const maxHeight = height - 80;
    
    data.forEach((item, i) => {
        const x = 40 + i * ((width - 80) / data.length);
        const percentage = Math.min(item.progress.percentage / 100, 1);
        const barHeight = percentage * maxHeight;
        const y = height - barHeight - 40;
        
        // Draw bar
        ctx.fillStyle = item.progress.percentage >= 100 ? '#10b981' : '#6366f1';
        ctx.fillRect(x, y, barWidth, barHeight);
        
        // Draw label
        ctx.fillStyle = '#64748b';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(item.type, x + barWidth / 2, height - 20);
        
        // Draw percentage
        ctx.fillStyle = '#1e293b';
        ctx.fillText(`${item.progress.percentage.toFixed(0)}%`, x + barWidth / 2, y - 5);
    });
}

// ===== RESOURCES SECTION =====
let currentResourceFilter = 'all';

function getResources() {
    return JSON.parse(localStorage.getItem(`resources_${currentUser.id}`)) || [];
}

function saveResources(resources) {
    localStorage.setItem(`resources_${currentUser.id}`, JSON.stringify(resources));
}

function loadResources() {
    let resources = getResources();
    
    if (currentResourceFilter !== 'all') {
        resources = resources.filter(r => r.type === currentResourceFilter);
    }
    
    const resourcesGrid = document.getElementById('resourcesGrid');
    
    if (resources.length === 0) {
        resourcesGrid.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 40px; grid-column: 1/-1;">No resources found. Add your first resource!</p>';
        return;
    }
    
    const typeIcons = {
        article: '📄',
        video: '🎥',
        book: '📚',
        website: '🌐',
        document: '📝',
        other: '📦'
    };
    
    resourcesGrid.innerHTML = resources.map(resource => `
        <div class="resource-card">
            <div class="resource-header">
                <span class="resource-type-badge">${typeIcons[resource.type]}</span>
            </div>
            <div class="resource-title">${resource.title}</div>
            <span class="resource-subject">${resource.subject}</span>
            ${resource.notes ? `<div class="resource-notes">${resource.notes}</div>` : ''}
            <a href="${resource.url}" target="_blank" class="resource-url" rel="noopener noreferrer">${resource.url}</a>
            <div class="resource-actions">
                <button class="resource-btn resource-open" onclick="window.open('${resource.url}', '_blank')">Open</button>
                <button class="resource-btn resource-delete" onclick="deleteResource('${resource.id}')">Delete</button>
            </div>
        </div>
    `).join('');
    
    // Update filter buttons
    document.querySelectorAll('.resource-filter-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-type') === currentResourceFilter) {
            btn.classList.add('active');
        }
    });
}

function toggleResourceForm() {
    const form = document.getElementById('resourceForm');
    form.classList.toggle('hidden');
    if (!form.classList.contains('hidden')) {
        document.getElementById('resourceTitle').focus();
    }
}

function saveResource() {
    const title = document.getElementById('resourceTitle').value.trim();
    const url = document.getElementById('resourceUrl').value.trim();
    const type = document.getElementById('resourceType').value;
    const subject = document.getElementById('resourceSubject').value;
    const notes = document.getElementById('resourceNotes').value.trim();
    
    if (!title || !url) {
        alert('Please enter title and URL');
        return;
    }
    
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        alert('URL must start with http:// or https://');
        return;
    }
    
    const resources = getResources();
    const newResource = {
        id: Date.now().toString(),
        title: title,
        url: url,
        type: type,
        subject: subject,
        notes: notes,
        createdAt: new Date().toISOString(),
        userId: currentUser.id
    };
    
    resources.push(newResource);
    saveResources(resources);
    
    // Clear form
    document.getElementById('resourceTitle').value = '';
    document.getElementById('resourceUrl').value = '';
    document.getElementById('resourceNotes').value = '';
    
    toggleResourceForm();
    loadResources();
    showNotification('Resource Added', `${title} saved to library!`);
}

function deleteResource(id) {
    if (confirm('Delete this resource?')) {
        const resources = getResources();
        const filtered = resources.filter(r => r.id !== id);
        saveResources(filtered);
        loadResources();
    }
}

// Initialize resource filters
function initializeResourceFilters() {
    document.querySelectorAll('.resource-filter-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            currentResourceFilter = this.getAttribute('data-type');
            loadResources();
        });
    });
}

// Initialize all new sections when section is shown
const originalShowSection = showSection;
showSection = function(section) {
    originalShowSection(section);
    
    if (section === 'courses') {
        loadCourses();
    } else if (section === 'grades') {
        loadGrades();
    } else if (section === 'goals') {
        loadGoals();
    } else if (section === 'resources') {
        loadResources();
        initializeResourceFilters();
    } else if (section === 'flashcards') {
        loadFlashcardDecks();
    }
};

// ===== FLASHCARDS SECTION =====
let currentDeckId = null;
let studySession = {
    deckId: null,
    cards: [],
    currentIndex: 0,
    masteredCount: 0
};

function getDecks() {
    return JSON.parse(localStorage.getItem(`flashcard_decks_${currentUser.id}`)) || [];
}

function saveDecks(decks) {
    localStorage.setItem(`flashcard_decks_${currentUser.id}`, JSON.stringify(decks));
}

function loadFlashcardDecks() {
    const decks = getDecks();
    const decksContainer = document.getElementById('flashcardDecks');
    
    if (decks.length === 0) {
        decksContainer.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 40px; grid-column: 1/-1;">No flashcard decks yet. Create your first deck!</p>';
        return;
    }
    
    decksContainer.innerHTML = decks.map(deck => {
        const masteredCards = deck.cards.filter(c => c.mastered).length;
        const totalCards = deck.cards.length;
        
        return `
            <div class="deck-card">
                <div class="deck-header">
                    <div>
                        <div class="deck-name">${deck.name}</div>
                        <span class="deck-subject">${deck.subject}</span>
                    </div>
                </div>
                ${deck.description ? `<div class="deck-description">${deck.description}</div>` : ''}
                <div class="deck-stats">
                    <div class="deck-stat">
                        <span class="deck-stat-value">${totalCards}</span>
                        <span class="deck-stat-label">Cards</span>
                    </div>
                    <div class="deck-stat">
                        <span class="deck-stat-value">${masteredCards}</span>
                        <span class="deck-stat-label">Mastered</span>
                    </div>
                </div>
                <div class="deck-actions">
                    <button class="deck-btn deck-study" onclick="studyDeck('${deck.id}')">Study</button>
                    <button class="deck-btn deck-edit" onclick="editDeck('${deck.id}')">Edit</button>
                    <button class="deck-btn deck-delete" onclick="deleteDeck('${deck.id}')">Delete</button>
                </div>
            </div>
        `;
    }).join('');
}

function toggleFlashcardForm() {
    const form = document.getElementById('flashcardDeckForm');
    form.classList.toggle('hidden');
    if (!form.classList.contains('hidden')) {
        document.getElementById('deckName').focus();
    }
}

function saveDeck() {
    const name = document.getElementById('deckName').value.trim();
    const subject = document.getElementById('deckSubject').value;
    const description = document.getElementById('deckDescription').value.trim();
    
    if (!name) {
        alert('Please enter a deck name');
        return;
    }
    
    const decks = getDecks();
    const newDeck = {
        id: Date.now().toString(),
        name: name,
        subject: subject,
        description: description,
        cards: [],
        createdAt: new Date().toISOString(),
        userId: currentUser.id
    };
    
    decks.push(newDeck);
    saveDecks(decks);
    
    // Clear form
    document.getElementById('deckName').value = '';
    document.getElementById('deckDescription').value = '';
    
    toggleFlashcardForm();
    loadFlashcardDecks();
    showNotification('Deck Created', `${name} deck created! Add cards to start studying.`);
}

function editDeck(deckId) {
    currentDeckId = deckId;
    const decks = getDecks();
    const deck = decks.find(d => d.id === deckId);
    
    if (!deck) return;
    
    document.getElementById('deckModalTitle').textContent = `Manage: ${deck.name}`;
    loadDeckCards(deckId);
    openModal('deckModal');
}

function loadDeckCards(deckId) {
    const decks = getDecks();
    const deck = decks.find(d => d.id === deckId);
    
    if (!deck) return;
    
    const cardsList = document.getElementById('deckCardsList');
    
    if (deck.cards.length === 0) {
        cardsList.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 20px;">No cards yet. Add your first card!</p>';
        return;
    }
    
    cardsList.innerHTML = deck.cards.map((card, index) => `
        <div class="card-item">
            <div class="card-item-header">
                <span class="card-item-label">Card ${index + 1} ${card.mastered ? '✅' : ''}</span>
                <button class="card-item-delete" onclick="deleteCard('${deckId}', ${index})">Delete</button>
            </div>
            <div class="card-item-content"><strong>Front:</strong> ${card.front}</div>
            <div class="card-item-content"><strong>Back:</strong> ${card.back}</div>
        </div>
    `).join('');
}

function addCardToDeck() {
    const front = document.getElementById('cardFrontInput').value.trim();
    const back = document.getElementById('cardBackInput').value.trim();
    
    if (!front || !back) {
        alert('Please enter both front and back content');
        return;
    }
    
    const decks = getDecks();
    const deck = decks.find(d => d.id === currentDeckId);
    
    if (!deck) return;
    
    deck.cards.push({
        front: front,
        back: back,
        mastered: false,
        reviews: 0
    });
    
    saveDecks(decks);
    
    // Clear inputs
    document.getElementById('cardFrontInput').value = '';
    document.getElementById('cardBackInput').value = '';
    
    loadDeckCards(currentDeckId);
    loadFlashcardDecks();
    showNotification('Card Added', 'Flashcard added to deck!');
}

function deleteCard(deckId, cardIndex) {
    if (confirm('Delete this card?')) {
        const decks = getDecks();
        const deck = decks.find(d => d.id === deckId);
        
        if (deck) {
            deck.cards.splice(cardIndex, 1);
            saveDecks(decks);
            loadDeckCards(deckId);
            loadFlashcardDecks();
        }
    }
}

function deleteDeck(deckId) {
    if (confirm('Delete this entire deck and all its cards?')) {
        const decks = getDecks();
        const filtered = decks.filter(d => d.id !== deckId);
        saveDecks(filtered);
        loadFlashcardDecks();
        showNotification('Deck Deleted', 'Deck removed successfully');
    }
}

function studyDeck(deckId) {
    const decks = getDecks();
    const deck = decks.find(d => d.id === deckId);
    
    if (!deck || deck.cards.length === 0) {
        alert('This deck has no cards yet. Add some cards first!');
        return;
    }
    
    // Initialize study session
    studySession = {
        deckId: deckId,
        cards: [...deck.cards].sort(() => Math.random() - 0.5), // Shuffle cards
        currentIndex: 0,
        masteredCount: deck.cards.filter(c => c.mastered).length
    };
    
    // Hide decks, show study mode
    document.getElementById('flashcardDecks').classList.add('hidden');
    document.getElementById('flashcardDeckForm').classList.add('hidden');
    document.querySelector('#flashcards .section-header').classList.add('hidden');
    document.getElementById('studyMode').classList.remove('hidden');
    
    showCurrentCard();
}

function startStudyMode() {
    const decks = getDecks();
    if (decks.length === 0) {
        alert('Create a deck first!');
        return;
    }
    
    // Study the first deck or let user choose
    const deck = decks[0];
    studyDeck(deck.id);
}

function exitStudyMode() {
    // Save progress
    const decks = getDecks();
    const deck = decks.find(d => d.id === studySession.deckId);
    
    if (deck) {
        // Update mastered status for cards that were marked
        saveDecks(decks);
    }
    
    // Show decks, hide study mode
    document.getElementById('flashcardDecks').classList.remove('hidden');
    document.querySelector('#flashcards .section-header').classList.remove('hidden');
    document.getElementById('studyMode').classList.add('hidden');
    
    // Reset card flip
    document.getElementById('studyFlashcard').classList.remove('flipped');
    
    loadFlashcardDecks();
    showNotification('Study Session Complete', 'Great work! Keep it up! 🎉');
}

function showCurrentCard() {
    if (studySession.currentIndex >= studySession.cards.length) {
        // All cards reviewed
        exitStudyMode();
        return;
    }
    
    const card = studySession.cards[studySession.currentIndex];
    const cardElement = document.getElementById('studyFlashcard');
    
    // Remove flip
    cardElement.classList.remove('flipped');
    
    // Update content
    document.getElementById('cardFront').textContent = card.front;
    document.getElementById('cardBack').textContent = card.back;
    
    // Update progress
    const remaining = studySession.cards.length - studySession.currentIndex;
    document.getElementById('studyProgress').textContent = `${studySession.currentIndex + 1} / ${studySession.cards.length}`;
    document.getElementById('cardsRemaining').textContent = remaining;
    document.getElementById('cardsMastered').textContent = studySession.masteredCount;
}

function flipCard() {
    const cardElement = document.getElementById('studyFlashcard');
    cardElement.classList.toggle('flipped');
}

function markCard(difficulty) {
    const decks = getDecks();
    const deck = decks.find(d => d.id === studySession.deckId);
    
    if (!deck) return;
    
    const originalCard = deck.cards.find(c => 
        c.front === studySession.cards[studySession.currentIndex].front
    );
    
    if (originalCard) {
        originalCard.reviews++;
        
        // Mark as mastered if marked as easy
        if (difficulty === 'easy' && !originalCard.mastered) {
            originalCard.mastered = true;
            studySession.masteredCount++;
        }
        
        // If marked as hard, add back to queue
        if (difficulty === 'hard') {
            studySession.cards.push(studySession.cards[studySession.currentIndex]);
        }
    }
    
    saveDecks(decks);
    
    // Move to next card
    studySession.currentIndex++;
    showCurrentCard();
}
