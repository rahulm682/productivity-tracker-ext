export const groupSessionsByIntent = (sessions) => {
    if (!sessions || sessions.length === 0) return [];

    const grouped = [];
    let currentGroup = {
        intent: sessions[0].ai_intent,
        totalDuration: 0,
        startTime: sessions[0].start_time,
        sessions: []
    };

    sessions.forEach((session, index) => {
        // If the intent changes, push the current group and start a new one
        if (session.ai_intent !== currentGroup.intent) {
            grouped.push(currentGroup);
            currentGroup = {
                intent: session.ai_intent,
                totalDuration: 0,
                startTime: session.start_time,
                sessions: []
            };
        }

        currentGroup.sessions.push(session);
        currentGroup.totalDuration += session.active_duration_seconds;

        // Push the final group on the last iteration
        if (index === sessions.length - 1) {
            grouped.push(currentGroup);
        }
    });

    return grouped;
};
