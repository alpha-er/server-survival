const ACHIEVEMENTS = {
    // Beginner Achievements
    first_service: {
        id: 'first_service',
        name: 'Cloud Pioneer',
        description: 'Place your first service',
        icon: '🏗️',
        category: 'beginner',
        checkCondition: (state) => state.services.length >= 1
    },
    first_connection: {
        id: 'first_connection',
        name: 'Connected',
        description: 'Create your first connection',
        icon: '🔗',
        category: 'beginner',
        checkCondition: (state) => state.connections.length >= 1
    },
    first_request: {
        id: 'first_request',
        name: 'Traffic Handler',
        description: 'Successfully process your first request',
        icon: '📨',
        category: 'beginner',
        checkCondition: (state) => state.requestsProcessed >= 1
    },

    // Infrastructure Achievements
    first_scale: {
        id: 'first_scale',
        name: 'Auto-Scaler',
        description: 'ASG spawns its first compute instance',
        icon: '⚡',
        category: 'infrastructure',
        checkCondition: (state) => {
            const asg = state.services.find(s => s.type === 'asg');
            return asg && asg.managedCompute && asg.managedCompute.length >= 1;
        }
    },
    full_stack: {
        id: 'full_stack',
        name: 'Full Stack',
        description: 'Build a complete infrastructure (WAF, ALB, Compute, DB, S3)',
        icon: '🏛️',
        category: 'infrastructure',
        checkCondition: (state) => {
            const types = new Set(state.services.map(s => s.type));
            return types.has('waf') && types.has('alb') && types.has('compute') &&
                   types.has('db') && types.has('s3');
        }
    },
    tier_master: {
        id: 'tier_master',
        name: 'Tier Master',
        description: 'Upgrade a service to tier 3',
        icon: '⭐',
        category: 'infrastructure',
        checkCondition: (state) => {
            return state.services.some(s => s.tier >= 3);
        }
    },

    // Traffic Achievements
    traffic_100: {
        id: 'traffic_100',
        name: 'Traffic Rookie',
        description: 'Process 100 requests',
        icon: '📦',
        category: 'traffic',
        checkCondition: (state) => state.requestsProcessed >= 100
    },
    traffic_500: {
        id: 'traffic_500',
        name: 'Traffic Handler',
        description: 'Process 500 requests',
        icon: '📫',
        category: 'traffic',
        checkCondition: (state) => state.requestsProcessed >= 500
    },
    traffic_1000: {
        id: 'traffic_1000',
        name: 'Traffic Master',
        description: 'Process 1000 requests',
        icon: '🚀',
        category: 'traffic',
        checkCondition: (state) => state.requestsProcessed >= 1000
    },

    // Security Achievements
    fraud_blocker: {
        id: 'fraud_blocker',
        name: 'Fraud Blocker',
        description: 'Block 10 fraudulent requests with WAF',
        icon: '🛡️',
        category: 'security',
        checkCondition: (state) => state.score.fraudBlocked >= 10
    },
    security_expert: {
        id: 'security_expert',
        name: 'Security Expert',
        description: 'Block 50 fraudulent requests',
        icon: '🔒',
        category: 'security',
        checkCondition: (state) => state.score.fraudBlocked >= 50
    },

    // Performance Achievements
    perfect_run: {
        id: 'perfect_run',
        name: 'Perfect Operations',
        description: 'Process 50 requests without a single failure',
        icon: '💯',
        category: 'performance',
        checkCondition: (state) => {
            // This requires tracking consecutive successes - will need state tracking
            return state.consecutiveSuccesses >= 50;
        }
    },
    reputation_keeper: {
        id: 'reputation_keeper',
        name: 'Reputation Keeper',
        description: 'Maintain 100 reputation for 2 minutes',
        icon: '👑',
        category: 'performance',
        checkCondition: (state) => {
            // Requires time tracking - will implement in state
            return state.perfectReputationTime >= 120;
        }
    },

    // Economic Achievements
    money_maker: {
        id: 'money_maker',
        name: 'Money Maker',
        description: 'Earn $1000 total',
        icon: '💰',
        category: 'economic',
        checkCondition: (state) => state.totalEarnings >= 1000
    },
    profitable: {
        id: 'profitable',
        name: 'Profitable',
        description: 'Reach $2000 in balance',
        icon: '💵',
        category: 'economic',
        checkCondition: (state) => state.money >= 2000
    },
    budget_manager: {
        id: 'budget_manager',
        name: 'Budget Manager',
        description: 'Stay profitable for 5 minutes in survival mode',
        icon: '📈',
        category: 'economic',
        checkCondition: (state) => {
            return state.gameMode === 'survival' && state.profitableTime >= 300;
        }
    },

    // Score Achievements
    score_100: {
        id: 'score_100',
        name: 'Getting Started',
        description: 'Reach 100 total score',
        icon: '🎯',
        category: 'score',
        checkCondition: (state) => state.score.total >= 100
    },
    score_500: {
        id: 'score_500',
        name: 'Skilled Operator',
        description: 'Reach 500 total score',
        icon: '🎖️',
        category: 'score',
        checkCondition: (state) => state.score.total >= 500
    },
    score_1000: {
        id: 'score_1000',
        name: 'Elite Operator',
        description: 'Reach 1000 total score',
        icon: '🏆',
        category: 'score',
        checkCondition: (state) => state.score.total >= 1000
    },

    // Special Achievements
    speed_builder: {
        id: 'speed_builder',
        name: 'Speed Builder',
        description: 'Build a full infrastructure in under 60 seconds',
        icon: '⚡',
        category: 'special',
        checkCondition: (state) => {
            if (!state.fullStackBuilt) return false;
            return state.fullStackBuildTime <= 60;
        }
    },
    minimalist: {
        id: 'minimalist',
        name: 'Minimalist',
        description: 'Reach 100 score with 5 or fewer services',
        icon: '🎨',
        category: 'special',
        checkCondition: (state) => {
            return state.score.total >= 100 && state.services.length <= 5;
        }
    },
    mega_scale: {
        id: 'mega_scale',
        name: 'Mega Scale',
        description: 'Have 10 compute instances running simultaneously',
        icon: '🌐',
        category: 'special',
        checkCondition: (state) => {
            return state.services.filter(s => s.type === 'compute').length >= 10;
        }
    }
};

// Achievement categories with colors
const ACHIEVEMENT_CATEGORIES = {
    beginner: { name: 'Beginner', color: '#10b981' },
    infrastructure: { name: 'Infrastructure', color: '#3b82f6' },
    traffic: { name: 'Traffic', color: '#f97316' },
    security: { name: 'Security', color: '#a855f7' },
    performance: { name: 'Performance', color: '#eab308' },
    economic: { name: 'Economic', color: '#10b981' },
    score: { name: 'Score', color: '#ef4444' },
    special: { name: 'Special', color: '#ec4899' }
};
