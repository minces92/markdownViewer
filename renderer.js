const { ipcRenderer, webFrame } = require('electron');
const path = require('path');

// Lazy load heavy modules
let marked;
let hljs;

// DOM Elements
const tabBar = document.getElementById('tab-bar');
const appBody = document.getElementById('app-body');
const emptyState = document.getElementById('empty-state');
const addTabBtn = document.getElementById('add-tab-btn');
const tabContentTemplate = document.getElementById('tab-content-template');
const openFileBtn = document.getElementById('open-file-btn');
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const highlightThemeLink = document.getElementById('highlight-theme-link');

// State
let tabs = [];
let activeTabId = null;
let tabCounter = 0;

function updateCodeTheme(isDark) {
    if (highlightThemeLink) {
        highlightThemeLink.href = isDark ? 'highlight-dark.css' : 'highlight-light.css';
    }
}

// Initialize
(async function init() {
    // Restore Theme
    const savedTheme = localStorage.getItem('markdown-viewer-theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-theme');
        updateCodeTheme(true);
        ipcRenderer.send('set-theme', 'dark');
    } else {
        updateCodeTheme(false);
        ipcRenderer.send('set-theme', 'light');
    }

    // Restore session or show empty state
    await restoreSession();

    // Setup event listeners
    setupEventListeners();

    // Theme Toggle Listener
    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', () => {
            document.body.classList.toggle('dark-theme');
            const isDark = document.body.classList.contains('dark-theme');
            updateCodeTheme(isDark);
            ipcRenderer.send('set-theme', isDark ? 'dark' : 'light');
            localStorage.setItem('markdown-viewer-theme', isDark ? 'dark' : 'light');
        });
    }

    // Lazy load modules in background if not already needed immediately
    requestIdleCallback(() => {
        loadModules();
    });
})();

function loadModules() {
    if (!marked) {
        marked = require('marked');
        hljs = require('highlight.js');

        marked.use({
            renderer: {
                code(code, lang) {
                    const language = hljs.getLanguage(lang) ? lang : null;
                    const highlighted = language
                        ? hljs.highlight(code, { language }).value
                        : hljs.highlightAuto(code).value;
                    return `<pre><code class="hljs language-${lang || 'plaintext'}">${highlighted}</code></pre>`;
                }
            }
        });

        marked.use({
            gfm: true,
            breaks: true
        });

        // Re-render all tabs once modules are loaded (if they had content waiting)
        tabs.forEach(tab => {
            if (tab.content) renderMarkdown(tab);
        });
    }
}

// Session Management
async function restoreSession() {
    try {
        const savedSession = JSON.parse(localStorage.getItem('markdown-viewer-session'));
        if (savedSession && savedSession.files && savedSession.files.length > 0) {
            for (const filePath of savedSession.files) {
                await openFile(filePath, false); // false = don't activate each one, maybe activate last
            }
            if (savedSession.activeId && getTabById(savedSession.activeId)) {
                switchTab(savedSession.activeId);
            } else if (tabs.length > 0) {
                switchTab(tabs[tabs.length - 1].id);
            }
        } else {
            updateUI();
        }
    } catch (e) {
        console.error('Failed to restore session:', e);
        updateUI();
    }
}

function saveSession() {
    const filePaths = tabs.filter(t => t.filePath).map(t => t.filePath);
    const sessionData = {
        files: filePaths,
        activeId: activeTabId // Note: this ID is transient, logic might need to rely on index or matching path
    };
    localStorage.setItem('markdown-viewer-session', JSON.stringify(sessionData));
}

// Tab Management
function createTab(filePath = null, content = '') {
    const id = `tab-${Date.now()}-${tabCounter++}`;
    const title = filePath ? path.basename(filePath) : 'Untitled';

    // Create UI Elements from Template
    const fragment = tabContentTemplate.content.cloneNode(true);
    const tabContentEl = fragment.querySelector('.tab-content');
    tabContentEl.id = `content-${id}`;

    const editor = tabContentEl.querySelector('.editor');
    const preview = tabContentEl.querySelector('.preview');
    const toggleBtn = tabContentEl.querySelector('.toggle-editor-btn');

    editor.value = content;

    // Bind specific events for this tab
    editor.addEventListener('input', () => {
        const tab = getTabById(id);
        if (tab) {
            tab.content = editor.value;
            tab.isDirty = true; // Todo: indicator
            renderMarkdown(tab);
        }
    });

    toggleBtn.addEventListener('click', () => {
        const container = tabContentEl.querySelector('.container');
        container.classList.toggle('editor-hidden');
        toggleBtn.classList.toggle('closed');
    });

    // Preview click delegation for Copy Button
    preview.addEventListener('click', (e) => {
        if (e.target.classList.contains('copy-code-btn')) {
            const code = decodeURIComponent(e.target.dataset.code);
            navigator.clipboard.writeText(code).then(() => {
                const originalText = e.target.textContent;
                e.target.textContent = 'Copied!';
                e.target.classList.add('copied');
                setTimeout(() => {
                    e.target.textContent = originalText;
                    e.target.classList.remove('copied');
                }, 2000);
            });
        }
    });

    appBody.appendChild(tabContentEl);

    const tabData = {
        id,
        filePath,
        title,
        content,
        elements: {
            tab: null, // Will be created in updateTabBar
            content: tabContentEl,
            editor,
            preview
        },
        isDirty: false
    };

    tabs.push(tabData);
    updateTabBar();

    // If modules are loaded, render immediately, else wait
    if (marked) {
        renderMarkdown(tabData);
    } else {
        // Force load if not yet loaded (e.g. strict first load)
        loadModules();
    }

    return id;
}

function closeTab(id) {
    const index = tabs.findIndex(t => t.id === id);
    if (index === -1) return;

    const tab = tabs[index];

    // Todo: Check isDirty and ask to save? (Skipping for now as per instructions "Lite")

    // Remove Elements
    tab.elements.content.remove();
    if (tab.elements.tab) tab.elements.tab.remove();

    tabs.splice(index, 1);

    if (tabs.length === 0) {
        activeTabId = null;
    } else if (activeTabId === id) {
        // Switch to neighbor
        const newIndex = index === 0 ? 0 : index - 1;
        switchTab(tabs[newIndex].id);
    }

    updateTabBar();
    saveSession();
}

function switchTab(id) {
    activeTabId = id;
    tabs.forEach(t => {
        if (t.id === id) {
            t.elements.content.classList.add('active');
            if (t.elements.tab) t.elements.tab.classList.add('active');
            document.title = `Markdown Viewer Lite - ${t.title}`;
        } else {
            t.elements.content.classList.remove('active');
            if (t.elements.tab) t.elements.tab.classList.remove('active');
        }
    });
    // Check if empty (should not happen if we switched to a valid tab, but good to be safe)
    updateUI();
    saveSession();
}

function updateTabBar() {
    tabBar.innerHTML = '';

    // Drag State
    let draggedTabId = null;

    tabs.forEach((tab, index) => {
        const tabEl = document.createElement('div');
        tabEl.className = 'tab';
        if (tab.id === activeTabId) tabEl.classList.add('active');

        tabEl.draggable = true;
        tabEl.dataset.id = tab.id;

        tabEl.innerHTML = `
            <span class="title" title="${tab.filePath || 'Untitled'}">${tab.title}</span>
            <div class="close-btn" title="Close">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8 2.146 2.854z"/>
                </svg>
            </div>
        `;

        // Drag Events
        tabEl.addEventListener('dragstart', (e) => {
            draggedTabId = tab.id;
            e.dataTransfer.effectAllowed = 'move';
            tabEl.classList.add('dragging');
        });

        tabEl.addEventListener('dragend', () => {
            tabEl.classList.remove('dragging');
            draggedTabId = null;
        });

        tabEl.addEventListener('dragover', (e) => {
            e.preventDefault(); // Necessary to allow dropping
            e.dataTransfer.dropEffect = 'move';
        });

        tabEl.addEventListener('drop', (e) => {
            e.preventDefault();
            if (!draggedTabId || draggedTabId === tab.id) return;

            const fromIndex = tabs.findIndex(t => t.id === draggedTabId);
            const toIndex = index; // Current tab's index

            if (fromIndex !== -1 && toIndex !== -1) {
                // Move array item
                const [movedTab] = tabs.splice(fromIndex, 1);
                tabs.splice(toIndex, 0, movedTab);

                updateTabBar();
                saveSession();
            }
        });

        // Click Events
        tabEl.addEventListener('click', (e) => {
            // Handle click on the tab div itself (excluding close button children)
            if (!e.target.closest('.close-btn')) {
                switchTab(tab.id);
            }
        });

        tabEl.querySelector('.close-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            closeTab(tab.id);
        });

        tabBar.appendChild(tabEl);
        tab.elements.tab = tabEl;
    });

    updateUI();
}

function updateUI() {
    if (tabs.length === 0) {
        emptyState.classList.remove('hidden');
        appBody.classList.add('hidden'); // Optional: hide app body or just let it be empty
    } else {
        emptyState.classList.add('hidden');
        appBody.classList.remove('hidden'); // Ensure visible
    }
}

function getTabById(id) {
    return tabs.find(t => t.id === id);
}

function getActiveTab() {
    return tabs.find(t => t.id === activeTabId);
}

// Rendering
function renderMarkdown(tab) {
    if (!marked || !tab) return;

    const html = marked.parse(tab.content);
    tab.elements.preview.innerHTML = html;

    // Add Copy Buttons
    const preBlocks = tab.elements.preview.querySelectorAll('pre');
    preBlocks.forEach(pre => {
        const codeBlock = pre.querySelector('code');
        if (codeBlock) {
            // Wrap pre in a div for positioning
            const wrapper = document.createElement('div');
            wrapper.className = 'code-block-wrapper';
            pre.parentNode.insertBefore(wrapper, pre);
            wrapper.appendChild(pre);

            const btn = document.createElement('button');
            btn.className = 'copy-code-btn';
            btn.textContent = 'Copy';
            // Store code safely
            btn.dataset.code = encodeURIComponent(codeBlock.innerText);

            wrapper.appendChild(btn);
        }
    });
}

// File Operations
async function openFile(filePath, activate = true) {
    // Check if already open
    const existingTab = tabs.find(t => t.filePath === filePath);
    if (existingTab) {
        if (activate) switchTab(existingTab.id);
        return;
    }

    const result = await ipcRenderer.invoke('read-file', filePath);
    if (result.success) {
        const id = createTab(filePath, result.content);
        if (activate) switchTab(id);
    } else {
        alert('Error reading file: ' + result.error);
    }
}

async function saveCurrentFile(saveAs = false) {
    const tab = getActiveTab();
    if (!tab) return;

    const result = await ipcRenderer.invoke('save-file', {
        filePath: tab.filePath,
        content: tab.content,
        forceDialog: saveAs
    });

    if (result.success) {
        if (result.filePath) {
            tab.filePath = result.filePath;
            tab.title = path.basename(result.filePath);
            tab.isDirty = false; // Reset dirty
            updateTabBar();
            saveSession();
        }
    } else if (!result.canceled) {
        alert('Error saving: ' + result.error);
    }
}

// Event Listeners Registration
function setupEventListeners() {
    addTabBtn.addEventListener('click', () => {
        const id = createTab();
        switchTab(id);
    });

    openFileBtn.addEventListener('click', async () => {
        // Trigger file dialog via IPC
        ipcRenderer.invoke('show-open-dialog');
    });

    // Global Drag & Drop
    document.addEventListener('drop', (event) => {
        event.preventDefault();
        event.stopPropagation();

        const file = event.dataTransfer.files[0];
        if (file && (file.name.endsWith('.md') || file.type.startsWith('text/'))) {
            openFile(file.path);
        }
    });

    document.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
    });

    // Zoom Control
    document.addEventListener('wheel', (e) => {
        if (e.ctrlKey) {
            e.preventDefault(); // Prevent default scroll
            let zoomFactor = webFrame.getZoomFactor();
            if (e.deltaY > 0) {
                zoomFactor -= 0.1;
            } else {
                zoomFactor += 0.1;
            }
            // Clamp zoom
            zoomFactor = Math.max(0.5, Math.min(3.0, zoomFactor));
            webFrame.setZoomFactor(zoomFactor);
        }
    }, { passive: false });

    // IPC
    ipcRenderer.on('open-file', (event, filePath) => {
        openFile(filePath);
    });

    ipcRenderer.on('new-tab', () => {
        const id = createTab();
        switchTab(id);
    });

    ipcRenderer.on('save-file-command', () => {
        saveCurrentFile();
    });

    ipcRenderer.on('save-as-command', () => {
        saveCurrentFile(true);
    });

    // Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey) {
            switch (e.key.toLowerCase()) {
                case 's':
                    e.preventDefault();
                    if (e.shiftKey) {
                        saveCurrentFile(true);
                    } else {
                        saveCurrentFile();
                    }
                    break;
                case 'n':
                    e.preventDefault();
                    const id = createTab();
                    switchTab(id);
                    break;
                case 'w':
                    e.preventDefault();
                    if (activeTabId) closeTab(activeTabId);
                    break;
                case 'o':
                    e.preventDefault();
                    ipcRenderer.invoke('show-open-dialog');
                    break;
            }
        }
    });
}
