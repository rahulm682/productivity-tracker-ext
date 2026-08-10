let API_URL = "http://localhost:9001/api/v1/sessions/";

chrome.management.getSelf((extensionInfo) => {
    if (extensionInfo.installType !== "development") {
        API_URL = "https://rahul.maurya.com/api/v1/sessions/";
    }
});


chrome.runtime.onInstalled.addListener(() => {
    chrome.alarms.create("heartbeat", { periodInMinutes: 1.0 });
    chrome.storage.local.get(['deviceId'], (result) => {
        if (!result.deviceId) {
            chrome.storage.local.set({ deviceId: crypto.randomUUID() });
        }
    });
});

chrome.alarms.get("heartbeat", (alarm) => {
    if (!alarm) chrome.alarms.create("heartbeat", { periodInMinutes: 1.0 });
});

async function syncSessionToServer() {
    const data = await chrome.storage.local.get(['currentSession', 'deviceId']);
    const currentSession = data.currentSession;
    const deviceId = data.deviceId;

    if (!currentSession) return;

    const now = Date.now();
    const elapsedSinceTick = Math.floor((now - currentSession.lastActiveTick) / 1000);
    let finalDuration = currentSession.activeDurationSeconds || 0;

    if (elapsedSinceTick > 0 && elapsedSinceTick <= 65) {
        finalDuration += elapsedSinceTick;
    }

    let contentData = { metadata: {}, engagement: { clicks: 0, scrolls: 0, keystrokes: 0 } };
    try {
        const response = await chrome.tabs.sendMessage(currentSession.tabId, { action: "getHeartbeatData" });
        if (response) contentData = response;
    } catch (e) { }

    currentSession.totalClicks = (currentSession.totalClicks || 0) + (contentData.engagement?.clicks || 0);
    currentSession.totalScrolls = (currentSession.totalScrolls || 0) + (contentData.engagement?.scrolls || 0);
    currentSession.totalKeystrokes = (currentSession.totalKeystrokes || 0) + (contentData.engagement?.keystrokes || 0);

    currentSession.metadata = contentData.metadata || currentSession.metadata || {};

    await chrome.storage.local.set({ currentSession: currentSession });

    const payload = {
        id: currentSession.id,
        device_id: deviceId,
        url: currentSession.url,
        domain: currentSession.domain,
        start_time: new Date(currentSession.startTime).toISOString(),
        end_time: new Date().toISOString(),
        active_duration_seconds: finalDuration,
        background_audio_seconds: currentSession.bgAudioSeconds || 0,
        metadata: {
            ...currentSession.metadata,
            granular_engagement: {
                clicks: currentSession.totalClicks,
                scrolls: currentSession.totalScrolls,
                keystrokes: currentSession.totalKeystrokes
            }
        }
    };

    await sendPayload(payload);
}

async function handleTabSwitch(tabId) {
    await syncSessionToServer();

    try {
        const tab = await chrome.tabs.get(tabId);
        if (tab && tab.url && (tab.url.startsWith("http://") || tab.url.startsWith("https://"))) {
            const now = Date.now();
            const newSession = {
                id: crypto.randomUUID(),
                tabId: tab.id,
                url: tab.url,
                domain: new URL(tab.url).hostname,
                startTime: now,
                lastActiveTick: now,
                activeDurationSeconds: 0,
                bgAudioSeconds: 0,
                totalClicks: 0,
                totalScrolls: 0,
                totalKeystrokes: 0,
                metadata: {}
            };
            await chrome.storage.local.set({ currentSession: newSession, idleTicks: 0 });
        } else {
            await chrome.storage.local.set({ currentSession: null });
        }
    } catch (e) { }
}

chrome.tabs.onActivated.addListener(activeInfo => handleTabSwitch(activeInfo.tabId));

chrome.windows.onFocusChanged.addListener(async (windowId) => {
    if (windowId === chrome.windows.WINDOW_ID_NONE) {
        await syncSessionToServer();
        await chrome.storage.local.set({ currentSession: null });
    } else {
        chrome.tabs.query({ active: true, windowId: windowId }, (tabs) => {
            if (tabs[0]) handleTabSwitch(tabs[0].id);
        });
    }
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
    const data = await chrome.storage.local.get(['currentSession']);
    if (data.currentSession && data.currentSession.tabId === tabId) {
        await syncSessionToServer();
        await chrome.storage.local.set({ currentSession: null });
    }
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name !== "heartbeat") return;

    const data = await chrome.storage.local.get(['currentSession', 'idleTicks']);
    if (!data.currentSession) return;

    let idleTicks = data.idleTicks || 0;
    const session = data.currentSession;
    const now = Date.now();

    const idleState = await chrome.idle.queryState(60);

    if (idleState === "idle" || idleState === "locked") {
        idleTicks++;
        await chrome.storage.local.set({ idleTicks: idleTicks });

        session.lastActiveTick = now;
        await chrome.storage.local.set({ currentSession: session });

        if (idleTicks >= 2) return;
    } else {
        await chrome.storage.local.set({ idleTicks: 0 });

        const elapsed = Math.floor((now - session.lastActiveTick) / 1000);
        session.activeDurationSeconds += elapsed;
        session.lastActiveTick = now;
    }

    const audibleTabs = await chrome.tabs.query({ audible: true });
    const isBackgroundAudioPlaying = audibleTabs.some(t => !t.active);
    if (isBackgroundAudioPlaying) {
        session.bgAudioSeconds = (session.bgAudioSeconds || 0) + 60;
    }

    await chrome.storage.local.set({ currentSession: session });
    await syncSessionToServer();
});

async function sendPayload(payload) {
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        // console.log(`Upserted: ${payload.domain} (${payload.active_duration_seconds}s active)`);
        flushOfflineQueue();
    } catch (error) {
        // console.warn("Network offline. Queueing payload...");
        chrome.storage.local.get({ offlineQueue: [] }, (result) => {
            const queue = result.offlineQueue;
            const existingIndex = queue.findIndex(item => item.id === payload.id);
            if (existingIndex >= 0) queue[existingIndex] = payload;
            else queue.push(payload);
            chrome.storage.local.set({ offlineQueue: queue });
        });
    }
}

function flushOfflineQueue() {
    chrome.storage.local.get({ offlineQueue: [] }, async (result) => {
        const queue = result.offlineQueue;
        if (queue.length === 0) return;

        // console.log(`Flushing ${queue.length} offline items...`);
        chrome.storage.local.set({ offlineQueue: [] });

        for (const payload of queue) {
            sendPayload(payload);
        }
    });
}
