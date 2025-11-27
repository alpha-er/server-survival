// Achievement UI Management

// Open achievements modal
window.openAchievements = function() {
    document.getElementById('achievements-modal').classList.remove('hidden');
    renderAchievements();
};

// Close achievements modal
window.closeAchievements = function() {
    document.getElementById('achievements-modal').classList.add('hidden');
};

// Render all achievements in the modal
function renderAchievements() {
    const container = document.getElementById('achievements-container');
    if (!container) return;

    container.innerHTML = '';

    // Get achievements by category
    const categories = Object.keys(ACHIEVEMENT_CATEGORIES);

    categories.forEach(category => {
        const achievements = Object.values(ACHIEVEMENTS).filter(a => a.category === category);
        if (achievements.length === 0) return;

        // Category header
        const categoryHeader = document.createElement('div');
        categoryHeader.className = 'col-span-full mt-4 first:mt-0';
        categoryHeader.innerHTML = `
            <h3 class="text-lg font-bold uppercase tracking-wider mb-3" style="color: ${ACHIEVEMENT_CATEGORIES[category].color}">
                ${ACHIEVEMENT_CATEGORIES[category].name}
            </h3>
        `;
        container.appendChild(categoryHeader);

        // Achievement cards
        achievements.forEach(achievement => {
            const unlocked = achievementManager.isUnlocked(achievement.id);
            const card = document.createElement('div');
            card.className = `glass-panel p-4 rounded-lg border ${
                unlocked ? 'border-yellow-500/50 bg-yellow-500/5' : 'border-gray-700 bg-gray-800/30 opacity-50'
            } transition-all`;

            card.innerHTML = `
                <div class="flex items-start gap-3">
                    <div class="text-3xl ${unlocked ? '' : 'grayscale opacity-30'}">${achievement.icon}</div>
                    <div class="flex-1">
                        <div class="flex items-center gap-2 mb-1">
                            <span class="text-white font-bold">${achievement.name}</span>
                            ${unlocked ? '<span class="text-yellow-400 text-xs">✓ UNLOCKED</span>' : ''}
                        </div>
                        <p class="text-gray-400 text-sm">${achievement.description}</p>
                    </div>
                </div>
            `;

            container.appendChild(card);
        });
    });

    // Update progress
    updateAchievementProgress();
}

// Update achievement progress display
function updateAchievementProgress() {
    const progress = achievementManager.getProgress();

    // Update button progress
    const buttonProgress = document.getElementById('achievement-progress');
    if (buttonProgress) {
        buttonProgress.textContent = `${progress.unlocked}/${progress.total}`;
    }

    // Update modal progress
    const count = document.getElementById('achievement-count');
    const total = document.getElementById('achievement-total');
    const percentage = document.getElementById('achievement-percentage');
    const progressBar = document.getElementById('achievement-progress-bar');

    if (count) count.textContent = progress.unlocked;
    if (total) total.textContent = progress.total;
    if (percentage) percentage.textContent = `${progress.percentage}%`;
    if (progressBar) progressBar.style.width = `${progress.percentage}%`;
}

// Show achievement unlock notification
function showAchievementNotification(achievement) {
    const notification = document.getElementById('achievement-notification');
    if (!notification) return;

    // Set content
    document.getElementById('achievement-notif-icon').textContent = achievement.icon;
    document.getElementById('achievement-notif-name').textContent = achievement.name;
    document.getElementById('achievement-notif-desc').textContent = achievement.description;

    // Show notification
    notification.classList.remove('hidden');

    // Hide after 4 seconds
    setTimeout(() => {
        notification.classList.add('hidden');
    }, 4000);

    // Update progress display
    updateAchievementProgress();
}

// Process achievement notification queue
function processAchievementQueue() {
    if (STATE.achievementQueue.length > 0) {
        const achievement = STATE.achievementQueue.shift();
        showAchievementNotification(achievement);
    }
}

// Check for new achievements and show notifications
setInterval(() => {
    if (STATE.isRunning) {
        processAchievementQueue();
    }
}, 1000);

// Initialize achievement progress on page load
window.addEventListener('load', () => {
    updateAchievementProgress();
});
