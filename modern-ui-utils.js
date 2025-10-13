/**
 * Modern UI Utility Functions
 * Helper functions for the redesigned chatbot interface
 */

// ==================== THEME MANAGEMENT ====================

class ThemeManager {
    constructor() {
        this.theme = localStorage.getItem('theme') || 'system';
        this.init();
    }
    
    init() {
        this.applyTheme(this.theme);
        this.setupListeners();
    }
    
    applyTheme(theme) {
        const html = document.documentElement;
        
        if (theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
            html.classList.add('dark');
        } else {
            html.classList.remove('dark');
        }
        
        this.theme = theme;
        localStorage.setItem('theme', theme);
    }
    
    toggle() {
        const html = document.documentElement;
        const newTheme = html.classList.contains('dark') ? 'light' : 'dark';
        this.applyTheme(newTheme);
    }
    
    setupListeners() {
        const themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => this.toggle());
        }
        
        // Theme selector in profile modal
        document.querySelectorAll('.theme-option').forEach(btn => {
            btn.addEventListener('click', () => {
                const theme = btn.dataset.theme;
                this.applyTheme(theme);
            });
        });
        
        // System theme changes
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
            if (this.theme === 'system') {
                this.applyTheme('system');
            }
        });
    }
}

// ==================== TOAST NOTIFICATIONS ====================

class ToastManager {
    constructor() {
        this.container = document.getElementById('toast-container');
    }
    
    show(message, type = 'info', duration = 3000) {
        const toast = document.createElement('div');
        toast.className = `toast p-4 rounded-xl shadow-lg min-w-[300px] ${this.getTypeClasses(type)} flex items-center space-x-3 transform transition-all duration-300`;
        
        const icon = this.getIcon(type);
        toast.innerHTML = `
            ${icon}
            <span class="flex-1">${message}</span>
            <button class="toast-close text-white/80 hover:text-white">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                </svg>
            </button>
        `;
        
        this.container.appendChild(toast);
        
        // Animate in
        setTimeout(() => {
            toast.style.opacity = '1';
            toast.style.transform = 'translateX(0)';
        }, 10);
        
        // Close button
        toast.querySelector('.toast-close').addEventListener('click', () => {
            this.remove(toast);
        });
        
        // Auto remove
        if (duration > 0) {
            setTimeout(() => this.remove(toast), duration);
        }
        
        return toast;
    }
    
    getTypeClasses(type) {
        const types = {
            success: 'bg-green-500 text-white',
            error: 'bg-red-500 text-white',
            warning: 'bg-yellow-500 text-white',
            info: 'bg-blue-500 text-white'
        };
        return types[type] || types.info;
    }
    
    getIcon(type) {
        const icons = {
            success: '<svg class="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>',
            error: '<svg class="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>',
            warning: '<svg class="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>',
            info: '<svg class="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>'
        };
        return icons[type] || icons.info;
    }
    
    remove(toast) {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(400px)';
        setTimeout(() => toast.remove(), 300);
    }
}

// ==================== MODAL MANAGER ====================

class ModalManager {
    constructor() {
        this.activeModal = null;
        this.setupGlobalListeners();
    }
    
    open(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('hidden');
            this.activeModal = modal;
            document.body.style.overflow = 'hidden';
        }
    }
    
    close(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('hidden');
            this.activeModal = null;
            document.body.style.overflow = '';
        }
    }
    
    setupGlobalListeners() {
        // Close modals on Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.activeModal) {
                this.activeModal.classList.add('hidden');
                this.activeModal = null;
                document.body.style.overflow = '';
            }
        });
        
        // Close modals on overlay click
        document.querySelectorAll('[id$="-overlay"]').forEach(overlay => {
            overlay.addEventListener('click', () => {
                const modal = overlay.closest('[id$="-modal"]') || overlay.closest('[id$="-palette"]');
                if (modal) {
                    modal.classList.add('hidden');
                    this.activeModal = null;
                    document.body.style.overflow = '';
                }
            });
        });
    }
}

// ==================== CONFIRMATION DIALOG ====================

class ConfirmationDialog {
    constructor() {
        this.modal = document.getElementById('confirmation-modal');
        this.title = document.getElementById('confirmation-title');
        this.message = document.getElementById('confirmation-message');
        this.confirmBtn = document.getElementById('confirmation-confirm');
        this.cancelBtn = document.getElementById('confirmation-cancel');
        this.overlay = document.getElementById('confirmation-overlay');
        
        this.setupListeners();
    }
    
    show(options = {}) {
        return new Promise((resolve) => {
            this.title.textContent = options.title || 'Confirm Action';
            this.message.textContent = options.message || 'Are you sure?';
            this.confirmBtn.textContent = options.confirmText || 'Confirm';
            this.confirmBtn.className = options.confirmClass || 'flex-1 px-4 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-lg ripple';
            
            this.modal.classList.remove('hidden');
            document.body.style.overflow = 'hidden';
            
            const handleConfirm = () => {
                this.close();
                resolve(true);
                cleanup();
            };
            
            const handleCancel = () => {
                this.close();
                resolve(false);
                cleanup();
            };
            
            const cleanup = () => {
                this.confirmBtn.removeEventListener('click', handleConfirm);
                this.cancelBtn.removeEventListener('click', handleCancel);
                this.overlay.removeEventListener('click', handleCancel);
            };
            
            this.confirmBtn.addEventListener('click', handleConfirm);
            this.cancelBtn.addEventListener('click', handleCancel);
            this.overlay.addEventListener('click', handleCancel);
        });
    }
    
    close() {
        this.modal.classList.add('hidden');
        document.body.style.overflow = '';
    }
    
    setupListeners() {
        // Additional setup if needed
    }
}

// ==================== SIDEBAR MANAGER ====================

class SidebarManager {
    constructor() {
        this.sidebar = document.getElementById('sidebar');
        this.toggle = document.getElementById('sidebar-toggle');
        this.overlay = document.getElementById('sidebar-overlay');
        this.setupListeners();
    }
    
    open() {
        this.sidebar.classList.remove('-translate-x-full');
        this.overlay.classList.remove('hidden');
    }
    
    close() {
        this.sidebar.classList.add('-translate-x-full');
        this.overlay.classList.add('hidden');
    }
    
    toggle() {
        if (this.sidebar.classList.contains('-translate-x-full')) {
            this.open();
        } else {
            this.close();
        }
    }
    
    setupListeners() {
        if (this.toggle) {
            this.toggle.addEventListener('click', () => this.toggle());
        }
        
        if (this.overlay) {
            this.overlay.addEventListener('click', () => this.close());
        }
    }
}

// ==================== MESSAGE UTILITIES ====================

class MessageRenderer {
    constructor(containerId = 'chat-messages') {
        this.container = document.getElementById(containerId);
    }
    
    addMessage(role, content, options = {}) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message-bubble group ${role === 'user' ? 'ml-auto' : 'mr-auto'} max-w-3xl animate-slide-up`;
        
        const isUser = role === 'user';
        const bubble = document.createElement('div');
        bubble.className = `p-4 rounded-2xl ${
            isUser 
                ? 'bg-primary-500 text-white' 
                : 'bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border'
        }`;
        
        bubble.innerHTML = `
            <div class="flex items-start space-x-3">
                <div class="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br ${
                    isUser 
                        ? 'from-white/20 to-white/40' 
                        : 'from-primary-500 to-purple-600'
                } flex items-center justify-center text-sm font-medium">
                    ${isUser ? (options.userInitial || 'U') : '🤖'}
                </div>
                <div class="flex-1 markdown-content ${isUser ? 'text-white' : ''}">${this.formatContent(content)}</div>
                <div class="flex-shrink-0 flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button class="copy-btn p-1.5 hover:bg-gray-100 dark:hover:bg-dark-hover rounded transition-colors" title="Copy" data-content="${this.escapeHtml(content)}">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/>
                        </svg>
                    </button>
                    ${!isUser ? `
                    <button class="regenerate-btn p-1.5 hover:bg-gray-100 dark:hover:bg-dark-hover rounded transition-colors" title="Regenerate">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                        </svg>
                    </button>
                    ` : ''}
                </div>
            </div>
        `;
        
        messageDiv.appendChild(bubble);
        this.container.appendChild(messageDiv);
        
        // Setup copy button
        const copyBtn = bubble.querySelector('.copy-btn');
        if (copyBtn) {
            copyBtn.addEventListener('click', () => this.copyToClipboard(content));
        }
        
        // Auto-scroll
        this.scrollToBottom();
        
        return messageDiv;
    }
    
    showTypingIndicator() {
        const existing = document.getElementById('typing-indicator');
        if (existing) return;
        
        const typingDiv = document.createElement('div');
        typingDiv.id = 'typing-indicator';
        typingDiv.className = 'message-bubble mr-auto max-w-3xl animate-slide-up';
        
        typingDiv.innerHTML = `
            <div class="p-4 rounded-2xl bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border">
                <div class="flex items-center space-x-2">
                    <div class="w-2 h-2 bg-gray-400 rounded-full typing-dot"></div>
                    <div class="w-2 h-2 bg-gray-400 rounded-full typing-dot"></div>
                    <div class="w-2 h-2 bg-gray-400 rounded-full typing-dot"></div>
                </div>
            </div>
        `;
        
        this.container.appendChild(typingDiv);
        this.scrollToBottom();
    }
    
    hideTypingIndicator() {
        const indicator = document.getElementById('typing-indicator');
        if (indicator) {
            indicator.style.opacity = '0';
            setTimeout(() => indicator.remove(), 300);
        }
    }
    
    clearMessages() {
        this.container.innerHTML = '';
    }
    
    scrollToBottom(smooth = true) {
        this.container.scrollTop = this.container.scrollHeight;
    }
    
    formatContent(content) {
        // Basic markdown formatting
        let formatted = content
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/`(.*?)`/g, '<code>$1</code>')
            .replace(/\n/g, '<br>');
        
        return formatted;
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            window.toastManager.show('Copied to clipboard!', 'success', 2000);
        }).catch(() => {
            window.toastManager.show('Failed to copy', 'error', 2000);
        });
    }
}

// ==================== AUTO-RESIZE TEXTAREA ====================

function setupAutoResizeTextarea(textareaId) {
    const textarea = document.getElementById(textareaId);
    if (!textarea) return;
    
    textarea.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = Math.min(this.scrollHeight, 128) + 'px';
    });
    
    // Reset on form submit
    const form = textarea.closest('form');
    if (form) {
        form.addEventListener('submit', () => {
            textarea.style.height = 'auto';
        });
    }
}

// ==================== SEARCH FUNCTIONALITY ====================

function setupChatSearch(searchInputId, chatListId) {
    const searchInput = document.getElementById(searchInputId);
    const chatList = document.getElementById(chatListId);
    
    if (!searchInput || !chatList) return;
    
    let debounceTimer;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            const query = e.target.value.toLowerCase();
            const chatItems = chatList.querySelectorAll('[data-chat-title]');
            
            chatItems.forEach(item => {
                const title = item.dataset.chatTitle.toLowerCase();
                if (title.includes(query)) {
                    item.style.display = '';
                } else {
                    item.style.display = 'none';
                }
            });
        }, 300);
    });
}

// ==================== JUMP TO LATEST BUTTON ====================

function setupJumpToLatest(messagesContainerId, buttonId) {
    const container = document.getElementById(messagesContainerId);
    const button = document.getElementById(buttonId);
    
    if (!container || !button) return;
    
    container.addEventListener('scroll', () => {
        const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 200;
        
        if (isNearBottom) {
            button.classList.add('hidden');
        } else {
            button.classList.remove('hidden');
        }
    });
    
    button.addEventListener('click', () => {
        container.scrollTo({
            top: container.scrollHeight,
            behavior: 'smooth'
        });
    });
}

// ==================== FILE UPLOAD PREVIEW ====================

function setupFileUpload(inputId, previewId) {
    const input = document.getElementById(inputId);
    const preview = document.getElementById(previewId);
    const fileName = document.getElementById('file-name');
    const removeBtn = document.getElementById('remove-file');
    const uploadBtn = document.getElementById('file-upload-btn');
    
    if (!input || !preview) return;
    
    if (uploadBtn) {
        uploadBtn.addEventListener('click', () => input.click());
    }
    
    input.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            fileName.textContent = file.name;
            preview.classList.remove('hidden');
        }
    });
    
    if (removeBtn) {
        removeBtn.addEventListener('click', () => {
            input.value = '';
            preview.classList.add('hidden');
        });
    }
}

// ==================== INITIALIZE ALL ====================

function initializeModernUI() {
    // Create global instances
    window.themeManager = new ThemeManager();
    window.toastManager = new ToastManager();
    window.modalManager = new ModalManager();
    window.confirmDialog = new ConfirmationDialog();
    window.sidebarManager = new SidebarManager();
    window.messageRenderer = new MessageRenderer();
    
    // Setup utilities
    setupAutoResizeTextarea('message-input');
    setupChatSearch('chat-search', 'chat-history-list');
    setupJumpToLatest('chat-messages', 'jump-to-latest');
    setupFileUpload('file-input', 'file-preview');
    
    // Hide loading screen
    setTimeout(() => {
        document.getElementById('loading-screen')?.classList.add('hidden');
        document.getElementById('app-container')?.classList.remove('hidden');
    }, 1000);
    
    console.log('✨ Modern UI initialized successfully!');
}

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeModernUI);
} else {
    initializeModernUI();
}

// Export for use in other scripts
export {
    ThemeManager,
    ToastManager,
    ModalManager,
    ConfirmationDialog,
    SidebarManager,
    MessageRenderer,
    setupAutoResizeTextarea,
    setupChatSearch,
    setupJumpToLatest,
    setupFileUpload,
    initializeModernUI
};
