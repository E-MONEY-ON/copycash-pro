/**
 * CopyCash Pro - Main JavaScript
 * Earning Platform with Copy & Paste, Referral System, and Special Tasks
 */

// ============================================
// CONFIGURATION & DATA
// ============================================

const CONFIG = {
  POINTS_PER_COPY: 2,
  POINTS_PER_REFERRAL: 20,
  POINTS_PER_TASK: 10,
  DAILY_BONUS: 5,
  MIN_WITHDRAW: 1000,
  GAME_TIMER: 10,
  COOLDOWN_TIME: 2000, // 2 seconds between submissions
  TASK_LINKS: [
    { id: 1, url: 'https://omg10.com/4/10603344', name: 'Special Task #1' },
    { id: 2, url: 'https://omg10.com/4/10603350', name: 'Special Task #2' },
    { id: 3, url: 'https://omg10.com/4/10603349', name: 'Special Task #3' },
    { id: 4, url: 'https://omg10.com/4/10603348', name: 'Special Task #4' },
    { id: 5, url: 'https://omg10.com/4/10601148', name: 'Special Task #5' }
  ],
  WORDS: [
    'COPYCASH', 'EARNMONEY', 'PROFIT2024', 'SUCCESS', 'WEALTH',
    'FREEDOM', 'DIGITAL', 'ONLINE', 'PASSIVE', 'INCOME',
    'FINANCE', 'CASHFLOW', 'PROSPER', 'ABUNDANT', 'FORTUNE',
    'RICHES', 'BALANCE', 'GROWTH', 'INVEST', 'REWARD',
    'BONUS', 'PAYOUT', 'EARNING', 'PROFITS', 'REVENUE',
    'SAVINGS', 'ASSETS', 'STOCKS', 'CRYPTO', 'TRADING'
  ],
  NUMBERS: [
    '284739', '951624', '378294', '462815', '739582',
    '184729', '593847', '726394', '847261', '935847',
    '284756', '193847', '564738', '928374', '475829',
    '638492', '749583', '857462', '968371', '173958'
  ]
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function generateReferralCode() {
  return 'CC' + Math.random().toString(36).substr(2, 6).toUpperCase();
}

function formatNumber(num) {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function showMessage(elementId, message, type = 'error') {
  const element = document.getElementById(elementId);
  if (element) {
    element.textContent = message;
    element.className = `message ${type}`;
    element.style.display = 'block';
    setTimeout(() => {
      element.style.display = 'none';
    }, 5000);
  }
}

function playSound(type = 'success') {
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    if (type === 'success') {
      oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime); // C5
      oscillator.frequency.setValueAtTime(659.25, audioContext.currentTime + 0.1); // E5
      oscillator.frequency.setValueAtTime(783.99, audioContext.currentTime + 0.2); // G5
    } else if (type === 'error') {
      oscillator.frequency.setValueAtTime(200, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(100, audioContext.currentTime + 0.3);
    } else if (type === 'bonus') {
      oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime);
      oscillator.frequency.setValueAtTime(659.25, audioContext.currentTime + 0.1);
      oscillator.frequency.setValueAtTime(783.99, audioContext.currentTime + 0.2);
      oscillator.frequency.setValueAtTime(1046.5, audioContext.currentTime + 0.3);
    }
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
  } catch (e) {
    console.log('Audio not supported');
  }
}

function animateCounter(element, start, end, duration = 1000) {
  const startTime = performance.now();
  
  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easeProgress = 1 - Math.pow(1 - progress, 3);
    const current = Math.floor(start + (end - start) * easeProgress);
    
    element.textContent = formatNumber(current);
    
    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }
  
  requestAnimationFrame(update);
}

// ============================================
// LOCAL STORAGE FUNCTIONS
// ============================================

function getUsers() {
  const users = localStorage.getItem('copycash_users');
  return users ? JSON.parse(users) : [];
}

function saveUsers(users) {
  localStorage.setItem('copycash_users', JSON.stringify(users));
}

function getCurrentUser() {
  const user = localStorage.getItem('copycash_current_user');
  return user ? JSON.parse(user) : null;
}

function setCurrentUser(user) {
  localStorage.setItem('copycash_current_user', JSON.stringify(user));
}

function clearCurrentUser() {
  localStorage.removeItem('copycash_current_user');
}

function getLeaderboard() {
  const users = getUsers();
  return users
    .sort((a, b) => b.points - a.points)
    .slice(0, 10)
    .map((user, index) => ({
      rank: index + 1,
      username: user.username,
      points: user.points
    }));
}

// ============================================
// USER AUTHENTICATION
// ============================================

function registerUser(username, email, password, referralCode = '') {
  const users = getUsers();
  
  // Check if email already exists
  if (users.find(u => u.email === email)) {
    return { success: false, message: 'Email already registered' };
  }
  
  // Check if username already exists
  if (users.find(u => u.username === username)) {
    return { success: false, message: 'Username already taken' };
  }
  
  // Process referral
  let referrer = null;
  if (referralCode) {
    referrer = users.find(u => u.referralCode === referralCode.toUpperCase());
    if (referrer) {
      referrer.points += CONFIG.POINTS_PER_REFERRAL;
      referrer.referralCount = (referrer.referralCount || 0) + 1;
    }
  }
  
  // Create new user
  const newUser = {
    id: generateId(),
    username,
    email,
    password, // In production, this should be hashed
    points: 0,
    referralCode: generateReferralCode(),
    referralCount: 0,
    referredBy: referrer ? referrer.id : null,
    createdAt: new Date().toISOString(),
    lastLogin: new Date().toISOString(),
    lastDailyBonus: null,
    tasksCompleted: []
  };
  
  users.push(newUser);
  
  // Update referrer in users array
  if (referrer) {
    const referrerIndex = users.findIndex(u => u.id === referrer.id);
    if (referrerIndex !== -1) {
      users[referrerIndex] = referrer;
    }
  }
  
  saveUsers(users);
  setCurrentUser(newUser);
  
  return { success: true, message: 'Registration successful!' };
}

function loginUser(email, password) {
  const users = getUsers();
  const user = users.find(u => u.email === email && u.password === password);
  
  if (!user) {
    return { success: false, message: 'Invalid email or password' };
  }
  
  // Update last login
  user.lastLogin = new Date().toISOString();
  
  // Check daily bonus
  const today = new Date().toDateString();
  const lastBonus = user.lastDailyBonus ? new Date(user.lastDailyBonus).toDateString() : null;
  
  if (lastBonus !== today) {
    user.points += CONFIG.DAILY_BONUS;
    user.lastDailyBonus = new Date().toISOString();
    user.gotDailyBonus = true;
  } else {
    user.gotDailyBonus = false;
  }
  
  // Update user in array
  const userIndex = users.findIndex(u => u.id === user.id);
  if (userIndex !== -1) {
    users[userIndex] = user;
    saveUsers(users);
  }
  
  setCurrentUser(user);
  
  return { 
    success: true, 
    message: 'Login successful!',
    gotDailyBonus: user.gotDailyBonus
  };
}

function logoutUser() {
  clearCurrentUser();
  window.location.href = 'login.html';
}

function updateUserPoints(userId, points) {
  const users = getUsers();
  const userIndex = users.findIndex(u => u.id === userId);
  
  if (userIndex !== -1) {
    users[userIndex].points += points;
    saveUsers(users);
    
    // Update current user if it's the same
    const currentUser = getCurrentUser();
    if (currentUser && currentUser.id === userId) {
      currentUser.points = users[userIndex].points;
      setCurrentUser(currentUser);
    }
    
    return users[userIndex];
  }
  
  return null;
}

// ============================================
// COPY & PASTE GAME
// ============================================

class CopyPasteGame {
  constructor() {
    this.currentWord = '';
    this.timer = null;
    this.timeLeft = CONFIG.GAME_TIMER;
    this.isPlaying = false;
    this.lastSubmitTime = 0;
    
    this.elements = {
      wordDisplay: document.getElementById('word-display'),
      input: document.getElementById('game-input'),
      timerBar: document.getElementById('timer-progress'),
      result: document.getElementById('game-result'),
      balanceElement: document.getElementById('stat-balance')
    };
    
    if (this.elements.input) {
      this.init();
    }
  }
  
  init() {
    this.loadNewWord();
    
    this.elements.input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.checkAnswer();
      }
    });
    
    this.elements.input.addEventListener('paste', (e) => {
      e.preventDefault();
      showMessage('game-result', 'Please type manually!', 'error');
      playSound('error');
    });
  }
  
  loadNewWord() {
    // Randomly choose between words and numbers
    const useNumbers = Math.random() > 0.5;
    const source = useNumbers ? CONFIG.NUMBERS : CONFIG.WORDS;
    this.currentWord = source[Math.floor(Math.random() * source.length)];
    
    if (this.elements.wordDisplay) {
      this.elements.wordDisplay.textContent = this.currentWord;
    }
    
    this.timeLeft = CONFIG.GAME_TIMER;
    this.updateTimerBar();
    this.startTimer();
    
    if (this.elements.input) {
      this.elements.input.value = '';
      this.elements.input.focus();
    }
    
    if (this.elements.result) {
      this.elements.result.style.display = 'none';
    }
    
    this.isPlaying = true;
  }
  
  startTimer() {
    if (this.timer) {
      clearInterval(this.timer);
    }
    
    this.timer = setInterval(() => {
      this.timeLeft -= 0.1;
      this.updateTimerBar();
      
      if (this.timeLeft <= 0) {
        this.timeUp();
      }
    }, 100);
  }
  
  updateTimerBar() {
    if (this.elements.timerBar) {
      const percentage = (this.timeLeft / CONFIG.GAME_TIMER) * 100;
      this.elements.timerBar.style.width = `${percentage}%`;
      
      // Change color based on time
      if (percentage < 30) {
        this.elements.timerBar.style.background = 'var(--error)';
      } else if (percentage < 60) {
        this.elements.timerBar.style.background = 'var(--warning)';
      } else {
        this.elements.timerBar.style.background = 'var(--gradient-1)';
      }
    }
  }
  
  timeUp() {
    clearInterval(this.timer);
    this.isPlaying = false;
    
    if (this.elements.result) {
      this.elements.result.textContent = 'Time\'s up! Try again.';
      this.elements.result.className = 'game-result error';
    }
    
    playSound('error');
    
    setTimeout(() => {
      this.loadNewWord();
    }, 1500);
  }
  
  checkAnswer() {
    if (!this.isPlaying) return;
    
    // Cooldown check
    const now = Date.now();
    if (now - this.lastSubmitTime < CONFIG.COOLDOWN_TIME) {
      showMessage('game-result', 'Please wait a moment...', 'error');
      return;
    }
    this.lastSubmitTime = now;
    
    const userInput = this.elements.input.value.trim().toUpperCase();
    
    if (userInput === this.currentWord) {
      this.handleCorrect();
    } else {
      this.handleIncorrect();
    }
  }
  
  handleCorrect() {
    clearInterval(this.timer);
    this.isPlaying = false;
    
    const user = getCurrentUser();
    if (user) {
      updateUserPoints(user.id, CONFIG.POINTS_PER_COPY);
      this.updateBalanceDisplay();
    }
    
    if (this.elements.result) {
      this.elements.result.textContent = `+${CONFIG.POINTS_PER_COPY} points! Great job!`;
      this.elements.result.className = 'game-result success';
    }
    
    playSound('success');
    
    setTimeout(() => {
      this.loadNewWord();
    }, 1500);
  }
  
  handleIncorrect() {
    if (this.elements.result) {
      this.elements.result.textContent = 'Incorrect! Try again.';
      this.elements.result.className = 'game-result error';
    }
    
    playSound('error');
    
    if (this.elements.input) {
      this.elements.input.value = '';
      this.elements.input.focus();
    }
  }
  
  updateBalanceDisplay() {
    const user = getCurrentUser();
    if (user && this.elements.balanceElement) {
      animateCounter(this.elements.balanceElement, 
        parseInt(this.elements.balanceElement.textContent.replace(/,/g, '')), 
        user.points, 
        500
      );
    }
  }
}

// ============================================
// REFERRAL SYSTEM
// ============================================

function copyReferralLink() {
  const user = getCurrentUser();
  if (!user) return;
  
  const referralLink = `${window.location.origin}/register.html?ref=${user.referralCode}`;
  
  navigator.clipboard.writeText(referralLink).then(() => {
    const btn = document.getElementById('copy-referral-btn');
    if (btn) {
      const originalText = btn.innerHTML;
      btn.innerHTML = '<span>Copied!</span>';
      btn.style.background = 'var(--success)';
      
      setTimeout(() => {
        btn.innerHTML = originalText;
        btn.style.background = '';
      }, 2000);
    }
    playSound('success');
  });
}

function initReferralLink() {
  const user = getCurrentUser();
  if (user) {
    const referralInput = document.getElementById('referral-link');
    if (referralInput) {
      referralInput.value = `${window.location.origin}/register.html?ref=${user.referralCode}`;
    }
  }
}

// ============================================
// SPECIAL TASKS SYSTEM
// ============================================

class TaskSystem {
  constructor() {
    this.taskClicks = {};
    this.init();
  }
  
  init() {
    const taskList = document.getElementById('task-list');
    if (!taskList) return;
    
    taskList.innerHTML = '';
    
    CONFIG.TASK_LINKS.forEach(task => {
      const taskElement = this.createTaskElement(task);
      taskList.appendChild(taskElement);
    });
  }
  
  createTaskElement(task) {
    const user = getCurrentUser();
    const isCompleted = user && user.tasksCompleted && user.tasksCompleted.includes(task.id);
    
    const div = document.createElement('div');
    div.className = 'task-item';
    div.innerHTML = `
      <div class="task-info">
        <h4>${task.name}</h4>
        <p>Visit the link to unlock reward</p>
      </div>
      <div class="task-reward">
        <span>+${CONFIG.POINTS_PER_TASK} pts</span>
      </div>
      <button class="btn btn-primary task-btn" 
              id="task-btn-${task.id}" 
              onclick="taskSystem.handleTaskClick(${task.id})"
              ${isCompleted ? 'disabled' : ''}>
        ${isCompleted ? 'Completed' : 'Start Task'}
      </button>
    `;
    
    return div;
  }
  
  handleTaskClick(taskId) {
    const task = CONFIG.TASK_LINKS.find(t => t.id === taskId);
    if (!task) return;
    
    const user = getCurrentUser();
    if (!user) {
      window.location.href = 'login.html';
      return;
    }
    
    // Check if already completed
    if (user.tasksCompleted && user.tasksCompleted.includes(taskId)) {
      return;
    }
    
    const btn = document.getElementById(`task-btn-${taskId}`);
    
    if (!this.taskClicks[taskId]) {
      // First click - open link
      this.taskClicks[taskId] = 1;
      window.open(task.url, '_blank');
      if (btn) {
        btn.textContent = 'Confirm Task';
        btn.classList.remove('btn-primary');
        btn.classList.add('btn-accent');
      }
    } else {
      // Second click - confirm and reward
      this.completeTask(taskId);
    }
  }
  
  completeTask(taskId) {
    const user = getCurrentUser();
    if (!user) return;
    
    // Add points
    updateUserPoints(user.id, CONFIG.POINTS_PER_TASK);
    
    // Mark as completed
    if (!user.tasksCompleted) {
      user.tasksCompleted = [];
    }
    user.tasksCompleted.push(taskId);
    
    // Update in storage
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === user.id);
    if (userIndex !== -1) {
      users[userIndex].tasksCompleted = user.tasksCompleted;
      saveUsers(users);
      setCurrentUser(users[userIndex]);
    }
    
    // Update UI
    const btn = document.getElementById(`task-btn-${taskId}`);
    if (btn) {
      btn.textContent = 'Completed!';
      btn.disabled = true;
      btn.classList.remove('btn-accent');
      btn.classList.add('btn-primary');
      btn.style.background = 'var(--success)';
    }
    
    // Update balance display
    const balanceElement = document.getElementById('stat-balance');
    if (balanceElement) {
      animateCounter(balanceElement, 
        parseInt(balanceElement.textContent.replace(/,/g, '')), 
        user.points + CONFIG.POINTS_PER_TASK, 
        500
      );
    }
    
    playSound('success');
    
    // Show success message
    showMessage('task-message', `+${CONFIG.POINTS_PER_TASK} points added!`, 'success');
  }
}

// ============================================
// LEADERBOARD
// ============================================

function renderLeaderboard() {
  const leaderboardList = document.getElementById('leaderboard-list');
  if (!leaderboardList) return;
  
  const leaderboard = getLeaderboard();
  leaderboardList.innerHTML = '';
  
  leaderboard.forEach((entry, index) => {
    const item = document.createElement('div');
    item.className = `leaderboard-item ${index < 3 ? 'top-3' : ''}`;
    item.innerHTML = `
      <div class="leaderboard-rank">${entry.rank}</div>
      <div class="leaderboard-user">
        <div class="leaderboard-avatar">${entry.username.charAt(0).toUpperCase()}</div>
        <span class="leaderboard-name">${entry.username}</span>
      </div>
      <div class="leaderboard-points">${formatNumber(entry.points)} pts</div>
    `;
    leaderboardList.appendChild(item);
  });
}

// ============================================
// WITHDRAW SYSTEM
// ============================================

function handleWithdraw() {
  const user = getCurrentUser();
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  
  if (user.points < CONFIG.MIN_WITHDRAW) {
    alert(`You need at least ${formatNumber(CONFIG.MIN_WITHDRAW)} points to withdraw. Keep earning!`);
    playSound('error');
  } else {
    alert(`Withdrawal request submitted!\n\nAmount: ${formatNumber(user.points)} points\nStatus: Pending Review\n\nOur team will process your request within 24-48 hours.`);
    playSound('success');
  }
}

// ============================================
// DAILY BONUS
// ============================================

function showDailyBonus() {
  const overlay = document.getElementById('overlay');
  const bonusModal = document.getElementById('daily-bonus');
  
  if (overlay && bonusModal) {
    overlay.classList.add('show');
    bonusModal.classList.add('show');
    playSound('bonus');
    
    setTimeout(() => {
      overlay.classList.remove('show');
      bonusModal.classList.remove('show');
    }, 3000);
  }
}

// ============================================
// SECURITY FEATURES
// ============================================

function initSecurity() {
  // Disable right-click
  document.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    return false;
  });
  
  // Prevent copy from word display
  const wordDisplay = document.getElementById('word-display');
  if (wordDisplay) {
    wordDisplay.addEventListener('copy', (e) => {
      e.preventDefault();
      return false;
    });
    
    wordDisplay.addEventListener('cut', (e) => {
      e.preventDefault();
      return false;
    });
  }
  
  // Prevent keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    // Disable Ctrl+U (view source)
    if (e.ctrlKey && e.key === 'u') {
      e.preventDefault();
      return false;
    }
    
    // Disable F12 (dev tools)
    if (e.key === 'F12') {
      e.preventDefault();
      return false;
    }
    
    // Disable Ctrl+Shift+I/J
    if (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J')) {
      e.preventDefault();
      return false;
    }
  });
}

// ============================================
// DASHBOARD INITIALIZATION
// ============================================

function initDashboard() {
  const user = getCurrentUser();
  
  // Check if logged in
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  
  // Update welcome message
  const welcomeElement = document.getElementById('welcome-username');
  if (welcomeElement) {
    welcomeElement.textContent = user.username;
  }
  
  // Update stats
  const balanceElement = document.getElementById('stat-balance');
  if (balanceElement) {
    balanceElement.textContent = formatNumber(user.points);
  }
  
  const referralCountElement = document.getElementById('stat-referrals');
  if (referralCountElement) {
    referralCountElement.textContent = formatNumber(user.referralCount || 0);
  }
  
  // Initialize referral link
  initReferralLink();
  
  // Initialize game
  window.game = new CopyPasteGame();
  
  // Initialize tasks
  window.taskSystem = new TaskSystem();
  
  // Render leaderboard
  renderLeaderboard();
  
  // Show daily bonus if applicable
  if (user.gotDailyBonus) {
    setTimeout(showDailyBonus, 500);
  }
  
  // Initialize security
  initSecurity();
}

// ============================================
// PAGE INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  // Create particles
  const particlesContainer = document.getElementById('particles');
  if (particlesContainer) {
    for (let i = 0; i < 30; i++) {
      const particle = document.createElement('div');
      particle.className = 'particle';
      particle.style.left = Math.random() * 100 + '%';
      particle.style.animationDelay = Math.random() * 15 + 's';
      particle.style.animationDuration = (10 + Math.random() * 10) + 's';
      particlesContainer.appendChild(particle);
    }
  }
  
  // Initialize based on page
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  
  if (currentPage === 'dashboard.html') {
    initDashboard();
  } else if (currentPage === 'register.html') {
    initRegisterPage();
  } else if (currentPage === 'login.html') {
    initLoginPage();
  } else {
    // Home page - check if already logged in
    const user = getCurrentUser();
    if (user) {
      const navLinks = document.getElementById('nav-links');
      if (navLinks) {
        navLinks.innerHTML = `
          <a href="dashboard.html" class="nav-link">Dashboard</a>
          <a href="dashboard.html" class="btn btn-primary">Go to Dashboard</a>
        `;
      }
    }
  }
});

// ============================================
// REGISTER PAGE
// ============================================

function initRegisterPage() {
  // Check for referral code in URL
  const urlParams = new URLSearchParams(window.location.search);
  const refCode = urlParams.get('ref');
  if (refCode) {
    const refInput = document.getElementById('referral-code');
    if (refInput) {
      refInput.value = refCode;
    }
  }
  
  const form = document.getElementById('register-form');
  if (form) {
    form.addEventListener('submit', handleRegister);
  }
}

function handleRegister(e) {
  e.preventDefault();
  
  const username = document.getElementById('username').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const confirmPassword = document.getElementById('confirm-password').value;
  const referralCode = document.getElementById('referral-code').value.trim();
  
  // Validation
  if (!username || !email || !password) {
    showMessage('register-message', 'Please fill in all required fields', 'error');
    return;
  }
  
  if (username.length < 3) {
    showMessage('register-message', 'Username must be at least 3 characters', 'error');
    return;
  }
  
  if (password.length < 6) {
    showMessage('register-message', 'Password must be at least 6 characters', 'error');
    return;
  }
  
  if (password !== confirmPassword) {
    showMessage('register-message', 'Passwords do not match', 'error');
    return;
  }
  
  if (!email.includes('@') || !email.includes('.')) {
    showMessage('register-message', 'Please enter a valid email', 'error');
    return;
  }
  
  // Register user
  const result = registerUser(username, email, password, referralCode);
  
  if (result.success) {
    showMessage('register-message', result.message, 'success');
    playSound('success');
    
    setTimeout(() => {
      window.location.href = 'dashboard.html';
    }, 1000);
  } else {
    showMessage('register-message', result.message, 'error');
    playSound('error');
  }
}

// ============================================
// LOGIN PAGE
// ============================================

function initLoginPage() {
  const form = document.getElementById('login-form');
  if (form) {
    form.addEventListener('submit', handleLogin);
  }
}

function handleLogin(e) {
  e.preventDefault();
  
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  
  if (!email || !password) {
    showMessage('login-message', 'Please enter email and password', 'error');
    return;
  }
  
  const result = loginUser(email, password);
  
  if (result.success) {
    showMessage('login-message', result.message, 'success');
    playSound('success');
    
    setTimeout(() => {
      window.location.href = 'dashboard.html';
    }, 1000);
  } else {
    showMessage('login-message', result.message, 'error');
    playSound('error');
  }
}

// ============================================
// EXPORTS
// ============================================

window.logoutUser = logoutUser;
window.copyReferralLink = copyReferralLink;
window.handleWithdraw = handleWithdraw;
window.taskSystem = null;
window.game = null;
