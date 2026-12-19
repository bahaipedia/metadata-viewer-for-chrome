const API_BASE = "https://digitalbahairesources.org";
const BAHAICHAT_BASE = "https://bahai.chat";
const UNITS_ENDPOINT = "/api/units";
let activeGooglePollRunId = 0;

// Helper to get headers easily
const getHeaders = (token?: string, showcaseMode?: boolean) => {
    const manifest = chrome.runtime.getManifest();
    const headers: any = {
        'Content-Type': 'application/json',
        'X-Client-Version': manifest.version // <--- THE VERSION LOCK
    };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    if (showcaseMode) {
        headers['X-View-Showcase'] = 'true';
    }
    return headers;
};

// 1. SIDE PANEL TOGGLE
chrome.action.onClicked.addListener((tab) => {
    if (tab.id) {
        (chrome.sidePanel as any).open({ tabId: tab.id });
    }
});

// 2. UNIFIED MESSAGE HANDLER
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    
    if (request.type === 'PERFORM_HANDSHAKE') {
        performHandshake(request.credentials).then(sendResponse);
        return true; 
    }

    if (request.type === 'PERFORM_GOOGLE_HANDSHAKE') {
        performGoogleHandshake().then(sendResponse);
        return true;
    }

    if (request.type === 'CANCEL_GOOGLE_HANDSHAKE') {
        activeGooglePollRunId += 1;
        sendResponse({ success: true });
        return true;
    }

    if (request.type === 'FETCH_PAGE_DATA') {
        fetchPageData(request.source_code, request.source_page_id).then(sendResponse);
        return true; 
    }

    // Handle Batch Fetch for Bahai.org
    if (request.type === 'FETCH_BATCH_DATA') {
        fetchBatchData(request.source_code, request.page_ids).then(sendResponse);
        return true; 
    }

    if (request.type === 'BATCH_REALIGN_UNITS') {
        const { updates } = request;
        if (updates && updates.length > 0) {
            // Fire and forget (don't await response in the UI thread)
            batchRealignUnits(updates); 
        }
        return true;
    }

    // --- Handle Refresh Trigger from Side Panel ---
    if (request.type === 'REFRESH_HIGHLIGHTS') {
        const targetTabId = sender.tab?.id || request.tabId;
        if (targetTabId) {
             chrome.tabs.sendMessage(targetTabId, { type: 'TRIGGER_DATA_RELOAD' });
        } else {
            chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                if (tabs[0]?.id) {
                    chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_DATA_RELOAD' });
                }
            });
        }
        return true;
    }

    if (request.type === 'UNIT_CLICKED') {
        console.log("Unit clicked:", request.unit);
        
        // 1. Open the Side Panel
        if (sender.tab?.id) {
            (chrome.sidePanel as any).open({ tabId: sender.tab.id });
            
            // 2. Relay the message to the side panel
            setTimeout(() => {
                chrome.runtime.sendMessage({ ...request, fromBackground: true });
            }, 500);
        }
    }
    
    if (request.type === 'NAVIGATE_TO_UNIT') {
        const { source_code, source_page_id, unit_id, title, connected_anchors } = request;

        let targetUrl = '';

        // Determine the real navigation ID (Anchor vs PageID)
        let navId = source_page_id;
        if (source_code === 'lib' && connected_anchors && connected_anchors.length > 0) {
            navId = connected_anchors[0];
        }

        // Handle Bahai.org Library & Legacy reference.bahai.org
        if (source_code === 'lib') {
            const navStr = String(navId || '').trim();
            if (navStr.includes('.html') || navStr.includes('/')) {
                const cleanRef = navStr.replace(/^\/+/, '');
                if (cleanRef.startsWith('http://') || cleanRef.startsWith('https://')) {
                    targetUrl = cleanRef;
                } else if (/^(en|fa|ar)\/t\//i.test(cleanRef)) {
                    targetUrl = `https://reference.bahai.org/${cleanRef}`;
                } else {
                    targetUrl = `https://reference.bahai.org/en/t/${cleanRef}`;
                }
            } else {
                targetUrl = `https://www.bahai.org/r/${navStr}`;
            }
        } else {
            // 1. Resolve Base URL (Adjust domains if necessary)
            let baseUrl = 'https://bahai.works'; 
            if (source_code === 'bp') baseUrl = 'https://bahaipedia.org';
            if (source_code === 'bd') baseUrl = 'https://bahaidata.org';
            if (source_code === 'bm') baseUrl = 'https://bahai.media';

            // MediaWiki standard URL pattern
            targetUrl = `${baseUrl}/index.php?curid=${navId}`;
            if (title) {
                const safeTitle = title.replace(/ /g, '_');
                const prettyTitle = encodeURIComponent(safeTitle).replace(/%2F/g, '/');
                targetUrl = `${baseUrl}/${prettyTitle}`;
            } else {
                console.warn(`[Nav] Title missing for PageID ${navId}. Falling back to curid.`);
            }
        }

        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            const currentTab = tabs[0];
            if (!currentTab?.id) return;

            // 2. Check if we are already on the correct page
            let isOnPage = false;
            if (currentTab.url) {
                try {
                    const currentUrlObj = new URL(currentTab.url);
                    const targetUrlObj = new URL(targetUrl);
                    
                    // Check 1: Exact Path Match (handles pretty URLs)
                    const pathsMatch = currentUrlObj.pathname === targetUrlObj.pathname;
                    
                    // Check 2: Legacy Curid Match (fallback)
                    const curidMatch = currentTab.url.includes(`curid=${navId}`);

                    // Check 3: Hostname must match (prevents false positives across wikis)
                    const hostsMatch = currentUrlObj.hostname === targetUrlObj.hostname;

                    // [UPDATE] Check 4: Bahai.org Shortlink Logic (Using navId)
                    let libraryMatch = false;
                    if (source_code === 'lib' && targetUrlObj.hostname !== 'reference.bahai.org') {
                          libraryMatch = currentUrlObj.href.includes(String(navId)) || 
                                         currentUrlObj.hash.includes(String(navId));
                    }

                    isOnPage = hostsMatch && (pathsMatch || curidMatch || libraryMatch);
                } catch (e) {
                    console.error("Error parsing URLs", e);
                }
            }

            if (isOnPage) {
                // A. Same Page: Just Scroll
                chrome.tabs.sendMessage(currentTab.id, { 
                    type: 'SCROLL_TO_UNIT', 
                    unit_id 
                });
            } else {
                // B. Different Page: Navigate -> Wait for Load -> Scroll
                chrome.tabs.update(currentTab.id, { url: targetUrl }, (updatedTab) => {
                    // Determine the correct ID (updatedTab.id might be undefined in some contexts, fallback to current)
                    const targetTabId = updatedTab?.id || currentTab.id;
                    if (!targetTabId) return;

                    const listener = (tabId: number, changeInfo: any) => {
                        if (tabId === targetTabId && changeInfo.status === 'complete') {
                            
                            // --- CHANGE: Retry Loop ---
                            // We repeatedly attempt to send the message. If the content script
                            // isn't ready (runtime.lastError), we wait and try again.
                            let attempts = 0;
                            const maxAttempts = 20; // Try for ~4 seconds total

                            const sendMessageRetry = () => {
                                chrome.tabs.sendMessage(tabId, { 
                                    type: 'SCROLL_TO_UNIT', 
                                    unit_id 
                                }, (response) => {
                                    if (chrome.runtime.lastError) {
                                        // Content script not listening yet? Wait and retry.
                                        attempts++;
                                        if (attempts < maxAttempts) {
                                            setTimeout(sendMessageRetry, 200);
                                        } else {
                                            console.warn("[Nav] Scroll timeout: Content script never responded.");
                                        }
                                    } 
                                    // If no error, message received. 
                                    // highlighter.ts will handle the element rendering wait.
                                });
                            };

                            sendMessageRetry();
                            // --------------------------

                            chrome.tabs.onUpdated.removeListener(listener);
                        }
                    };
                    chrome.tabs.onUpdated.addListener(listener);
                });
            }
        });
    }
});

// 3. PAGE DATA FETCH (Replicating useApi logic without Hooks)
async function fetchPageData(sourceCode: string, sourcePageId: number) {
    try {
        // 1. Get Token (Same as useApi; falls back to read-only sample mode when absent)
        const storage = await chrome.storage.local.get(['api_token', 'showcase_mode']);
        const token = storage.api_token;
        const showcaseMode = Boolean(storage.showcase_mode);

        // 2. Construct URL
        const url = new URL(`${API_BASE}${UNITS_ENDPOINT}`);
        url.searchParams.append('source_code', sourceCode);
        url.searchParams.append('source_page_id', String(sourcePageId));

        // 3. Fetch (Same headers as useApi)
        let response = await fetch(url.toString(), {
            method: 'GET',
            headers: getHeaders(token, showcaseMode) 
        });

        if ((response.status === 401 || response.status === 403) && token) {
            await chrome.storage.local.remove(['api_token', 'user_info']);
            response = await fetch(url.toString(), {
                method: 'GET',
                headers: getHeaders(undefined, false)
            });
        }

        if (!response.ok) {
            console.error(`[Background] API Error ${response.status}: ${response.statusText}`);
            return { units: [] };
        }

        const data = await response.json();
        
        // Ensure we return the array expected by highlighter.ts
        // If your API returns { units: [...] }, use data.units. If it returns the array directly, use data.
        return { units: data.units || data }; 

    } catch (e) {
        console.error("[Background] Network error fetching page data:", e);
        return { units: [] };
    }
}

// Function to Fetch Multiple IDs at once
async function fetchBatchData(sourceCode: string, pageIds: (number | string)[]) {
    try {
        const storage = await chrome.storage.local.get(['api_token', 'showcase_mode']);
        const token = storage.api_token;
        const showcaseMode = Boolean(storage.showcase_mode);

        // We use POST because the list of IDs could be long
        let response = await fetch(`${API_BASE}/api/units/batch`, {
            method: 'POST',
            headers: getHeaders(token, showcaseMode),
            body: JSON.stringify({
                source_code: sourceCode,
                source_page_ids: pageIds
            })
        });

        if ((response.status === 401 || response.status === 403) && token) {
            await chrome.storage.local.remove(['api_token', 'user_info']);
            response = await fetch(`${API_BASE}/api/units/batch`, {
                method: 'POST',
                headers: getHeaders(undefined, false),
                body: JSON.stringify({
                    source_code: sourceCode,
                    source_page_ids: pageIds
                })
            });
        }

        if (!response.ok) {
            console.error(`[Background] Batch API Error ${response.status}`);
            return { units: [] };
        }

        const data = await response.json();
        return { units: data.units || data };

    } catch (e) {
        console.error("[Background] Batch network error:", e);
        return { units: [] };
    }
}

// 4. AUTH HANDSHAKE
async function performHandshake(credentials?: {email: string, password: string}) {
    try {
        if (!credentials || !credentials.email || !credentials.password) {
            return { success: false, error: "Email and password are required." };
        }
        
        const response = await fetch(`${API_BASE}/auth/verify-session`, {
            method: "POST",
            headers: getHeaders(), 
            body: JSON.stringify({ 
                email: credentials.email.trim(), 
                password: credentials.password 
            })
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
            return { success: false, error: data.error || `Login Failed: ${response.statusText}` };
        }

        const displayEmail = data.email || data.username || credentials.email.trim();
        await chrome.storage.local.set({ 
            api_token: data.token,
            showcase_mode: false,
            user_info: {
                uid: data.uid,
                email: displayEmail,
                username: displayEmail,
                role: data.role,
                is_showcase_owner: Boolean(data.is_showcase_owner),
                allow_tag_ai_training: data.allow_tag_ai_training !== false
            }
        });

        return { success: true, user: displayEmail };

    } catch (err: any) {
        return { success: false, error: err.message };
    }
}

function generateRandomHex(byteLength: number): string {
    const bytes = new Uint8Array(byteLength);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(text: string): Promise<string> {
    const data = new TextEncoder().encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

function sleepMs(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function performGoogleHandshake() {
    const runId = ++activeGooglePollRunId;
    try {
        const sessionId = generateRandomHex(16);
        const verifier = generateRandomHex(32);
        const challenge = await sha256Hex(verifier);

        const targetUrl = `${BAHAICHAT_BASE}/api/auth/google?ext_session=${sessionId}&ext_challenge=${challenge}`;
        await chrome.tabs.create({ url: targetUrl, active: true });

        const maxAttempts = 45; // ~90s total window
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            await sleepMs(2000);
            if (runId !== activeGooglePollRunId) {
                return { success: false, cancelled: true };
            }

            let response: Response;
            try {
                response = await fetch(`${API_BASE}/auth/google-extension-exchange`, {
                    method: 'POST',
                    headers: getHeaders(),
                    body: JSON.stringify({ session_id: sessionId, verifier })
                });
            } catch {
                continue;
            }

            if (response.status === 202) {
                continue;
            }

            const data = await response.json().catch(() => ({}));
            if (!response.ok || data.status !== 'ok' || !data.token) {
                return {
                    success: false,
                    error: data.error || 'Google sign-in could not be completed.'
                };
            }

            const displayEmail = data.email || data.username || 'User';
            await chrome.storage.local.set({
                api_token: data.token,
                showcase_mode: false,
                user_info: {
                    uid: data.uid,
                    email: displayEmail,
                    username: displayEmail,
                    role: data.role,
                    is_showcase_owner: Boolean(data.is_showcase_owner),
                    allow_tag_ai_training: data.allow_tag_ai_training !== false
                }
            });
            await chrome.storage.local.remove(['saved_password']);

            chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                if (tabs[0]?.id) {
                    chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_DATA_RELOAD' });
                }
            });

            return { success: true, user: displayEmail };
        }

        return {
            success: false,
            error: 'Google sign-in timed out. Please click "Continue with Google" to try again.'
        };
    } catch (err: any) {
        return { success: false, error: err?.message || 'Could not start Google sign-in.' };
    }
}

// 5. HELPER: Send Realignments
async function batchRealignUnits(updates: any[]) {
    try {
        const storage = await chrome.storage.local.get(['api_token', 'showcase_mode']);
        const token = storage.api_token;
        if (!token || storage.showcase_mode) return;

        await fetch(`${API_BASE}/api/units/batch_realign`, {
            method: 'PATCH',
            headers: getHeaders(token),
            body: JSON.stringify({ updates })
        });
        console.log(`[Background] Sent ${updates.length} healing updates.`);
    } catch (e) {
        console.error("[Background] Failed to send realignments:", e);
    }
}
