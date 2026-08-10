let engagementStats = {
    clicks: 0,
    scrolls: 0,
    keystrokes: 0
};

let lastInteraction = { click: 0, scroll: 0, keydown: 0 };

const THROTTLE = { click: 500, scroll: 2000, keydown: 400 };

window.addEventListener('click', () => {
    const now = Date.now();
    if (now - lastInteraction.click > THROTTLE.click) {
        engagementStats.clicks++;
        lastInteraction.click = now;
    }
}, { passive: true });

window.addEventListener('scroll', () => {
    const now = Date.now();
    if (now - lastInteraction.scroll > THROTTLE.scroll) {
        engagementStats.scrolls++;
        lastInteraction.scroll = now;
    }
}, { passive: true });

window.addEventListener('keydown', () => {
    const now = Date.now();
    if (now - lastInteraction.keydown > THROTTLE.keydown) {
        engagementStats.keystrokes++;
        lastInteraction.keydown = now;
    }
}, { passive: true });


function extractRichMetadata() {
    let mainTextSnippet = "";
    const article = document.querySelector('article');
    const main = document.querySelector('main');

    if (article) {
        mainTextSnippet = article.innerText.substring(0, 400);
    } else if (main) {
        mainTextSnippet = main.innerText.substring(0, 400);
    } else {
        const paragraphs = Array.from(document.querySelectorAll('p'))
            .map(p => p.innerText.trim())
            .filter(text => text.length > 30);
        mainTextSnippet = paragraphs.slice(0, 3).join(" ").substring(0, 400);
    }

    const meta = {
        title: document.title,
        content: {
            h1: document.querySelector('h1')?.innerText?.trim() || null,
            snippet: mainTextSnippet.replace(/\s+/g, ' ').trim(),
            is_localhost: window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        },
        media: {
            has_audio_playing: false,
            has_video_playing: false
        }
    };

    document.querySelectorAll('video, audio').forEach(el => {
        if (!el.paused) {
            if (el.tagName === 'VIDEO') meta.media.has_video_playing = true;
            if (el.tagName === 'AUDIO') meta.media.has_audio_playing = true;
        }
    });

    return meta;
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "getHeartbeatData") {
        sendResponse({
            metadata: extractRichMetadata(),
            engagement: { ...engagementStats }
        });

        engagementStats = { clicks: 0, scrolls: 0, keystrokes: 0 };
    }
    return true;
});
