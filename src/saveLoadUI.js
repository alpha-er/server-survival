// Save/Load UI Management

// Open save/load modal
window.openSaveLoad = function() {
    document.getElementById('saveload-modal').classList.remove('hidden');
    renderSaveSlots();
};

// Close save/load modal
window.closeSaveLoad = function() {
    document.getElementById('saveload-modal').classList.add('hidden');
};

// Render all save slots
function renderSaveSlots() {
    const container = document.getElementById('save-slots-container');
    if (!container) return;

    container.innerHTML = '';

    // Check autosave
    const autosaveMeta = localStorage.getItem('game_save_slot_autosave_meta');
    const autosaveInfo = document.getElementById('autosave-info');
    if (autosaveInfo) {
        if (autosaveMeta) {
            const meta = JSON.parse(autosaveMeta);
            autosaveInfo.textContent = formatSaveInfo(meta);
        } else {
            autosaveInfo.textContent = 'No save data';
        }
    }

    // Render manual slots
    for (let i = 1; i <= 3; i++) {
        const metaKey = `game_save_slot_${i}_meta`;
        const metaData = localStorage.getItem(metaKey);

        const slotDiv = document.createElement('div');
        slotDiv.className = 'glass-panel p-4 rounded-lg border border-gray-700';

        if (metaData) {
            const meta = JSON.parse(metaData);
            slotDiv.innerHTML = `
                <div class="flex items-center justify-between">
                    <div class="flex items-center gap-3 flex-1">
                        <div class="text-2xl">💾</div>
                        <div class="flex-1">
                            <div class="text-white font-bold">Slot ${i}</div>
                            <div class="text-xs text-gray-400 font-mono">${formatSaveInfo(meta)}</div>
                        </div>
                    </div>
                    <div class="flex gap-2">
                        <button onclick="saveToSlot(${i})"
                            class="px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg text-sm font-bold transition-colors">
                            Save
                        </button>
                        <button onclick="loadSlot(${i})"
                            class="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-bold transition-colors">
                            Load
                        </button>
                        <button onclick="deleteSlot(${i})"
                            class="px-4 py-2 bg-red-600/20 hover:bg-red-600/40 text-red-400 rounded-lg text-sm font-bold transition-colors">
                            Delete
                        </button>
                    </div>
                </div>
            `;
        } else {
            slotDiv.innerHTML = `
                <div class="flex items-center justify-between">
                    <div class="flex items-center gap-3 flex-1">
                        <div class="text-2xl opacity-30">💾</div>
                        <div class="flex-1">
                            <div class="text-gray-500 font-bold">Slot ${i}</div>
                            <div class="text-xs text-gray-600 font-mono">Empty slot</div>
                        </div>
                    </div>
                    <div class="flex gap-2">
                        <button onclick="saveToSlot(${i})"
                            class="px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg text-sm font-bold transition-colors">
                            Save
                        </button>
                    </div>
                </div>
            `;
        }

        container.appendChild(slotDiv);
    }
}

// Format save info for display
function formatSaveInfo(meta) {
    const date = new Date(meta.timestamp);
    const dateStr = date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
    const mode = meta.gameMode === 'sandbox' ? 'Sandbox' : 'Survival';
    return `${mode} | Score: ${meta.score} | Money: $${Math.floor(meta.money)} | ${dateStr}`;
}

// Save to specific slot
window.saveToSlot = function(slotId) {
    if (!STATE.gameStarted) {
        showSaveLoadNotification('❌ No game in progress', 'red');
        return;
    }

    const success = saveManager.saveToSlot(slotId);
    if (success) {
        showSaveLoadNotification(`💾 Saved to Slot ${slotId === 'autosave' ? 'Auto-Save' : slotId}`, 'green');
        renderSaveSlots();
    } else {
        showSaveLoadNotification('❌ Save failed', 'red');
    }
};

// Load from specific slot
window.loadSlot = function(slotId) {
    const success = saveManager.loadFromSlot(slotId);
    if (success) {
        showSaveLoadNotification(`📂 Loaded from Slot ${slotId === 'autosave' ? 'Auto-Save' : slotId}`, 'blue');
        closeSaveLoad();
    } else {
        showSaveLoadNotification('❌ Load failed', 'red');
    }
};

// Delete specific slot
window.deleteSlot = function(slotId) {
    if (confirm(`Are you sure you want to delete this save?`)) {
        saveManager.deleteSlot(slotId);
        showSaveLoadNotification('🗑️ Save deleted', 'gray');
        renderSaveSlots();
    }
};

// Show save/load notification
function showSaveLoadNotification(text, color) {
    const notification = document.getElementById('saveload-notification');
    if (!notification) return;

    const colorMap = {
        green: 'border-green-500',
        blue: 'border-blue-500',
        red: 'border-red-500',
        gray: 'border-gray-500'
    };

    // Update border color
    const panel = notification.querySelector('.glass-panel');
    panel.className = `glass-panel border-2 ${colorMap[color] || 'border-green-500'} p-3 rounded-xl shadow-2xl`;

    // Update text
    document.getElementById('saveload-notif-text').textContent = text;

    // Show notification
    notification.classList.remove('hidden');

    // Hide after 3 seconds
    setTimeout(() => {
        notification.classList.add('hidden');
    }, 3000);
}

// Quick save (F5)
window.quickSave = function() {
    if (!STATE.gameStarted) return;
    const success = saveManager.quickSave();
    if (success) {
        showSaveLoadNotification('⚡ Quick Save', 'green');
    }
};

// Quick load (F9)
window.quickLoad = function() {
    const success = saveManager.quickLoad();
    if (success) {
        showSaveLoadNotification('⚡ Quick Load', 'blue');
    } else {
        showSaveLoadNotification('❌ No quick save found', 'red');
    }
};

// Keyboard shortcuts
document.addEventListener('keydown', (event) => {
    // Don't trigger if typing in an input
    if (event.target.tagName === 'INPUT') return;

    // F5 - Quick Save
    if (event.key === 'F5') {
        event.preventDefault();
        quickSave();
    }

    // F9 - Quick Load
    if (event.key === 'F9') {
        event.preventDefault();
        quickLoad();
    }
});
