// Removed RECIPE_BOOK, WEEKLY_PLANS, and ALDI_BULK_LIST as meals/shopping features are no longer needed

const SCHEDULE_CONFIG = {
  daily_am: [
    { id: 'am-wakeup', text: 'Wakeup: 6:30 AM', time: '0 min' },
    { id: 'am-shower', text: 'Shower & Skincare', time: '15 min' },
    { id: 'am-outfit', text: 'Choose Outfit & Dress', time: '10 min' },
    { id: 'am-breakfast', text: 'Breakfast', time: '15 min' },
    { id: 'am-teeth', text: 'Brush Teeth', time: '2 min' },
    { id: 'am-pack', text: 'Pack Bag for School', time: '5 min' }
  ],
  daily_pm: [
    { id: 'pm-makeup-removal', text: 'Remove Makeup & Double Cleanse', time: '5 min' },
    { id: 'pm-skincare', text: 'Evening Skincare Routine', time: '5 min' },
    { id: 'pm-pyjamas', text: 'Change into Comfy Clothes', time: '2 min' },
    { id: 'pm-wind-down', text: 'Wind Down (No Phones)', time: '30 min' },
    { id: 'pm-sleep', text: 'Sleep: 10:30 PM Target', time: '0 min' }
  ],
  boosters: {
    study_session: {
      days: [0, 1, 2, 3, 4, 5, 6], // Every day study
      tasks: [
        // Will be populated dynamically based on day
      ]
    },
    everything_shower: {
      days: [0], // Sunday
      chip: 'Everything Shower',
      tasks: [
        { id: 'sun-everything-shower', text: 'Everything Shower: Hair Mask, Shave Legs, Exfoliate', type: 'selfcare' },
        { id: 'sun-nails', text: 'Nail Care & Paint', type: 'grooming' }
      ]
    },
    self_care: {
      days: [3, 6], // Wed, Sat
      chip: 'Self Care',
      tasks: [
        { id: 'face-mask', text: 'Relaxing Face Mask', type: 'skincare' }
      ]
    }
  },

  daily_day: [
    { id: 'day-school', text: 'Attend School', time: '6-7 hours', type: 'study' },
    { id: 'day-water', text: 'Drink Water (2L Goal)', time: 'Throughout day', type: 'hydration' }
  ]
};

// Function to inject dynamic study topics
function getStudyTasksForDay(dayIdx) {
  const subjects = [
    ['Criminology', 'Law'],       // Sun
    ['Criminology', 'Law'],       // Mon
    ['Politics', 'Criminology'],  // Tue
    ['Law', 'Politics'],          // Wed
    ['Criminology', 'Law'],       // Thu
    ['Politics', 'Criminology'],  // Fri
    ['Law', 'Politics']           // Sat
  ];

  const todaysSubjects = subjects[dayIdx];
  return [
    { id: `study-${todaysSubjects[0].toLowerCase()}`, text: `Study: ${todaysSubjects[0]}`, type: 'study', subject: todaysSubjects[0] },
    { id: `study-${todaysSubjects[1].toLowerCase()}`, text: `Study: ${todaysSubjects[1]}`, type: 'study', subject: todaysSubjects[1] }
  ];
}

// Inject logic into init or render
// Add chips to other boosters
SCHEDULE_CONFIG.boosters.everything_shower.chip = 'Everything Shower';

let state = {
  completed: {}, // Key: "yyyy-mm-dd:taskId"
  overloadData: {}, // Key: "taskId", Value: { last: { sets, reps, weight }, history: [] }
  pushedTasks: {}, // Key: "yyyy-mm-dd", Value: [taskObj]
  shuffledMeals: {}, // Key: "yyyy-mm-dd:taskId", Value: mealText
  strikes: {}, // Key: "yyyy-mm-dd:taskId", Value: true
  shoppingStrikes: {}, // Key: "itemName", Value: true
  streak: 0,
  lastDate: null,
  viewedDate: new Date().toISOString().split('T')[0], // Default to today
  viewedDate: new Date().toISOString().split('T')[0], // Default to today
};

const EXAM_DATES = [
  { subject: 'Eduqas Criminology (Unit 2)', date: '2026-05-14', class: 'criminology' },
  { subject: 'Edexcel Politics (Paper 1)', date: '2026-05-21', class: 'politics' },
  { subject: 'OCR Law (Window Start)', date: '2026-05-11', class: 'law' }
];

function init() {
  loadState();
  loadState();

  // Ensure viewedDate is today on fresh load
  state.viewedDate = new Date().toISOString().split('T')[0];
  renderWeeklyPlanner();
  renderTimeline();
  updateStats();
  renderCountdown();

  // Auto-refresh daily
  setInterval(() => {
    const todayStr = new Date().toDateString();
    if (todayStr !== state.lastDate) {
      state.lastDate = todayStr;
      // Only force today if we were already looking at today
      if (state.viewedDate === new Date().toISOString().split('T')[0]) {
        state.viewedDate = new Date().toISOString().split('T')[0];
      }
      renderWeeklyPlanner();
      renderTimeline();
    }
  }, 60000);
}

function loadState() {
  const saved = localStorage.getItem('self_improvement_v2');
  if (saved) {
    const parsed = JSON.parse(saved);
    state = { ...state, ...parsed };
    // Ensure new collections exist even if old save didn't have them
    if (state.strikes === undefined) state.strikes = {};
    if (state.shoppingStrikes === undefined) state.shoppingStrikes = {};
    if (state.hydrationCount === undefined) state.hydrationCount = {};
    if (state.hydrationCount === undefined) state.hydrationCount = {};
  }
}

function saveState() {
  localStorage.setItem('self_improvement_v2', JSON.stringify(state));
}

function getTodayKey() {
  return new Date().toISOString().split('T')[0];
}

function getViewedKey() {
  return state.viewedDate;
}

function renderTimeline() {
  const d = new Date(state.viewedDate);
  const dayOfWeek = d.getDay();

  // Dynamic injection of study tasks (Moved from wrapper)
  SCHEDULE_CONFIG.boosters.study_session.tasks = getStudyTasksForDay(dayOfWeek);

  const container = document.getElementById('timeline-container');
  const viewedKey = getViewedKey();
  const todayKey = getTodayKey();
  state.lastDate = new Date().toDateString();

  // Update the displayed date in header
  const dateHero = document.getElementById('today-date');
  if (dateHero) {
    const displayDate = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    dateHero.textContent = viewedKey === todayKey ? `Today: ${displayDate}` : displayDate;
  }

  // Refresh planner to update selection
  renderWeeklyPlanner();

  let html = '';

  // Nutrition Section (Dynamic)
  const weekIdx = getWeekIndex(viewedKey);
  const weekPlan = WEEKLY_PLANS[weekIdx] || WEEKLY_PLANS[0];
  const meals = JSON.parse(JSON.stringify(SCHEDULE_CONFIG.daily_meals));

  // Applied Shuffled Overrides
  ['meal-lunch', 'meal-dinner', 'meal-breakfast'].forEach(mealId => {
    const shuffleKey = `${viewedKey}:${mealId}`;
    if (state.shuffledMeals[shuffleKey]) {
      const targetMeal = meals.find(m => m.id === mealId);
      if (targetMeal) targetMeal.text = state.shuffledMeals[shuffleKey];
    } else if (mealId === 'meal-lunch') {
      meals[1].text = weekPlan[dayOfWeek].lunch;
    } else if (mealId === 'meal-dinner') {
      meals[2].text = weekPlan[dayOfWeek].dinner;
    }
  });

  // Add recipe action to meals
  meals.forEach(m => {
    const mealTitle = m.text.replace(/^(Lunch:|Dinner:|Breakfast:)\s*/, '');
    if (RECIPE_BOOK[mealTitle]) {
      m.action = `showRecipe('${mealTitle.replace(/'/g, "\\'")}')`;
    }
  });

  // Render Breakfast & Lunch
  // Render AM Routine (Filtered for alternate days)
  const amTasks = SCHEDULE_CONFIG.daily_am.filter(t => {
    if (t.id === 'am-shave') {
      const date = new Date(viewedKey);
      const dayOfYear = Math.floor((date - new Date(date.getFullYear(), 0, 0)) / 86400000);
      return dayOfYear % 2 === 0; // Show on even days of the year
    }
    return true;
  });
  html += renderSection('Morning Routine', amTasks, 'morning');

  // Daytime / Uni (Dynamic for Haircut/Weekends)
  const dayTasks = SCHEDULE_CONFIG.daily_day.filter(t => {
    if (t.id === 'day-uni') {
      return dayOfWeek >= 1 && dayOfWeek <= 5; // Mon-Fri only
    }
    if (t.id === 'grooming-haircut') {
      const date = new Date(viewedKey);
      const oneJan = new Date(date.getFullYear(), 0, 1);
      const weekNum = Math.ceil((date.getDay() + 1 + Math.floor((date - oneJan) / (24 * 60 * 60 * 1000))) / 7);
      return dayOfWeek === 0 && (weekNum % 3 === 0);
    }
    return true;
  });

  html += renderSection('Daytime', dayTasks, 'day');

  // Day Boosters (Gym/Tan/etc)
  const activeBoosters = [];
  Object.keys(SCHEDULE_CONFIG.boosters).forEach(key => {
    const booster = SCHEDULE_CONFIG.boosters[key];
    if (booster.days.includes(dayOfWeek)) {
      activeBoosters.push(...booster.tasks);
    }
  });

  // Pushed Tasks
  const pushed = state.pushedTasks[viewedKey] || [];
  if (pushed.length > 0) {
    html += renderSection('Deferred Tasks', pushed, 'boosters deferred');
  }

  if (activeBoosters.length > 0) {
    html += renderSection('Active Today (Boosters)', activeBoosters, 'boosters');
  }

  // Evening
  html += renderSection('Evening Routine', SCHEDULE_CONFIG.daily_pm, 'evening');

  container.innerHTML = html;
}

function renderSection(title, tasks, type) {
  const viewedKey = getViewedKey();
  let sectionHtml = `
        <div class="timeline-section ${type}">
            <h3>${title}</h3>
            <div class="task-list">
    `;

  tasks.forEach(task => {
    const fullId = `${viewedKey}:${task.id}`;
    const isDone = state.completed[fullId] || false;
    const isStruck = state.strikes[fullId] || false;
    const isOverload = task.type === 'overload';
    const isStudy = task.type === 'study';
    const revisionInfo = (state.revisionLog && state.revisionLog[task.id]) ? state.revisionLog[task.id] : [];
    // Filter revision info for today if we only want to show today's logs? Or show total types?
    // Let's just show "Logged: X mins" on the card if completed.

    const todaysLogs = revisionInfo.filter(l => l.date === viewedKey);
    const totalMinutesToday = todaysLogs.reduce((acc, curr) => acc + curr.minutes, 0);

    const overloadInfo = state.overloadData[task.id] || null;
    const isHydration = task.id === 'day-hydration';
    // Remove isStudy from here if we want to treat it specially below

    let hydrationHtml = '';
    if (isHydration) {
      const count = state.hydrationCount[viewedKey] || 0;
      hydrationHtml = `
                    <div class="hydration-control" onclick="event.stopPropagation()">
                        <div class="glass-grid">
                            ${Array(8).fill(0).map((_, i) => `<span class="glass ${i < count ? 'filled' : ''}" onclick="addHydration(${i + 1})">💧</span>`).join('')}
                        </div>
                        <span class="count-label">${count}/8 Glasses</span>
                    </div>
                `;
    }

    let studyHtml = '';
    if (isStudy) {
      // studyHtml = `<button class="timer-btn" onclick="event.stopPropagation(); openTimer()">⏱️ Start Focus Session</button>`;
      // Replaced with log status
      if (totalMinutesToday > 0) {
        studyHtml = `<div class="revision-badge">✅ Revised: ${totalMinutesToday} mins</div>`;
      }
    }

    sectionHtml += `
            <div class="task-card ${isDone ? 'done' : ''} ${isStruck ? 'struck' : ''} ${isOverload ? 'overload-card' : ''} ${isHydration ? 'hydration-card' : ''} ${isStudy ? 'study-card' : ''}" 
                 onclick="${task.action ? task.action : `toggleTask('${task.id}')`}"
                 ondblclick="event.stopPropagation(); toggleStrike('${task.id}')">
                <div class="checkbox"></div>
                <div class="task-info">
                    <div class="task-text">
                        ${task.text}
                    </div>
                    ${task.time ? `<div class="task-subtext">${task.time}</div>` : ''}
                    ${hydrationHtml}
                    ${studyHtml}
                    ${isOverload && overloadInfo ? `
                        <div class="overload-prev-list">
                            ${overloadInfo.last.exercises.map(ex => `
                                <div class="prev-ex-item">
                                    <span>${ex.name || ''}</span>
                                    <span>${ex.sets}x${ex.reps}${task.bodyweight ? '' : ` @ ${ex.weight}kg`}</span>
                                </div>
                            `).join('')}
                        </div>
                    ` : ''}
                </div>
                ${!isDone && type.includes('boosters') ? `<button class="push-btn" onclick="event.stopPropagation(); pushTaskBack('${task.id}', '${viewedKey}')" title="Push to tomorrow">⏭️</button>` : ''}
            </div>
            ${isOverload && !isDone ? `
                <div class="overload-inputs" id="overload-container-${task.id}" onclick="event.stopPropagation()">
                    <div class="exercise-list" id="exercise-list-${task.id}">
                        <div class="exercise-row ${task.simple ? 'simple-row' : ''}">
                            ${!task.simple ? `<input type="text" class="ex-name" placeholder="Exercise Name">` : ''}
                            <input type="number" class="ex-sets" placeholder="Sets">
                            <input type="number" class="ex-reps" placeholder="Reps">
                            ${!task.bodyweight ? `<input type="number" class="ex-weight" placeholder="kg">` : ''}
                            ${!task.simple ? `<button class="remove-ex-btn" onclick="this.parentElement.remove()">×</button>` : ''}
                        </div>
                    </div>
                    <div class="overload-controls">
                        ${!task.simple ? `<button class="add-ex-btn" onclick="addExerciseRow('${task.id}')">+ Add Exercise</button>` : ''}
                        <button class="save-overload-btn" onclick="saveOverload('${task.id}', ${task.simple ? `'${task.text}'` : 'null'})">Finish Session</button>
                    </div>
                </div>
            ` : ''}
            
            ${isStudy && !isDone ? `
                <div class="overload-inputs study-inputs" id="revision-container-${task.id}" onclick="event.stopPropagation()">
                    <div class="exercise-row simple-row">
                        <input type="number" class="rev-time" placeholder="Mins Revised" style="flex:1">
                        <input type="text" class="rev-topic" placeholder="Topic (e.g. Torts)" style="flex:2">
                    </div>
                    <input type="text" class="rev-notes" placeholder="Notes (optional)" style="width:100%; margin-top:5px; padding:6px; border-radius:6px; border:1px solid #333; background: #0b0e14; color:white;">
                    <div class="overload-controls">
                        <button class="save-overload-btn" onclick="saveRevision('${task.id}')" style="width:100%; margin-top:5px;">Log Revision</button>
                    </div>
                </div>
            ` : ''}
        `;
  });

  sectionHtml += `</div></div>`;
  return sectionHtml;
}

function renderWeeklyPlanner() {
  const container = document.getElementById('weekly-planner-container');
  if (!container) return;

  let html = '';
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const viewed = new Date(state.viewedDate);
  const todayKey = getTodayKey();

  // Calculate the Monday of the viewed week
  const startOfWeek = new Date(viewed);
  const day = startOfWeek.getDay();
  const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
  startOfWeek.setDate(diff);

  for (let i = 0; i < 7; i++) {
    const date = new Date(startOfWeek);
    date.setDate(startOfWeek.getDate() + i);
    const dayIdx = date.getDay();
    const dateKey = date.toISOString().split('T')[0];
    const isToday = dateKey === todayKey;
    const isSelected = dateKey === state.viewedDate;


    // Find boosters for this day
    const dayBoosters = [];
    Object.keys(SCHEDULE_CONFIG.boosters).forEach(key => {
      const b = SCHEDULE_CONFIG.boosters[key];
      if (b.days.includes(dayIdx)) {
        if (b.chip) {
          dayBoosters.push(b.chip);
        }
        // Special handling for dynamic study subjects
        if (key === 'study_session') {
          const subjects = getStudyTasksForDay(dayIdx).map(t => t.subject);
          dayBoosters.push(...subjects);
        }
      }
    });

    html += `
            <div class="planner-day ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}" onclick="selectDate('${dateKey}')">
                <span class="day-label">${days[dayIdx]}</span>
                <span class="day-number">${date.getDate()}</span>
                <div class="day-events">
                    ${dayBoosters.map(b => {
      const className = b.toLowerCase().replace(/\s+/g, '-');
      return `<span class="event-chip ${className}">${b}</span>`;
    }).join('')}
                    ${dayBoosters.length === 0 ? '<span class="event-none">•</span>' : ''}
                </div>
            </div>
        `;
  }
  container.innerHTML = html;

  // Show/hide Today button
  const todayBtn = document.getElementById('jump-today');
  if (todayBtn) {
    todayBtn.style.display = state.viewedDate === todayKey ? 'none' : 'block';
  }
}

// Toggle task completion
window.toggleTask = function (taskId) {
  const viewedKey = getViewedKey();
  const fullId = `${viewedKey}:${taskId}`;

  state.completed[fullId] = !state.completed[fullId];

  // Clear strike if task is being completed
  if (state.completed[fullId]) {
    state.strikes[fullId] = false;
  }

  saveState();
  renderTimeline();
  updateStats();
};

window.selectDate = function (dateKey) {
  state.viewedDate = dateKey;
  saveState();
  // Ensure we re-inject tasks whenever we select a date
  renderTimeline();
  // And refresh the planner to keep it consistent
  renderWeeklyPlanner();
  updateStats();
};

window.navigateWeek = function (offsetWeeks) {
  const d = new Date(state.viewedDate);
  d.setDate(d.getDate() + (offsetWeeks * 7));
  state.viewedDate = d.toISOString().split('T')[0];
  saveState();
  renderWeeklyPlanner();
  renderTimeline();
  updateStats();
};

window.jumpToToday = function () {
  state.viewedDate = getTodayKey();
  saveState();
  renderWeeklyPlanner();
  renderTimeline();
  updateStats();
};



window.saveRevision = function (taskId) {
  const container = document.getElementById(`revision-container-${taskId}`);
  const timeInput = container.querySelector('.rev-time');
  const topicInput = container.querySelector('.rev-topic');
  const notesInput = container.querySelector('.rev-notes');

  const minutes = parseInt(timeInput.value);
  if (!minutes || minutes <= 0) return alert("Please enter valid revision minutes!");

  const entry = {
    date: getViewedKey(),
    minutes: minutes,
    topic: topicInput.value || 'General',
    notes: notesInput.value || ''
  };

  if (!state.revisionLog) state.revisionLog = {};
  if (!state.revisionLog[taskId]) state.revisionLog[taskId] = [];

  state.revisionLog[taskId].push(entry);

  // Auto-complete the task after logging
  const viewedKey = getViewedKey();
  state.completed[`${viewedKey}:${taskId}`] = true;

  saveState();
  renderTimeline();
  updateStats();
};

window.toggleStrike = function (taskId) {
  const viewedKey = getViewedKey();
  const fullId = `${viewedKey}:${taskId}`;

  state.strikes[fullId] = !state.strikes[fullId];
  // If task is struck, remove completion
  if (state.strikes[fullId]) state.completed[fullId] = false;

  saveState();
  renderTimeline();
  updateStats();
};

function findTaskById(taskId) {
  // Check daily AM/PM/Day
  let task = SCHEDULE_CONFIG.daily_am.find(t => t.id === taskId) ||
    SCHEDULE_CONFIG.daily_pm.find(t => t.id === taskId) ||
    SCHEDULE_CONFIG.daily_day.find(t => t.id === taskId) ||
    SCHEDULE_CONFIG.daily_meals.find(t => t.id === taskId);

  if (task) return task;

  // Check boosters
  Object.keys(SCHEDULE_CONFIG.boosters).forEach(key => {
    const found = SCHEDULE_CONFIG.boosters[key].tasks.find(t => t.id === taskId);
    if (found) task = found;
  });

  return task;
}

window.pushTaskBack = function (taskId, dateKey) {
  const d = new Date(dateKey);
  d.setDate(d.getDate() + 1);
  const nextDateKey = d.toISOString().split('T')[0];

  let taskObj = findTaskById(taskId);
  if (!taskObj) {
    taskObj = (state.pushedTasks[dateKey] || []).find(t => t.id === taskId);
  }
  if (taskObj) {
    if (!state.pushedTasks[nextDateKey]) state.pushedTasks[nextDateKey] = [];
    state.pushedTasks[nextDateKey].push({ ...taskObj });

    // Mark as completed on current day so it disappears but keep it in pushed tasks for the future
    const fullId = `${dateKey}:${taskId}`;
    state.completed[fullId] = true;

    saveState();
    renderTimeline();
    updateStats();
  }
};

window.addExerciseRow = function (taskId) {
  const container = document.getElementById(`exercise-list-${taskId}`);
  const row = document.createElement('div');
  row.className = 'exercise-row';
  row.innerHTML = `
        <input type="text" class="ex-name" placeholder="Exercise Name">
        <input type="number" class="ex-sets" placeholder="Sets">
        <input type="number" class="ex-reps" placeholder="Reps">
        <input type="number" class="ex-weight" placeholder="kg">
        <button class="remove-ex-btn" onclick="this.parentElement.remove()">×</button>
    `;
  container.appendChild(row);
};

window.saveOverload = function (taskId, defaultName = null) {
  const container = document.getElementById(`exercise-list-${taskId}`);
  const rows = container.querySelectorAll('.exercise-row');
  const exercises = [];

  rows.forEach(row => {
    const nameInput = row.querySelector('.ex-name');
    const name = nameInput ? nameInput.value : defaultName;
    const sets = row.querySelector('.ex-sets').value;
    const reps = row.querySelector('.ex-reps').value;
    const weightInput = row.querySelector('.ex-weight');
    const weight = weightInput ? weightInput.value : 0;

    const task = findTaskById(taskId);
    const isValid = (name || defaultName) && sets && reps && (task.bodyweight || weight);

    if (isValid) {
      exercises.push({ name: name || defaultName, sets, reps, weight: weight || 0 });
    }
  });

  if (exercises.length === 0) return alert('Please enter at least one complete exercise!');

  const entry = { exercises, date: getViewedKey() };

  if (!state.overloadData[taskId]) state.overloadData[taskId] = { last: null, history: [] };
  state.overloadData[taskId].last = entry;
  state.overloadData[taskId].history.push(entry);

  // Mark task as complete and save
  const viewedKey = getViewedKey();
  const fullId = `${viewedKey}:${taskId}`;
  state.completed[fullId] = true;
  saveState();
  renderTimeline();
  updateStats();
};



window.closeModal = function () {
  document.getElementById('stats-modal').classList.remove('active');
  const gradeModal = document.getElementById('grade-modal');
  if (gradeModal) gradeModal.classList.remove('active');
};

function updateStats() {
  const viewedKey = getViewedKey();
  const tasks = document.querySelectorAll('.task-card');
  const done = Array.from(tasks).filter(t => t.classList.contains('done')).length;
  const total = tasks.length;

  const progress = total > 0 ? Math.round((done / total) * 100) : 0;

  const progressFill = document.getElementById('progress-fill');
  if (progressFill) progressFill.style.width = `${progress}%`;

  const progressText = document.getElementById('progress-text');
  if (progressText) progressText.textContent = `${progress}% Complete`;

  // Update streak (simplified)
  document.getElementById('streak-count').textContent = state.streak || 0;

  const d = new Date(viewedKey);

  // Revision Stats Chart
  if (state.revisionLog) {
    const statsContent = document.getElementById('stats-content');
    if (statsContent) {
      let totalMinutes = 0;
      let subjectBreakdown = {};

      Object.values(state.revisionLog).flat().forEach(entry => {
        if (entry.minutes) {
          totalMinutes += entry.minutes;
          // Try to guess subject from key or topic
          const topic = entry.topic || 'General';
          subjectBreakdown[topic] = (subjectBreakdown[topic] || 0) + entry.minutes;
        }
      });

      const hours = (totalMinutes / 60).toFixed(1);

      statsContent.innerHTML = `
            <div class="stats-summary">
                <h4>Total Revision Time</h4>
                <div class="big-stat">${hours} Hours</div>
            </div>
            <div class="stats-list">
                ${Object.entries(subjectBreakdown).map(([subj, mins]) => `
                    <div class="stat-row">
                        <span>${subj}</span>
                        <span>${(mins / 60).toFixed(1)}h</span>
                    </div>
                `).join('')}
            </div>
          `;
    }
  } else {
    const statsContent = document.getElementById('stats-content');
    if (statsContent) statsContent.innerHTML = `<p style="text-align:center; color:#888;">Log some revision sessions to see your progress!</p>`;
  }

  const displayDate = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const dateHero = document.getElementById('today-date');
  if (dateHero) {
    const todayKey = getTodayKey();
    dateHero.textContent = viewedKey === todayKey ? `Today: ${displayDate}` : displayDate;
  }
}

// --- Backup & Restore ---
window.exportState = function () {
  const data = JSON.stringify(state, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `daily-routine-backup-${getTodayKey()}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

window.importState = function (event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const imported = JSON.parse(e.target.result);
      if (confirm('Importing will overwrite your current progress. Continue?')) {
        state = { ...state, ...imported };
        saveState();
        location.reload();
      }
    } catch (err) {
      alert('Invalid backup file!');
    }
  };
  reader.readAsText(file);
};

// --- Hydration ---
window.addHydration = function (val) {
  const viewedKey = getViewedKey();
  const current = state.hydrationCount[viewedKey] || 0;

  // Toggle logic: if clicking the current glass, down-cycle. Otherwise set to clicked index.
  state.hydrationCount[viewedKey] = (current === val) ? val - 1 : val;

  // Auto-complete task if 8 glasses reached
  const fullId = `${viewedKey}:day-hydration`;
  if (state.hydrationCount[viewedKey] >= 8) {
    state.completed[fullId] = true;
  } else {
    state.completed[fullId] = false;
  }

  saveState();
  renderTimeline();
  updateStats();
};

// --- Progress Charts ---
window.showStats = function () {
  const modal = document.getElementById('stats-modal');
  const content = document.getElementById('stats-content');

  let html = '';

  // 1. Check for Revision Logs first
  const hasRevisions = state.revisionLog && Object.keys(state.revisionLog).length > 0;

  if (hasRevisions) {
    let totalMinutes = 0;
    let subjectBreakdown = {};
    let dailyTrend = {}; // Key: "mm-dd" Value: minutes

    Object.values(state.revisionLog).flat().forEach(entry => {
      if (entry.minutes) {
        totalMinutes += entry.minutes;
        const topic = entry.topic || 'General';
        subjectBreakdown[topic] = (subjectBreakdown[topic] || 0) + entry.minutes;

        // Trend
        const dateShort = entry.date.split('-').slice(1).join('/'); // mm/dd ?? ISO is yyyy-mm-dd
        // actually let's use full date for sorting then shorten
        const d = entry.date;
        dailyTrend[d] = (dailyTrend[d] || 0) + entry.minutes;
      }
    });

    const hours = (totalMinutes / 60).toFixed(1);

    // Sort trend dates
    const sortedDates = Object.keys(dailyTrend).sort().slice(-7); // Last 7 active days

    html += `
      <div class="stat-group">
         <h4 class="stat-title">REVISION SUMMARY</h4>
         <div class="stats-summary" style="display:flex; justify-content:space-between; align-items:flex-end; padding:10px 0;">
             <div>
                <div style="font-size:0.8rem; color:#888;">Total Time</div>
                <div class="big-stat" style="font-size:2rem; font-weight:800; color:#00f2fe;">${hours}h</div>
             </div>
             <div style="text-align:right;">
                <div style="font-size:0.8rem; color:#888;">Top Subject</div>
                <div style="font-size:1.2rem; font-weight:700; color:#fff;">${Object.entries(subjectBreakdown).sort((a, b) => b[1] - a[1])[0]?.[0] || '-'}</div>
             </div>
         </div>
         
         <h4 class="stat-title" style="margin-top:20px;">LAST 7 SESSIONS</h4>
         <div class="chart-container">
             ${sortedDates.map(date => {
      const val = dailyTrend[date];
      const maxVal = Math.max(...Object.values(dailyTrend));
      return `
                 <div class="chart-bar-wrap">
                   <div class="chart-bar" style="height: ${(val / maxVal) * 100}%" title="${date}: ${val}m"></div>
                   <span class="chart-label">${date.split('-').slice(1).join('/')}</span>
                 </div>
               `;
    }).join('')}
         </div>
      </div>
    `;
  }

  // 2. Gym / Overload items (secondary)
  const trackedItems = Object.keys(state.overloadData);
  if (trackedItems.length > 0) {
    trackedItems.forEach(taskId => {
      const data = state.overloadData[taskId];
      if (data.history && data.history.length > 0) {
        const points = data.history.map(entry => {
          const val = entry.exercises[0].weight || entry.exercises[0].reps || 0;
          return { date: entry.date, val: parseFloat(val) };
        });
        const maxVal = Math.max(...points.map(p => p.val)) || 10;

        html += `
          <div class="stat-group" style="margin-top:20px;">
            <h4 class="stat-title">${taskId.replace(/-(.)/g, (_, c) => ' ' + c.toUpperCase()).toUpperCase()} (Gym)</h4>
             <div class="chart-container">
              ${points.slice(-7).map(p => `
                <div class="chart-bar-wrap">
                  <div class="chart-bar" style="height: ${(p.val / maxVal) * 100}%" title="${p.date}: ${p.val}"></div>
                  <span class="chart-label">${p.date.split('-').slice(1).join('/')}</span>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }
    });
  }

  if (!html) {
    html = `<div class="empty-stats" style="text-align:center; padding:40px; color:#888;">
        <div style="font-size:3rem; margin-bottom:10px;">📚</div>
        Log your first study session to see your progress charts!
    </div>`;
  }

  content.innerHTML = html;
  modal.classList.add('active');
};

// --- Pomodoro Study Timer ---
let timerInterval = null;
let timerSeconds = 25 * 60;
let isRunning = false;

window.openTimer = function () {
  document.getElementById('pomodoro-overlay').classList.add('active');
  updateTimerDisplay();
};

window.closeTimer = function () {
  clearInterval(timerInterval);
  isRunning = false;
  document.getElementById('pomodoro-overlay').classList.remove('active');
};

window.toggleTimer = function () {
  const btn = document.getElementById('timer-toggle-btn');
  if (isRunning) {
    clearInterval(timerInterval);
    btn.textContent = 'Start';
    isRunning = false;
  } else {
    isRunning = true;
    btn.textContent = 'Pause';
    timerInterval = setInterval(() => {
      timerSeconds--;
      if (timerSeconds <= 0) {
        clearInterval(timerInterval);
        alert('Focus Session Complete! Take a 5-minute break.');
        resetTimer();
      }
      updateTimerDisplay();
    }, 1000);
  }
};

window.resetTimer = function () {
  clearInterval(timerInterval);
  isRunning = false;
  timerSeconds = 25 * 60;
  document.getElementById('timer-toggle-btn').textContent = 'Start';
  updateTimerDisplay();
};

function updateTimerDisplay() {
  const mins = Math.floor(timerSeconds / 60);
  const secs = timerSeconds % 60;
  document.getElementById('timer-display').textContent =
    `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

document.addEventListener('DOMContentLoaded', init);

// --- Exam Countdown ---
function renderCountdown() {
  const container = document.getElementById('exam-countdown');
  if (!container) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let html = '';
  EXAM_DATES.forEach(exam => {
    const examDate = new Date(exam.date);
    const diffTime = examDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    let daysText = diffDays;
    if (diffDays < 0) daysText = "Done";

    html += `
            <div class="countdown-card ${exam.class}">
                <h4>${exam.subject}</h4>
                <div class="countdown-days">${daysText} <span>Days</span></div>
                <div class="countdown-date">${examDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</div>
            </div>
        `;
  });
  container.innerHTML = html;
}


