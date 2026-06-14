document.addEventListener("DOMContentLoaded", () => {
    // DOM Elements
    const chatForm = document.getElementById("chat-form");
    const userInput = document.getElementById("user-input");
    const sendButton = document.getElementById("send-button");
    const chatMessages = document.getElementById("chat-messages");
    const messagesViewport = document.getElementById("messages-viewport");
    const welcomeContainer = document.getElementById("welcome-container");
    const headerModelBadge = document.getElementById("header-model-badge");
    const newChatBtn = document.getElementById("new-chat-btn");
    const chatHistoryList = document.getElementById("chat-history-list");
    
    // Sidebar toggle (Mobile)
    const menuToggleBtn = document.getElementById("menu-toggle-btn");
    const sidebar = document.getElementById("sidebar");
    
    // Settings Drawer Elements
    const openSettingsBtn = document.getElementById("open-settings-btn");
    const openSettingsBtnSidebar = document.getElementById("open-settings-btn-sidebar");
    const closeSettingsBtn = document.getElementById("close-settings-btn");
    const settingsDrawer = document.getElementById("settings-drawer");
    const settingsBackdrop = document.getElementById("settings-backdrop");
    const saveSettingsBtn = document.getElementById("save-settings-btn");
    
    // Settings Input Elements
    const hfTokenInput = document.getElementById("hf-token-input");
    const toggleTokenVisibility = document.getElementById("toggle-token-visibility");
    const modelSelect = document.getElementById("model-select");
    const customModelGroup = document.getElementById("custom-model-group");
    const customModelInput = document.getElementById("custom-model-input");
    const tempSlider = document.getElementById("temp-slider");
    const tempVal = document.getElementById("temp-val");

    // Suggestion Cards
    const suggestionCards = document.querySelectorAll(".suggestion-card");

    // State Variables
    let currentSessionId = null;
    let sessions = {}; // Format: { sessionId: { title: "", messages: [] } }
    let appSettings = {
        hfToken: "",
        model: "deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B",
        customModel: "",
        temperature: 0.7
    };
    let isGenerating = false;

    // Configure Custom Marked Renderer for premium code block containers
    const renderer = new marked.Renderer();
    renderer.code = function(code, lang) {
        const language = lang || 'plaintext';
        // Handle code format. marked passes the code block content.
        // We clean up trailing/leading newlines.
        const cleanCode = code.replace(/\n$/, '');
        const highlighted = hljs.getLanguage(language)
            ? hljs.highlight(cleanCode, { language }).value
            : hljs.highlightAuto(cleanCode).value;

        return `
            <div class="code-block-container">
                <div class="code-block-header">
                    <span class="code-block-lang">${language}</span>
                    <button class="copy-code-btn" onclick="navigator.clipboard.writeText(decodeURIComponent('${encodeURIComponent(cleanCode)}')); this.innerHTML='<i data-lucide=\\'check\\'></i> Copied!'; lucide.createIcons(); setTimeout(() => { this.innerHTML='<i data-lucide=\\'copy\\'></i> Copy'; lucide.createIcons(); }, 2000)">
                        <i data-lucide="copy"></i> Copy
                    </button>
                </div>
                <pre><code class="hljs language-${language}">${highlighted}</code></pre>
            </div>
        `;
    };

    marked.setOptions({
        renderer: renderer,
        breaks: true,
        gfm: true
    });

    // Initialize the application
    init();

    function init() {
        loadSettings();
        loadSessions();
        setupEventListeners();
        updateSendButtonState();
        
        // Start with a new clean session if no past session exists
        const sessionIds = Object.keys(sessions);
        if (sessionIds.length > 0) {
            // Load the most recent session
            const sorted = sessionIds.sort((a, b) => b - a);
            loadSession(sorted[0]);
        } else {
            startNewSession();
        }
    }

    // Load Settings from LocalStorage
    function loadSettings() {
        const savedSettings = localStorage.getItem("hf_chatbot_settings");
        if (savedSettings) {
            try {
                appSettings = { ...appSettings, ...JSON.parse(savedSettings) };
            } catch (e) {
                console.error("Failed to parse settings", e);
            }
        }
        
        // Apply settings to form inputs
        hfTokenInput.value = appSettings.hfToken;
        tempSlider.value = appSettings.temperature;
        tempVal.textContent = appSettings.temperature;
        
        // Set model selection dropdown
        const standardModels = Array.from(modelSelect.options).map(opt => opt.value);
        if (standardModels.includes(appSettings.model)) {
            modelSelect.value = appSettings.model;
            customModelGroup.classList.add("hidden");
        } else {
            modelSelect.value = "custom";
            customModelInput.value = appSettings.model;
            customModelGroup.classList.remove("hidden");
        }
        
        updateHeaderBadge();
    }

    // Save Settings to LocalStorage
    function saveSettings() {
        appSettings.hfToken = hfTokenInput.value.trim();
        
        const selectedModel = modelSelect.value;
        if (selectedModel === "custom") {
            appSettings.model = customModelInput.value.trim() || "deepseek-ai/DeepSeek-V4-Pro";
        } else {
            appSettings.model = selectedModel;
        }
        
        appSettings.temperature = parseFloat(tempSlider.value);
        
        localStorage.setItem("hf_chatbot_settings", JSON.stringify(appSettings));
        updateHeaderBadge();
        closeSettings();
        
        // Let user know save was successful via console or simple indicator if needed
        console.log("Settings saved successfully.");
    }

    function updateHeaderBadge() {
        headerModelBadge.textContent = appSettings.model;
    }

    // Load Sessions from LocalStorage
    function loadSessions() {
        const savedSessions = localStorage.getItem("hf_chatbot_sessions");
        if (savedSessions) {
            try {
                sessions = JSON.parse(savedSessions);
            } catch (e) {
                console.error("Failed to parse sessions", e);
                sessions = {};
            }
        }
        renderSidebarHistory();
    }

    // Save Sessions to LocalStorage
    function saveSessionsToDisk() {
        localStorage.setItem("hf_chatbot_sessions", JSON.stringify(sessions));
        renderSidebarHistory();
    }

    // Start a clean, new session
    function startNewSession() {
        currentSessionId = Date.now().toString();
        sessions[currentSessionId] = {
            title: "New Conversation",
            messages: []
        };
        
        // Reset View
        chatMessages.innerHTML = "";
        welcomeContainer.classList.remove("hidden");
        
        saveSessionsToDisk();
        renderSidebarHistory();
    }

    // Load a specific session
    function loadSession(sessionId) {
        if (!sessions[sessionId]) return;
        currentSessionId = sessionId;
        
        chatMessages.innerHTML = "";
        const session = sessions[sessionId];
        
        if (session.messages.length === 0) {
            welcomeContainer.classList.remove("hidden");
        } else {
            welcomeContainer.classList.add("hidden");
            session.messages.forEach(msg => {
                renderMessageBubble(msg.role, msg.content);
            });
            scrollToBottom();
        }
        
        renderSidebarHistory();
    }

    // Delete a session
    function deleteSession(sessionId, event) {
        if (event) event.stopPropagation();
        
        delete sessions[sessionId];
        saveSessionsToDisk();
        
        if (currentSessionId === sessionId) {
            const remaining = Object.keys(sessions);
            if (remaining.length > 0) {
                loadSession(remaining.sort((a,b) => b-a)[0]);
            } else {
                startNewSession();
            }
        } else {
            renderSidebarHistory();
        }
    }

    // Render Chat History Sidebar
    function renderSidebarHistory() {
        chatHistoryList.innerHTML = "";
        
        // Sort sessions by creation time desc
        const sortedIds = Object.keys(sessions).sort((a, b) => b - a);
        
        sortedIds.forEach(id => {
            const session = sessions[id];
            
            const item = document.createElement("div");
            item.className = `history-item ${id === currentSessionId ? 'active' : ''}`;
            item.addEventListener("click", () => {
                loadSession(id);
                // Close sidebar on mobile after selection
                sidebar.classList.remove("open");
            });
            
            const content = document.createElement("div");
            content.className = "history-item-content";
            
            const messageIcon = document.createElement("i");
            messageIcon.setAttribute("data-lucide", "message-square");
            
            const title = document.createElement("span");
            title.className = "history-title";
            title.textContent = session.title || "New Conversation";
            
            content.appendChild(messageIcon);
            content.appendChild(title);
            
            const deleteBtn = document.createElement("button");
            deleteBtn.className = "delete-chat-btn";
            deleteBtn.title = "Delete Conversation";
            deleteBtn.innerHTML = `<i data-lucide="trash-2"></i>`;
            deleteBtn.addEventListener("click", (e) => deleteSession(id, e));
            
            item.appendChild(content);
            item.appendChild(deleteBtn);
            
            chatHistoryList.appendChild(item);
        });
        
        // Re-run lucide icons rendering
        lucide.createIcons();
    }

    // Render Message bubble in the UI
    function renderMessageBubble(role, content, elementId = null) {
        const wrapper = document.createElement("div");
        wrapper.className = `message-wrapper ${role}`;
        
        const avatar = document.createElement("div");
        avatar.className = "message-avatar";
        
        const avatarIcon = document.createElement("i");
        avatarIcon.setAttribute("data-lucide", role === "user" ? "user" : "bot");
        avatar.appendChild(avatarIcon);
        
        const contentWrapper = document.createElement("div");
        contentWrapper.className = "message-content-wrapper";
        
        const sender = document.createElement("div");
        sender.className = "message-sender";
        sender.textContent = role === "user" ? "You" : "DeepSeek Pro";
        
        const bubble = document.createElement("div");
        bubble.className = "message-bubble";
        if (elementId) {
            bubble.id = elementId;
        }
        
        if (role === "assistant") {
            // Parse Markdown safely
            bubble.innerHTML = marked.parse(content);
        } else {
            // Render plain text with line breaks preserved for user inputs
            bubble.textContent = content;
            bubble.style.whiteSpace = "pre-wrap";
        }
        
        contentWrapper.appendChild(sender);
        contentWrapper.appendChild(bubble);
        
        wrapper.appendChild(avatar);
        wrapper.appendChild(contentWrapper);
        
        chatMessages.appendChild(wrapper);
        
        // Initialize newly generated lucide icons in the message bubble
        lucide.createIcons();
    }

    // Show/Remove typing indicators
    function showTypingIndicator() {
        const wrapper = document.createElement("div");
        wrapper.className = "message-wrapper assistant typing-indicator-wrapper";
        wrapper.id = "typing-indicator";
        
        const avatar = document.createElement("div");
        avatar.className = "message-avatar";
        const avatarIcon = document.createElement("i");
        avatarIcon.setAttribute("data-lucide", "bot");
        avatar.appendChild(avatarIcon);
        
        const contentWrapper = document.createElement("div");
        contentWrapper.className = "message-content-wrapper";
        
        const sender = document.createElement("div");
        sender.className = "message-sender";
        sender.textContent = "DeepSeek Pro";
        
        const bubble = document.createElement("div");
        bubble.className = "message-bubble";
        
        const indicator = document.createElement("div");
        indicator.className = "typing-indicator";
        indicator.innerHTML = `
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
        `;
        
        bubble.appendChild(indicator);
        contentWrapper.appendChild(sender);
        contentWrapper.appendChild(bubble);
        wrapper.appendChild(avatar);
        wrapper.appendChild(contentWrapper);
        
        chatMessages.appendChild(wrapper);
        lucide.createIcons();
        scrollToBottom();
    }

    function removeTypingIndicator() {
        const indicator = document.getElementById("typing-indicator");
        if (indicator) {
            indicator.remove();
        }
    }

    // Scroll chat viewport to the bottom
    function scrollToBottom() {
        messagesViewport.scrollTop = messagesViewport.scrollHeight;
    }

    // Toggle Settings drawer
    function openSettings() {
        settingsDrawer.classList.add("open");
        settingsBackdrop.classList.add("open");
    }

    function closeSettings() {
        settingsDrawer.classList.remove("open");
        settingsBackdrop.classList.remove("open");
    }

    // Event listener setup
    function setupEventListeners() {
        // Toggle Settings panel
        openSettingsBtn.addEventListener("click", openSettings);
        openSettingsBtnSidebar.addEventListener("click", openSettings);
        closeSettingsBtn.addEventListener("click", closeSettings);
        settingsBackdrop.addEventListener("click", closeSettings);
        
        // Toggle Password visibility
        toggleTokenVisibility.addEventListener("click", () => {
            const type = hfTokenInput.type === "password" ? "text" : "password";
            hfTokenInput.type = type;
            const icon = toggleTokenVisibility.querySelector("i");
            if (type === "text") {
                icon.setAttribute("data-lucide", "eye-off");
            } else {
                icon.setAttribute("data-lucide", "eye");
            }
            lucide.createIcons();
        });

        // Toggle custom model input display
        modelSelect.addEventListener("change", () => {
            if (modelSelect.value === "custom") {
                customModelGroup.classList.remove("hidden");
            } else {
                customModelGroup.classList.add("hidden");
            }
        });

        // Temperature slider input feedback
        tempSlider.addEventListener("input", () => {
            tempVal.textContent = tempSlider.value;
        });

        // Save configs button
        saveSettingsBtn.addEventListener("click", saveSettings);

        // Textarea auto-sizing & Send hotkeys
        userInput.addEventListener("input", () => {
            userInput.style.height = "auto";
            userInput.style.height = (userInput.scrollHeight) + "px";
            updateSendButtonState();
        });

        userInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (!sendButton.disabled && !isGenerating) {
                    handleChatSubmit();
                }
            }
        });

        // Form submission
        chatForm.addEventListener("submit", (e) => {
            e.preventDefault();
            handleChatSubmit();
        });

        // New Chat Button click
        newChatBtn.addEventListener("click", startNewSession);

        // Sidebar toggle button (Mobile layout)
        menuToggleBtn.addEventListener("click", () => {
            sidebar.classList.toggle("open");
        });

        // Close sidebar if clicking outside it on mobile
        document.addEventListener("click", (e) => {
            if (window.innerWidth <= 768) {
                if (!sidebar.contains(e.target) && !menuToggleBtn.contains(e.target) && sidebar.classList.contains("open")) {
                    sidebar.classList.remove("open");
                }
            }
        });

        // Suggestion Cards click triggers message
        suggestionCards.forEach(card => {
            card.addEventListener("click", () => {
                const prompt = card.getAttribute("data-prompt");
                userInput.value = prompt;
                userInput.style.height = "auto";
                userInput.style.height = (userInput.scrollHeight) + "px";
                updateSendButtonState();
                handleChatSubmit();
            });
        });
    }

    // Toggle Send Button disabled state
    function updateSendButtonState() {
        const text = userInput.value.trim();
        sendButton.disabled = text.length === 0 || isGenerating;
    }

    // Handle form submission and make API call to FastAPI
    async function handleChatSubmit() {
        const text = userInput.value.trim();
        if (!text || isGenerating) return;

        isGenerating = true;
        updateSendButtonState();

        // Hide landing page if it is visible
        welcomeContainer.classList.add("hidden");

        // Add message to local storage state
        const userMsg = { role: "user", content: text };
        sessions[currentSessionId].messages.push(userMsg);
        
        // Auto update session title based on first user query
        if (sessions[currentSessionId].messages.length === 1) {
            const truncatedTitle = text.length > 28 ? text.substring(0, 25) + "..." : text;
            sessions[currentSessionId].title = truncatedTitle;
        }
        
        saveSessionsToDisk();
        renderMessageBubble("user", text);
        
        // Clear input box
        userInput.value = "";
        userInput.style.height = "auto";
        
        // Scroll down
        scrollToBottom();
        
        // Show typing indicator
        showTypingIndicator();

        try {
            // Prepare Request body & headers
            const headers = {
                "Content-Type": "application/json"
            };
            if (appSettings.hfToken) {
                headers["Authorization"] = `Bearer ${appSettings.hfToken}`;
            }

            const response = await fetch("/api/chat", {
                method: "POST",
                headers: headers,
                body: JSON.stringify({
                    messages: sessions[currentSessionId].messages,
                    model: appSettings.model,
                    temperature: appSettings.temperature
                })
            });

            removeTypingIndicator();

            if (!response.ok) {
                removeTypingIndicator();
                const errorData = await response.json();
                const errorMessage = errorData.detail || "An unexpected error occurred.";
                renderMessageBubble("assistant", `⚠️ **Error querying API:**\n\n${errorMessage}`);
                
                // Save error message to history so user sees what failed
                sessions[currentSessionId].messages.push({
                    role: "assistant",
                    content: `⚠️ Error querying API: ${errorMessage}`
                });
                saveSessionsToDisk();
            } else {
                removeTypingIndicator();
                
                const bubbleId = "msg-" + Date.now();
                renderMessageBubble("assistant", "", bubbleId);
                const bubbleElement = document.getElementById(bubbleId);
                
                const reader = response.body.getReader();
                const decoder = new TextDecoder("utf-8");
                let assistantContent = "";
                let done = false;
                let buffer = "";
                
                while (!done) {
                    const { value, done: doneReading } = await reader.read();
                    done = doneReading;
                    
                    if (value) {
                        buffer += decoder.decode(value, { stream: !done });
                        const lines = buffer.split("\n");
                        
                        // Keep the last partial line in the buffer
                        buffer = lines.pop();
                        
                        let isErrorEvent = false;
                        for (let line of lines) {
                            line = line.trim();
                            if (!line) continue;
                            
                            if (line.startsWith("event: error")) {
                                isErrorEvent = true;
                            } else if (line.startsWith("data: ")) {
                                const dataStr = line.slice(6);
                                let dataContent = dataStr;
                                try {
                                    const parsed = JSON.parse(dataStr);
                                    if (parsed && typeof parsed === 'object' && 'content' in parsed) {
                                        dataContent = parsed.content;
                                    }
                                } catch (err) {
                                    // Fallback to raw string if it's not JSON
                                    dataContent = dataStr;
                                }
                                
                                if (isErrorEvent) {
                                    bubbleElement.innerHTML = marked.parse(`⚠️ **Error querying API:**\n\n${dataContent}`);
                                    assistantContent = `⚠️ Error querying API: ${dataContent}`;
                                } else {
                                    assistantContent += dataContent;
                                    bubbleElement.innerHTML = marked.parse(assistantContent);
                                    lucide.createIcons();
                                }
                                scrollToBottom();
                            }
                        }
                    }
                }
                
                // Save complete assistant message to storage
                sessions[currentSessionId].messages.push({
                    role: "assistant",
                    content: assistantContent
                });
                saveSessionsToDisk();
            }
        } catch (err) {
            console.error(err);
            removeTypingIndicator();
            renderMessageBubble("assistant", `⚠️ **Connection Error:** Could not connect to the backend server. Make sure FastAPI server is running.`);
        } finally {
            isGenerating = false;
            updateSendButtonState();
            scrollToBottom();
        }
    }
});
