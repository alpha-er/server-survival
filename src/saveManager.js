class SaveManager {
    constructor() {
        this.maxSlots = 3;
        this.autoSaveInterval = 60000; // Auto-save every 60 seconds
        this.autoSaveTimer = null;
    }

    // Serialize the current game state
    serializeState() {
        const saveData = {
            version: '1.0',
            timestamp: Date.now(),
            gameMode: STATE.gameMode,

            // Core game state
            money: STATE.money,
            reputation: STATE.reputation,
            requestsProcessed: STATE.requestsProcessed,
            score: { ...STATE.score },
            currentRPS: STATE.currentRPS,
            timeScale: STATE.timeScale,

            // Sandbox state
            sandboxBudget: STATE.sandboxBudget,
            upkeepEnabled: STATE.upkeepEnabled,
            trafficDistribution: { ...STATE.trafficDistribution },
            burstCount: STATE.burstCount,

            // Achievement state
            unlockedAchievements: Array.from(STATE.unlockedAchievements),
            consecutiveSuccesses: STATE.consecutiveSuccesses,
            totalEarnings: STATE.totalEarnings,

            // Services
            services: STATE.services.map(s => this.serializeService(s)),

            // Connections
            connections: STATE.connections.map(c => ({
                from: c.from,
                to: c.to
            })),

            // Internet node connections
            internetConnections: STATE.internetNode.connections
        };

        return saveData;
    }

    // Serialize a single service
    serializeService(service) {
        const data = {
            id: service.id,
            type: service.type,
            position: {
                x: service.position.x,
                y: service.position.y,
                z: service.position.z
            },
            tier: service.tier,
            connections: [...service.connections],
            rrIndex: service.rrIndex
        };

        // ASG-specific data
        if (service.type === 'asg') {
            data.managedCompute = service.managedCompute ? [...service.managedCompute] : [];
        }

        return data;
    }

    // Deserialize and restore game state
    deserializeState(saveData) {
        if (!saveData || saveData.version !== '1.0') {
            console.error('Invalid or incompatible save data');
            return false;
        }

        try {
            // Stop current game
            STATE.isRunning = false;

            // Clear existing game
            this.clearGame();

            // Restore basic state
            STATE.gameMode = saveData.gameMode;
            STATE.money = saveData.money;
            STATE.reputation = saveData.reputation;
            STATE.requestsProcessed = saveData.requestsProcessed;
            STATE.score = { ...saveData.score };
            STATE.currentRPS = saveData.currentRPS;
            STATE.timeScale = saveData.timeScale;

            // Restore sandbox state
            STATE.sandboxBudget = saveData.sandboxBudget;
            STATE.upkeepEnabled = saveData.upkeepEnabled;
            STATE.trafficDistribution = { ...saveData.trafficDistribution };
            STATE.burstCount = saveData.burstCount;

            // Restore achievements
            STATE.unlockedAchievements = new Set(saveData.unlockedAchievements);
            STATE.consecutiveSuccesses = saveData.consecutiveSuccesses || 0;
            STATE.totalEarnings = saveData.totalEarnings || 0;

            // Restore services
            saveData.services.forEach(serviceData => {
                const pos = new THREE.Vector3(
                    serviceData.position.x,
                    serviceData.position.y,
                    serviceData.position.z
                );
                const service = new Service(serviceData.type, pos);
                service.id = serviceData.id;
                service.tier = serviceData.tier;
                service.rrIndex = serviceData.rrIndex;

                // Restore tier visuals and config
                if (serviceData.tier > 1 && (serviceData.type === 'compute' || serviceData.type === 'db')) {
                    const tiers = CONFIG.services[serviceData.type].tiers;
                    const tierData = tiers[serviceData.tier - 1];
                    service.config = { ...service.config, capacity: tierData.capacity };

                    // Add tier rings
                    for (let i = 2; i <= serviceData.tier; i++) {
                        const ringGeo = new THREE.TorusGeometry(
                            serviceData.type === 'db' ? 2.2 : 1.3,
                            0.1, 8, 32
                        );
                        const ringMat = new THREE.MeshBasicMaterial({
                            color: serviceData.type === 'db' ? 0xff0000 : 0xffff00
                        });
                        const ring = new THREE.Mesh(ringGeo, ringMat);
                        ring.rotation.x = Math.PI / 2;
                        ring.position.y = -service.mesh.position.y + (i === 2 ? 0.5 : 1.0);
                        service.mesh.add(ring);
                        service.tierRings.push(ring);
                    }
                }

                // Restore ASG-specific data
                if (serviceData.type === 'asg' && serviceData.managedCompute) {
                    service.managedCompute = [...serviceData.managedCompute];
                }

                STATE.services.push(service);
            });

            // Restore connections (after all services are created)
            saveData.connections.forEach(connData => {
                const from = connData.from === 'internet'
                    ? STATE.internetNode
                    : STATE.services.find(s => s.id === connData.from);
                const to = STATE.services.find(s => s.id === connData.to);

                if (from && to) {
                    from.connections.push(connData.to);

                    // Create visual line
                    const pts = [from.position.clone(), to.position.clone()];
                    pts[0].y = pts[1].y = 1;
                    const geo = new THREE.BufferGeometry().setFromPoints(pts);
                    const mat = new THREE.LineBasicMaterial({ color: CONFIG.colors.line });
                    const line = new THREE.Line(geo, mat);
                    connectionGroup.add(line);
                    STATE.connections.push({ from: connData.from, to: connData.to, mesh: line });
                }
            });

            // Restore internet connections
            STATE.internetNode.connections = [...saveData.internetConnections];

            // Update UI
            updateScoreUI();
            if (typeof updateAchievementProgress === 'function') {
                updateAchievementProgress();
            }

            // Show/hide panels based on mode
            const sandboxPanel = document.getElementById('sandboxPanel');
            const objectivesPanel = document.getElementById('objectivesPanel');
            if (saveData.gameMode === 'sandbox') {
                if (sandboxPanel) sandboxPanel.classList.remove('hidden');
                if (objectivesPanel) objectivesPanel.classList.add('hidden');
            } else {
                if (sandboxPanel) sandboxPanel.classList.add('hidden');
                if (objectivesPanel) objectivesPanel.classList.remove('hidden');
            }

            // Resume game
            STATE.isRunning = true;
            STATE.lastTime = performance.now();

            return true;
        } catch (error) {
            console.error('Error loading save:', error);
            return false;
        }
    }

    // Clear the current game
    clearGame() {
        // Clear services
        STATE.services.forEach(s => s.destroy());
        STATE.services = [];

        // Clear requests
        STATE.requests.forEach(r => r.destroy());
        STATE.requests = [];

        // Clear connections
        STATE.connections.forEach(c => {
            if (c.mesh) {
                connectionGroup.remove(c.mesh);
                c.mesh.geometry.dispose();
                c.mesh.material.dispose();
            }
        });
        STATE.connections = [];

        // Clear visual groups
        while (serviceGroup.children.length > 0) {
            serviceGroup.remove(serviceGroup.children[0]);
        }
        while (connectionGroup.children.length > 0) {
            connectionGroup.remove(connectionGroup.children[0]);
        }
        while (requestGroup.children.length > 0) {
            requestGroup.remove(requestGroup.children[0]);
        }

        // Reset internet node
        STATE.internetNode.connections = [];
    }

    // Save to localStorage slot
    saveToSlot(slotId) {
        try {
            const saveData = this.serializeState();
            const slotKey = `game_save_slot_${slotId}`;
            localStorage.setItem(slotKey, JSON.stringify(saveData));

            // Also save metadata for the slot browser
            const metadata = {
                slotId: slotId,
                timestamp: saveData.timestamp,
                gameMode: saveData.gameMode,
                score: saveData.score.total,
                money: saveData.money
            };
            localStorage.setItem(`${slotKey}_meta`, JSON.stringify(metadata));

            return true;
        } catch (error) {
            console.error('Error saving to slot:', error);
            return false;
        }
    }

    // Load from localStorage slot
    loadFromSlot(slotId) {
        try {
            const slotKey = `game_save_slot_${slotId}`;
            const savedData = localStorage.getItem(slotKey);

            if (!savedData) {
                console.warn(`No save found in slot ${slotId}`);
                return false;
            }

            const saveData = JSON.parse(savedData);
            return this.deserializeState(saveData);
        } catch (error) {
            console.error('Error loading from slot:', error);
            return false;
        }
    }

    // Get all save slot metadata
    getAllSlots() {
        const slots = [];
        for (let i = 1; i <= this.maxSlots; i++) {
            const metaKey = `game_save_slot_${i}_meta`;
            const metaData = localStorage.getItem(metaKey);

            if (metaData) {
                try {
                    slots.push(JSON.parse(metaData));
                } catch (e) {
                    slots.push(null);
                }
            } else {
                slots.push(null);
            }
        }
        return slots;
    }

    // Delete a save slot
    deleteSlot(slotId) {
        const slotKey = `game_save_slot_${slotId}`;
        localStorage.removeItem(slotKey);
        localStorage.removeItem(`${slotKey}_meta`);
    }

    // Auto-save functionality
    startAutoSave() {
        this.stopAutoSave();
        this.autoSaveTimer = setInterval(() => {
            if (STATE.isRunning && STATE.gameStarted) {
                this.saveToSlot('autosave');
                console.log('Auto-saved game');
            }
        }, this.autoSaveInterval);
    }

    stopAutoSave() {
        if (this.autoSaveTimer) {
            clearInterval(this.autoSaveTimer);
            this.autoSaveTimer = null;
        }
    }

    // Quick save to autosave slot
    quickSave() {
        return this.saveToSlot('autosave');
    }

    // Quick load from autosave slot
    quickLoad() {
        return this.loadFromSlot('autosave');
    }
}

// Create global instance
const saveManager = new SaveManager();
