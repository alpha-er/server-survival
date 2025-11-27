class AchievementManager {
    constructor() {
        this.checkInterval = 1000; // Check every second
        this.lastCheck = 0;
    }

    // Initialize or reset achievement tracking
    reset() {
        STATE.unlockedAchievements = new Set();
        STATE.achievementQueue = [];
        STATE.consecutiveSuccesses = 0;
        STATE.consecutiveFails = 0;
        STATE.perfectReputationTime = 0;
        STATE.profitableTime = 0;
        STATE.totalEarnings = 0;
        STATE.fullStackBuilt = false;
        STATE.fullStackBuildTime = null;
        STATE.gameStartTime = performance.now() / 1000;

        // Load achievements from localStorage
        const saved = localStorage.getItem('achievements');
        if (saved) {
            try {
                const savedAchievements = JSON.parse(saved);
                STATE.unlockedAchievements = new Set(savedAchievements);
            } catch (e) {
                console.warn('Failed to load saved achievements', e);
            }
        }
    }

    // Save achievements to localStorage
    save() {
        const achievements = Array.from(STATE.unlockedAchievements);
        localStorage.setItem('achievements', JSON.stringify(achievements));
    }

    // Check if an achievement is unlocked
    isUnlocked(achievementId) {
        return STATE.unlockedAchievements.has(achievementId);
    }

    // Unlock an achievement
    unlock(achievementId) {
        if (this.isUnlocked(achievementId)) return false;

        const achievement = ACHIEVEMENTS[achievementId];
        if (!achievement) return false;

        STATE.unlockedAchievements.add(achievementId);
        STATE.achievementQueue.push(achievement);
        this.save();

        // Play sound
        if (STATE.sound) {
            STATE.sound.playPlace(); // You can create a special achievement sound later
        }

        return true;
    }

    // Check all achievements
    checkAchievements(dt) {
        this.lastCheck += dt;
        if (this.lastCheck < this.checkInterval) return;
        this.lastCheck = 0;

        // Update time-based tracking
        this.updateTimeTracking(dt);

        // Check each achievement
        for (const achievementId in ACHIEVEMENTS) {
            if (this.isUnlocked(achievementId)) continue;

            const achievement = ACHIEVEMENTS[achievementId];
            try {
                if (achievement.checkCondition(STATE)) {
                    this.unlock(achievementId);
                }
            } catch (e) {
                console.warn(`Error checking achievement ${achievementId}:`, e);
            }
        }

        // Check full stack build time
        this.checkFullStackBuild();
    }

    // Update time-based tracking values
    updateTimeTracking(dt) {
        const dtSeconds = dt / 1000;

        // Track perfect reputation time
        if (STATE.reputation >= 100) {
            STATE.perfectReputationTime += dtSeconds;
        } else {
            STATE.perfectReputationTime = 0;
        }

        // Track profitable time (survival mode only)
        if (STATE.gameMode === 'survival' && STATE.money > 0) {
            STATE.profitableTime += dtSeconds;
        } else if (STATE.gameMode === 'survival') {
            STATE.profitableTime = 0;
        }
    }

    // Check if full stack is built for speed achievement
    checkFullStackBuild() {
        if (STATE.fullStackBuilt) return;

        const types = new Set(STATE.services.map(s => s.type));
        const hasFullStack = types.has('waf') && types.has('alb') &&
                           types.has('compute') && types.has('db') && types.has('s3');

        if (hasFullStack) {
            STATE.fullStackBuilt = true;
            const currentTime = performance.now() / 1000;
            STATE.fullStackBuildTime = currentTime - STATE.gameStartTime;
        }
    }

    // Track successful request
    onRequestSuccess() {
        STATE.consecutiveSuccesses++;
        STATE.consecutiveFails = 0;
    }

    // Track failed request
    onRequestFail() {
        STATE.consecutiveFails++;
        STATE.consecutiveSuccesses = 0;
    }

    // Track earnings
    onEarnings(amount) {
        if (amount > 0) {
            STATE.totalEarnings += amount;
        }
    }

    // Get all unlocked achievements
    getUnlockedAchievements() {
        return Array.from(STATE.unlockedAchievements).map(id => ACHIEVEMENTS[id]);
    }

    // Get achievements by category
    getByCategory(category) {
        return Object.values(ACHIEVEMENTS)
            .filter(a => a.category === category)
            .map(a => ({
                ...a,
                unlocked: this.isUnlocked(a.id)
            }));
    }

    // Get progress statistics
    getProgress() {
        const total = Object.keys(ACHIEVEMENTS).length;
        const unlocked = STATE.unlockedAchievements.size;
        return {
            total,
            unlocked,
            percentage: Math.round((unlocked / total) * 100)
        };
    }
}

// Create global achievement manager instance
const achievementManager = new AchievementManager();
