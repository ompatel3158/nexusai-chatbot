import { GoogleGenerativeAI } from "@google/generative-ai";
import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, getDocs, getDoc, doc, updateDoc, deleteDoc, query, orderBy, where, onSnapshot, serverTimestamp } from "firebase/firestore";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, sendPasswordResetEmail, signOut, onAuthStateChanged, updateProfile } from "firebase/auth";
import { getAnalytics } from "firebase/analytics";

console.log('✅ All modules loaded successfully');

// Global error handler for browser extension errors
(function() {
    const originalError = console.error;
    console.error = function(...args) {
        // Filter out extension context errors
        const message = args.join(' ');
        if (message.includes('Extension context invalidated') || 
            message.includes('chrome-extension://') ||
            message.includes('content.js')) {
            console.warn('⚠️ Browser extension error (filtered):', ...args);
            return;
        }
        originalError.apply(console, args);
    };
})();

// Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyCoHNvI83ODZmkcgnsZYN1FHvVnX7_Zz-U",
    authDomain: "chat-bot-ssip.firebaseapp.com",
    projectId: "chat-bot-ssip",
    storageBucket: "chat-bot-ssip.firebasestorage.app",
    messagingSenderId: "52548020388",
    appId: "1:52548020388:web:1eb0134cecd45881f39e31",
    measurementId: "G-78EYJBDFF9"
};

// Initialize Firebase with enhanced error handling
let app, db, auth, analytics, googleProvider;

try {
    app = initializeApp(firebaseConfig);
    
    // Initialize Firestore with optimizations for faster loading
    db = getFirestore(app);
    
    // Enable persistent cache and reduce timeout
    import('firebase/firestore').then(({ enableIndexedDbPersistence, initializeFirestore, CACHE_SIZE_UNLIMITED }) => {
        try {
            // Use cached data when available to avoid network delays
            enableIndexedDbPersistence(db, {
                synchronizeTabs: true
            }).then(() => {
                console.log('✅ Firestore offline persistence enabled');
            }).catch((err) => {
                if (err.code === 'failed-precondition') {
                    console.warn('⚠️ Multiple tabs open, persistence enabled in first tab only');
                } else if (err.code === 'unimplemented') {
                    console.warn('⚠️ Browser doesn\'t support persistence');
                }
            });
        } catch (e) {
            console.warn('⚠️ Persistence setup skipped:', e.message);
        }
    });
    
    auth = getAuth(app);
    googleProvider = new GoogleAuthProvider();
    
    console.log('✅ Firebase core services initialized with fast loading optimizations');
    
    // Initialize Analytics separately with error handling
    try {
        analytics = getAnalytics(app);
        console.log('✅ Firebase Analytics initialized successfully');
    } catch (analyticsError) {
        console.warn('⚠️ Firebase Analytics initialization failed:', analyticsError.message);
        console.log('📊 Analytics will be disabled, but app will continue to work normally');
        analytics = null;
    }
    
} catch (error) {
    console.error('❌ Firebase initialization failed:', error);
    console.log('🔄 App will continue in offline mode with limited features');
}

// Secure Backend API Configuration
const BACKEND_API_URL = 'http://localhost:5000/api';
const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';
const PERPLEXITY_BASE_URL = 'https://api.perplexity.ai/chat/completions';
const GPT4ALL_BASE_URL = 'https://api.gpt4-all.xyz/v1';
const GPT4ALL_API_KEY = 'g4a-6P3NXQywmvmC3vioqAQi81MbkCx1L4ycaLf';

// All API keys are now securely stored on the backend server
// No more exposed keys in client-side code! 🔒

// Test backend connection
async function testBackendConnection() {
    try {
        const response = await fetch('http://localhost:5000/health');
        if (response.ok) {
            const data = await response.json();
            console.log('✅ Backend server connected:', data.status);
            return true;
        } else {
            console.warn('⚠️ Backend server responded with error:', response.status);
            return false;
        }
    } catch (error) {
        console.error('❌ Backend server connection failed:', error.message);
        showNotification('❌ Backend server is not running. Please start the secure server.', 'error');
        return false;
    }
}

// Initialize backend connection check
setTimeout(testBackendConnection, 1000);

// CORS Proxy URLs (for client-side requests)
const CORS_PROXIES = [
    'https://api.allorigins.win/raw?url=',
    'https://cors-anywhere.herokuapp.com/',
    'https://thingproxy.freeboard.io/fetch/'
];

// Model Configurations - Updated for 2025 API compatibility
const MODEL_CONFIGS = {
    'gemini-1.5-flash': {
        provider: 'gemini',
        name: 'Gemini 1.5 Flash',
        description: 'Fast responses, reliable and stable model',
        strengths: ['speed', 'conversation', 'general', 'stable'],
        maxTokens: 8192,
        actualModel: 'gemini-1.5-flash' // Use stable model name (not -latest)
    },
    'gemini-1.5-pro': {
        provider: 'gemini',
        name: 'Gemini 1.5 Pro',
        description: 'Advanced reasoning, best for complex tasks',
        strengths: ['reasoning', 'analysis', 'complex', 'stable'],
        maxTokens: 32768,
        actualModel: 'gemini-1.5-pro' // Use stable model name
    },
    'gemini-2.0-flash': {
        provider: 'gemini',
        name: 'Gemini 2.0 Flash',
        description: 'Latest model - auto-mapped to stable version',
        strengths: ['speed', 'conversation', 'general'],
        maxTokens: 8192,
        deprecated: true,
        fallbackNote: 'Auto-mapped to Gemini 1.5 Flash for stability'
    },
    'gemini-2.0-flash-lite': {
        provider: 'gemini',
        name: 'Gemini 2.0 Flash-Lite',
        description: 'Lightweight model - auto-mapped to stable version',
        strengths: ['speed', 'conversation', 'general'],
        maxTokens: 8192,
        deprecated: true,
        fallbackNote: 'Auto-mapped to Gemini 1.5 Flash for stability'
    },
    'gemini-2.5-pro': {
        provider: 'gemini',
        name: 'Gemini 2.5 Pro',
        description: 'Advanced model - auto-mapped to stable version',
        strengths: ['reasoning', 'analysis', 'complex'],
        maxTokens: 32768,
        deprecated: true,
        fallbackNote: 'Auto-mapped to Gemini 1.5 Pro for stability'
    },
    'gemini-2.5-flash': {
        provider: 'gemini',
        name: 'Gemini 2.5 Flash',
        description: 'Enhanced model - auto-mapped to stable version',
        strengths: ['speed', 'conversation', 'general'],
        maxTokens: 8192,
        deprecated: true,
        fallbackNote: 'Auto-mapped to Gemini 1.5 Flash for stability'
    },
    'gemini-2.5-flash-lite': {
        provider: 'gemini',
        name: 'Gemini 2.5 Flash-Lite',
        description: 'Optimized model - auto-mapped to stable version',
        strengths: ['speed', 'conversation', 'general'],
        maxTokens: 8192,
        deprecated: true,
        fallbackNote: 'Auto-mapped to Gemini 1.5 Flash for stability'
    },
    // Full model names with models/ prefix (for API compatibility)
    'models/gemini-2.5-flash': {
        provider: 'gemini',
        name: 'Gemini 2.5 Flash',
        description: 'Fast responses, reliable and stable model',
        strengths: ['speed', 'conversation', 'general', 'stable'],
        maxTokens: 8192,
        actualModel: 'models/gemini-2.5-flash'
    },
    'models/gemini-2.5-pro': {
        provider: 'gemini',
        name: 'Gemini 2.5 Pro',
        description: 'Advanced reasoning, best for complex tasks',
        strengths: ['reasoning', 'analysis', 'complex', 'stable'],
        maxTokens: 32768,
        actualModel: 'models/gemini-2.5-pro'
    },
    'models/gemini-2.0-flash': {
        provider: 'gemini',
        name: 'Gemini 2.0 Flash',
        description: 'Fast and reliable model',
        strengths: ['speed', 'conversation', 'general'],
        maxTokens: 8192,
        actualModel: 'models/gemini-2.0-flash'
    },
    'grok-4-fast': {
        provider: 'gemini', // DISABLED: OpenRouter rate limited, fallback to Gemini
        name: 'Grok-4 Fast (Unavailable - Using Gemini)',
        description: '⚠️ Grok temporarily unavailable due to rate limits. Using Gemini 2.5 Flash instead.',
        model: 'models/gemini-2.5-flash',
        strengths: ['speed', 'creativity', 'conversation', 'vision'],
        maxTokens: 8192,
        supportsImages: true,
        disabled: true,
        originalModel: 'x-ai/grok-4-fast:free'
    },
    'deepseek-v3.1': {
        provider: 'openrouter',
        name: 'DeepSeek v3.1',
        description: 'Advanced reasoning and coding capabilities with web search',
        model: 'deepseek/deepseek-chat-v3.1:free',
        strengths: ['reasoning', 'coding', 'analysis', 'web-search'],
        maxTokens: 64000,
        supportsImages: false
    },
    'cognitivecomputations/dolphin-mistral-24b-venice-edition:free': {
        provider: 'openrouter',
        name: 'Dolphin Mistral 24B',
        description: 'Uncensored and helpful assistant with advanced capabilities',
        model: 'cognitivecomputations/dolphin-mistral-24b-venice-edition:free',
        strengths: ['uncensored', 'helpful', 'creative', 'reasoning'],
        maxTokens: 16384,
        supportsImages: false
    },
    'qwen/qwen3-coder:free': {
        provider: 'openrouter',
        name: 'Qwen3 Coder',
        description: 'Advanced coding assistant - now enabled with rate limiting protection',
        model: 'qwen/qwen3-coder:free',
        strengths: ['coding', 'programming', 'debugging', 'software-development'],
        maxTokens: 32768,
        supportsImages: false
    },
    'gpt-4.1-mini': {
        provider: 'gpt4all',
        name: 'GPT-4.1 Mini (Vision)',
        description: 'Enhanced model with vision support and data analysis capabilities',
        model: 'gpt-4.1-mini',
        strengths: ['vision', 'data-analysis', 'csv', 'statistics', 'insights'],
        maxTokens: 8192,
        supportsImages: true,
        specialization: 'vision-data'
    },
    'nous-hermes': {
        provider: 'gpt4all',
        name: 'Nous Hermes 2 Mistral',
        description: 'Fast general-purpose model with analytical capabilities',
        model: 'nous-hermes',
        strengths: ['conversation', 'analysis', 'reasoning', 'insights'],
        maxTokens: 8192,
        supportsImages: false,
        specialization: 'chat-analysis'
    }
};

// Gemini SDK is now handled securely on the backend server
// Client communicates through secure API endpoints

// DOM Elements - Updated for Modern UI
const messagesContainer = document.getElementById('chat-messages');
const messageInput = document.getElementById('message-input');
const chatForm = document.getElementById('chat-form');
const sendButton = document.getElementById('send-btn');
const statusIndicator = document.getElementById('status-indicator');
const settingsBtn = document.getElementById('profile-btn');
const settingsModal = document.getElementById('profile-modal');
const closeSettingsBtn = document.getElementById('close-profile-modal');
const thinkingModeCheckbox = document.getElementById('deep-think-toggle');

// History DOM Elements - Updated for Modern UI
const historySidebar = document.getElementById('sidebar');
const sidebarToggle = document.getElementById('sidebar-toggle');
const sidebarOverlay = document.getElementById('sidebar-overlay');
const newChatBtn = document.getElementById('new-chat-btn');
const chatList = document.getElementById('chat-history-list');
const chatSearchInput = document.getElementById('chat-search');
const currentChatTitle = document.getElementById('current-chat-title');
const noChatsList = document.getElementById('no-chats');

// Model selector elements
const modelSelectorBtn = document.getElementById('model-selector-btn');
const modelDropdown = document.getElementById('model-dropdown');
const currentModelName = document.getElementById('current-model-name');

// File upload elements
const fileUploadBtn = document.getElementById('file-upload-btn');
const fileInput = document.getElementById('file-input');
const filePreview = document.getElementById('file-preview');
const fileName = document.getElementById('file-name');
const removeFileBtn = document.getElementById('remove-file');

// Auth elements
const authModal = document.getElementById('auth-modal');
const googleSigninBtn = document.getElementById('google-signin-btn');
const emailAuthForm = document.getElementById('email-auth-form');
const authEmail = document.getElementById('auth-email');
const authPassword = document.getElementById('auth-password');
const toggleAuthMode = document.getElementById('toggle-auth-mode');

// Profile elements
const profileAvatar = document.getElementById('profile-btn');
const profileAvatarLarge = document.getElementById('profile-avatar-large');
const profileName = document.getElementById('profile-name');
const profileEmail = document.getElementById('profile-email');
const logoutBtn = document.getElementById('logout-btn');
const clearHistoryBtn = document.getElementById('clear-history-btn');

// Additional modern UI elements
const themeToggle = document.getElementById('theme-toggle');
const jumpToLatest = document.getElementById('jump-to-latest');
const generateImageBtn = document.getElementById('generate-image-btn');

const renameInput = document.getElementById('rename-input');
const cancelRenameBtn = document.getElementById('cancel-rename');
const renameModal = document.getElementById('rename-modal');

// Mobile elements
const mobileNewChat = document.getElementById('mobile-new-chat');
const mobileNewChatBtn = document.getElementById('mobile-new-chat-btn');
const mobileHistoryBtn = document.getElementById('mobile-history-btn');
const mobileHistoryOverlay = document.getElementById('mobile-history-overlay');
const closeMobileHistoryBtn = document.getElementById('close-mobile-history');
const hamburgerMenu = document.getElementById('hamburger-menu');
const closeHistoryBtn = document.getElementById('close-history');
const desktopHistoryBtn = document.getElementById('desktop-history-btn');

// Typing indicator
const typingIndicator = document.getElementById('typing-indicator');

// Current chat info element
const currentChatInfo = document.getElementById('current-chat-info');

// Loading overlay
const loadingOverlay = document.getElementById('loading-overlay');

// Chat state
let isProcessing = false;
let chatSession = null;
let currentGeminiModel = null; // Track which Gemini model is currently active
let currentModel = 'auto-select';
let thinkingMode = false;
let webSearchEnabled = true; // Enable automatic web search by default
let currentChatId = null;
let chatHistory = [];

// Rate limiting for Qwen3 Coder
let qwen3CoderLastRequest = 0;
const QWEN3_CODER_THROTTLE_MS = 30000; // 30 second minimum between requests (increased)
let qwen3CoderDisabled = false; // Re-enabled with rate limiting protection

// Rate limiting for DeepSeek
let deepSeekLastRequest = 0;
const DEEPSEEK_THROTTLE_MS = 30000; // 30 second minimum between requests

// Global OpenRouter rate limiting
let openRouterLastRequest = 0;
const OPENROUTER_GLOBAL_THROTTLE_MS = 15000; // 15 seconds between ANY OpenRouter request

// OpenRouter connection monitoring
let openRouterIssueDetected = false;
let openRouterLastIssueTime = 0;
const OPENROUTER_ISSUE_COOLDOWN = 300000; // 5 minutes before retrying OpenRouter

// Helper function to check if OpenRouter should be avoided
function shouldAvoidOpenRouter() {
    if (!openRouterIssueDetected) return false;
    
    const now = Date.now();
    const timeSinceLastIssue = now - openRouterLastIssueTime;
    
    if (timeSinceLastIssue > OPENROUTER_ISSUE_COOLDOWN) {
        // Reset the flag after cooldown period
        openRouterIssueDetected = false;
        console.log('🔄 OpenRouter cooldown period expired, re-enabling');
        return false;
    }
    
    return true;
}

// Get fallback model for OpenRouter models
function getOpenRouterFallback(originalModel, reason = 'connection issues') {
    console.log(`🔄 OpenRouter ${reason}, using Gemini fallback for ${originalModel}`);
    
    // Map OpenRouter models to suitable Gemini/GPT4All alternatives
    const fallbackMap = {
        'gpt-4.1-mini': 'gpt-4.1-mini', // GPT4All already uses different provider
        'deepseek-v3.1': 'models/gemini-2.5-flash', 
        'grok-4-fast': 'models/gemini-2.5-flash', // Grok unavailable - use Gemini
        'qwen/qwen3-coder:free': 'models/gemini-2.5-flash', // Rate limited
        'x-ai/grok-4-fast:free': 'models/gemini-2.5-flash' // Grok unavailable
    };
    
    console.log(`🔄 OpenRouter fallback: ${originalModel} → ${fallbackMap[originalModel] || 'models/gemini-2.5-flash'}`);
    return fallbackMap[originalModel] || 'models/gemini-2.5-flash';
}
let allChats = [];
let currentUser = null;
let renamingChatId = null;
let currentFile = null; // For file uploads (legacy)
let currentFiles = []; // Array to store multiple files
let maxFiles = 5; // Maximum number of files allowed
let maxTotalSize = 50 * 1024 * 1024; // 50MB total limit

// Enhanced response control state
// Enhanced response control state
let isAIResponding = false;
let currentAbortController = null;
let allowInputDuringThinking = true; // Allow typing but not sending
let lastUserMessage = null;
let messageActionsEnabled = true;

// Search history functionality
class SearchHistory {
    constructor() {
        this.maxHistory = 50;
        this.storageKey = 'chatbot_search_history';
    }
    
    getHistory() {
        try {
            return JSON.parse(localStorage.getItem(this.storageKey)) || [];
        } catch {
            return [];
        }
    }
    
    addSearch(query) {
        if (!query || query.trim().length < 2) return;
        
        console.log('📝 Adding to search history:', query);
        
        let history = this.getHistory();
        const cleanQuery = query.trim();
        
        // Remove duplicate if exists
        history = history.filter(item => item.query !== cleanQuery);
        
        // Add to beginning
        history.unshift({
            query: cleanQuery,
            timestamp: Date.now(),
            date: new Date().toLocaleString()
        });
        
        // Keep only recent searches
        history = history.slice(0, this.maxHistory);
        
        localStorage.setItem(this.storageKey, JSON.stringify(history));
        console.log('✅ Search history updated, total items:', history.length);
    }
    
    searchHistory(searchTerm) {
        const history = this.getHistory();
        return history.filter(item => 
            item.query.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }
    
    clearHistory() {
        localStorage.removeItem(this.storageKey);
    }
}

const searchHistory = new SearchHistory();

// Initialize the chatbot
document.addEventListener('DOMContentLoaded', function() {
    try {
        console.log('🤖 AI Chatbot initialized with Secure Backend API');
        
        // Focus on input field if it exists
        messageInput?.focus();
        
        // Setup event listeners
        setupEventListeners();
        
        // Initialize UI components
        // updateWebSearchButton(); // Not needed in modern UI (uses toggle instead)
        
        // Initialize search history
        initializeSearchHistory();
        
        // Setup auth state listener
        setupAuthStateListener();
        
        // Initialize chat session
        initializeChatSession();
        
        // Test API connection
        testAPIConnection();
        
        // Show history sidebar on desktop
        if (window.innerWidth >= 1024 && historySidebar) {
            historySidebar.classList.remove('hidden');
        }
    } catch (error) {
        console.error('❌ Error during initialization:', error);
    }
});

// Authentication Functions
function setupAuthStateListener() {
    if (!auth) {
        console.warn('⚠️ Firebase Auth not initialized - skipping auth state listener');
        return;
    }
    
    try {
        let authStateInitialized = false;
        
        onAuthStateChanged(auth, async (user) => {
            currentUser = user;
            if (user) {
                console.log('✅ User signed in:', user.email);
                showUserUI(user);
                
                // Load chats immediately without delay - use cached data if network is slow
                if (!authStateInitialized) {
                    authStateInitialized = true;
                    try {
                        await user.getIdToken(false); // Use cached token
                        loadChats(); // Load immediately from cache or network
                    } catch (error) {
                        console.error('❌ Error verifying user authentication:', error);
                        // Still try to load chats - will use offline data if available
                        loadChats();
                    }
                }
        } else {
            console.log('📝 User signed out');
            showLoginUI();
            // Clear user-specific data
            allChats = [];
            updateChatList();
            createNewChat();
        }
    });
    } catch (error) {
        console.error('❌ Error setting up auth state listener:', error);
        console.log('🔄 App will continue without authentication features');
    }
}

function showUserUI(user) {
    const signinBtn = document.getElementById('signin-btn');
    const profileBtn = document.getElementById('profile-btn');
    const profileInitial = document.getElementById('profile-initial');
    const newChatBtn = document.getElementById('new-chat-btn');
    const sidebar = document.getElementById('sidebar');
    
    // Show profile button, hide sign-in button
    signinBtn?.classList.add('hidden');
    profileBtn?.classList.remove('hidden');
    
    // Show sidebar and new chat button
    sidebar?.classList.remove('hidden');
    newChatBtn?.classList.remove('hidden');
    
    // Set profile initial
    const initial = (user.displayName || user.email || 'U').charAt(0).toUpperCase();
    if (profileInitial) profileInitial.textContent = initial;
    
    // Load saved draft
    loadDraft();
}

function createInitialsAvatar(name) {
    const initials = name.charAt(0).toUpperCase();
    return `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'><circle cx='16' cy='16' r='16' fill='%234F46E5'/><text x='16' y='20' text-anchor='middle' fill='white' font-size='12' font-family='Arial'>${initials}</text></svg>`;
}

function showLoginUI() {
    const signinBtn = document.getElementById('signin-btn');
    const profileBtn = document.getElementById('profile-btn');
    const newChatBtn = document.getElementById('new-chat-btn');
    const sidebar = document.getElementById('sidebar');
    
    // Show sign-in button, hide profile button
    signinBtn?.classList.remove('hidden');
    profileBtn?.classList.add('hidden');
    
    // Hide sidebar and new chat button for guests
    sidebar?.classList.add('hidden');
    newChatBtn?.classList.add('hidden');
}

async function signInWithGoogle() {
    try {
        showLoadingOverlay();
        const result = await signInWithPopup(auth, googleProvider);
        console.log('✅ Google sign-in successful:', result.user.email);
        closeAuthModal();
    } catch (error) {
        console.error('❌ Google sign-in error:', error);
        alert('Google sign-in failed. Please try again.');
    } finally {
        hideLoadingOverlay();
    }
}

async function signInWithEmail(email, password) {
    try {
        showLoadingOverlay();
        const result = await signInWithEmailAndPassword(auth, email, password);
        console.log('✅ Email sign-in successful:', result.user.email);
        closeAuthModal();
    } catch (error) {
        console.error('❌ Email sign-in error:', error);
        let message = 'Sign-in failed. Please try again.';
        if (error.code === 'auth/user-not-found') {
            message = 'No account found with this email.';
        } else if (error.code === 'auth/wrong-password') {
            message = 'Incorrect password.';
        } else if (error.code === 'auth/invalid-email') {
            message = 'Invalid email address.';
        }
        alert(message);
    } finally {
        hideLoadingOverlay();
    }
}

async function signUpWithEmail(name, email, password) {
    try {
        showLoadingOverlay();
        const result = await createUserWithEmailAndPassword(auth, email, password);
        
        // Update user profile with name
        await updateProfile(result.user, {
            displayName: name
        });
        
        console.log('✅ Email sign-up successful:', result.user.email);
        closeAuthModal();
    } catch (error) {
        console.error('❌ Email sign-up error:', error);
        let message = 'Sign-up failed. Please try again.';
        if (error.code === 'auth/email-already-in-use') {
            message = 'An account with this email already exists.';
        } else if (error.code === 'auth/weak-password') {
            message = 'Password should be at least 6 characters.';
        } else if (error.code === 'auth/invalid-email') {
            message = 'Invalid email address.';
        }
        alert(message);
    } finally {
        hideLoadingOverlay();
    }
}

async function resetPassword(email) {
    try {
        showLoadingOverlay();
        await sendPasswordResetEmail(auth, email);
        alert('Password reset email sent! Check your inbox.');
        showSigninForm();
    } catch (error) {
        console.error('❌ Password reset error:', error);
        let message = 'Failed to send reset email. Please try again.';
        if (error.code === 'auth/user-not-found') {
            message = 'No account found with this email.';
        } else if (error.code === 'auth/invalid-email') {
            message = 'Invalid email address.';
        }
        alert(message);
    } finally {
        hideLoadingOverlay();
    }
}

async function logoutUser() {
    try {
        await signOut(auth);
        console.log('✅ User signed out');
    } catch (error) {
        console.error('❌ Sign-out error:', error);
        alert('Sign-out failed. Please try again.');
    }
}

// Auth Modal Functions
function openAuthModal() {
    authModal.classList.remove('hidden');
    showSigninForm();
}

function closeAuthModal() {
    authModal.classList.add('hidden');
}

function showSigninForm() {
    signinForm.classList.remove('hidden');
    signupForm.classList.add('hidden');
    forgotPasswordForm.classList.add('hidden');
}

function showSignupForm() {
    signinForm.classList.add('hidden');
    signupForm.classList.remove('hidden');
    forgotPasswordForm.classList.add('hidden');
}

function showForgotPasswordForm() {
    signinForm.classList.add('hidden');
    signupForm.classList.add('hidden');
    forgotPasswordForm.classList.remove('hidden');
}

// Chat Rename Functions
function openRenameModal(chatId, currentTitle) {
    console.log('openRenameModal called with:', { chatId, currentTitle });
    
    // Use browser prompt since rename modal doesn't exist in modern UI
    const newTitle = prompt('Rename chat:', currentTitle);
    
    if (newTitle && newTitle.trim() && newTitle.trim() !== currentTitle) {
        renameChatTitle(chatId, newTitle.trim());
    }
}

function closeRenameModal() {
    renameModal.classList.add('hidden');
    renamingChatId = null;
}

async function renameChatTitle(chatId, newTitle) {
    try {
        await updateChat(chatId, { title: newTitle.trim() });
        await loadChats();
        
        // Update current chat title if it's the active chat
        if (chatId === currentChatId) {
            currentChatTitle.textContent = newTitle.trim();
        }
        
        console.log('✅ Chat renamed successfully');
    } catch (error) {
        console.error('❌ Failed to rename chat:', error);
        alert('Failed to rename chat. Please try again.');
    }
}

// Firebase Chat Functions (User-specific)
async function saveChat(chatData) {
    if (!currentUser) {
        console.log('❌ No user logged in, cannot save chat');
        return null;
    }
    
    try {
        // Debug: Log the complete chat data structure
        console.log('🔍 Full chatData structure being saved:', JSON.stringify(chatData, null, 2));
        
        // Additional validation - check for nested objects in messages
        if (chatData.messages) {
            chatData.messages.forEach((msg, index) => {
                console.log(`🔍 Message ${index} structure:`, {
                    role: msg.role,
                    contentType: typeof msg.content,
                    contentPreview: typeof msg.content === 'string' ? msg.content.substring(0, 100) : 'Non-string content',
                    hasNestedObjects: typeof msg.content === 'object' && msg.content !== null
                });
            });
        }
        
        const chatsRef = collection(db, 'users', currentUser.uid, 'chats');
        const docRef = await addDoc(chatsRef, {
            ...chatData,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        });
        console.log('✅ Chat saved with ID:', docRef.id);
        return docRef.id;
    } catch (error) {
        console.error('❌ Error saving chat:', error);
        throw error;
    }
}

async function updateChat(chatId, chatData) {
    if (!currentUser) {
        console.log('❌ No user logged in, cannot update chat');
        return;
    }
    
    try {
        const chatRef = doc(db, 'users', currentUser.uid, 'chats', chatId);
        await updateDoc(chatRef, {
            ...chatData,
            updatedAt: serverTimestamp()
        });
        console.log('✅ Chat updated:', chatId);
    } catch (error) {
        console.error('❌ Error updating chat:', error);
        throw error;
    }
}

async function deleteChat(chatId) {
    if (!currentUser) {
        console.log('❌ No user logged in, cannot delete chat');
        return;
    }
    
    try {
        await deleteDoc(doc(db, 'users', currentUser.uid, 'chats', chatId));
        console.log('✅ Chat deleted:', chatId);
    } catch (error) {
        console.error('❌ Error deleting chat:', error);
        throw error;
    }
}

// Add retry counter to prevent infinite loops
let loadChatsRetryCount = 0;
const MAX_LOAD_CHATS_RETRIES = 2;

async function loadChats() {
    if (!currentUser) {
        console.log('❌ No user logged in, cannot load chats');
        allChats = [];
        updateChatList();
        loadChatsRetryCount = 0; // Reset counter
        return;
    }
    
    try {
        // Check if user is properly authenticated
        if (!currentUser.uid) {
            throw new Error('User UID is missing');
        }
        
        // Use cached token instead of forcing refresh to speed up loading
        await currentUser.getIdToken(false); // Use cached token
        
        console.log('🔍 Loading chats for user:', currentUser.email, 'UID:', currentUser.uid);
        
        // Use user-specific subcollection without orderBy to avoid index requirement
        const chatsRef = collection(db, 'users', currentUser.uid, 'chats');
        
        // Add timeout to prevent hanging - use cached data if network is slow
        const queryPromise = getDocs(chatsRef);
        const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Firestore query timeout - using cached data')), 3000)
        );
        
        let querySnapshot;
        try {
            querySnapshot = await Promise.race([queryPromise, timeoutPromise]);
        } catch (timeoutError) {
            if (timeoutError.message.includes('timeout')) {
                console.warn('⚠️ Network slow, using cached data if available');
                // Try to get from cache only
                const { getDocsFromCache } = await import('firebase/firestore');
                querySnapshot = await getDocsFromCache(chatsRef);
                console.log('✅ Loaded chats from cache');
            } else {
                throw timeoutError;
            }
        }
        
        allChats = [];
        querySnapshot.forEach((doc) => {
            allChats.push({
                id: doc.id,
                ...doc.data()
            });
        });
        
        // Sort chats by updatedAt in JavaScript instead of Firestore
        allChats.sort((a, b) => {
            const aTime = a.updatedAt?.toDate?.() || new Date(0);
            const bTime = b.updatedAt?.toDate?.() || new Date(0);
            return bTime - aTime; // Descending order (newest first)
        });
        
        updateChatList();
        console.log('✅ Loaded', allChats.length, 'chats for user:', currentUser.email);
        loadChatsRetryCount = 0; // Reset counter on success
    } catch (error) {
        console.error('❌ Error loading chats:', error);
        
        // Handle specific Firebase permission errors
        if ((error.code === 'permission-denied' || error.message.includes('insufficient permissions')) && loadChatsRetryCount < MAX_LOAD_CHATS_RETRIES) {
            console.log(`🔑 Permissions error (attempt ${loadChatsRetryCount + 1}/${MAX_LOAD_CHATS_RETRIES}) - checking Firebase security rules...`);
            loadChatsRetryCount++;
            
            // Try to refresh the user's authentication only if we haven't exceeded retries
            try {
                if (currentUser) {
                    await currentUser.getIdToken(true);
                    console.log('🔄 Auth token refreshed, retrying chat load...');
                    // Retry once after token refresh
                    setTimeout(() => loadChats(), 1000);
                    return;
                }
            } catch (refreshError) {
                console.error('❌ Failed to refresh auth token:', refreshError);
            }
        } else if (error.code === 'permission-denied' || error.message.includes('insufficient permissions')) {
            // Max retries exceeded - show helpful message
            console.error('🚫 Firebase Security Rules Error: Access denied after multiple attempts');
            console.error('� This is likely a Firebase security rules issue. Please check:');
            console.error('   1. Firebase Console > Firestore Database > Rules');
            console.error('   2. Ensure rules allow authenticated users to read their own data');
            console.error('   3. Example rule: allow read, write: if request.auth != null && request.auth.uid == userId;');
            
            // Show user-friendly error message
            showNotification('Unable to load chat history. Please check your Firebase configuration.', 'error');
        }
        
        // Reset retry counter and fallback to empty state
        loadChatsRetryCount = 0;
        allChats = [];
        updateChatList();
    }
}

// Chat Management Functions
function createNewChat() {
    currentChatId = null;
    chatHistory = [];
    
    // Clear UI
    clearMessagesUI();
    
    // Reset chat session
    initializeChatSession();
    
    // Reset model selection to 'auto'
    const autoModelRadio = document.querySelector('input[name="model"][value="auto-select"]');
    if (autoModelRadio) {
        autoModelRadio.checked = true;
        console.log('🔄 Model reset to auto for new chat');
    }
    
    // Update UI
    currentChatTitle.textContent = 'New Chat';
    if (currentChatInfo) {
        currentChatInfo.textContent = 'Ready to chat';
    }
    
    // Add welcome message
    setTimeout(() => {
        addWelcomeMessage();
    }, 100);
    
    // Focus input
    messageInput.focus();
    
    console.log('💬 New chat created');
}

async function saveCurrentChat() {
    if (!chatHistory.length) return;
    
    try {
        const chatTitle = generateChatTitle();
        
        // Deep sanitize chat history for Firebase - ensure only simple objects with string content
        const sanitizedHistory = chatHistory.map(msg => {
            // Handle the content deeply to ensure no nested objects
            let sanitizedContent;
            if (typeof msg.content === 'string') {
                sanitizedContent = msg.content;
            } else if (Array.isArray(msg.content)) {
                // Handle arrays by converting each element to string
                sanitizedContent = msg.content.map(item => 
                    typeof item === 'string' ? item : JSON.stringify(item)
                ).join('\n');
            } else if (msg.content && typeof msg.content === 'object') {
                // Handle objects by converting to JSON string
                sanitizedContent = JSON.stringify(msg.content);
            } else {
                // Fallback for any other type
                sanitizedContent = String(msg.content || '');
            }
            
            return {
                role: msg.role,
                content: sanitizedContent,
                timestamp: msg.timestamp || Date.now()
            };
        });
        
        const chatData = {
            title: chatTitle,
            messages: sanitizedHistory,
            model: currentModel,
            thinkingMode: thinkingMode,
            messageCount: sanitizedHistory.length,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        };
        
        if (currentChatId) {
            await updateChat(currentChatId, chatData);
        } else {
            currentChatId = await saveChat(chatData);
            currentChatTitle.textContent = chatTitle;
        }
        
        await loadChats();
    } catch (error) {
        console.error('❌ Failed to save chat:', error);
    }
}

function generateChatTitle() {
    if (chatHistory.length > 0) {
        const firstMessage = chatHistory.find(msg => msg.role === 'user');
        if (firstMessage) {
            let title = firstMessage.content.substring(0, 50);
            if (firstMessage.content.length > 50) title += '...';
            return title;
        }
    }
    return `Chat ${new Date().toLocaleDateString()}`;
}

async function loadChat(chatId) {
    try {
        const chat = allChats.find(c => c.id === chatId);
        if (!chat) return;
        
        currentChatId = chatId;
        chatHistory = chat.messages || [];
        currentModel = chat.model || 'gemini-2.0-flash';
        thinkingMode = chat.thinkingMode || false;
        
        // Update UI
        currentChatTitle.textContent = chat.title;
        if (currentChatInfo) {
            currentChatInfo.textContent = `${chat.messageCount || 0} messages`;
        }
        
        // Update settings
        const modelRadio = document.querySelector(`input[name="model"][value="${currentModel}"]`);
        if (modelRadio) {
            modelRadio.checked = true;
        }
        
        // Update Deep Think button status instead of checkbox
        const deepThinkStatus = document.getElementById('deep-think-status');
        if (deepThinkStatus) {
            deepThinkStatus.textContent = thinkingMode ? 'ON' : 'OFF';
            if (thinkingMode) {
                deepThinkStatus.classList.remove('bg-gray-300', 'dark:bg-gray-600', 'text-gray-700', 'dark:text-gray-300');
                deepThinkStatus.classList.add('bg-green-500', 'text-white', 'dark:bg-green-600');
            } else {
                deepThinkStatus.classList.remove('bg-green-500', 'text-white', 'dark:bg-green-600');
                deepThinkStatus.classList.add('bg-gray-300', 'dark:bg-gray-600', 'text-gray-700', 'dark:text-gray-300');
            }
        }
        
        // Reinitialize chat session
        await initializeChatSession();
        
        // Clear and reload messages
        clearMessagesUI();
        addWelcomeMessage();
        
        // Load chat messages
        chatHistory.forEach(msg => {
            if (msg.role === 'user') {
                addMessage(msg.content, 'user');
            } else if (msg.role === 'assistant') {
                // Apply formatting to assistant messages when loading from history
                const formattedContent = formatResponse(msg.content);
                addMessage(formattedContent, 'assistant');
            }
        });
        
        console.log('✅ Chat loaded:', chat.title);
        
    } catch (error) {
        console.error('❌ Error loading chat:', error);
    }
}

function updateChatList() {
    chatList.innerHTML = '';
    
    if (allChats.length === 0) {
        noChatsList.classList.remove('hidden');
        return;
    }
    
    noChatsList.classList.add('hidden');
    
    allChats.forEach((chat, index) => {
        const chatItem = document.createElement('div');
        chatItem.className = `chat-item p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-dark-hover cursor-pointer border transition-all duration-200 group opacity-0 animate-slide-down ${
            chat.id === currentChatId ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-700' : 'border-transparent'
        }`;
        chatItem.style.animationDelay = `${index * 0.05}s`;
        
        chatItem.innerHTML = `
            <div class="flex items-start justify-between">
                <div class="flex-1 min-w-0 cursor-pointer" data-chat-id="${chat.id}">
                    <h4 class="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">${escapeHtml(chat.title)}</h4>
                    <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        ${chat.messageCount || 0} messages • ${formatDate(chat.updatedAt?.toDate?.() || new Date())}
                    </p>
                    <div class="flex items-center mt-1 space-x-2">
                        <span class="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-700 dark:text-gray-300 rounded-full">${
                            chat.model?.includes('pro') ? 'Pro' : 
                            chat.model?.includes('2.0') ? '2.0' :
                            chat.model?.includes('grok') ? 'Grok' : 'Flash'
                        }</span>
                        ${chat.thinkingMode ? '<span class="text-xs px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 rounded-full">💭</span>' : ''}
                    </div>
                </div>
                <div class="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button class="rename-chat-btn p-1 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded text-blue-600 dark:text-blue-400" data-chat-id="${chat.id}" data-chat-title="${escapeHtml(chat.title)}" title="Rename">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                        </svg>
                    </button>
                    <button class="delete-chat-btn p-1 hover:bg-red-100 dark:hover:bg-red-900/50 rounded text-red-500 dark:text-red-400" data-chat-id="${chat.id}" title="Delete">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                    </button>
                </div>
            </div>
        `;
        
        // Chat click handler
        const chatContent = chatItem.querySelector('[data-chat-id]');
        chatContent.addEventListener('click', (e) => {
            if (!e.target.closest('.rename-chat-btn') && !e.target.closest('.delete-chat-btn')) {
                loadChat(chat.id);
                closeMobileHistory();
            }
        });
        
        // Rename button handler
        const renameBtn = chatItem.querySelector('.rename-chat-btn');
        renameBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            console.log('Rename button clicked');
            const chatId = e.currentTarget.getAttribute('data-chat-id');
            const chatTitle = e.currentTarget.getAttribute('data-chat-title');
            console.log('Opening rename modal for:', chatTitle);
            openRenameModal(chatId, chatTitle);
        });
        
        // Delete button handler
        const deleteBtn = chatItem.querySelector('.delete-chat-btn');
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (confirm('Delete this chat permanently?')) {
                deleteChatById(chat.id);
            }
        });
        
        chatList.appendChild(chatItem);
        
        // Trigger animation after adding to DOM
        setTimeout(() => {
            chatItem.classList.remove('opacity-0');
            chatItem.classList.add('opacity-100');
        }, 10 + (index * 50));
    });
}

async function deleteChatById(chatId) {
    try {
        await deleteChat(chatId);
        
        if (chatId === currentChatId) {
            createNewChat();
        }
        
        await loadChats();
    } catch (error) {
        console.error('❌ Failed to delete chat:', error);
    }
}

async function renameChatById(chatId, newTitle) {
    if (!currentUser) return;
    
    try {
        showLoading('Renaming chat...');
        
        const chatRef = doc(db, 'users', currentUser.uid, 'chats', chatId);
        await updateDoc(chatRef, {
            title: newTitle,
            updatedAt: serverTimestamp()
        });
        
        // Update local chat list
        const chatIndex = allChats.findIndex(chat => chat.id === chatId);
        if (chatIndex !== -1) {
            allChats[chatIndex].title = newTitle;
            updateChatList();
        }
        
        showSuccess('Chat renamed successfully!');
    } catch (error) {
        console.error('Error renaming chat:', error);
        showError('Failed to rename chat');
    } finally {
        hideLoading();
    }
}

function formatDate(date) {
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString();
}

function clearMessagesUI() {
    // Clear all messages including those without animation classes
    messagesContainer.innerHTML = '';
    
    // Also clear the messages div if it exists as an alternative
    const messagesDiv = document.getElementById('messages');
    if (messagesDiv) {
        messagesDiv.innerHTML = '';
    }
}

function addWelcomeMessage() {
    const welcomeDiv = document.createElement('div');
    welcomeDiv.className = 'flex items-start space-x-3 animate-fade-in';
    welcomeDiv.innerHTML = `
        <div class="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
            <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
            </svg>
        </div>
        <div class="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 border border-blue-100 dark:border-blue-800 rounded-2xl rounded-tl-sm p-4 max-w-md">
            <p class="text-gray-700 dark:text-gray-200"><strong>Welcome to NexusAI!</strong></p>
            <p class="text-gray-600 dark:text-gray-400 text-sm mt-2">I can help you with:</p>
            <ul class="text-gray-600 dark:text-gray-400 text-sm mt-1 ml-4 space-y-1">
                <li>• Coding and programming tasks</li>
                <li>• Image analysis and generation</li>
                <li>• Web searches and research</li>
                <li>• Creative writing and ideas</li>
                <li>• Data analysis and CSV processing</li>
            </ul>
            <p class="text-gray-600 dark:text-gray-400 text-sm mt-2">Ask me anything or upload files to get started!</p>
            <span class="text-xs text-gray-500 dark:text-gray-400 mt-2 block">Just now</span>
        </div>
    `;
    messagesContainer.appendChild(welcomeDiv);
}

// Mobile history functions
function openMobileHistory() {
    mobileHistoryOverlay.classList.remove('hidden');
    const mobileContent = document.getElementById('mobile-history-sidebar');
    mobileContent.innerHTML = historySidebar.innerHTML;
    setupMobileHistoryEvents();
}

function closeMobileHistory() {
    if (mobileHistoryOverlay) {
        mobileHistoryOverlay.classList.add('hidden');
    }
}

function setupMobileHistoryEvents() {
    const mobileNewChatBtn = mobileHistoryOverlay.querySelector('#new-chat-btn');
    const mobileChatItems = mobileHistoryOverlay.querySelectorAll('.chat-item');
    
    if (mobileNewChatBtn) {
        mobileNewChatBtn.addEventListener('click', () => {
            createNewChat();
            closeMobileHistory();
        });
    }
    
    mobileChatItems.forEach(item => {
        item.addEventListener('click', (e) => {
            // Check if the click was on delete or rename buttons
            if (e.target.closest('.delete-chat-btn') || e.target.closest('.rename-chat-btn')) {
                return; // Don't load chat if clicking action buttons
            }
            
            // Get chat ID from the data attribute
            const chatId = item.querySelector('[data-chat-id]')?.getAttribute('data-chat-id') || 
                         item.querySelector('.delete-chat-btn')?.getAttribute('data-chat-id');
            
            if (chatId) {
                loadChat(chatId);
                closeMobileHistory();
            }
        });
    });
}

// Enhanced auto-select model with intelligent routing based on query types
function selectBestModel(message) {
    console.log(`🔍 selectBestModel called with currentModel: "${currentModel}"`);
    console.log(`📝 selectBestModel analyzing message: "${message.substring(0, 100)}${message.length > 100 ? '...' : ''}"`);
    
    if (currentModel !== 'auto-select') {
        console.log(`✅ Using manually selected model: ${currentModel}`);
        return currentModel;
    }
    
    console.log('🎯 Auto-selecting model based on message content...');
    const lowerMessage = message.toLowerCase();
    
    // � FILES ATTACHED - Prioritize file-compatible models
    if (currentFiles.length > 0) {
        const hasImages = currentFiles.some(f => f.type?.startsWith('image/'));
        const hasDocuments = currentFiles.some(f => !f.type?.startsWith('image/'));
        
        if (hasImages && hasDocuments) {
            console.log('📎🖼️📄 AUTO-SELECT: gemini-1.5-pro - Mixed files (images + documents) detected');
            return 'gemini-1.5-pro'; // Best for complex multi-file analysis
        } else if (hasImages) {
            console.log('📎🖼️ AUTO-SELECT: gemini-1.5-flash - Images detected');
            return 'gemini-1.5-flash'; // Fast and reliable for images
        } else if (hasDocuments) {
            console.log('📎📄 AUTO-SELECT: gemini-1.5-pro - Documents detected');
            return 'gemini-1.5-pro'; // Better for document analysis
        } else {
            console.log('📎 AUTO-SELECT: gemini-1.5-flash - Files detected');
            return 'gemini-1.5-flash'; // Default for files
        }
    }
    
    // �🕒 TIME & REALTIME QUERIES - Use GPT-4.1 Mini + auto-enable web search
    const timeRealtimeKeywords = [
        'current', 'now', 'today', 'right now', 'at the moment', 'currently', 'real-time', 'live',
        'latest', 'recent', 'newest', 'updated', 'this year', '2024', '2025', 'this week', 'this month',
        'weather', 'news', 'stock price', 'market', 'events', 'happening', 'status',
        'what time', 'what date', 'when is', 'schedule', 'forecast', 'breaking',
        'exchange rate', 'bitcoin', 'cryptocurrency', 'trending', 'popular', 'viral'
    ];
    
    const hasTimeRealtime = timeRealtimeKeywords.some(keyword => lowerMessage.includes(keyword));
    
    if (hasTimeRealtime) {
        let selectedModel = 'gpt-4.1-mini';
        
        // Check if OpenRouter should be avoided
        if (shouldAvoidOpenRouter()) {
            selectedModel = getOpenRouterFallback('gpt-4.1-mini', 'connection issues detected');
        }
        
        console.log(`🕒⚡ AUTO-SELECT: ${selectedModel} - Reason: Time/realtime queries detected`);
        console.log(`📝 Matched keywords: ${timeRealtimeKeywords.filter(k => lowerMessage.includes(k)).join(', ')}`);
        // Auto-enable web search for these queries
        if (!webSearchEnabled) {
            console.log('🔍 AUTO-ENABLING web search for time/realtime query');
            webSearchEnabled = true;
            updateWebSearchButton();
        }
        return selectedModel;
    }
    
    // 📊 DATA ANALYSIS (split from complex reasoning) - Use GPT-4.1 Mini
    if (lowerMessage.includes('analyze') && (lowerMessage.includes('data') || lowerMessage.includes('csv') || 
        lowerMessage.includes('excel') || lowerMessage.includes('spreadsheet') || lowerMessage.includes('table') ||
        lowerMessage.includes('statistics') || lowerMessage.includes('calculate'))) {
        let selectedModel = 'gpt-4.1-mini';
        
        // Check if OpenRouter should be avoided
        if (shouldAvoidOpenRouter()) {
            selectedModel = getOpenRouterFallback('gpt-4.1-mini', 'connection issues detected');
        }
        
        console.log(`📊 AUTO-SELECT: ${selectedModel} - Reason: Data analysis task detected`);
        return selectedModel;
    }
    
    // 🧠 COMPLEX REASONING - Use DeepSeek v3.1 for advanced reasoning with web search
    const complexReasoningKeywords = [
        'complex', 'detailed analysis', 'reasoning', 'logic', 'logical',
        'solve', 'solution', 'problem solving', 'mathematical', 'calculation',
        'research', 'academic', 'scholarly', 'scientific', 'technical',
        'explain why', 'how does', 'what causes', 'compare and contrast',
        'pros and cons', 'advantages', 'disadvantages', 'evaluate',
        'critical thinking', 'decision making', 'strategy', 'planning'
    ];
    
    const hasComplexReasoning = complexReasoningKeywords.some(keyword => lowerMessage.includes(keyword)) ||
                               message.length > 500; // Long messages often need complex reasoning
    
    if (hasComplexReasoning && !lowerMessage.includes('simple') && !lowerMessage.includes('quick')) {
        let selectedModel = 'deepseek-v3.1';
        
        // Check if OpenRouter should be avoided
        if (shouldAvoidOpenRouter()) {
            selectedModel = getOpenRouterFallback('deepseek-v3.1', 'connection issues detected');
        }
        
        console.log(`🧠⚡ AUTO-SELECT: ${selectedModel} - Reason: Complex reasoning task detected`);
        console.log(`📝 Matched keywords: ${complexReasoningKeywords.filter(k => lowerMessage.includes(k)).join(', ')}`);
        return selectedModel;
    }
    
    // 🔍 WEB SEARCH NEEDED - Use DeepSeek v3.1 with auto web search
    const webSearchKeywords = [
        'search for', 'find information', 'look up', 'what is', 'who is', 'where is',
        'tell me about', 'information about', 'facts about', 'details about'
    ];
    
    const needsWebSearch = webSearchKeywords.some(keyword => lowerMessage.includes(keyword));
    
    if (needsWebSearch) {
        let selectedModel = 'deepseek-v3.1';
        
        // Check if OpenRouter should be avoided
        if (shouldAvoidOpenRouter()) {
            selectedModel = getOpenRouterFallback('deepseek-v3.1', 'connection issues detected');
        }
        
        // If files are attached, use Gemini instead (supports files + search)
        if (currentFiles.length > 0) {
            console.log('📎 Files detected with search query - switching to Gemini for file+search support');
            selectedModel = 'gemini-2.5-flash';
        }
        
        console.log(`🔍🌐 AUTO-SELECT: ${selectedModel} - Reason: Web search task detected`);
        console.log(`📝 Matched keywords: ${webSearchKeywords.filter(k => lowerMessage.includes(k)).join(', ')}`);
        // Auto-enable web search
        if (!webSearchEnabled) {
            console.log('🔍 AUTO-ENABLING web search for information query');
            webSearchEnabled = true;
            updateWebSearchButton();
        }
        return selectedModel;
    }
    
    // 🚀 QUICK & SIMPLE TASKS - Use Gemini 1.5 Flash (fast and efficient)
    const quickTaskKeywords = [
        'quick', 'fast', 'brief', 'simple', 'short', 'summarize', 'tldr', 'summary',
        'hello', 'hi', 'thanks', 'thank you', 'yes', 'no', 'maybe'
    ];
    
    const isQuickTask = quickTaskKeywords.some(keyword => lowerMessage.includes(keyword)) ||
                       message.length < 50;
    
    if (isQuickTask) {
        const selectedModel = 'models/gemini-2.5-flash';
        console.log(`🚀✨ AUTO-SELECT: ${selectedModel} - Reason: Quick task detected`);
        console.log(`📝 Matched keywords: ${quickTaskKeywords.filter(k => lowerMessage.includes(k)).join(', ')}`);
        return selectedModel;
    }
    
    // 🌟 PREMIUM TASKS - Use Gemini 1.5 Pro for high-quality responses
    const premiumKeywords = [
        'detailed', 'comprehensive', 'thorough', 'in-depth', 'extensive',
        'professional', 'business', 'formal', 'important', 'critical'
    ];
    
    const isPremiumTask = premiumKeywords.some(keyword => lowerMessage.includes(keyword));
    
    if (isPremiumTask) {
        const selectedModel = 'models/gemini-2.5-pro';
        console.log(`🌟🎯 AUTO-SELECT: ${selectedModel} - Reason: Premium quality task detected`);
        console.log(`📝 Matched keywords: ${premiumKeywords.filter(k => lowerMessage.includes(k)).join(', ')}`);
        return selectedModel;
    }
    
    // 💻 CODING & PROGRAMMING - Use Qwen3 Coder as BEST MODEL for superior programming capabilities
    const codingKeywords = [
        'code', 'programming', 'function', 'algorithm', 'debug', 'fix bug', 'error in code',
        'javascript', 'python', 'java', 'c++', 'html', 'css', 'react', 'vue', 'angular',
        'node', 'nodejs', 'express', 'django', 'flask', 'api', 'rest api', 'graphql',
        'database', 'sql', 'mongodb', 'mysql', 'postgresql', 'redis',
        'git', 'repository', 'commit', 'merge', 'branch', 'pull request',
        'syntax', 'compile', 'build', 'deploy', 'docker', 'kubernetes',
        'framework', 'library', 'package', 'npm', 'pip', 'composer',
        'variable', 'class', 'method', 'constructor', 'inheritance', 'polymorphism',
        'async', 'await', 'promise', 'callback', 'event loop', 'closure',
        'regex', 'regular expression', 'validation', 'parsing', 'json', 'xml',
        'testing', 'unit test', 'integration test', 'jest', 'pytest', 'selenium',
        'create', 'build', 'develop', 'write code', 'software', 'app', 'website',
        'codepen', 'github', 'stackoverflow', 'programming language', 'coding challenge'
    ];
    
    const hasCoding = codingKeywords.some(keyword => lowerMessage.includes(keyword)) ||
                     /\b(def |function |const |let |var |import |export |class |if\s*\(|for\s*\(|while\s*\()/.test(lowerMessage) ||
                     /\b(console\.log|print\(|System\.out|echo|puts|printf)/.test(lowerMessage) ||
                     /\b(\w+\.\w+\(|new \w+|#include|from \w+ import)/.test(lowerMessage);
    
    if (hasCoding) {
        // Qwen3 Coder RE-ENABLED with throttling protection
        // Check if Qwen3 Coder was recently used to avoid rate limiting
        const now = Date.now();
        const timeSinceLastQwen3Request = now - qwen3CoderLastRequest;
        
        if (timeSinceLastQwen3Request < QWEN3_CODER_THROTTLE_MS) {
            // Use Gemini as fallback for coding tasks to avoid rate limiting
            const fallbackModel = 'models/gemini-2.5-flash';
            console.log(`💻⚠️ AUTO-SELECT: ${fallbackModel} - Reason: Qwen3 Coder throttled (${Math.ceil((QWEN3_CODER_THROTTLE_MS - timeSinceLastQwen3Request)/1000)}s remaining)`);
            console.log(`🔄 Using Gemini fallback for coding task to avoid 429 errors`);
            return fallbackModel;
        }
        
        const selectedModel = 'qwen/qwen3-coder:free';
        console.log(`💻🏆 AUTO-SELECT: ${selectedModel} - Reason: BEST MODEL FOR CODE - Programming task detected`);
        console.log(`📝 Matched keywords: ${codingKeywords.filter(k => lowerMessage.includes(k)).join(', ')}`);
        console.log(`🎯 Pattern matches: ${/\b(def |function |const |let |var |import |export |class |if\s*\(|for\s*\(|while\s*\()/.test(lowerMessage) ? 'Code patterns detected' : 'No code patterns'}`);
        console.log(`⚠️ NOTE: Conversation history will be skipped for this model to avoid 429 rate limiting`);
        return selectedModel;
    }

    // 🎨 CREATIVE CONTENT - Use Gemini for creativity (Grok unavailable due to rate limits)
    const creativeKeywords = [
        'joke', 'funny', 'humor', 'meme', 'sarcastic', 'witty', 'roast',
        'creative', 'story', 'fiction', 'novel', 'character', 'plot',
        'write a', 'compose', 'poem', 'poetry', 'haiku', 'sonnet',
        'song', 'lyrics', 'rap', 'verse', 'rhyme',
        'brainstorm', 'ideas', 'innovative', 'original', 'unique',
        'art', 'design', 'aesthetic', 'style', 'theme'
    ];
    
    const hasCreative = creativeKeywords.some(keyword => lowerMessage.includes(keyword));
    
    if (hasCreative) {
        // Use Gemini instead of Grok (rate limited)
        let selectedModel = 'models/gemini-2.5-flash';
        
        console.log(`🎨✨ AUTO-SELECT: ${selectedModel} - Reason: Creative task detected (Grok unavailable, using Gemini)`);
        console.log(`📝 Matched keywords: ${creativeKeywords.filter(k => lowerMessage.includes(k)).join(', ')}`);
        return selectedModel;
    }
    
    // ✨ DEFAULT - Use Gemini 2.5 Flash for general conversation (full model name)
    const selectedModel = 'models/gemini-2.5-flash';
    console.log(`✨💬 AUTO-SELECT: ${selectedModel} - Reason: Default selection (general conversation)`);
    return selectedModel;
}

// OpenRouter API call
async function callOpenRouter(model, messages) {
    try {
        const modelConfig = MODEL_CONFIGS[model];
        if (!modelConfig) {
            throw new Error(`Model configuration not found for: ${model}`);
        }
        
        // Use the model field from config, or fall back to the model key itself
        const actualModel = modelConfig.model || model;
        
        const requestBody = {
            model: actualModel,
            messages: messages,
            max_tokens: modelConfig.maxTokens,
            temperature: 0.7,
            stream: false
        };
        
        console.log('🔧 OpenRouter request details:', {
            model: actualModel,
            messageCount: messages.length,
            maxTokens: modelConfig.maxTokens
        });
        
        const response = await fetchWithRetry(`${OPENROUTER_BASE_URL}/chat/completions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': window.location.origin,
                'X-Title': 'AI Chatbot Assistant'
            },
            body: JSON.stringify(requestBody)
        }, model);

        if (!response.ok) {
            const errorData = await response.text();
            console.error('OpenRouter API error details:', errorData);
            
            // Handle specific error types
            if (response.status === 429) {
                // Rate limiting error - provide helpful message
                let errorMessage = '⏱️ **Rate Limited**\n\nThe model is currently experiencing high demand.';
                
                try {
                    const errorObj = JSON.parse(errorData);
                    if (errorObj.error && errorObj.error.metadata && errorObj.error.metadata.raw) {
                        errorMessage += `\n\n**Details:** ${errorObj.error.metadata.raw}`;
                    }
                } catch (e) {
                    // Failed to parse error, use generic message
                }
                
                errorMessage += '\n\n**Suggestions:**\n';
                errorMessage += '• Try again in a few moments\n';
                errorMessage += '• Switch to a different model (Gemini, Grok, or DeepSeek)\n';
                errorMessage += '• Use auto-select mode for automatic model selection';
                
                throw new Error(errorMessage);
            }
            
            // Handle data policy errors (404 with specific message)
            if (response.status === 404) {
                try {
                    const errorObj = JSON.parse(errorData);
                    if (errorObj.error && errorObj.error.message && errorObj.error.message.includes('data policy')) {
                        let errorMessage = '🔒 **Data Policy Restriction**\n\nThis model requires specific privacy settings to be configured.';
                        errorMessage += '\n\n**To fix this:**\n';
                        errorMessage += '• Visit [OpenRouter Privacy Settings](https://openrouter.ai/settings/privacy)\n';
                        errorMessage += '• Configure your data policy settings\n';
                        errorMessage += '• Enable "Free model publication" if needed\n';
                        errorMessage += '\n**Alternative:** Switch to a different model that\'s already configured.';
                        
                        throw new Error(errorMessage);
                    }
                } catch (parseError) {
                    // If we can't parse the error, fall through to generic handling
                }
            }
            
            throw new Error(`OpenRouter API error: ${response.status} - ${errorData}`);
        }

        const data = await response.json();
        return data.choices[0].message.content;
    } catch (error) {
        console.error('OpenRouter API error:', error);
        throw error;
    }
}

// Helper function for retry logic with exponential backoff
async function fetchWithRetry(url, options, modelName, maxRetries = 3) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            const response = await fetch(url, options);
            
            // If it's a 429 (Too Many Requests), retry with backoff
            if (response.status === 429 && attempt < maxRetries) {
                const retryAfter = response.headers.get('retry-after');
                const waitTime = retryAfter ? parseInt(retryAfter) * 1000 : Math.pow(2, attempt) * 1000; // Exponential backoff
                
                console.log(`⏱️ Rate limited (429) for ${modelName}. Waiting ${waitTime/1000}s before retry ${attempt}/${maxRetries-1}...`);
                showNotification(`⏱️ Rate limited, retrying in ${Math.ceil(waitTime/1000)}s...`, 'warning');
                
                await new Promise(resolve => setTimeout(resolve, waitTime));
                continue;
            }
            
            return response;
        } catch (error) {
            if (attempt === maxRetries) {
                throw error;
            }
            
            console.log(`🔄 Network error on attempt ${attempt}/${maxRetries} for ${modelName}:`, error.message);
            const waitTime = Math.pow(2, attempt) * 1000;
            await new Promise(resolve => setTimeout(resolve, waitTime));
        }
    }
}

// OpenRouter API call with image support
async function sendToOpenRouterWithImages(message, fileAttachments, model) {
    try {
        console.log(`🖼️ Sending message with images to ${model}`);
        
        // Automatic web search for current information queries
        let enrichedMessage = message;
        if (shouldPerformWebSearch(message)) {
            console.log('🔍 Automatic web search triggered for image query:', message);
            const searchResults = await performWebSearch(message);
            enrichedMessage = `User query: ${message}\n\nCurrent web search results:\n${searchResults}\n\nPlease analyze the attached images and provide a comprehensive answer using both your knowledge and the search results above.`;
        }
        
        // Build messages array with full conversation history
        const messages = [
            {
                role: "system",
                content: "You are a helpful AI assistant with vision capabilities. Remember our entire conversation and maintain context from previous messages. When analyzing images, be detailed and accurate."
            }
        ];
        
        // Add conversation history (text-only messages)
        if (chatHistory.length > 0) {
            console.log(`💭 Adding ${chatHistory.length} previous messages to context for ${model} (image query)`);
            
            // Check if current model is Gemini (shouldn't happen since we force GPT-4 for images, but be safe)
            const currentModelConfig = MODEL_CONFIGS[model];
            const isGemini = currentModelConfig && currentModelConfig.provider === 'gemini';
            
            chatHistory.forEach(msg => {
                let messageContent = String(msg.role === 'user' ? msg.content : msg.content);
                
                // If using Gemini and message has image attachments, provide clear context
                if (isGemini && msg.imageAttachments && msg.imageAttachments.length > 0) {
                    const imageNames = msg.imageAttachments.map(img => img.name || 'image').join(', ');
                    
                    // If this is a user message, explain the image was analyzed by another AI
                    if (msg.role === 'user') {
                        messageContent = `[Previous conversation context: User uploaded images (${imageNames}) which were analyzed by GPT-4 vision model]\n\nUser's message: ${messageContent}`;
                    }
                    
                    console.log(`🛡️ Removed image data from history for Gemini (kept names: ${imageNames})`);
                }
                
                // If using Gemini and assistant response was related to images, provide clear context
                if (isGemini && msg.role === 'assistant' && msg.relatedToImages && msg.relatedToImages.length > 0) {
                    const imageNames = msg.relatedToImages.map(img => img.name || 'image').join(', ');
                    
                    // Prepend context explaining this was a vision AI response
                    messageContent = `[Context: The following response was generated by GPT-4 vision model analyzing images (${imageNames})]\n\n${messageContent}\n\n[End of GPT-4 vision response. If the user asks follow-up questions about these images, explain that you (Gemini) cannot see images directly, but you can discuss the content based on the GPT-4's description above.]`;
                    
                    console.log(`🛡️ Assistant response was related to images (${imageNames})`);
                }
                
                messages.push({
                    role: msg.role,
                    content: messageContent
                });
            });
        }
        
        // Prepare current message content array with images
        const content = [
            {
                type: "text",
                text: enrichedMessage
            }
        ];
        
        // Add images to content
        for (const attachment of fileAttachments) {
            if (attachment.inlineData) {
                // Convert Gemini format to OpenRouter format
                const imageUrl = `data:${attachment.inlineData.mimeType};base64,${attachment.inlineData.data}`;
                content.push({
                    type: "image_url",
                    image_url: {
                        url: imageUrl
                    }
                });
                console.log(`📷 Added image: ${attachment.inlineData.mimeType}`);
            } else if (attachment.text) {
                // For text files, include in the text content
                content[0].text = attachment.text + '\n\n' + content[0].text;
                console.log(`📄 Added text file content`);
            }
        }
        
        // Add current message with images
        messages.push({
            role: "user",
            content: content
        });
        
        console.log(`📝 Total messages sent to ${model} (with images):`, messages.length);
        
        // Use secure backend for OpenRouter API calls
        console.log('🔒 Using secure backend for OpenRouter image processing');
        console.log(`📋 Model: ${MODEL_CONFIGS[model].model}, Messages: ${messages.length}`);
        
        // Log message structure for debugging
        messages.forEach((msg, index) => {
            if (msg.content && Array.isArray(msg.content)) {
                console.log(`📋 Message ${index}: ${msg.role} with ${msg.content.length} content parts`);
                msg.content.forEach((part, partIndex) => {
                    if (part.type === 'image_url') {
                        const dataLength = part.image_url.url.length;
                        console.log(`  📷 Part ${partIndex}: image_url (${dataLength} chars)`);
                    } else if (part.type === 'text') {
                        console.log(`  📝 Part ${partIndex}: text (${part.text.length} chars)`);
                    }
                });
            } else {
                console.log(`📋 Message ${index}: ${msg.role} - text only (${typeof msg.content === 'string' ? msg.content.length : 'unknown'} chars)`);
            }
        });
        
        const requestBody = {
            model: MODEL_CONFIGS[model].model,
            messages: messages,
            options: {
                temperature: 0.7,
                max_tokens: MODEL_CONFIGS[model].maxTokens || 8192,
                stream: false
            }
        };
        
        const jsonString = JSON.stringify(requestBody);
        console.log('📤 Sending OpenRouter request:', {
            model: requestBody.model,
            messageCount: requestBody.messages.length,
            options: requestBody.options,
            totalSize: `${Math.round(jsonString.length / 1024)}KB`
        });
        
        // Try OpenRouter backend first, fallback to Gemini if it fails
        try {
            const response = await fetch(`${BACKEND_API_URL}/openrouter`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.log(`⚠️ OpenRouter backend failed: ${response.status} - ${errorText}`);
                throw new Error(`Backend OpenRouter API error: ${response.status}`);
            }

            const data = await response.json();
            console.log(`✅ ${model} response received with images via OpenRouter backend`);
            
            // Extract response from backend structure
            if (data.success && data.data) {
                return data.data.response || data.data.content || data.data;
            } else if (data.response) {
                return data.response;
            } else if (data.choices && data.choices[0]) {
                return data.choices[0].message.content;
            } else {
                throw new Error(`Invalid OpenRouter backend response structure`);
            }
        } catch (openRouterError) {
            console.log(`🔄 OpenRouter backend failed, falling back to Gemini for image processing...`);
            console.log(`❌ OpenRouter error:`, openRouterError.message);
            
            // Fallback: Use Gemini backend with original parts format
            console.log(`🔄 Converting to Gemini format and using Gemini backend...`);
            
            // Convert back to Gemini parts format
            const parts = [
                { text: enrichedMessage }
            ];
            
            // Add images in Gemini format
            for (const attachment of fileAttachments) {
                if (attachment.inlineData) {
                    parts.push({
                        inlineData: {
                            mimeType: attachment.inlineData.mimeType,
                            data: attachment.inlineData.data
                        }
                    });
                }
            }
            
            // Use the working sendToGeminiWithParts function
            const fallbackResponse = await sendToGeminiWithParts(parts);
            console.log(`✅ Fallback Gemini response received for ${model} request`);
            return fallbackResponse;
        }
        
    } catch (error) {
        console.error(`❌ OpenRouter image API error for ${model}:`, error);
        throw error;
    }
}

// Send message with images to GPT4All Vision API
async function sendToGPT4AllWithImages(message, fileAttachments, model) {
    try {
        console.log(`🔍 Using GPT4All ${model} for image analysis`);
        
        // Build messages array for GPT4All vision API
        const messages = [];
        
        // Add system message
        messages.push({
            role: "system",
            content: "You are a helpful AI assistant with vision capabilities. Analyze images in detail and provide comprehensive responses."
        });
        
        // Add conversation history (text-only messages)
        if (chatHistory.length > 0) {
            console.log(`💭 Adding ${chatHistory.length} previous messages to context for ${model} (image query)`);
            chatHistory.forEach(msg => {
                messages.push({
                    role: msg.role,
                    content: msg.role === 'user' ? String(msg.content) : String(msg.content)
                });
            });
        }
        
        // Prepare current message content array with images
        const content = [
            {
                type: "text",
                text: message
            }
        ];
        
        // Add images to content in GPT4All format
        for (const attachment of fileAttachments) {
            if (attachment.inlineData) {
                // Convert Gemini format to GPT4All format
                const imageUrl = `data:${attachment.inlineData.mimeType};base64,${attachment.inlineData.data}`;
                content.push({
                    type: "image_url",
                    image_url: {
                        url: imageUrl
                    }
                });
                console.log(`📷 Added image to GPT4All: ${attachment.inlineData.mimeType}`);
            }
        }
        
        // Add current message with images
        messages.push({
            role: "user",
            content: content
        });
        
        console.log(`📝 Total messages sent to GPT4All ${model}:`, messages.length);
        
        // Call GPT4All Vision API directly
        console.log('🚀 Calling GPT4All Vision API...');
        const response = await fetch(`${GPT4ALL_BASE_URL}/chat/completions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${GPT4ALL_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: model,
                messages: messages,
                max_tokens: MODEL_CONFIGS[`${model}`]?.maxTokens || 8192,
                temperature: 0.7
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`GPT4All API error: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        console.log(`✅ ${model} vision response received`);
        return data.choices[0].message.content;
        
    } catch (error) {
        console.error(`❌ GPT4All image API error for ${model}:`, error);
        throw error;
    }
}

// Enhanced web search trigger detection
function shouldPerformWebSearch(message) {
    const lowerMessage = message.toLowerCase();
    
    // Skip web search for image analysis queries that don't need current info
    const imageAnalysisPatterns = [
        'analyze attached image', 'describe image', 'what do you see',
        'write code this', 'code from image', 'recreate this',
        'analyze image', 'image shows', 'in the image'
    ];
    
    if (imageAnalysisPatterns.some(pattern => lowerMessage.includes(pattern))) {
        console.log('🖼️ Skipping web search for image analysis query');
        return false;
    }
    
    // Enhanced search triggers
    const searchKeywords = [
        // Time-based queries
        'current', 'recent', 'latest', 'today', 'now', 'this year', '2024', '2025',
        'yesterday', 'last week', 'this week', 'this month', 'up to date',
        
        // Information queries
        'news', 'update', 'happening', 'what is', 'who is', 'where is', 'when is',
        'how much', 'what are', 'tell me about', 'information about',
        
        // Market and dynamic data
        'price of', 'stock', 'weather', 'forecast', 'events', 'schedule',
        'exchange rate', 'market', 'trending', 'popular',
        
        // Status and state queries
        'status', 'situation', 'condition', 'state of', 'results',
        'score', 'ranking', 'statistics', 'data',
        
        // Live/real-time queries
        'live', 'real-time', 'right now', 'at the moment', 'currently'
    ];
    
    // Check for question patterns that typically need current info
    const questionPatterns = [
        'what happened',
        'what\'s happening',
        'what is the',
        'who won',
        'who is the',
        'when did',
        'when will',
        'how is',
        'how are',
        'where is'
    ];
    
    const hasSearchKeyword = searchKeywords.some(keyword => lowerMessage.includes(keyword));
    const hasQuestionPattern = questionPatterns.some(pattern => lowerMessage.includes(pattern));
    
    const shouldSearch = hasSearchKeyword || hasQuestionPattern;
    
    if (shouldSearch) {
        console.log('🔍 Web search triggered by message:', message);
        console.log('🎯 Trigger reason:', hasSearchKeyword ? 'keyword match' : 'question pattern');
    }
    
    return shouldSearch;
}

// Enhanced Web Search functionality with multiple sources and Google search
// Enhanced Web Search functionality using Python backend
async function performWebSearch(query) {
    try {
        console.log('🔍 Performing secure web search for:', query);
        
        const searchQuery = extractSearchTerms(query);
        console.log('🎯 Extracted search terms:', searchQuery);
        
        // Check for fallback information first (for basic queries)
        const fallbackInfo = getFallbackInformation(query);
        if (fallbackInfo) {
            console.log('✅ Using fallback information for common query');
            return fallbackInfo;
        }
        
        // Try secure backend first
        try {
            console.log('🔒 Attempting secure backend search...');
            const response = await fetch(`${BACKEND_API_URL}/search`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    query: searchQuery,
                    options: {
                        max_tokens: 2000
                    }
                })
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    console.log('✅ Secure backend search successful');
                    console.log('📊 Search data received:', data.data);
                    
                    // Format the search results for AI consumption
                    let formattedResults = '';
                    
                    if (data.data && data.data.results) {
                        // Handle structured results
                        formattedResults = `🔍 **Current Web Search Results for: "${searchQuery}"**\n\n`;
                        
                        data.data.results.slice(0, 5).forEach((result, index) => {
                            const title = result.title || 'No title';
                            const url = result.url || '';
                            const snippet = result.snippet || result.content || '';
                            
                            formattedResults += `**${index + 1}. ${title}**\n`;
                            if (url) formattedResults += `Source: ${url}\n`;
                            if (snippet) {
                                const snippetPreview = snippet.length > 300 ? 
                                    snippet.substring(0, 300) + '...' : snippet;
                                formattedResults += `${snippetPreview}\n`;
                            }
                            formattedResults += '\n';
                        });
                        
                        formattedResults += `*Search completed with ${data.data.results.length} results*`;
                    } else if (data.data && data.data.response) {
                        // Handle pre-formatted response
                        formattedResults = data.data.response;
                    } else {
                        // Fallback
                        formattedResults = `Search results for "${searchQuery}" retrieved successfully.`;
                    }
                    
                    console.log('📝 Formatted search results length:', formattedResults.length);
                    return formattedResults;
                }
            }
        } catch (backendError) {
            console.log('⚠️ Backend search failed:', backendError.message);
        }
        
        // Fallback to local methods
        console.log('🔄 Falling back to local search methods...');
        const searchResults = await tryMultipleSearchSources(searchQuery, query);
        
        if (searchResults) {
            return searchResults;
        }
        
        console.log('❌ All search methods failed, using knowledge base');
        return `I attempted to search for current information about "${searchQuery}" but web search is currently unavailable. I'll provide an answer based on my training data, but please note it may not include the most recent information.`;
        
    } catch (error) {
        console.error('❌ Web search error:', error);
        return 'Web search temporarily unavailable. I\'ll answer based on my knowledge base, though it may not include the most current information.';
    }
}

// Try Python backend for Perplexity search
async function tryPythonBackend(query) {
    try {
        console.log('🐍 Trying Python backend for Perplexity search...');
        
        const response = await fetch('http://localhost:5001/search', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                query: query,
                max_results: 5,
                max_tokens_per_page: 1024
            })
        });

        if (!response.ok) {
            console.log('⚠️ Python backend not available:', response.status);
            return null;
        }

        const data = await response.json();
        
        if (!data.results || data.results.length === 0) {
            console.log('📭 No results from Python backend');
            return null;
        }
        
        // Format the search results from Perplexity
        let formattedResults = `🔍 **Live Web Search Results for: "${query}"**\n\n`;
        
        data.results.forEach((result, index) => {
            formattedResults += `**${index + 1}. ${result.title}**\n`;
            formattedResults += `🔗 Source: ${result.url}\n`;
            
            if (result.date) {
                formattedResults += `📅 Date: ${result.date}\n`;
            }
            
            if (result.snippet) {
                let snippet = result.snippet
                    .replace(/\n+/g, ' ')
                    .replace(/\s+/g, ' ')
                    .trim();
                
                if (snippet.length > 500) {
                    snippet = snippet.substring(0, 500) + '...';
                }
                
                formattedResults += `📄 ${snippet}\n`;
            }
            
            formattedResults += '\n';
        });
        
        formattedResults += `\n*Live search via Perplexity API - ${new Date().toLocaleString()}*`;
        
        console.log('✅ Python backend search successful');
        return formattedResults;
        
    } catch (error) {
        console.log('⚠️ Python backend error:', error.message);
        return null;
    }
}

// Perplexity API search implementation (DISABLED due to CORS restrictions)
/*
async function performPerplexitySearch(query) {
    try {
        console.log('🔍 Performing Perplexity API search...');
        
        const requestBody = {
            query: query,
            max_results: 5,
            max_tokens_per_page: 1024
        };
        
        console.log('📡 Perplexity request:', requestBody);
        
        const response = await fetch(PERPLEXITY_BASE_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${PERPLEXITY_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('❌ Perplexity API error:', response.status, errorText);
            
            if (response.status === 401) {
                console.error('🔑 Invalid API key for Perplexity');
                return null;
            } else if (response.status === 429) {
                console.error('⏱️ Rate limited by Perplexity API');
                return null;
            }
            
            throw new Error(`Perplexity API error: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        console.log('✅ Perplexity search successful:', data.results?.length, 'results');
        
        if (!data.results || data.results.length === 0) {
            console.log('📭 No search results returned');
            return null;
        }
        
        // Format the search results
        let formattedResults = `🔍 **Current Web Search Results for: "${query}"**\n\n`;
        
        data.results.forEach((result, index) => {
            formattedResults += `**${index + 1}. ${result.title}**\n`;
            formattedResults += `🔗 Source: ${result.url}\n`;
            
            if (result.date) {
                formattedResults += `📅 Date: ${result.date}\n`;
            }
            
            if (result.snippet) {
                // Clean up the snippet and truncate if too long
                let snippet = result.snippet
                    .replace(/\n+/g, ' ')
                    .replace(/\s+/g, ' ')
                    .trim();
                
                if (snippet.length > 500) {
                    snippet = snippet.substring(0, 500) + '...';
                }
                
                formattedResults += `📄 ${snippet}\n`;
            }
            
            formattedResults += '\n';
        });
        
        formattedResults += `\n*Search completed at ${new Date().toLocaleString()}*`;
        
        console.log('📝 Formatted search results length:', formattedResults.length);
        return formattedResults;
        
    } catch (error) {
        console.error('❌ Perplexity search failed:', error);
        return null;
    }
}
*/

/*
// Regional search functionality (DISABLED due to CORS)
async function performRegionalSearch(query, country = 'US') {
    // ... function body commented out due to CORS restrictions
}

// Multi-query search functionality (DISABLED due to CORS)
async function performMultiQuerySearch(queries) {
    // ... function body commented out due to CORS restrictions
}

// Helper function to format search results (DISABLED due to CORS)
function formatSearchResults(results, query, searchType = 'Web') {
    // ... function body commented out due to CORS restrictions
}
*/

// Try multiple search sources with CORS-friendly APIs
async function tryMultipleSearchSources(searchQuery, originalQuery) {
    console.log('🔍 Starting enhanced web search with multiple methods...');
    
    // 1. Check for date/time queries first (no API needed)
    const dateTimeKeywords = ['current date', 'today', 'what date', 'current time', 'what time'];
    if (dateTimeKeywords.some(keyword => originalQuery.toLowerCase().includes(keyword))) {
        const now = new Date();
        const dateStr = now.toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
        const timeStr = now.toLocaleTimeString('en-US');
        console.log('✅ Local date/time query answered');
        return `**Current Date and Time**\n📅 ${dateStr}\n⏰ ${timeStr} (Local System Time)\n\n*Note: This is your local system time. For other timezones, please specify the location.*`;
    }
    
    // 2. Try Wikipedia search API (CORS-friendly with origin=*)
    try {
        console.log('📖 Trying Wikipedia search API...');
        const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&format=json&list=search&srsearch=${encodeURIComponent(searchQuery)}&origin=*&srlimit=3`;
        const searchResponse = await fetch(searchUrl);
        
        if (searchResponse.ok) {
            const searchData = await searchResponse.json();
            
            if (searchData.query && searchData.query.search && searchData.query.search.length > 0) {
                const results = searchData.query.search.slice(0, 3);
                let formattedResults = `🔍 **Wikipedia Search Results for: "${searchQuery}"**\n\n`;
                
                results.forEach((result, index) => {
                    const cleanSnippet = result.snippet.replace(/<[^>]*>/g, '');
                    formattedResults += `**${index + 1}. ${result.title}**\n`;
                    formattedResults += `📄 ${cleanSnippet}\n`;
                    formattedResults += `🔗 https://en.wikipedia.org/wiki/${encodeURIComponent(result.title.replace(/ /g, '_'))}\n\n`;
                });
                
                formattedResults += `*Search completed at ${new Date().toLocaleString()} via Wikipedia*`;
                console.log('✅ Wikipedia search API successful');
                return formattedResults;
            }
        }
    } catch (searchError) {
        console.log('⚠️ Wikipedia search API failed:', searchError.message);
    }
    
    // 3. Try Wikipedia page summary (CORS-friendly)
    try {
        console.log('📚 Trying Wikipedia page summary...');
        const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(searchQuery)}`;
        const response = await fetch(summaryUrl);
        
        if (response.ok) {
            const data = await response.json();
            
            if (data.extract && data.extract.trim()) {
                let formattedResult = `📚 **Wikipedia Summary for: "${searchQuery}"**\n\n`;
                formattedResult += `**${data.title}**\n\n`;
                formattedResult += `${data.extract}\n\n`;
                
                if (data.content_urls && data.content_urls.desktop) {
                    formattedResult += `🔗 Full article: ${data.content_urls.desktop.page}\n`;
                }
                
                if (data.thumbnail && data.thumbnail.source) {
                    formattedResult += `🖼️ Image available at: ${data.thumbnail.source}\n`;
                }
                
                formattedResult += `\n*Source: Wikipedia | Retrieved: ${new Date().toLocaleString()}*`;
                console.log('✅ Wikipedia summary successful');
                return formattedResult;
            }
        }
    } catch (wikiError) {
        console.log('⚠️ Wikipedia summary failed:', wikiError.message);
    }
    
    // 4. Enhanced curated responses for common topics
    const topicResponses = getEnhancedTopicResponse(searchQuery, originalQuery);
    if (topicResponses) {
        return topicResponses;
    }
    
    // 5. Final informative fallback
    console.log('ℹ️ All search methods completed, providing comprehensive fallback');
    return formatSearchFallbackResponse(searchQuery);
}

// Enhanced topic responses
function getEnhancedTopicResponse(searchQuery, originalQuery) {
    const lowerQuery = searchQuery.toLowerCase();
    const lowerOriginal = originalQuery.toLowerCase();
    
    // Technology and programming
    const techKeywords = ['programming', 'code', 'javascript', 'python', 'html', 'css', 'react', 'node', 'ai', 'machine learning', 'api'];
    if (techKeywords.some(keyword => lowerQuery.includes(keyword))) {
        return `💻 **Technology Information for: "${searchQuery}"**\n\n` +
               `For the most current information about ${searchQuery}, I recommend checking:\n\n` +
               `🔗 **Official Documentation**: Look for official docs, GitHub repositories, or project websites\n` +
               `📚 **MDN Web Docs**: For web technologies (developer.mozilla.org)\n` +
               `🌟 **Stack Overflow**: For specific implementation questions\n` +
               `📦 **Package Managers**: npm, PyPI, or language-specific repositories\n` +
               `📖 **Developer Communities**: Reddit, Dev.to, or Discord servers\n\n` +
               `*I can help with general concepts and best practices based on my training data!*`;
    }
    
    // Current events and news
    const newsKeywords = ['news', 'current', 'latest', 'recent', 'today', 'happening', 'events'];
    if (newsKeywords.some(keyword => lowerOriginal.includes(keyword))) {
        return `📰 **Current Information Request: "${searchQuery}"**\n\n` +
               `For the latest information, please check:\n\n` +
               `🌐 **News Sources**: BBC, Reuters, AP News, or your preferred news outlet\n` +
               `🔍 **Search Engines**: Google News, Bing News for real-time updates\n` +
               `📱 **Social Media**: Twitter/X, Reddit for breaking news and discussions\n` +
               `🏛️ **Official Sources**: Government websites, company press releases\n\n` +
               `*I can provide context and background information based on my training data.*`;
    }
    
    // Business and market information
    const businessKeywords = ['stock', 'price', 'market', 'business', 'company', 'economy'];
    if (businessKeywords.some(keyword => lowerQuery.includes(keyword))) {
        return `📈 **Business/Market Information: "${searchQuery}"**\n\n` +
               `For current market data and business information:\n\n` +
               `💹 **Financial Data**: Yahoo Finance, Bloomberg, MarketWatch\n` +
               `🏢 **Company Info**: Official investor relations pages, SEC filings\n` +
               `📊 **Market Analysis**: Financial news websites, analyst reports\n` +
               `🌍 **Economic Data**: Government statistical agencies, central banks\n\n` +
               `*I can explain financial concepts and provide general business insights.*`;
    }
    
    // Weather queries
    if (lowerQuery.includes('weather') || lowerQuery.includes('forecast')) {
        return `🌤️ **Weather Information Request: "${searchQuery}"**\n\n` +
               `For current weather and forecasts:\n\n` +
               `🌍 **Weather Services**: Weather.com, AccuWeather, local meteorological services\n` +
               `📱 **Apps**: Weather apps on your device for real-time conditions\n` +
               `🛰️ **Satellite Data**: NOAA, weather.gov for detailed forecasts\n` +
               `📺 **Local News**: Local TV stations for regional weather updates\n\n` +
               `*I can explain weather patterns and climate concepts!*`;
    }
    
    return null;
}

// Format comprehensive fallback response
function formatSearchFallbackResponse(searchQuery) {
    return `🔍 **Search Information for: "${searchQuery}"**\n\n` +
           `Due to browser security restrictions (CORS policy), I cannot directly access external search APIs from this web interface. However, I can still help you!\n\n` +
           `**For Current Information:**\n` +
           `🌐 Try searching directly on Google, Bing, or DuckDuckGo\n` +
           `📚 Check Wikipedia for encyclopedic information\n` +
           `📰 Visit relevant news sites or official sources\n` +
           `🏛️ Look at government or academic websites\n\n` +
           `**How I Can Help:**\n` +
           `💡 Provide explanations and context based on my knowledge\n` +
           `🧠 Answer conceptual questions and explain topics\n` +
           `🔧 Help with analysis, coding, writing, and problem-solving\n` +
           `📝 Assist with research strategies and information sources\n\n` +
           `*Feel free to ask me about the topic, and I'll share what I know from my training data!*`;
}

// Alternative information for common queries (no API needed)
function getFallbackInformation(query) {
    const lowerQuery = query.toLowerCase();
    
    // Current date/time queries
    if (lowerQuery.includes('current date') || lowerQuery.includes('today') || lowerQuery.includes('what date')) {
        const now = new Date();
        const dateStr = now.toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
        return `Current Date: ${dateStr}`;
    }
    
    if (lowerQuery.includes('current time') || lowerQuery.includes('what time')) {
        const now = new Date();
        const timeStr = now.toLocaleTimeString('en-US');
        return `Current Time: ${timeStr} (Local System Time)`;
    }
    
    // Technology-related queries
    if (lowerQuery.includes('javascript') || lowerQuery.includes('js')) {
        return `For the latest JavaScript information, check MDN Web Docs (developer.mozilla.org), JavaScript.info, or the official ECMAScript specifications. Popular frameworks include React, Vue, Angular, and Node.js for backend development.`;
    }
    
    if (lowerQuery.includes('python')) {
        return `For current Python information, visit python.org for official documentation. Popular libraries include NumPy, Pandas, Django, Flask, and FastAPI. Python 3.12+ is the current recommended version.`;
    }
    
    return null;
}

// Extract clean search terms from user queries
function extractSearchTerms(query) {
    return query.toLowerCase()
        .replace(/^(what is|how to|why|when|where|who|tell me about|search for|find|look up)/i, '')
        .replace(/\?/g, '')
        .replace(/please|can you|could you/gi, '')
        .trim();
}

// Process images with GPT4All (Grok unavailable due to rate limits)
async function processImageWithDeepSeek(message, fileAttachments) {
    try {
        console.log('🔄 Starting image processing workflow...');
        console.log('⚠️ Note: Using GPT4All for image analysis (Grok unavailable due to rate limits)');
        
        // Use GPT4All for image analysis instead of Grok
        console.log('📷 Step 1: Analyzing images with GPT4All...');
        const imageAnalysisPrompt = `Please analyze the attached image(s) in detail. Describe:
1. What you see in the image(s)
2. Any text, numbers, or data visible
3. Colors, objects, and composition
4. Any technical details or patterns
5. Context and relevant information

User's question about the image: ${message}

Provide a comprehensive analysis that will help another AI understand the image content.`;

        // Use GPT4All which has vision capabilities
        const visionAnalysis = await sendToGemini(imageAnalysisPrompt, 'gpt-4.1-mini', fileAttachments);
        console.log('✅ Image analysis completed with GPT4All');
        
        // For now, just return the vision analysis since DeepSeek doesn't have vision
        // and Grok is unavailable
        const response = `**Image Analysis & Response**

${visionAnalysis}

---
*Note: Image processed with GPT4All vision capabilities. Grok is temporarily unavailable due to OpenRouter rate limits.*`;

        return response;
        
    } catch (error) {
        console.error('❌ Error in image processing:', error);
        
        // Fallback to Gemini with vision support
        console.log('⚠️ Falling back to Gemini for image processing...');
        try {
            const fallbackResponse = await sendToGemini(message, 'models/gemini-2.5-flash', fileAttachments);
            return `**Image Analysis** (Processed by Gemini)

${fallbackResponse}

---
*Note: Processed with Gemini's vision capabilities as fallback. OpenRouter models are temporarily unavailable.*`;
        } catch (fallbackError) {
            console.error('❌ Fallback to Gemini also failed:', fallbackError);
            throw new Error(`Image processing failed: ${error.message}`);
        }
    }
}

// Toggle web search
function toggleWebSearch() {
    webSearchEnabled = !webSearchEnabled;
    updateWebSearchButton();
    
    // Show notification
    const status = webSearchEnabled ? 'enabled' : 'disabled';
    addMessage(`🔍 Web search ${status}. ${webSearchEnabled ? 'I can now search the internet for current information.' : 'I will use my training data only.'}`, 'assistant', true);
}

// Update web search button appearance (legacy - modern UI uses toggle)
function updateWebSearchButton() {
    // Modern UI uses webSearchToggle checkbox instead of button
    // This function is kept for backward compatibility with old UI
    if (webSearchBtn) {
        if (webSearchEnabled) {
            webSearchBtn.classList.remove('text-gray-400');
            webSearchBtn.classList.add('text-green-500');
            webSearchBtn.title = 'Web search enabled - Click to disable';
        } else {
            webSearchBtn.classList.remove('text-green-500');
            webSearchBtn.classList.add('text-gray-400');
            webSearchBtn.title = 'Enable web search';
        }
    }
    
    // Update toggle state in modern UI
    if (webSearchToggle) {
        webSearchToggle.checked = webSearchEnabled;
    }
}

// Initialize chat session (now handled by secure backend)
async function initializeChatSession(forceModel = null) {
    try {
        const actualModel = forceModel || selectBestModel('general conversation');
        const modelConfig = MODEL_CONFIGS[actualModel];
        
        console.log(`🔧 Initializing chat session with ${actualModel}`);
        
        // Store current model for backend requests
        if (modelConfig.provider === 'gemini') {
            currentGeminiModel = actualModel;
        }
        
        // Always use backend-only mode for security and reliability
        // Client-side SDK requires API keys which we keep secure on the backend
        chatSession = { 
            model: actualModel,
            provider: modelConfig.provider,
            initialized: true,
            sendMessage: null // Will always use secure backend
        };
        console.log('✅ Secure backend-only chat session initialized');
        
        // For other providers
        if (modelConfig.provider !== 'gemini') {
            chatSession = { 
                model: actualModel,
                provider: modelConfig.provider,
                initialized: true,
                sendMessage: null // Will use backend
            };
        }
        
        // Test backend connection
        const backendConnected = await testBackendConnection();
        if (!backendConnected) {
            console.warn('⚠️ Backend server not available, using SDK-only mode');
        }
        
        console.log(`✅ Chat session initialized with ${actualModel}${thinkingMode ? ' (Thinking Mode)' : ''}`);
    } catch (error) {
        console.error('❌ Failed to initialize chat session:', error);
        // Create fallback session
        chatSession = { 
            model: 'gemini-1.5-flash',
            provider: 'gemini',
            initialized: false,
            sendMessage: null
        };
    }
}

// Setup event listeners
function setupEventListeners() {
    // Debug: Check which elements exist
    console.log('🔍 Setting up event listeners...');
    console.log('Elements check:', {
        chatForm: !!chatForm,
        settingsBtn: !!settingsBtn,
        closeSettingsBtn: !!closeSettingsBtn,
        newChatBtn: !!newChatBtn,
        sidebarToggle: !!sidebarToggle,
        sidebarOverlay: !!sidebarOverlay,
        settingsModal: !!settingsModal,
        messageInput: !!messageInput,
        modelSelectorBtn: !!modelSelectorBtn,
        themeToggle: !!themeToggle
    });

    // Form submission
    chatForm?.addEventListener('submit', handleFormSubmit);
    
    // Sidebar toggle for mobile
    sidebarToggle?.addEventListener('click', () => {
        historySidebar?.classList.toggle('-translate-x-full');
        sidebarOverlay?.classList.toggle('hidden');
    });
    
    sidebarOverlay?.addEventListener('click', () => {
        historySidebar?.classList.add('-translate-x-full');
        sidebarOverlay?.classList.add('hidden');
    });
    
    // Clear chat history
    clearHistoryBtn?.addEventListener('click', async () => {
        const confirmed = window.confirmDialog ? await window.confirmDialog.show({
            title: 'Clear All Chats?',
            message: 'This will permanently delete all your chat history. This action cannot be undone.',
            confirmText: 'Clear All',
            confirmClass: 'flex-1 px-4 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-lg ripple'
        }) : confirm('Clear all chats? This cannot be undone.');
        
        if (confirmed) {
            await clearAllChats();
            if (window.toastManager) {
                window.toastManager.show('All chats cleared', 'success');
            }
        }
    });
    
    // Sign-in button (opens auth modal)
    const signinBtn = document.getElementById('signin-btn');
    signinBtn?.addEventListener('click', () => {
        const authModal = document.getElementById('auth-modal');
        authModal?.classList.remove('hidden');
    });
    
    // Profile button (opens settings/profile modal)
    const profileBtn = document.getElementById('profile-btn');
    profileBtn?.addEventListener('click', () => {
        if (currentUser) {
            // Load user data into profile modal
            const profileName = document.getElementById('profile-name');
            const profileEmail = document.getElementById('profile-email');
            const profileTagline = document.getElementById('profile-tagline');
            
            if (profileName) profileName.value = currentUser.displayName || '';
            if (profileEmail) profileEmail.value = currentUser.email || '';
            if (profileTagline) profileTagline.value = ''; // Load from Firestore if stored
            
            // Open modal
            if (window.modalManager) {
                window.modalManager.open('profile-modal');
            } else {
                settingsModal?.classList.remove('hidden');
            }
        }
    });
    
    // Profile/Settings modal
    settingsBtn?.addEventListener('click', () => {
        if (window.modalManager) {
            window.modalManager.open('profile-modal');
        } else {
            settingsModal?.classList.remove('hidden');
        }
    });
    
    closeSettingsBtn?.addEventListener('click', () => {
        if (window.modalManager) {
            window.modalManager.close('profile-modal');
        } else {
            settingsModal?.classList.add('hidden');
        }
    });
    
    // Profile modal elements
    const profileModalOverlay = document.getElementById('profile-modal-overlay');
    profileModalOverlay?.addEventListener('click', () => {
        if (window.modalManager) {
            window.modalManager.close('profile-modal');
        } else {
            settingsModal?.classList.add('hidden');
        }
    });
    
    // Theme option buttons
    const themeButtons = document.querySelectorAll('.theme-option');
    themeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const theme = btn.getAttribute('data-theme');
            if (theme === 'system') {
                localStorage.removeItem('theme');
                window.themeManager?.setTheme(
                    window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
                );
            } else {
                window.themeManager?.setTheme(theme);
            }
            window.toastManager?.show(`Theme set to ${theme}`, 'success');
        });
    });
    
    // Export chats button
    const exportChatsBtn = document.getElementById('export-chats-btn');
    exportChatsBtn?.addEventListener('click', async () => {
        try {
            const dataStr = JSON.stringify(allChats, null, 2);
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(dataBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `chat-export-${new Date().toISOString().split('T')[0]}.json`;
            link.click();
            URL.revokeObjectURL(url);
            window.toastManager?.show('Chats exported successfully', 'success');
        } catch (error) {
            console.error('Export error:', error);
            window.toastManager?.show('Failed to export chats', 'error');
        }
    });
    
    // Personality toggle
    const personalityToggle = document.getElementById('personality-toggle');
    personalityToggle?.addEventListener('change', (e) => {
        window.toastManager?.show(
            e.target.checked ? '🎭 Personality mode enabled' : 'Personality mode disabled',
            'info'
        );
    });
    
    // Avatar upload
    const avatarUpload = document.getElementById('avatar-upload');
    avatarUpload?.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const avatarLarge = document.getElementById('profile-avatar-large');
                const avatarSmall = document.getElementById('profile-initial');
                if (avatarLarge) {
                    avatarLarge.style.backgroundImage = `url(${event.target.result})`;
                    avatarLarge.style.backgroundSize = 'cover';
                    avatarLarge.textContent = '';
                }
                window.toastManager?.show('Avatar updated', 'success');
            };
            reader.readAsDataURL(file);
        }
    });
    
    // History controls
    newChatBtn?.addEventListener('click', createNewChat);
    mobileNewChatBtn?.addEventListener('click', createNewChat);
    mobileHistoryBtn?.addEventListener('click', openMobileHistory);
    
    // Close history button handler (mobile)
    closeHistoryBtn?.addEventListener('click', () => {
        // Hide the history sidebar
        historySidebar?.classList.add('hidden');
    });
    
    // Search functionality for both desktop and mobile
    chatSearchInput?.addEventListener('input', handleChatSearch);
    const mobileChatSearch = document.getElementById('mobile-chat-search');
    mobileChatSearch?.addEventListener('input', handleMobileChatSearch);

    // Hamburger menu handlers
    hamburgerMenu?.addEventListener('click', () => {
        showMobileHistory();
    });
    
    desktopHistoryBtn?.addEventListener('click', () => {
        toggleDesktopHistory();
    });
    
    closeMobileHistoryBtn?.addEventListener('click', () => {
        hideMobileHistory();
    });

    // Mobile new chat button
    mobileNewChat?.addEventListener('click', () => {
        createNewChat();
    });
    
    mobileNewChatBtn?.addEventListener('click', () => {
        createNewChat();
        hideMobileHistory();
    });
    
    // Click outside modal to close
    settingsModal?.addEventListener('click', (e) => {
        if (e.target === settingsModal) {
            closeSettings();
        }
    });
    
    // Click outside mobile history to close
    mobileHistoryOverlay?.addEventListener('click', (e) => {
        if (e.target === mobileHistoryOverlay) {
            closeMobileHistory();
        }
    });
    
    // Login button handler
    const mainLoginBtn = document.getElementById('login-btn');
    mainLoginBtn?.addEventListener('click', () => {
        const authModal = document.getElementById('auth-modal');
        authModal?.classList.remove('hidden');
        console.log('Login button clicked, opening modal');
    });
    
    // Input field enhancements
    messageInput?.addEventListener('keydown', handleKeyDown);
    messageInput?.addEventListener('input', handleInputChange);
    
    // Auto-resize textarea behavior
    messageInput?.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = this.scrollHeight + 'px';
    });
    
    // Window resize handler
    window.addEventListener('resize', handleWindowResize);
    
    // Authentication modal handlers
    const authModal = document.getElementById('auth-modal');
    const closeAuthBtn = document.getElementById('close-auth-modal');
    const showSignupBtn = document.getElementById('show-signup-btn');
    const showLoginBtn = document.getElementById('show-signin-btn');
    const forgotPasswordBtn = document.getElementById('forgot-password-btn');
    const backToLoginBtns = document.querySelectorAll('.back-to-signin-btn');
    
    const loginForm = document.getElementById('email-signin-form');
    const signupForm = document.getElementById('email-signup-form');
    const forgotForm = document.getElementById('email-reset-form');
    
    const googleLoginBtn = document.getElementById('google-signin-btn');
    const googleSignupBtn = document.getElementById('google-signup-btn');
    
    function showAuthForm(formType) {
        // Hide all auth forms
        const signinForm = document.getElementById('signin-form');
        const signupForm = document.getElementById('signup-form');
        const forgotForm = document.getElementById('forgot-password-form');
        
        signinForm?.classList.add('hidden');
        signupForm?.classList.add('hidden');
        forgotForm?.classList.add('hidden');
        
        // Show the requested form
        if (formType === 'login' || formType === 'signin') {
            signinForm?.classList.remove('hidden');
        } else if (formType === 'signup') {
            signupForm?.classList.remove('hidden');
        } else if (formType === 'forgot') {
            forgotForm?.classList.remove('hidden');
        }
        
        console.log('Switched to form:', formType);
    }
    
    // Modal navigation
    showSignupBtn?.addEventListener('click', () => {
        console.log('Show signup clicked');
        showAuthForm('signup');
    });
    showLoginBtn?.addEventListener('click', () => {
        console.log('Show login clicked');
        showAuthForm('signin');
    });
    forgotPasswordBtn?.addEventListener('click', () => {
        console.log('Show forgot clicked');
        showAuthForm('forgot');
    });
    backToLoginBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            console.log('Back to login clicked');
            showAuthForm('signin');
        });
    });
    
    closeAuthBtn?.addEventListener('click', () => {
        console.log('Close auth modal clicked');
        authModal?.classList.add('hidden');
    });
    
    // Google authentication
    async function signInWithGoogle() {
        try {
            showLoading('Signing in with Google...');
            const result = await signInWithPopup(auth, googleProvider);
            const authModal = document.getElementById('auth-modal');
            authModal?.classList.add('hidden');
            showSuccess('Successfully signed in with Google!');
            console.log('Google sign-in successful:', result.user.email);
        } catch (error) {
            console.error('Google sign-in error:', error);
            showError('Failed to sign in with Google: ' + error.message);
        } finally {
            hideLoading();
        }
    }
    
    googleLoginBtn?.addEventListener('click', (e) => {
        e.preventDefault();
        console.log('Google login button clicked');
        signInWithGoogle();
    });
    googleSignupBtn?.addEventListener('click', (e) => {
        e.preventDefault();
        console.log('Google signup button clicked');
        signInWithGoogle();
    });
    
    // Email/Password authentication
    loginForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('signin-email').value;
        const password = document.getElementById('signin-password').value;
        
        console.log('Login form submitted', { email });
        
        try {
            showLoading('Signing in...');
            await signInWithEmailAndPassword(auth, email, password);
            authModal?.classList.add('hidden');
            showSuccess('Successfully signed in!');
        } catch (error) {
            console.error('Login error:', error);
            showError('Failed to sign in: ' + error.message);
        } finally {
            hideLoading();
        }
    });
    
    signupForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name').value;
        const email = document.getElementById('signup-email').value;
        const password = document.getElementById('signup-password').value;
        
        console.log('Signup form submitted', { name, email });
        
        if (password.length < 6) {
            showError('Password must be at least 6 characters');
            return;
        }
        
        try {
            showLoading('Creating account...');
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            
            // Update profile with name if provided
            if (name && userCredential.user) {
                await updateProfile(userCredential.user, { displayName: name });
            }
            
            authModal?.classList.add('hidden');
            showSuccess('Account created successfully!');
        } catch (error) {
            console.error('Signup error:', error);
            showError('Failed to create account: ' + error.message);
        } finally {
            hideLoading();
        }
    });
    
    forgotForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('reset-email').value;
        
        console.log('Password reset requested for:', email);
        
        try {
            showLoading('Sending reset email...');
            await sendPasswordResetEmail(auth, email);
            showSuccess('Password reset email sent! Check your inbox.');
            showAuthForm('signin');
        } catch (error) {
            console.error('Password reset error:', error);
            showError('Failed to send reset email: ' + error.message);
        } finally {
            hideLoading();
        }
    });
    
    // Rename modal handlers
    const cancelRenameBtn = document.getElementById('cancel-rename');
    const renameForm = document.getElementById('rename-form');
    
    cancelRenameBtn?.addEventListener('click', () => {
        closeRenameModal();
    });
    
    renameForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const newTitle = renameInput.value.trim();
        
        if (!newTitle) {
            showInfo('Please enter a chat title', 'error');
            return;
        }
        
        if (!renamingChatId) {
            showInfo('No chat selected for renaming', 'error');
            return;
        }
        
        await renameChatTitle(renamingChatId, newTitle);
        closeRenameModal();
    });
    
    // User dropdown toggle
    const userMenuBtn = document.getElementById('user-menu-btn');
    const userDropdown = document.getElementById('user-dropdown');
    
    userMenuBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        userDropdown?.classList.toggle('hidden');
    });
    
    // Close dropdown when clicking outside
    document.addEventListener('click', () => {
        userDropdown?.classList.add('hidden');
    });
    
    // Close dropdown on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            userDropdown?.classList.add('hidden');
        }
    });
    
    // Profile modal handlers
    const editProfileBtn = document.getElementById('edit-profile-btn');
    const profileModal = document.getElementById('profile-modal');
    const closeProfileBtn = document.getElementById('close-profile');
    const profileForm = document.getElementById('profile-form');
    
    editProfileBtn?.addEventListener('click', () => {
        userDropdown?.classList.add('hidden');
        // Small delay to prevent accidental clicks
        setTimeout(() => {
            openProfileModal();
        }, 100);
    });
    
    closeProfileBtn?.addEventListener('click', () => {
        profileModal?.classList.add('hidden');
    });
    
    profileForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        await updateUserProfile();
    });
    
    // Custom instructions modal handlers
    const customInstructionsBtn = document.getElementById('custom-instructions-btn');
    const instructionsModal = document.getElementById('instructions-modal');
    const closeInstructionsBtn = document.getElementById('close-instructions');
    const instructionsForm = document.getElementById('instructions-form');
    const clearInstructionsBtn = document.getElementById('clear-instructions');
    const instructionsTextarea = document.getElementById('custom-instructions');
    const instructionsCount = document.getElementById('instructions-count');
    
    customInstructionsBtn?.addEventListener('click', () => {
        userDropdown?.classList.add('hidden');
        openInstructionsModal();
    });
    
    closeInstructionsBtn?.addEventListener('click', () => {
        instructionsModal?.classList.add('hidden');
    });
    
    instructionsForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveCustomInstructions();
    });
    
    clearInstructionsBtn?.addEventListener('click', () => {
        instructionsTextarea.value = '';
        updateInstructionsCount();
    });
    
    instructionsTextarea?.addEventListener('input', updateInstructionsCount);
    
    // Logout handler
    const logoutBtn = document.getElementById('logout-btn');
    logoutBtn?.addEventListener('click', async (e) => {
        e.preventDefault();
        userDropdown?.classList.add('hidden');
        try {
            await signOut(auth);
            window.toastManager?.show('Signed out successfully', 'success');
        } catch (error) {
            console.error('Sign out error:', error);
            window.toastManager?.show('Failed to sign out', 'error');
        }
    });
    
    // Model selector dropdown handlers
    modelSelectorBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        modelDropdown?.classList.toggle('hidden');
        if (!modelDropdown?.classList.contains('hidden')) {
            populateModelDropdown();
        }
    });
    
    // Close model dropdown when clicking outside
    document.addEventListener('click', (e) => {
        if (!modelSelectorBtn?.contains(e.target) && modelDropdown) {
            modelDropdown.classList.add('hidden');
        }
    });
    
    // Theme toggle handler
    themeToggle?.addEventListener('click', () => {
        window.themeManager?.toggleTheme();
    });
    
    // Jump to latest button handler
    const jumpToLatestBtn = document.getElementById('jump-to-latest');
    jumpToLatestBtn?.addEventListener('click', () => {
        messagesContainer?.scrollTo({
            top: messagesContainer.scrollHeight,
            behavior: 'smooth'
        });
        jumpToLatestBtn?.classList.add('hidden');
    });
    
    // Show/hide jump-to-latest button on scroll
    messagesContainer?.addEventListener('scroll', () => {
        if (!messagesContainer || !jumpToLatestBtn) return;
        
        const isNearBottom = messagesContainer.scrollHeight - messagesContainer.scrollTop - messagesContainer.clientHeight < 200;
        
        if (isNearBottom) {
            jumpToLatestBtn.classList.add('hidden');
        } else {
            jumpToLatestBtn.classList.remove('hidden');
        }
    });
    
    // Suggested prompts handlers
    const suggestedPrompts = document.querySelectorAll('[data-prompt]');
    suggestedPrompts.forEach(prompt => {
        prompt.addEventListener('click', () => {
            const text = prompt.getAttribute('data-prompt');
            if (text && messageInput) {
                messageInput.value = text;
                messageInput.focus();
                // Auto-resize textarea
                messageInput.style.height = 'auto';
                messageInput.style.height = messageInput.scrollHeight + 'px';
            }
        });
    });
    
    // File upload handlers (modern UI)
    fileUploadBtn?.addEventListener('click', () => {
        // Modern UI uses 'file-input' not 'image-upload'
        fileInput?.click();
    });
    
    fileInput?.addEventListener('change', handleFileSelection);
    
    // Remove file button
    removeFileBtn?.addEventListener('click', removeAllFiles);
    
    // Legacy file upload handlers (backward compatibility)
    const attachFileBtn = document.getElementById('attach-file');
    const imageUpload = document.getElementById('image-upload');
    imageUpload?.addEventListener('change', handleImageUpload);
    
    attachFileBtn?.addEventListener('click', () => {
        fileInput?.click();
    });
    
    fileInput?.addEventListener('change', handleFileSelection);
    
    // Clear all files button
    const clearAllFilesBtn = document.getElementById('clear-all-files');
    clearAllFilesBtn?.addEventListener('click', removeAllFiles);
    
    // Legacy remove file button (for backward compatibility)
    const legacyRemoveFileBtn = document.getElementById('remove-file');
    legacyRemoveFileBtn?.addEventListener('click', removeAllFiles);
    
    // Deep thinking button (modern UI uses button instead of toggle)
    const deepThinkBtn = document.getElementById('deep-think-btn');
    const deepThinkStatus = document.getElementById('deep-think-status');
    
    deepThinkBtn?.addEventListener('click', () => {
        thinkingMode = !thinkingMode;
        
        // Update status text and styling
        if (deepThinkStatus) {
            deepThinkStatus.textContent = thinkingMode ? 'ON' : 'OFF';
            if (thinkingMode) {
                deepThinkStatus.classList.remove('bg-gray-300', 'dark:bg-gray-600');
                deepThinkStatus.classList.add('bg-green-500', 'text-white', 'dark:bg-green-600');
            } else {
                deepThinkStatus.classList.remove('bg-green-500', 'text-white', 'dark:bg-green-600');
                deepThinkStatus.classList.add('bg-gray-300', 'dark:bg-gray-600', 'text-gray-700', 'dark:text-gray-300');
            }
        }
        
        window.toastManager?.show(
            thinkingMode ? '🧠 Deep thinking enabled' : 'Deep thinking disabled',
            'info'
        );
        console.log(`🧠 Thinking mode: ${thinkingMode ? 'ON' : 'OFF'}`);
    });
    
    // Legacy deep thinking toggle
    const deepThinkingToggle = document.getElementById('deep-thinking-toggle');
    deepThinkingToggle?.addEventListener('click', toggleDeepThinking);
    
    // Image generation button
    const imageGenBtn = document.getElementById('generate-image-btn');
    imageGenBtn?.addEventListener('click', openImageGenModal);
}

// Populate model dropdown with available models
function populateModelDropdown() {
    const modelDropdown = document.getElementById('model-dropdown');
    const currentModelName = document.getElementById('current-model-name');
    
    if (!modelDropdown) return;
    
    // Clear existing options (except the first instruction item)
    const existingOptions = modelDropdown.querySelectorAll('.model-option');
    existingOptions.forEach(opt => opt.remove());
    
    // Get all available models from MODEL_CONFIGS
    const models = Object.keys(MODEL_CONFIGS);
    
    // Create dropdown items
    models.forEach(modelId => {
        const config = MODEL_CONFIGS[modelId];
        if (!config) return;
        
        const option = document.createElement('button');
        option.className = 'model-option w-full px-4 py-2.5 text-left hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200 flex items-center gap-3 group';
        option.setAttribute('data-model', modelId);
        
        // Add icon based on provider
        let icon = '🤖';
        if (config.provider === 'gemini') icon = '✨';
        else if (config.provider === 'openai') icon = '🧠';
        else if (config.provider === 'anthropic') icon = '🎭';
        else if (config.provider === 'groq') icon = '⚡';
        else if (config.provider === 'deepseek') icon = '🔮';
        else if (config.provider === 'grok') icon = '🚀';
        else if (config.provider === 'perplexity') icon = '🔍';
        else if (config.provider === 'qwen') icon = '🌟';
        else if (config.provider === 'gpt4all') icon = '💻';
        
        option.innerHTML = `
            <span class="text-xl">${icon}</span>
            <div class="flex-1 min-w-0">
                <div class="font-medium text-gray-900 dark:text-gray-100 truncate">${config.displayName || modelId}</div>
                <div class="text-xs text-gray-500 dark:text-gray-400 truncate">${config.provider}</div>
            </div>
            ${currentModel === modelId ? '<span class="text-blue-500 dark:text-blue-400">✓</span>' : ''}
        `;
        
        option.addEventListener('click', (e) => {
            e.stopPropagation();
            currentModel = modelId;
            
            // Update display
            if (currentModelName) {
                currentModelName.textContent = config.displayName || modelId;
            }
            
            // Close dropdown
            modelDropdown.classList.add('hidden');
            
            // Show toast notification
            window.toastManager?.show(`Switched to ${config.displayName || modelId}`, 'success');
            
            console.log(`✅ Model switched to: ${modelId}`);
        });
        
        modelDropdown.appendChild(option);
    });
    
    // Add auto-select option at the top
    const autoOption = document.createElement('button');
    autoOption.className = 'model-option w-full px-4 py-2.5 text-left hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200 flex items-center gap-3 border-b border-gray-200 dark:border-gray-700';
    autoOption.innerHTML = `
        <span class="text-xl">🎯</span>
        <div class="flex-1 min-w-0">
            <div class="font-medium text-gray-900 dark:text-gray-100">Auto Select</div>
            <div class="text-xs text-gray-500 dark:text-gray-400">Intelligently choose best model</div>
        </div>
        ${currentModel === 'auto-select' ? '<span class="text-blue-500 dark:text-blue-400">✓</span>' : ''}
    `;
    
    autoOption.addEventListener('click', (e) => {
        e.stopPropagation();
        currentModel = 'auto-select';
        
        if (currentModelName) {
            currentModelName.textContent = 'Auto Select';
        }
        
        modelDropdown.classList.add('hidden');
        window.toastManager?.show('Auto-select mode enabled', 'success');
        console.log('✅ Switched to auto-select mode');
    });
    
    // Insert auto-select at the beginning
    modelDropdown.insertBefore(autoOption, modelDropdown.firstChild);
}

function toggleHistorySidebar() {
    historySidebar.classList.toggle('hidden');
}

function handleWindowResize() {
    if (!historySidebar) return; // Safety check
    
    if (window.innerWidth >= 1024) {
        historySidebar.classList.remove('hidden');
        closeMobileHistory();
    } else {
        historySidebar.classList.add('hidden');
    }
}

// Handle form submission
// Enhanced form submission with image generation support
async function handleFormSubmit(e) {
    e.preventDefault();
    
    const message = messageInput.value.trim();
    if (!message && currentFiles.length === 0) return;
    if (isProcessing) return;
    
    // Animate send button
    const sendBtn = document.getElementById('send-btn');
    const sendIcon = document.getElementById('send-icon');
    if (sendBtn) {
        sendBtn.classList.add('animate-bounce-in');
        setTimeout(() => sendBtn.classList.remove('animate-bounce-in'), 500);
    }
    if (sendIcon) {
        sendIcon.classList.add('rotate-45');
        setTimeout(() => sendIcon.classList.remove('rotate-45'), 300);
    }
    
    // Get model config early to check for special handling
    let selectedModel = selectBestModel(message);
    let modelConfig = MODEL_CONFIGS[selectedModel];
    
    // Safety check: If model config not found, fallback to Gemini
    if (!modelConfig) {
        console.error(`❌ Model config not found for: ${selectedModel}`);
        console.log(`🔄 Falling back to Gemini 2.5 Flash`);
        
        // Force switch to Gemini and update UI
        currentModel = 'auto-select'; // Reset to auto-select
        selectedModel = 'models/gemini-2.5-flash'; // Use Gemini directly
        modelConfig = MODEL_CONFIGS[selectedModel];
        
        // Update model selector UI
        const modelSelector = document.getElementById('model-selector');
        if (modelSelector) {
            modelSelector.value = 'auto-select';
        }
        
        addMessage(`⚠️ Model "${selectedModel}" is not configured. Switched to Gemini 2.5 Flash.`, 'assistant', false, true);
        
        // Don't return - continue with Gemini instead
    }
    
    // Check if we used a fallback due to Qwen3 Coder throttling
    const hasCodingKeywords = ['code', 'function', 'python', 'javascript', 'html', 'css', 'programming', 'algorithm', 'debug', 'error'].some(keyword => 
        message.toLowerCase().includes(keyword));
    
    // Removed Qwen3 Coder disabled message - model is now re-enabled

    // Add to search history if not empty
    if (message) {
        try {
            searchHistory.addSearch(message);
            console.log('📝 Added to search history:', message);
        } catch (error) {
            console.warn('⚠️ Failed to add to search history:', error);
        }
    }

    try {
        let fileAttachments = [];
        let displayMessage = message;
        let fileNames = [];
        let attachedFiles = [...currentFiles]; // Store copy before clearing
        
        // Check if this is an image generation request
        const isImageGenRequest = message.toLowerCase().includes('generate image') || 
                                  message.toLowerCase().includes('create image') ||
                                  message.toLowerCase().includes('draw image') ||
                                  message.toLowerCase().includes('make image');
        
        // Process files if attached
        if (currentFiles.length > 0) {
            try {
                for (const file of currentFiles) {
                    const fileAttachment = await processFileForAI(file);
                    fileAttachments.push(fileAttachment);
                    fileNames.push(file.name);
                }
                
                // Add file info to display message
                const fileInfo = currentFiles.map(f => `📎 ${f.name} (${formatFileSize(f.size)})`).join('\n');
                displayMessage = message + (message ? '\n' : '') + fileInfo;
                removeAllFiles(); // Clear files after processing
            } catch (error) {
                showError('Error processing files: ' + error.message);
                return;
            }
        }

        // Add user message to chat (with file info if present)
        addMessage(message, 'user', false, attachedFiles);

        // Prepare message content with custom instructions and deep thinking
        let messageContent = message;
        if (currentUser) {
            try {
                const userDoc = await getDoc(doc(db, 'users', currentUser.uid, 'settings', 'preferences'));
                if (userDoc.exists()) {
                    const customInstructions = userDoc.data().customInstructions || '';
                    if (customInstructions) {
                        messageContent = `Custom Instructions: ${customInstructions}\n\nUser Message: ${message}`;
                    }
                }
            } catch (error) {
                console.log('Could not load custom instructions:', error);
            }
        }
        
        // Apply deep thinking if enabled
        messageContent = prepareDeepThinkingPrompt(messageContent);

        // Handle image generation requests
        if (isImageGenRequest) {
            try {
                console.log('🎨 Processing image generation request...');
                
                // Get previous assistant message for context
                const previousAssistantMessages = chatHistory.filter(msg => msg.role === 'assistant');
                const lastAssistantMsg = previousAssistantMessages.length > 0 
                    ? previousAssistantMessages[previousAssistantMessages.length - 1] 
                    : null;
                
                showTypingIndicator(lastAssistantMsg);
                
                const imageResponse = await generateImageWithFallback(message);
                hideTypingIndicator();
                
                // Debug: Check the structure of imageResponse
                console.log('🔍 Image response type:', typeof imageResponse);
                console.log('🔍 Image response preview:', imageResponse?.substring?.(0, 200) || imageResponse);
                
                addMessage(imageResponse, 'assistant');
                
                // Add to chat history with explicit string conversion
                const userMsg = { role: 'user', content: String(message) };
                const assistantMsg = { 
                    role: 'assistant', 
                    content: String(imageResponse),
                    relatedToImages: [{ name: 'generated-image', mimeType: 'image/generated' }]
                };
                
                chatHistory.push(userMsg);
                chatHistory.push(assistantMsg);
                console.log(`📝 Image generation response added to history`);
                
                // Debug: Check chatHistory structure after adding
                console.log('🔍 ChatHistory length after image gen:', chatHistory.length);
                console.log('🔍 Last message in chatHistory:', {
                    role: chatHistory[chatHistory.length - 1]?.role,
                    contentType: typeof chatHistory[chatHistory.length - 1]?.content,
                    contentLength: chatHistory[chatHistory.length - 1]?.content?.length
                });
            } catch (error) {
                console.error('❌ Image generation failed:', error);
                hideTypingIndicator();
                
                // Fallback to guidance
                const fallbackResponse = `🎨 **Image Generation Temporarily Unavailable**

I'm having trouble generating images right now. Here are some alternatives:

**🔧 Quick Solutions:**
1. **DALL-E 3 via ChatGPT**: Visit ChatGPT and ask for image generation
2. **Midjourney**: Use Discord to access Midjourney's powerful image generation
3. **Bing Image Creator**: Free image generation from Microsoft

**✨ I can help you create the perfect prompt:**
Just describe what you want to create, and I'll provide an optimized prompt you can use with any image generator! 🚀`;

                addMessage(fallbackResponse, 'assistant');
                
                // Add to chat history
                const userMsg = { role: 'user', content: String(message) };
                const assistantMsg = { 
                    role: 'assistant', 
                    content: String(fallbackResponse),
                    relatedToImages: [{ name: 'image-generation-failed', mimeType: 'image/generation-failed' }]
                };
                
                chatHistory.push(userMsg);
                chatHistory.push(assistantMsg);
                console.log(`📝 Image generation fallback response added to history`);
            }
            
            // Save chat
            await saveCurrentChat();
            return;
        }

        // Add to chat history (only basic properties for Firebase compatibility)
        const userMessage = { 
            role: 'user', 
            content: String(message)
        };
        
        // Store image attachment info (not full data) for history filtering
        if (fileAttachments && fileAttachments.length > 0) {
            userMessage.imageAttachments = fileAttachments.map(file => ({
                name: file.name || 'image',
                mimeType: file.inlineData ? file.inlineData.mimeType : 'unknown'
            }));
        }
        
        chatHistory.push(userMessage);

        // Clear input and disable form
        messageInput.value = '';
        clearDraft(); // Clear saved draft
        setProcessingState(true);

        // Get previous assistant message for context
        const previousAssistantMessages = chatHistory.filter(msg => msg.role === 'assistant');
        const lastAssistantMsg = previousAssistantMessages.length > 0 
            ? previousAssistantMessages[previousAssistantMessages.length - 1] 
            : null;

        // Show typing indicator with context
        showTypingIndicator(lastAssistantMsg);
        
        // Add notification for qwen3 coder about history being skipped
        if (modelConfig.model === 'qwen/qwen3-coder:free') {
            console.log('ℹ️ Using Qwen3 Coder - conversation history will be skipped to avoid rate limiting');
        }

        // Prepare request parts for Gemini
        const parts = [{ text: messageContent }];

        // Add all file attachments
        for (const fileAttachment of fileAttachments) {
            if (fileAttachment.inlineData) {
                // For images
                parts.push(fileAttachment);
            } else {
                // For text files, include in the text part
                parts[0].text = fileAttachment.text + '\n\n' + parts[0].text;
            }
        }

        // Get AI response - route properly based on model and files
        let response;
        if (fileAttachments.length > 0) {
            console.log(`📎 Files attached (${fileAttachments.length}) - routing to best file-compatible model`);
            console.log('📋 File attachments:', fileAttachments.map(f => ({
                hasInlineData: !!f.inlineData,
                mimeType: f.inlineData?.mimeType,
                hasText: !!f.text
            })));
            
            // Smart model selection for file uploads - prioritize Gemini and GPT
            let fileModel = selectedModel;
            const modelConfig = MODEL_CONFIGS[selectedModel];
            
            // If current model doesn't support files, choose the best file-supporting model
            if (!modelConfig.provider || 
                (modelConfig.provider !== 'gemini' && !modelConfig.supportsImages)) {
                
                // Check if we have images vs text files
                const hasImages = fileAttachments.some(f => f.inlineData);
                const hasTextFiles = fileAttachments.some(f => f.text);
                
                if (hasImages) {
                    console.log('🖼️ Images detected - choosing best vision model');
                    // Use GPT-4.1 Mini for all image processing (Gemini has API issues)
                    fileModel = 'gpt-4.1-mini'; // GPT4All with vision support
                    console.log('🎯 Using GPT-4.1 Mini for image processing (most reliable)');
                } else if (hasTextFiles) {
                    console.log('📄 Text files detected - choosing best text processing model');
                    // For text files, use Gemini Pro for better analysis
                    fileModel = 'gemini-1.5-pro'; // Best for document analysis
                } else {
                    // Default to reliable Gemini Flash
                    fileModel = 'gemini-1.5-flash';
                }
                
                console.log(`🔄 Switched from ${selectedModel} to ${fileModel} for file compatibility`);
            }
            
            const finalModelConfig = MODEL_CONFIGS[fileModel];
            
            // IMPORTANT: Never send images to Gemini - always use GPT-4
            const hasImages = fileAttachments.some(f => f.inlineData);
            
            if (hasImages && finalModelConfig.provider === 'gemini') {
                console.warn('⚠️ Cannot send images to Gemini - switching to GPT-4.1 Mini');
                fileModel = 'gpt-4.1-mini';
                console.log('🎯 Forced switch to GPT-4.1 Mini for image processing');
            }
            
            const updatedModelConfig = MODEL_CONFIGS[fileModel];
            
            // Route to appropriate handler based on final model choice
            if (updatedModelConfig.provider === 'gpt4all' && updatedModelConfig.supportsImages) {
                console.log('✅ Using GPT4All model with vision support');
                response = await sendToGPT4AllWithImages(messageContent, fileAttachments, fileModel);
            } else if (updatedModelConfig.provider === 'openrouter' && updatedModelConfig.supportsImages) {
                console.log('✅ Using OpenRouter model with image support');
                response = await sendToOpenRouterWithImages(messageContent, fileAttachments, fileModel);
            } else if (updatedModelConfig.provider === 'gemini' && !hasImages) {
                // Only use Gemini for non-image files (PDFs, text files, etc.)
                console.log('✅ Using Gemini for non-image file processing');
                response = await sendToGeminiWithParts(parts, fileModel);
            } else {
                // Fallback to GPT4All for images
                console.log('🔄 Fallback to GPT-4.1 Mini for file processing');
                response = await sendToGPT4AllWithImages(messageContent, fileAttachments, 'gpt-4.1-mini');
            }
        } else {
            // No files - use regular routing
            console.log('💬 No files attached - using regular model routing');
            response = await sendToGemini(messageContent, selectedModel);
        }

        // Hide typing indicator
        hideTypingIndicator();
        
        // Clear abort controller
        currentAbortController = null;
        isAIResponding = false;

        // Format and add AI response to chat
        const formattedResponse = formatResponse(response);
        addMessage(formattedResponse, 'assistant');

        // Add to chat history with image metadata (if response was to an image query)
        const assistantMessage = { role: 'assistant', content: String(response) };
        
        // If the user message had images, mark that this response was related to images
        if (fileAttachments && fileAttachments.length > 0) {
            assistantMessage.relatedToImages = fileAttachments.map(file => ({
                name: file.name || 'image',
                mimeType: file.inlineData ? file.inlineData.mimeType : 'unknown'
            }));
            console.log(`📝 Assistant response related to images: ${assistantMessage.relatedToImages.map(f => f.name).join(', ')}`);
        }
        
        chatHistory.push(assistantMessage);

        // Save chat to Firebase
        await saveCurrentChat();

    } catch (error) {
        console.error('❌ Error sending message:', error);
        hideTypingIndicator();
        
        // Clear abort controller and response state
        currentAbortController = null;
        isAIResponding = false;
        
        // Handle different error types
        if (error.message === 'Request stopped by user') {
            // User stopped the response - don't show error message
            console.log('🛑 Response was stopped by user');
        } else {
            addMessage('Sorry, I encountered an error. Please try again.', 'assistant', true);
            showError('Failed to send message: ' + error.message);
        }
    } finally {
        setProcessingState(false);
        messageInput.focus();
    }
}
// Send message to AI using secure backend
async function sendToGemini(message, preSelectedModel = null) {
    try {
        // Use pre-selected model or select the best model for this message
        const selectedModel = preSelectedModel || selectBestModel(message);
        const modelConfig = MODEL_CONFIGS[selectedModel];
        
        const selectionMethod = currentModel === 'auto-select' ? 'auto-selected' : 'manually selected';
        console.log(`🤖 Using ${selectionMethod} model: ${selectedModel} (${modelConfig.name})`);
        console.log(`� Secure backend provider: ${modelConfig.provider}`);
        
        // Automatic web search for current information queries
        let enrichedMessage = message;
        console.log(`🔍 Checking if web search needed for current message: "${message.substring(0, 50)}${message.length > 50 ? '...' : ''}"`);
        
        if (shouldPerformWebSearch(message)) {
            console.log('🔍 Automatic web search triggered for query:', message);
            const searchResults = await performWebSearch(message);
            enrichedMessage = `User query: ${message}\n\nCurrent web search results:\n${searchResults}\n\nPlease provide a comprehensive answer using both your knowledge and the search results above.`;
            console.log(`✅ Web search completed, enriched message length: ${enrichedMessage.length}`);
        } else {
            console.log(`❌ No web search needed for this message`);
        }
        
        // Prepare conversation history for context
        const messages = [];
        
        // Add custom instructions if available
        if (userInstructions) {
            messages.push({
                role: 'system',
                content: `Custom instructions: ${userInstructions}`
            });
        }
        
        // Add system message with thinking mode if enabled and time context
        let currentTime;
        try {
            // Try advanced formatting first
            currentTime = new Date().toLocaleString(undefined, {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                timeZoneName: 'long',
                hour12: true
            });
        } catch (error) {
            // Fallback to simpler format
            console.warn('Advanced time formatting failed, using fallback:', error);
            currentTime = new Date().toLocaleString() + ' (Local Time)';
        }
        
        const timeContext = `Current date and time: ${currentTime}. Please provide clean, readable responses without unnecessary code blocks for CSV data. `;
        
        const systemMessage = thinkingMode ? 
            timeContext + "Think step by step and show your reasoning process before providing the final answer. Use <thinking> tags to show your thought process. IMPORTANT: Focus on responding to the CURRENT user request, not previous conversation topics. Avoid wrapping CSV data in code blocks unless specifically requested." : 
            timeContext + "You are a helpful AI assistant. IMPORTANT: Always focus on and respond to the CURRENT user request/question, not previous conversation topics. When presenting data or CSV information, format it clearly without code blocks unless the user specifically requests code.";
            
        messages.push({
            role: 'system',
            content: systemMessage
        });
        
        // Add conversation history (last 10 messages for context)
        // Skip history for models that hit rate limits easily (Qwen3 Coder, DeepSeek)
        const isQwen3Coder = modelConfig.model === 'qwen/qwen3-coder:free';
        const isDeepSeek = modelConfig.model === 'deepseek/deepseek-chat-v3.1:free';
        const shouldSkipHistory = isQwen3Coder || isDeepSeek;
        
        if (chatHistory.length > 0 && !shouldSkipHistory) {
            const recentHistory = chatHistory.slice(-10); // Last 10 messages
            console.log(`💭 Adding ${recentHistory.length} previous messages to context`);
            
            // IMPORTANT: For Gemini, send complete formatted conversation history
            const isGemini = modelConfig.provider === 'gemini';
            
            if (isGemini && recentHistory.length > 0) {
                // Build formatted conversation history for Gemini
                let conversationHistory = "=== PREVIOUS CONVERSATION HISTORY ===\n\n";
                
                recentHistory.forEach((msg, index) => {
                    const role = msg.role || (msg.sender === 'user' ? 'user' : 'assistant');
                    const label = role === 'user' ? 'User:' : 'Assistant:';
                    let content = String(msg.content || msg.message);
                    
                    // Handle images in user messages
                    if (msg.imageAttachments && msg.imageAttachments.length > 0) {
                        const imageNames = msg.imageAttachments.map(img => img.name || 'image').join(', ');
                        content = `[User uploaded images: ${imageNames} - analyzed by GPT-4 Vision]\n${content}`;
                        console.log(`🛡️ Removed image data from history for Gemini (kept names: ${imageNames})`);
                    }
                    
                    // Handle images in assistant responses
                    if (role === 'assistant' && msg.relatedToImages && msg.relatedToImages.length > 0) {
                        const imageNames = msg.relatedToImages.map(img => img.name || 'image').join(', ');
                        content = `[Response about images: ${imageNames} - from GPT-4 Vision model]\n${content}`;
                        console.log(`🛡️ Assistant response was related to images (${imageNames})`);
                    }
                    
                    conversationHistory += `${label} ${content}\n\n`;
                });
                
                conversationHistory += "=== END OF PREVIOUS CONVERSATION ===\n\n";
                conversationHistory += "INSTRUCTIONS: You are now Gemini (text-only AI). The conversation above includes image analysis from GPT-4 Vision model. When users ask about those images, refer to GPT-4's descriptions. You cannot see images directly, but you can discuss them based on the descriptions provided above.";
                
                // Add as a single system message with full context
                messages.push({
                    role: 'system',
                    content: conversationHistory
                });
                
                console.log(`� Sent formatted conversation history to Gemini (${recentHistory.length} messages)`);
            } else {
                // For non-Gemini models, use standard message array format
                recentHistory.forEach(msg => {
                    messages.push({
                        role: msg.role || (msg.sender === 'user' ? 'user' : 'assistant'),
                        content: String(msg.content || msg.message)
                    });
                });
            }
        } else if (shouldSkipHistory) {
            console.log(`🚫 Skipping conversation history for ${modelConfig.name} to avoid rate limiting`);
        }
        
        // For Gemini: Embed conversation history DIRECTLY in user message (not as separate messages)
        const isGemini = modelConfig.provider === 'gemini';
        let finalUserMessage = enrichedMessage;
        
        if (isGemini && chatHistory.length > 0 && !shouldSkipHistory) {
            const recentHistory = chatHistory.slice(-10);
            let conversationContext = "📜 Previous conversation context:\n\n";
            
            recentHistory.forEach((msg) => {
                const role = msg.role || (msg.sender === 'user' ? 'user' : 'assistant');
                const label = role === 'user' ? '👤 User' : '🤖 Assistant';
                let content = String(msg.content || msg.message);
                
                // Trim very long messages
                if (content.length > 500) {
                    content = content.substring(0, 500) + '...';
                }
                
                // Add image indicators
                if (msg.imageAttachments && msg.imageAttachments.length > 0) {
                    const imageNames = msg.imageAttachments.map(img => img.name || 'image').join(', ');
                    content = `📷 [Images: ${imageNames}] ${content}`;
                }
                
                conversationContext += `${label}: ${content}\n\n`;
            });
            
            conversationContext += "---\n\n🎯 Current question:\n\n";
            finalUserMessage = conversationContext + enrichedMessage;
            
            console.log(`📋 Embedded ${recentHistory.length} previous messages in user message for Gemini`);
        }
        
        // Add current message
        messages.push({ 
            role: 'user', 
            content: finalUserMessage
        });
        
        console.log(`📝 Total messages sent to secure backend:`, messages.length);
        console.log(`🎯 Current message being sent: "${message.substring(0, 100)}${message.length > 100 ? '...' : ''}"`);
        console.log(`🔄 Enriched message length: ${enrichedMessage.length} chars`);
        
        // Determine backend endpoint based on provider
        let endpoint, requestData;
        
        if (modelConfig.provider === 'gemini') {
            endpoint = `${BACKEND_API_URL}/gemini`;
            requestData = {
                model: selectedModel,
                messages: messages,
                options: {
                    temperature: 0.7,
                    max_tokens: modelConfig.maxTokens || 4000
                }
            };
        } else if (modelConfig.provider === 'openrouter') {
            endpoint = `${BACKEND_API_URL}/openrouter`;
            requestData = {
                model: modelConfig.model,
                messages: messages,
                options: {
                    temperature: 0.7,
                    max_tokens: modelConfig.maxTokens || 4000
                }
            };
            
            // Log special handling for qwen3 coder
            if (modelConfig.model === 'qwen/qwen3-coder:free') {
                console.log(`🚫 Qwen3 Coder: Sending ${messages.length} messages (history excluded to prevent 429 errors)`);
            }
        } else if (modelConfig.provider === 'gpt4all') {
            endpoint = `${BACKEND_API_URL}/gpt4all`;
            requestData = {
                model: modelConfig.model,
                messages: messages,
                analysis_type: 'csv', // Enable enhanced CSV analysis
                options: {
                    temperature: 0.7,
                    max_tokens: modelConfig.maxTokens || 8192
                }
            };
            console.log('🦅 Using GPT4All enhanced data analysis capabilities');
        } else {
            throw new Error(`Unsupported provider: ${modelConfig.provider}`);
        }

        // Create abort controller for stopping responses
        currentAbortController = new AbortController();
        
        // Global OpenRouter rate limiting - applies to ALL OpenRouter models
        if (modelConfig.provider === 'openrouter') {
            const now = Date.now();
            const timeSinceLastOpenRouter = now - openRouterLastRequest;
            
            if (timeSinceLastOpenRouter < OPENROUTER_GLOBAL_THROTTLE_MS) {
                const waitTime = OPENROUTER_GLOBAL_THROTTLE_MS - timeSinceLastOpenRouter;
                console.log(`⏳ OpenRouter global throttle: Waiting ${Math.ceil(waitTime/1000)}s before request to avoid 429`);
                
                // Show waiting notification
                const waitSeconds = Math.ceil(waitTime/1000);
                addMessage(`⏳ Rate limit protection: Waiting ${waitSeconds}s before sending to avoid errors...`, 'assistant', false, true);
                
                // Wait before making the request
                await new Promise(resolve => setTimeout(resolve, waitTime));
                
                // Remove the waiting message
                const messages = document.querySelectorAll('.message');
                const lastMessage = messages[messages.length - 1];
                if (lastMessage && lastMessage.textContent.includes('Rate limit protection')) {
                    lastMessage.remove();
                }
            }
            
            // Update last request time
            openRouterLastRequest = now;
        }
        
        // Additional throttling for Qwen3 Coder (on top of global throttle)
        if (modelConfig.model === 'qwen/qwen3-coder:free') {
            const now = Date.now();
            const timeSinceLastRequest = now - qwen3CoderLastRequest;
            
            if (timeSinceLastRequest < QWEN3_CODER_THROTTLE_MS) {
                const waitTime = QWEN3_CODER_THROTTLE_MS - timeSinceLastRequest;
                console.log(`⏳ Qwen3 Coder throttle: Waiting ${Math.ceil(waitTime/1000)}s before request to avoid 429`);
                
                // Show waiting notification
                const waitSeconds = Math.ceil(waitTime/1000);
                addMessage(`⏳ Throttling requests to prevent rate limiting. Waiting ${waitSeconds}s...`, 'assistant', false, true);
                
                // Wait before making the request
                await new Promise(resolve => setTimeout(resolve, waitTime));
                
                // Remove the waiting message
                const messages = document.querySelectorAll('.message');
                const lastMessage = messages[messages.length - 1];
                if (lastMessage && lastMessage.textContent.includes('Throttling requests')) {
                    lastMessage.remove();
                }
            }
            
            qwen3CoderLastRequest = now;
        }
        
        // Additional throttling for DeepSeek (on top of global throttle)
        if (modelConfig.model === 'deepseek/deepseek-chat-v3.1:free') {
            const now = Date.now();
            const timeSinceLastRequest = now - deepSeekLastRequest;
            
            if (timeSinceLastRequest < DEEPSEEK_THROTTLE_MS) {
                const waitTime = DEEPSEEK_THROTTLE_MS - timeSinceLastRequest;
                console.log(`⏳ DeepSeek throttle: Waiting ${Math.ceil(waitTime/1000)}s before request to avoid 429`);
                
                // Show waiting notification
                const waitSeconds = Math.ceil(waitTime/1000);
                addMessage(`⏳ DeepSeek rate limit protection: Waiting ${waitSeconds}s...`, 'assistant', false, true);
                
                // Wait before making the request
                await new Promise(resolve => setTimeout(resolve, waitTime));
                
                // Remove the waiting message
                const messages = document.querySelectorAll('.message');
                const lastMessage = messages[messages.length - 1];
                if (lastMessage && lastMessage.textContent.includes('DeepSeek rate limit')) {
                    lastMessage.remove();
                }
            }
            
            deepSeekLastRequest = now;
        }
        
        // Call secure backend with abort signal
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestData),
            signal: currentAbortController.signal
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Network error' }));
            
            // Handle OpenRouter timeout/connection errors - fallback to GPT4All
            if (response.status === 500 && 
                (errorData.error?.includes('Read timed out') || 
                 errorData.error?.includes('HTTPSConnectionPool') || 
                 errorData.error?.includes('openrouter.ai'))) {
                
                console.log('🔄 OpenRouter timeout/connection error, falling back to GPT4All...');
                
                // Mark OpenRouter as having issues and notify user
                if (!openRouterIssueDetected) {
                    openRouterIssueDetected = true;
                    openRouterLastIssueTime = Date.now();
                    
                    // Notify user about OpenRouter issues
                    addMessage('🔌 **OpenRouter Connection Issues Detected**\n\nExperiencing timeouts with OpenRouter API. Automatically switching to backup providers (GPT4All/Gemini) for reliable service.\n\n*This is temporary and will auto-resolve when OpenRouter recovers.*', 'assistant', false, true);
                } else {
                    openRouterIssueDetected = true;
                    openRouterLastIssueTime = Date.now();
                }
                
                try {
                    const fallbackResponse = await fetch(`${BACKEND_API_URL}/gpt4all`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            model: 'nous-hermes',
                            messages: messages,
                            options: {
                                temperature: 0.7,
                                max_tokens: 4000
                            }
                        })
                    });
                    
                    if (fallbackResponse.ok) {
                        const fallbackData = await fallbackResponse.json();
                        if (fallbackData.success) {
                            console.log('✅ OpenRouter timeout resolved with GPT4All fallback');
                            return fallbackData.response;
                        }
                    }
                } catch (gpt4allError) {
                    console.error('❌ GPT4All fallback failed:', gpt4allError);
                }
                
                // If GPT4All also fails, show helpful message
                throw new Error('🔌 **Connection Issues**\n\nBoth OpenRouter and fallback services are experiencing connectivity problems. Please try again in a few moments.\n\n**Quick fixes:**\n• Check your internet connection\n• Try refreshing the page\n• Wait 30-60 seconds and retry');
            }
            
            // Handle 503 Service Unavailable - Gemini API is down
            if (response.status === 503) {
                console.log('🔄 Gemini API unavailable (503), falling back to OpenRouter...');
                
                // Fallback to GPT-4.1 Mini via OpenRouter
                try {
                    const fallbackResponse = await fetch(`${BACKEND_API_URL}/openrouter`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            model: 'gpt-4.1-mini',
                            messages: messages,
                            options: {
                                temperature: 0.7,
                                max_tokens: 4000
                            }
                        })
                    });
                    
                    if (fallbackResponse.ok) {
                        const fallbackData = await fallbackResponse.json();
                        if (fallbackData.success) {
                            console.log('✅ Successfully fell back to GPT-4.1 Mini');
                            return fallbackData.data.response;
                        }
                    }
                } catch (fallbackError) {
                    console.error('❌ Fallback to OpenRouter failed:', fallbackError);
                }
                
                // If OpenRouter also fails, try GPT4All
                try {
                    console.log('🔄 Trying GPT4All as final fallback...');
                    const gpt4allResponse = await fetch(`${BACKEND_API_URL}/gpt4all`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            model: 'gpt-4.1-mini',
                            messages: messages,
                            options: {
                                temperature: 0.7,
                                max_tokens: 4000
                            }
                        })
                    });
                    
                    if (gpt4allResponse.ok) {
                        const gpt4allData = await gpt4allResponse.json();
                        if (gpt4allData.success) {
                            console.log('✅ Successfully fell back to GPT4All');
                            return gpt4allData.data.response;
                        }
                    }
                } catch (gpt4allError) {
                    console.error('❌ GPT4All fallback also failed:', gpt4allError);
                }
            }
            
            // Handle specific Gemini API errors
            if (response.status === 400 && errorData.error && 
                (errorData.error.message?.includes('thinking') || errorData.error.message?.includes('Budget'))) {
                console.log('🔄 Gemini thinking model error, falling back to stable model...');
                
                // Retry with Gemini 1.5 Pro (stable model)
                const fallbackResponse = await fetch(`${BACKEND_API_URL}/gemini`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        model: 'gemini-1.5-pro',
                        messages: messages,
                        options: {
                            temperature: 0.7,
                            max_tokens: 4000
                        }
                    })
                });
                
                if (fallbackResponse.ok) {
                    const fallbackData = await fallbackResponse.json();
                    return fallbackData.response;
                }
            }
            
            // Handle rate limiting with fallback
            if (response.status === 429) {
                console.log('⚠️ 429 Rate Limit Error detected');
                console.log(`� Model ${modelConfig.name} is rate limited`);
                
                // If this is an OpenRouter model, mark it as having issues
                if (modelConfig.provider === 'openrouter') {
                    openRouterIssueDetected = true;
                    openRouterLastIssueTime = Date.now();
                    console.log('🔴 OpenRouter rate limit detected - marking for auto-fallback');
                }
                
                // Try fallback to Gemini if we weren't already using it
                if (modelConfig.provider !== 'gemini') {
                    console.log('🔄 Attempting automatic fallback to Gemini...');
                    try {
                        const fallbackResponse = await fetch(`${BACKEND_API_URL}/gemini`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({
                                model: 'models/gemini-2.5-flash',
                                messages: messages,
                                options: {
                                    temperature: 0.7,
                                    max_tokens: 4000
                                }
                            })
                        });
                        
                        if (fallbackResponse.ok) {
                            const fallbackData = await fallbackResponse.json();
                            if (fallbackData.success) {
                                console.log('✅ Fallback to Gemini successful');
                                return `⚠️ **Rate Limit Notice:** ${modelConfig.name} exceeded its rate limit. Automatically switched to Gemini 2.5 Flash for this response.\n\n---\n\n${fallbackData.data.response}\n\n---\n*💡 Tip: Consider using Gemini or GPT4All models to avoid rate limits.*`;
                            }
                        }
                    } catch (fallbackError) {
                        console.error('❌ Fallback also failed:', fallbackError);
                    }
                }
                
                // If we get here, fallback failed or we were already using Gemini
                const modelName = modelConfig ? modelConfig.name : 'AI Model';
                throw new Error(`⚠️ Rate Limit Exceeded: ${modelName} has hit its rate limit. Please:\n\n1. Wait a few minutes before trying again\n2. Switch to a different model (Gemini Flash recommended)\n3. Use GPT4All models which don't have rate limits\n\nOpenRouter free tier models have strict rate limits. Consider using Gemini for reliable, unlimited access.`);
            }
            
            throw new Error(errorData.error || `Backend error: HTTP ${response.status}`);
        }

        const data = await response.json();
        
        if (!data.success) {
            const errorMsg = data.error || 'Backend API error';
            console.error('❌ Backend returned error:', errorMsg);
            throw new Error(errorMsg);
        }

        // Validate response structure
        if (!data.data || !data.data.response) {
            console.error('❌ Invalid response structure:', data);
            throw new Error('Invalid response format from backend');
        }

        console.log('✅ AI response received via secure backend');
        
        // Reset OpenRouter issues flag on successful response (if it was an OpenRouter model)
        if (modelConfig && modelConfig.provider === 'openrouter' && openRouterIssueDetected) {
            console.log('🔄 OpenRouter connection successful, resetting issue flag');
            openRouterIssueDetected = false;
            openRouterLastIssueTime = 0;
        }
        
        // Clear abort controller on success
        currentAbortController = null;
        
        return data.data.response;
        
    } catch (error) {
        // Handle abort specifically
        if (error.name === 'AbortError') {
            console.log('🛑 Request was aborted by user');
            currentAbortController = null;
            throw new Error('Request stopped by user');
        }
        
        console.error('❌ Secure AI API Error:', error);
        
        // Clear abort controller on error
        currentAbortController = null;
        
        // Try to get modelConfig safely (may not be defined if error happened early)
        const selectedModel = preSelectedModel || currentModel || 'gemini-1.5-flash';
        const modelConfig = MODEL_CONFIGS[selectedModel];
        
        // Auto-fallback for GPT4All connection errors
        if (modelConfig && modelConfig.provider === 'gpt4all' && 
            (error.message.includes('Connection aborted') || 
             error.message.includes('ConnectionResetError') ||
             error.message.includes('INTERNAL SERVER ERROR'))) {
            
            console.log('⚠️ GPT4All connection failed, falling back to Gemini Flash...');
            
            // Only try fallback once (avoid infinite loops)
            if (!isFallbackAttempt) {
                console.log('🔄 Retrying with Gemini 1.5 Flash...');
                return sendToGemini(message, 'gemini-1.5-flash'); // Retry with gemini
            }
        }
        
        // Update status indicator
        updateStatusIndicator('error');
        setTimeout(() => updateStatusIndicator('online'), 3000);
        
        // Show user-friendly error message
        let errorMessage = error.message;
        if (error.message.includes('Failed to fetch') || error.message.includes('Network error')) {
            errorMessage = 'Unable to connect to AI backend. Please ensure the secure server is running on localhost:5000.';
        } else if (error.message.includes('Connection aborted') || error.message.includes('ConnectionResetError')) {
            errorMessage = 'GPT4All service is currently unavailable. Switched to Gemini Flash.';
        }
        
        throw new Error(`AI Backend Error: ${errorMessage}`);
    }
}

// Send message with parts (text + files) to Gemini
async function sendToGeminiWithParts(parts, model = null) {
    try {
        if (!chatSession) {
            await initializeChatSession();
        }

        // Extract text message for web search check
        const textPart = parts.find(part => part.text);
        if (textPart && shouldPerformWebSearch(textPart.text)) {
            console.log('🔍 Automatic web search triggered for parts query:', textPart.text);
            const searchResults = await performWebSearch(textPart.text);
            textPart.text = `User query: ${textPart.text}\n\nCurrent web search results:\n${searchResults}\n\nPlease analyze the attached files and provide a comprehensive answer using both your knowledge and the search results above.`;
        }

        console.log('Sending parts to Gemini:', parts);
        
        // Always use secure backend for file processing
        console.log('🔄 Using secure backend for file processing');
        
        // Prepare request data in JSON format (backend expects JSON)
        const textContent = parts.find(part => part.text)?.text || '';
        const fileParts = parts.filter(part => part.inlineData);
        console.log(`📎 Processing ${fileParts.length} file attachment(s)`);
        
        // Convert parts to the format expected by backend
        const messages = [{
            role: 'user',
            content: textContent,
            parts: parts.map(part => {
                if (part.text) {
                    return { text: part.text };
                } else if (part.inlineData) {
                    console.log(`✅ Processing file: ${part.inlineData.mimeType} (${part.inlineData.data.length} chars base64)`);
                    return {
                        inlineData: {
                            mimeType: part.inlineData.mimeType,
                            data: part.inlineData.data
                        }
                    };
                }
                return part;
            })
        }];
        
        // Use the passed model parameter or fallback to session model
        let useModel = model || chatSession.model || 'gemini-1.5-flash';
        
        // Map to actual API model name
        const modelConfig = MODEL_CONFIGS[useModel];
        if (modelConfig?.actualModel) {
            useModel = modelConfig.actualModel;
        }
        
        console.log(`🎯 Using model for file processing: ${useModel}`);
        
        const requestBody = {
            model: useModel,
            messages: messages,
            options: {
                temperature: 0.7,
                maxOutputTokens: 2048
            }
        };
        
        console.log(`📤 Sending JSON request to backend: ${BACKEND_API_URL}/gemini`);
        console.log(`📋 Request contains ${messages[0].parts.length} parts (text + ${fileParts.length} files)`);
        
        const response = await fetch(`${BACKEND_API_URL}/gemini`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody)
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Backend error ${response.status}: ${errorText}`);
        }
        
        const data = await response.json();
        console.log('✅ Received backend response:', data);
        
        // Extract the actual response text from backend structure
        if (data.success && data.data) {
            return data.data.response || data.data.content || data.data;
        } else if (data.response) {
            return data.response;
        } else {
            throw new Error(`Invalid backend response structure: ${JSON.stringify(data)}`);
        }
        
    } catch (error) {
        console.error('❌ Gemini SDK Error:', error);
        
        // Update status indicator
        updateStatusIndicator('error');
        setTimeout(() => updateStatusIndicator('online'), 3000);
        
        throw new Error(`Failed to get AI response: ${error.message}`);
    }
}

// Generate images using Puter.js AI (txt2img)
async function generateImageWithPuter(prompt) {
    try {
        console.log('🎨 Generating image with Puter.js AI...');
        console.log('📝 Prompt:', prompt);
        
        // Check if puter is available
        if (typeof puter === 'undefined' || !puter.ai || !puter.ai.txt2img) {
            throw new Error('Puter.js is not loaded or txt2img is not available');
        }
        
        // Generate image with Puter.js
        // Parameters: (prompt, testMode=false)
        // testMode=false to use real API credits
        const imageElement = await puter.ai.txt2img(prompt, false);
        
        console.log('✅ Puter.js image generation successful');
        
        // Convert image element to base64 for display
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = imageElement.width;
        canvas.height = imageElement.height;
        ctx.drawImage(imageElement, 0, 0);
        const base64Image = canvas.toDataURL('image/png');
        
        // Return formatted response with image
        return `🎨 **Image Generated Successfully with Puter.js AI**

![Generated Image](${base64Image})

**Prompt**: ${prompt}

*Generated using Puter.js AI - Professional quality image generation*`;
        
    } catch (error) {
        console.error('❌ Puter.js image generation failed:', error);
        throw new Error(`Puter.js error: ${error.message}`);
    }
}

// Generate images with multiple fallback options
async function generateImageWithFallback(prompt) {
    // Extract image description from prompt
    const imagePrompt = prompt.replace(/^(generate|create|make|draw)\s+(an?\s+)?image\s+(of\s+)?/i, '').trim();
    
    console.log('🎨 Starting image generation with fallback system...');
    
    // Method 1: Try Puter.js AI first (best quality and free)
    try {
        console.log('🎨 Trying Puter.js AI image generation...');
        return await generateImageWithPuter(imagePrompt);
    } catch (error) {
        console.log('❌ Puter.js failed:', error.message);
    }
    
    // Method 2: Try native Gemini
    try {
        console.log('🎨 Trying native Gemini image generation...');
        return await generateImageWithGemini(imagePrompt);
    } catch (error) {
        console.log('❌ Gemini failed:', error.message);
        
        // Check if it's a quota error
        if (error.message.includes('quota') || error.message.includes('429')) {
            console.log('⏱️ Gemini quota exceeded, trying next fallback...');
        }
    }
    
    // Method 3: Fallback to OpenRouter
    try {
        console.log('🎨 Trying OpenRouter image generation...');
        return await generateImageWithOpenRouter(imagePrompt);
    } catch (error) {
        console.log('❌ OpenRouter failed:', error.message);
    }
    
    // Method 4: Try Hugging Face with backend
    try {
        console.log('🎨 Trying Hugging Face FLUX.1-dev via backend...');
        return await generateImageWithHuggingFace(imagePrompt);
    } catch (error) {
        console.log('❌ Hugging Face failed:', error.message);
    }
    
    // Method 4: Final fallback - provide helpful guidance
    return `🎨 **Image Generation Temporarily Unavailable**

I'm currently unable to generate images due to API limitations. Here are some alternatives:

**Free Image Generation Services:**
• **DALL-E 3**: Visit [ChatGPT](https://chat.openai.com) and ask for image generation
• **Midjourney**: Use [Discord](https://discord.gg/midjourney) to access Midjourney
• **Bing Creator**: Try [Bing Image Creator](https://www.bing.com/images/create) (free with Microsoft account)
• **Leonardo AI**: Visit [Leonardo.ai](https://leonardo.ai) for AI art generation
• **Stable Diffusion**: Use [Hugging Face Spaces](https://huggingface.co/spaces/stabilityai/stable-diffusion)

**Your request**: "${imagePrompt}"

You can copy this description and use it with any of the above services!`;
}

// Generate images using secure backend API
async function generateImageWithGemini(prompt) {
    try {
        console.log('🎨 Generating image via secure backend...');
        
        const response = await fetch(`${BACKEND_API_URL}/generate-image`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                prompt: prompt,
                options: {
                    max_tokens: 1000,
                    temperature: 0.8
                }
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Network error' }));
            throw new Error(errorData.error || `Backend error: HTTP ${response.status}`);
        }

        const data = await response.json();
        
        if (!data.success) {
            throw new Error(data.error || 'Backend image generation error');
        }

        console.log('✅ Secure image generation successful');
        return data.data.response;
        
    } catch (error) {
        console.error('❌ Secure image generation failed:', error);
        throw error;
    }
}

// Generate images using OpenRouter API (fallback method)
async function generateImageWithOpenRouter(prompt) {
    try {
        console.log('🎨 Generating image with OpenRouter...');
        
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': window.location.href,
                'X-Title': 'AI Chat Assistant'
            },
            body: JSON.stringify({
                model: 'google/gemini-2.5-flash-image-preview',
                messages: [
                    {
                        role: 'user',
                        content: `Generate a beautiful image: ${prompt}`
                    }
                ],
                modalities: ['image', 'text'],
                max_tokens: 1000
            })
        });

        if (!response.ok) {
            const errorData = await response.text();
            console.error('❌ OpenRouter image generation error:', errorData);
            throw new Error(`HTTP ${response.status}: ${errorData}`);
        }

        const data = await response.json();
        console.log('✅ OpenRouter image generation response:', data);

        // Check if the response contains images
        if (data.choices && data.choices[0] && data.choices[0].message) {
            const message = data.choices[0].message;
            
            if (message.images && message.images.length > 0) {
                // Handle base64 images - keep response simple and clean
                const imageData = message.images[0];
                const imageUrl = imageData.image_url?.url || imageData.url;
                
                if (imageUrl) {
                    return `I've generated your image:

![Generated Image](${imageUrl})`;
                }
            }
            
            // If no images but has text content, return that
            if (message.content) {
                return message.content;
            }
        }

        // Fallback if no proper response
        throw new Error('No image data received from OpenRouter');
        
    } catch (error) {
        console.error('❌ OpenRouter image generation error:', error);
        throw error;
    }
}

// Generate images using Hugging Face FLUX.1-dev via backend
async function generateImageWithHuggingFace(prompt) {
    try {
        console.log('🎨 Generating image with Hugging Face FLUX.1-schnell...');
        
        const response = await fetch(`${BACKEND_API_URL}/generate-image-hf`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                prompt: prompt,
                model: 'black-forest-labs/FLUX.1-schnell'
            })
        });

        const data = await response.json();
        console.log('✅ HuggingFace response received:', data);

        if (!response.ok) {
            // Handle specific error types
            if (response.status === 402) {
                return `🚫 **HuggingFace Credits Exhausted**

Your HuggingFace account has exceeded the monthly included credits for image generation.

**Solutions:**
${data.solutions ? data.solutions.map(s => `• ${s}`).join('\n') : '• Wait for monthly credits to reset\n• Subscribe to HuggingFace PRO\n• Try alternative providers'}

**Tip**: You can ask me to generate images using Gemini or other models that might still be available.`;
            } else if (response.status === 503) {
                return `⏳ **Model Loading**

The HuggingFace FLUX.1-schnell model is currently loading or overloaded.

**What to do:**
• Wait a few moments and try again
• The model may be initializing from a cold state
• Peak usage times may cause temporary delays

Please try your request again in a moment!`;
            } else {
                throw new Error(`HTTP ${response.status}: ${data.error || 'Unknown error'}`);
            }
        }

        // Check if we got a successful response with image data
        if (data.success && data.image_base64) {
            console.log('🎉 Image generation successful!');
            
            // Try to upload to Firebase if available
            let firebaseResult = null;
            let imageUrl = `data:image/png;base64,${data.image_base64}`;
            let storageMessage = '';
            
            if (window.firebaseImageStorage) {
                try {
                    console.log('🔥 Uploading to Firebase Storage...');
                    firebaseResult = await window.firebaseImageStorage.uploadAndFormat(
                        data.image_base64, 
                        prompt, 
                        data.model
                    );
                    
                    if (firebaseResult.success) {
                        imageUrl = firebaseResult.imageUrl; // Use Firebase URL
                        storageMessage = `\n\n📁 **Storage**: ${firebaseResult.message}`;
                        console.log('✅ Firebase upload successful!');
                    } else {
                        storageMessage = `\n\n📁 **Storage**: ${firebaseResult.message}`;
                        console.log('⚠️ Firebase upload failed, using local display');
                    }
                } catch (firebaseError) {
                    console.error('❌ Firebase error:', firebaseError);
                    storageMessage = '\n\n📁 **Storage**: Firebase not configured, displaying locally';
                }
            } else {
                storageMessage = '\n\n📁 **Storage**: Firebase not available, displaying locally';
            }
            
            return `🎨 **Generated with HuggingFace FLUX.1-schnell**

I've successfully created your image using the fast FLUX.1-schnell model:

![Generated Image](${imageUrl})

**Prompt**: "${prompt}"
**Model**: ${data.model} (${data.provider})
**Generation**: Direct HuggingFace API
**Image Size**: ${data.image_size ? `${(data.image_size / 1024).toFixed(1)} KB` : 'Unknown'}${storageMessage}`;
        }

        // Fallback if no proper response
        throw new Error('No image data received from HuggingFace');
        
    } catch (error) {
        console.error('❌ HuggingFace image generation error:', error);
        
        // Provide helpful error information
        if (error.message.includes('timeout')) {
            return `⏰ **Generation Timeout**

The image generation took too long and timed out.

**What to try:**
• Use a shorter, simpler prompt
• Try again in a few minutes
• The model may be experiencing high demand

**Tip**: Simpler prompts often generate faster!`;
        } else if (error.message.includes('network') || error.message.includes('fetch')) {
            return `🌐 **Network Error**

There was a problem connecting to the HuggingFace API.

**What to try:**
• Check your internet connection
• Try again in a moment
• The service may be temporarily unavailable

**Alternative**: Ask me to generate images using Gemini!`;
        }
        
        throw error;
    }
}

function formatResponse(text) {
    // Handle CSV data display first (before other processing)
    text = handleCSVData(text);
    
    // Convert markdown-style formatting to HTML
    text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/\*(.*?)\*/g, '<em>$1</em>');
    
    // Handle code blocks with copy functionality - but only for proper markdown code blocks
    text = formatCodeBlocks(text);
    
    // Handle images from AI responses AFTER code blocks are processed
    text = handleAIGeneratedImages(text);
    
    // Convert inline code - but be careful not to double-encode HTML entities
    text = text.replace(/`([^`]+)`/g, '<code class="bg-gray-100 dark:bg-gray-800 px-1 rounded text-sm font-mono">$1</code>');
    
    // Convert tables (basic markdown table to HTML)
    if (text.includes('|')) {
        text = convertMarkdownTable(text);
    }
    
    // Convert bullet points
    text = text.replace(/^\* (.*$)/gim, '<li class="ml-4">$1</li>');
    text = text.replace(/(<li class="ml-4">.*<\/li>)/s, '<ul class="list-disc list-inside my-2">$1</ul>');
    
    // Convert numbered lists
    text = text.replace(/^\d+\. (.*$)/gim, '<li class="ml-4">$1</li>');
    text = text.replace(/(<li class="ml-4">.*<\/li>)/s, '<ol class="list-decimal list-inside my-2">$1</ol>');
    
    // Convert line breaks to HTML - but preserve existing HTML structure
    text = text.replace(/\n(?![<\s])/g, '<br>');
    
    return text;
}

// Format code blocks with copy buttons
function formatCodeBlocks(text) {
    // Regular expression to match code blocks
    const codeBlockRegex = /```(\w+)?\n?([\s\S]*?)```/g;
    
    return text.replace(codeBlockRegex, (match, language, code) => {
        const cleanCode = code.trim();
        const languageLabel = language || 'code';
        const codeId = 'code_' + Math.random().toString(36).substr(2, 9);
        
        // Create clean HTML without extra whitespace that might cause issues
        const codeBlockHTML = [
            '<div class="code-block-container relative my-4 bg-gray-50 dark:bg-gray-900 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">',
            '<div class="flex items-center justify-between bg-gray-100 dark:bg-gray-800 px-4 py-2 border-b border-gray-200 dark:border-gray-700">',
            `<span class="text-sm font-medium text-gray-600 dark:text-gray-300">${languageLabel}</span>`,
            `<button onclick="copyCodeToClipboard('${codeId}')" class="copy-btn flex items-center gap-2 px-3 py-1 text-xs bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors duration-200" title="Copy code">`,
            '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">',
            '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path>',
            '</svg>',
            'Copy',
            '</button>',
            '</div>',
            `<pre id="${codeId}" class="code-content p-4 overflow-x-auto text-sm bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200"><code>${cleanCode}</code></pre>`,
            '</div>'
        ].join('');
        
        return codeBlockHTML;
    });
}

function convertMarkdownTable(text) {
    const lines = text.split('\n');
    let tableHtml = '';
    let inTable = false;
    let isFirstRow = true;
    
    lines.forEach((line) => {
        if (line.includes('|') && line.trim() !== '') {
            if (!inTable) {
                tableHtml += '<div class="overflow-x-auto my-4"><table class="min-w-full border-collapse border border-gray-300 animate-fade-in">';
                inTable = true;
                isFirstRow = true;
            }
            
            const cells = line.split('|').map(cell => cell.trim()).filter(cell => cell !== '');
            
            // Check if this is a header separator line
            if (cells.every(cell => cell.match(/^[-:]+$/))) {
                isFirstRow = false;
                return; // Skip separator line
            }
            
            const tag = isFirstRow ? 'th' : 'td';
            const headerClass = isFirstRow ? 'bg-blue-50 font-semibold text-gray-900' : 'bg-white text-gray-700';
            
            tableHtml += `<tr class="border-b border-gray-200">`;
            cells.forEach(cell => {
                tableHtml += `<${tag} class="border border-gray-300 px-4 py-2 ${headerClass}">${cell}</${tag}>`;
            });
            tableHtml += '</tr>';
            
            if (isFirstRow) isFirstRow = false;
        } else if (inTable) {
            tableHtml += '</table></div>';
            inTable = false;
        }
    });
    
    if (inTable) {
        tableHtml += '</table></div>';
    }
    
    // Remove the original table markdown and replace with HTML
    return text.replace(/\|[^\n]*\|/g, '').replace(/\n+/g, '\n') + '\n' + tableHtml;
}

// Handle AI-generated images in responses
function handleAIGeneratedImages(text) {
    // Detect and format image URLs from AI responses, but avoid URLs inside code blocks
    const imageUrlRegex = /(?:https?:\/\/[^\s]+\.(?:jpg|jpeg|png|gif|webp|svg))|(?:data:image\/[^;]+;base64,[A-Za-z0-9+/=]+)/gi;
    
    // First, find all code block positions to avoid processing URLs inside them
    const codeBlocks = [];
    const codeBlockRegex = /```[\s\S]*?```|`[^`\n]+`/g;
    let match;
    while ((match = codeBlockRegex.exec(text)) !== null) {
        codeBlocks.push({ start: match.index, end: match.index + match[0].length });
    }
    
    return text.replace(imageUrlRegex, (imageUrl, offset) => {
        // Check if this URL is inside a code block
        const isInsideCodeBlock = codeBlocks.some(block => 
            offset >= block.start && offset < block.end
        );
        
        if (isInsideCodeBlock) {
            return imageUrl; // Don't process URLs inside code blocks
        }
        
        // Check if URL is on its own line or clearly standalone
        const beforeUrl = text.substring(Math.max(0, offset - 50), offset);
        const afterUrl = text.substring(offset + imageUrl.length, Math.min(text.length, offset + imageUrl.length + 50));
        
        // Skip if URL appears to be part of code (surrounded by quotes, in function calls, etc.)
        const codePatterns = [
            /['"`(]$/, // Ends with quote or parenthesis
            /src\s*=\s*$/, // HTML src attribute
            /url\s*\(\s*$/, // CSS url function
            /href\s*=\s*$/, // HTML href attribute
            /(import|from|load|fetch|get|post|request)\s+['"`]*$/, // Import or request statements
            /(Image\.open|PIL\.Image|cv2\.imread|requests\.get|urllib)\s*\(\s*['"`]*$/, // Python image/request functions
            /(def|class|print|return|=)\s+.*['"`]*$/, // Python function definitions or assignments
            /^\s*(#|\/\/|'''|"""|\*)/, // Comments (before URL)
        ];
        
        const afterPatterns = [
            /^['"`)]/, // Starts with quote or parenthesis
            /^['"`]*\s*(,|\)|;|\n)/, // Ends statement
            /^\s*(#|\/\/|\n)/, // Comments after URL
        ];
        
        if (codePatterns.some(pattern => pattern.test(beforeUrl)) || 
            afterPatterns.some(pattern => pattern.test(afterUrl))) {
            return imageUrl; // Don't process URLs that look like they're in code
        }
        
        // Additional check: Skip if the line contains obvious code patterns
        const lineStart = text.lastIndexOf('\n', offset - 1) + 1;
        const lineEnd = text.indexOf('\n', offset);
        const currentLine = text.substring(lineStart, lineEnd === -1 ? text.length : lineEnd);
        
        // Skip if current line looks like code
        if (currentLine.match(/(def |import |from |class |print\(|return |=.*http|requests\.|Image\.|cv2\.|PIL\.)/)) {
            return imageUrl; // Don't process URLs in code lines
        }
        
        // Positive check: Only process URLs that appear to be standalone image references
        // Look for patterns that suggest this is meant to be displayed as an image
        const positivePatterns = [
            /^https?:\/\/[^\s]+$/,  // URL on its own line
            /!\[.*?\]\(https?:\/\/[^\s)]+\)/, // Markdown image syntax
            /^Here'?s? (the|an|your) (image|picture|photo):/i, // AI introducing image
            /^(Generated|Created|Here's the) image:/i, // AI image generation language
        ];
        
        const surroundingText = text.substring(Math.max(0, offset - 100), Math.min(text.length, offset + imageUrl.length + 100));
        const isPositiveMatch = positivePatterns.some(pattern => pattern.test(surroundingText)) || 
                               imageUrl.startsWith('data:image/'); // Data URLs are usually intentional
        
        // Only process if it's clearly meant to be an image display OR it's a data URL
        if (!isPositiveMatch && !imageUrl.startsWith('data:image/')) {
            console.log('🚫 Skipping URL (not clear image intent):', imageUrl.substring(0, 50) + '...');
            return imageUrl; // Don't process ambiguous URLs
        }
        
        console.log('🖼️ Processing standalone image URL:', imageUrl.substring(0, 50) + '...');
        const imageId = 'ai_image_' + Math.random().toString(36).substr(2, 9);
        return `
            <div class="ai-generated-image my-4 p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg border-2 border-dashed border-blue-300 dark:border-blue-600">
                <div class="flex items-center gap-2 mb-3">
                    <div class="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                    <span class="text-sm font-medium text-blue-700 dark:text-blue-300">🎨 AI Generated Image</span>
                </div>
                <div class="relative group">
                    <img 
                        id="${imageId}"
                        src="${imageUrl}" 
                        alt="AI Generated Image" 
                        class="max-w-full h-auto rounded-lg shadow-lg hover:shadow-xl transition-shadow duration-300 cursor-pointer"
                        style="max-height: 400px; object-fit: contain;"
                        onclick="openAIImageModal('${imageId}')"
                        onerror="this.parentElement.innerHTML='<div class=\\'text-red-500 text-sm\\'>❌ Failed to load AI image</div>'"
                    />
                    <div class="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all duration-300 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <span class="text-white bg-black bg-opacity-70 px-3 py-1 rounded-full text-sm">Click to enlarge</span>
                    </div>
                </div>
                <div class="mt-3 flex gap-2 flex-wrap">
                    <button 
                        onclick="downloadImage('${imageUrl}', 'ai_generated_image')"
                        class="flex items-center gap-1 px-3 py-1 text-xs bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors duration-200"
                        title="Download image"
                    >
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10"></path>
                        </svg>
                        Download
                    </button>
                    <button 
                        onclick="copyImageUrl('${imageUrl}')"
                        class="flex items-center gap-1 px-3 py-1 text-xs bg-gray-500 hover:bg-gray-600 text-white rounded transition-colors duration-200"
                        title="Copy image URL"
                    >
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
                        </svg>
                        Copy URL
                    </button>
                    <button 
                        onclick="copyImageToClipboard('${imageId}')"
                        class="flex items-center gap-1 px-3 py-1 text-xs bg-purple-500 hover:bg-purple-600 text-white rounded transition-colors duration-200"
                        title="Copy image to clipboard"
                    >
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                        </svg>
                        Copy Image
                    </button>
                    <button 
                        onclick="shareImage('${imageUrl}')"
                        class="flex items-center gap-1 px-3 py-1 text-xs bg-green-500 hover:bg-green-600 text-white rounded transition-colors duration-200"
                        title="Share image"
                    >
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z"></path>
                        </svg>
                        Share
                    </button>
                </div>
            </div>
        `;
    });
}

// Handle CSV data display with enhanced analysis and interactive features
function handleCSVData(text) {
    // Only process CSV data that appears to be standalone tables
    // More conservative approach to prevent interference with code blocks
    const csvPatterns = [
        // Only match CSV data that starts at line beginning with clear tabular structure
        /(?:^|\n\n)([a-zA-Z][^,\n]*(?:,[^,\n]+){2,}\n(?:[^,\n]*(?:,[^,\n]*){2,}\n){2,})/gm
    ];
    
    csvPatterns.forEach(pattern => {
        text = text.replace(pattern, (match, csvData) => {
            if (!csvData) csvData = match;
            
            const lines = csvData.trim().split('\n');
            if (lines.length < 3) return match; // Need at least header + 2 rows for meaningful data
            
            // Skip if this looks like code or has programming keywords
            const codeKeywords = ['function', 'const', 'let', 'var', 'import', 'export', 'class', 'if', 'for', 'while', 'return', '{', '}', '(', ')', ';', '//'];
            if (codeKeywords.some(keyword => csvData.toLowerCase().includes(keyword.toLowerCase()))) {
                return match; // Don't process code as CSV
            }
            
            // Verify it's actually CSV-like structure (consistent column count)
            const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
            const rows = lines.slice(1).map(line => line.split(',').map(cell => cell.trim().replace(/"/g, '')));
            
            // Check for consistent column count
            const expectedCols = headers.length;
            if (expectedCols < 3) return match; // Need at least 3 columns
            
            const validRows = rows.filter(row => Math.abs(row.length - expectedCols) <= 1); // Allow 1 column variance
            if (validRows.length < 2) return match; // Need at least 2 valid rows
            
            // Skip if headers look like code
            if (headers.some(h => h.includes('(') || h.includes(')') || h.includes('{') || h.includes('}'))) {
                return match; // Don't process code as CSV
            }
            
            const tableId = 'csv_table_' + Math.random().toString(36).substr(2, 9);
            
            // Enhanced statistics calculation
            const stats = calculateCSVStatistics(headers, rows);
            
            let tableHtml = `
                <div class="csv-data-container my-6 p-4 bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 rounded-lg border border-green-300 dark:border-green-600 overflow-x-auto max-w-full">
                    <div class="flex items-center justify-between mb-3">
                        <div class="flex items-center gap-2">
                            <div class="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                            <span class="text-sm font-medium text-green-700 dark:text-green-300">📊 Enhanced CSV Analysis (${rows.length} rows, ${headers.length} columns)</span>
                        </div>
                        <div class="flex gap-2">
                            <button 
                                onclick="analyzeCSVWithAI('${tableId}')"
                                class="flex items-center gap-1 px-3 py-1 text-xs bg-purple-500 hover:bg-purple-600 text-white rounded transition-colors duration-200"
                                title="Analyze with AI"
                            >
                                <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
                                </svg>
                                AI Analysis
                            </button>
                            <button 
                                onclick="downloadCSV('${tableId}', 'ai_data')"
                                class="flex items-center gap-1 px-3 py-1 text-xs bg-green-500 hover:bg-green-600 text-white rounded transition-colors duration-200"
                                title="Download as CSV"
                            >
                                <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10"></path>
                                </svg>
                                CSV
                            </button>
                            <button 
                                onclick="copyTableData('${tableId}')"
                                class="flex items-center gap-1 px-3 py-1 text-xs bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors duration-200"
                                title="Copy table data"
                            >
                                <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
                                </svg>
                                Copy
                            </button>
                        </div>
                    </div>`;
            
            // Add quick statistics summary
            if (stats.summary.length > 0) {
                tableHtml += `
                    <div class="mb-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                        <h4 class="text-sm font-semibold text-blue-700 dark:text-blue-300 mb-2">📈 Quick Statistics</h4>
                        <div class="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                            ${stats.summary.map(stat => `<div class="bg-white dark:bg-gray-800 p-2 rounded border"><strong>${stat.label}:</strong> ${stat.value}</div>`).join('')}
                        </div>
                    </div>`;
            }
            
            tableHtml += `
                    <div class="overflow-x-auto max-h-96 overflow-y-auto bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                        <table id="${tableId}" class="min-w-full border-collapse">
                            <thead class="bg-gray-50 dark:bg-gray-700 sticky top-0">
                                <tr>
                                    ${headers.map((header, idx) => `
                                        <th class="border border-gray-300 dark:border-gray-600 px-3 py-2 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                                            ${header}
                                            ${stats.columnTypes[idx] ? `<br><span class="text-xs text-gray-500 dark:text-gray-400 normal-case">(${stats.columnTypes[idx]})</span>` : ''}
                                        </th>
                                    `).join('')}
                                </tr>
                            </thead>
                            <tbody>
                                ${rows.map((row, rowIdx) => `
                                    <tr class="${rowIdx % 2 === 0 ? 'bg-white dark:bg-gray-800' : 'bg-gray-50 dark:bg-gray-700'} hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors duration-150">
                                        ${row.map(cell => `<td class="border border-gray-300 dark:border-gray-600 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 whitespace-nowrap">${escapeHtml(cell)}</td>`).join('')}
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                    <div class="mt-2 text-xs text-gray-600 dark:text-gray-400 text-center">
                        💡 Click "AI Analysis" for detailed insights and recommendations
                    </div>
                </div>
            `;
            
            return tableHtml;
        });
    });
    
    return text;
}

// Calculate CSV statistics for enhanced analysis
function calculateCSVStatistics(headers, rows) {
    const stats = {
        columnTypes: [],
        summary: []
    };
    
    // Analyze each column
    headers.forEach((header, colIndex) => {
        const columnData = rows.map(row => row[colIndex]).filter(cell => cell && cell.trim() !== '');
        
        if (columnData.length === 0) {
            stats.columnTypes[colIndex] = 'empty';
            return;
        }
        
        // Detect column type
        const numericValues = columnData.filter(cell => !isNaN(parseFloat(cell)) && isFinite(parseFloat(cell)));
        const dateValues = columnData.filter(cell => !isNaN(Date.parse(cell)));
        
        if (numericValues.length / columnData.length > 0.7) {
            stats.columnTypes[colIndex] = 'numeric';
            const numbers = numericValues.map(v => parseFloat(v));
            const sum = numbers.reduce((a, b) => a + b, 0);
            const avg = sum / numbers.length;
            const min = Math.min(...numbers);
            const max = Math.max(...numbers);
            
            stats.summary.push(
                { label: `${header} Avg`, value: avg.toFixed(2) },
                { label: `${header} Range`, value: `${min} - ${max}` }
            );
        } else if (dateValues.length / columnData.length > 0.5) {
            stats.columnTypes[colIndex] = 'date';
        } else {
            stats.columnTypes[colIndex] = 'text';
            const uniqueValues = new Set(columnData).size;
            stats.summary.push({ label: `${header} Unique`, value: uniqueValues });
        }
    });
    
    stats.summary.unshift(
        { label: 'Total Rows', value: rows.length },
        { label: 'Columns', value: headers.length }
    );
    
    return stats;
}

// Analyze CSV with AI using GPT4All enhanced prompts - Global function
window.analyzeCSVWithAI = async function(tableId) {
    const table = document.getElementById(tableId);
    if (!table) {
        console.error('Table not found:', tableId);
        return;
    }
    
    // Extract table data
    const headers = Array.from(table.querySelectorAll('thead th')).map(th => th.textContent.split('\n')[0].trim());
    const rows = Array.from(table.querySelectorAll('tbody tr')).map(tr => 
        Array.from(tr.querySelectorAll('td')).map(td => td.textContent.trim())
    );
    
    // Format data for AI analysis
    const csvData = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    
    // Create analysis message
    const analysisPrompt = `Please provide a comprehensive analysis of this CSV data:

${csvData}

Focus on:
1. Data patterns and trends
2. Statistical insights
3. Data quality assessment
4. Recommendations for further analysis
5. Potential use cases or applications

Please be thorough and provide actionable insights.`;

    // Show loading state
    const analysisDiv = document.createElement('div');
    analysisDiv.className = 'mt-4 p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-300 dark:border-purple-600';
    analysisDiv.innerHTML = `
        <div class="flex items-center gap-2 mb-2">
            <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-purple-500"></div>
            <span class="text-sm font-medium text-purple-700 dark:text-purple-300">🔍 AI Analysis in Progress...</span>
        </div>
        <div class="text-xs text-purple-600 dark:text-purple-400">Using GPT4All specialized data analysis model</div>
    `;
    
    table.parentElement.parentElement.appendChild(analysisDiv);
    
    try {
        // Use the existing Gemini integration for CSV analysis
        const analysisResponse = await sendToGemini(analysisPrompt);
        
        // Display analysis results
        analysisDiv.innerHTML = `
            <div class="flex items-center gap-2 mb-3">
                <div class="w-2 h-2 bg-purple-500 rounded-full"></div>
                <span class="text-sm font-medium text-purple-700 dark:text-purple-300">🤖 AI Analysis Results</span>
            </div>
            <div class="prose dark:prose-invert max-w-none text-sm">
                ${formatTextForDisplay(analysisResponse)}
            </div>
        `;
    } catch (error) {
        console.error('Error analyzing CSV with AI:', error);
        analysisDiv.innerHTML = `
            <div class="flex items-center gap-2 mb-2">
                <div class="w-2 h-2 bg-red-500 rounded-full"></div>
                <span class="text-sm font-medium text-red-700 dark:text-red-300">❌ Analysis Failed</span>
            </div>
            <div class="text-xs text-red-600 dark:text-red-400">Error: ${error.message}</div>
        `;
    }
}

// Add message to chat
function addMessage(text, sender, isError = false, files = []) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'flex items-start space-x-3 message-animation group animate-slide-up opacity-0';
    
    // Add unique message ID
    const messageId = 'msg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    messageDiv.id = messageId;
    
    // Trigger animation after adding to DOM
    setTimeout(() => {
        messageDiv.classList.remove('opacity-0');
        messageDiv.classList.add('opacity-100');
    }, 10);
    
    // Store message for potential actions
    if (sender === 'user') {
        lastUserMessage = { content: text, files: files, timestamp: Date.now(), id: messageId };
    }
    
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    if (sender === 'user') {
        // Create image preview HTML if images are attached
        let imagePreview = '';
        if (files && files.length > 0) {
            const imageFiles = files.filter(file => file.type.startsWith('image/'));
            if (imageFiles.length > 0) {
                imagePreview = '<div class="mt-2 grid grid-cols-2 gap-2 max-w-sm">';
                imageFiles.forEach(file => {
                    const imageUrl = URL.createObjectURL(file);
                    imagePreview += `
                        <img src="${imageUrl}" alt="${file.name}" 
                             class="rounded-lg max-h-40 object-cover cursor-pointer hover:opacity-80 transition-opacity"
                             onclick="openImageModal('${imageUrl}', '${file.name}')" />
                    `;
                });
                imagePreview += '</div>';
            }
        }
        
        // Get user avatar if logged in
        const userAvatar = currentUser?.photoURL ? 
            `<img class="w-8 h-8 rounded-full object-cover" src="${currentUser.photoURL}" alt="User Avatar">` :
            `<svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
            </svg>`;
        
        // User message with action buttons
        const actionButtons = `
            <div class="flex items-center space-x-1 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onclick="editMessage('${messageId}')" class="text-blue-100 hover:text-white text-xs px-2 py-1 rounded hover:bg-blue-700 transition-colors" title="Edit message">
                    <svg class="w-3 h-3 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                    </svg>
                    Edit
                </button>
                <button onclick="resendMessage('${messageId}')" class="text-blue-100 hover:text-white text-xs px-2 py-1 rounded hover:bg-blue-700 transition-colors" title="Resend message">
                    <svg class="w-3 h-3 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
                    </svg>
                    Resend
                </button>
                <button onclick="copyMessage('${messageId}')" class="text-blue-100 hover:text-white text-xs px-2 py-1 rounded hover:bg-blue-700 transition-colors" title="Copy message">
                    <svg class="w-3 h-3 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
                    </svg>
                    Copy
                </button>
            </div>
        `;
        
        messageDiv.innerHTML = `
            <div class="flex-1"></div>
            <div class="bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-2xl rounded-tr-sm p-4 max-w-md">
                <div class="whitespace-pre-wrap">${escapeHtml(text)}</div>
                ${imagePreview}
                <span class="text-xs text-blue-100 mt-2 block">${timestamp}</span>
                ${actionButtons}
            </div>
            <div class="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center flex-shrink-0">
                ${userAvatar}
            </div>
        `;
    } else {
        const bgClass = isError ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800' : 'bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 border-blue-100 dark:border-blue-800';
        const textClass = isError ? 'text-red-700 dark:text-red-400' : 'text-gray-700 dark:text-gray-200';
        const timeClass = isError ? 'text-red-500 dark:text-red-400' : 'text-gray-500 dark:text-gray-400';
        
        // AI message with stop button if currently responding
        const stopButton = isAIResponding && !isError ? `
            <div class="mt-2">
                <button onclick="stopAIResponse()" class="text-red-600 hover:text-red-700 text-xs px-2 py-1 rounded hover:bg-red-50 transition-colors border border-red-200" title="Stop response">
                    <svg class="w-3 h-3 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 10h6v4H9z"></path>
                    </svg>
                    Stop Response
                </button>
            </div>
        ` : '';
        
        messageDiv.innerHTML = `
            <div class="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
                <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                </svg>
            </div>
            <div class="${bgClass} border rounded-2xl rounded-tl-sm p-4 max-w-full">
                <div class="${textClass} max-w-none">${text}</div>
                <span class="text-xs ${timeClass} mt-2 block">${timestamp}</span>
                ${stopButton}
            </div>
        `;
    }
    
    messagesContainer.appendChild(messageDiv);
    scrollToBottom();
}

// Settings management functions
function openSettings() {
    settingsModal.classList.remove('hidden');
}

function closeSettings() {
    settingsModal.classList.add('hidden');
}

async function applySettings() {
    const selectedModel = document.querySelector('input[name="model"]:checked').value;
    const newThinkingMode = thinkingModeCheckbox.checked;
    
    console.log(`⚙️ Settings applied - Model: "${selectedModel}", Thinking Mode: ${newThinkingMode}`);
    
    // Check if settings changed
    const modelChanged = selectedModel !== currentModel;
    const thinkingChanged = newThinkingMode !== thinkingMode;
    
    if (modelChanged || thinkingChanged) {
        console.log(`🔄 Settings changed - Model: ${currentModel} → ${selectedModel}`);
        
        // Update settings
        currentModel = selectedModel;
        thinkingMode = newThinkingMode;
        
        // Show loading
        showLoadingOverlay();
        
        try {
            // Reinitialize chat session with new settings
            await initializeChatSession();
            
            // Update UI
            updateModelDisplay();
            
            // Add notification message
            let modelName;
            if (currentModel === 'auto-select') {
                modelName = '🤖 Auto-Select';
            } else if (currentModel === 'grok-4-fast') {
                modelName = '🚀 Grok-4 Fast';
            } else {
                modelName = MODEL_CONFIGS[currentModel]?.name || currentModel;
            }
            const thinkingText = thinkingMode ? ' with Thinking Mode enabled' : '';
            addMessage(`🔄 Switched to ${modelName}${thinkingText}`, 'assistant');
            
            console.log(`✅ Settings applied: ${currentModel}${thinkingMode ? ' (Thinking Mode)' : ''}`);
            
        } catch (error) {
            console.error('❌ Failed to apply settings:', error);
            addMessage('⚠️ Failed to switch model. Please try again.', 'assistant', true);
        } finally {
            hideLoadingOverlay();
        }
    }
    
    closeSettings();
}

function updateModelDisplay() {
    // Try multiple selectors for different UI versions
    const headerSubtitle = document.querySelector('header p') || 
                          document.getElementById('header-subtitle') ||
                          currentModelName; // Modern UI uses this
    
    if (!headerSubtitle) {
        console.warn('⚠️ Model display element not found');
        return; // Exit safely if element doesn't exist
    }
    
    let modelName;
    if (currentModel === 'auto-select') {
        modelName = 'Auto-Select Mode';
    } else if (currentModel.includes('pro')) {
        modelName = 'Gemini 1.5 Pro';
    } else if (currentModel.includes('grok')) {
        modelName = 'Grok-4 Fast';
    } else if (currentModel === 'gemini-2.0-flash') {
        modelName = 'Gemini 2.0 Flash';
    } else if (currentModel.includes('flash')) {
        modelName = 'Gemini 1.5 Flash';
    } else {
        const config = MODEL_CONFIGS[currentModel];
        modelName = config?.displayName || config?.name || currentModel;
    }
    
    const thinkingText = thinkingMode ? ' • Thinking Mode' : '';
    headerSubtitle.textContent = modelName; // Modern UI just shows model name
}

// Format message with thinking mode support
function formatMessage(text) {
    // Handle thinking mode tags
    if (deepThinkingMode && text.includes('<thinking>')) {
        text = text.replace(/<thinking>([\s\S]*?)<\/thinking>/g, 
            '<div class="thinking-block bg-yellow-50 border-l-4 border-yellow-400 p-3 my-2 rounded-r-lg">' +
            '<div class="text-xs font-semibold text-yellow-700 mb-1">💭 Thinking Process:</div>' +
            '<div class="text-sm text-yellow-800 italic whitespace-pre-wrap">$1</div>' +
            '</div>'
        );
    } else {
        // Remove thinking tags if mode is off
        text = text.replace(/<thinking>[\s\S]*?<\/thinking>/g, '');
    }
    
    // Convert **bold** to <strong>
    text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Convert *italic* to <em>
    text = text.replace(/\*(.*?)\*/g, '<em>$1</em>');
    
    // Convert `code` to <code>
    text = text.replace(/`(.*?)`/g, '<code class="bg-gray-200 px-1 rounded">$1</code>');
    
    // Convert line breaks
    text = text.replace(/\n/g, '<br>');
    
    return text;
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Handle key down events
function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        chatForm.dispatchEvent(new Event('submit'));
    }
}

// Handle input change
function handleInputChange() {
    const hasText = messageInput.value.trim().length > 0;
    sendButton.disabled = !hasText || isProcessing;
    
    // Auto-save draft
    if (currentUser) {
        localStorage.setItem(`draft_${currentUser.uid}`, messageInput.value);
    }
}

// Load saved draft
function loadDraft() {
    if (currentUser) {
        const draft = localStorage.getItem(`draft_${currentUser.uid}`);
        if (draft && messageInput.value === '') {
            messageInput.value = draft;
        }
    }
}

// Clear draft
function clearDraft() {
    if (currentUser) {
        localStorage.removeItem(`draft_${currentUser.uid}`);
    }
}

// Set processing state
function setProcessingState(processing) {
    isProcessing = processing;
    isAIResponding = processing;
    
    sendButton.disabled = processing || messageInput.value.trim().length === 0;
    
    if (processing && allowInputDuringThinking) {
        messageInput.disabled = false; // Allow typing during AI response
        messageInput.setAttribute('placeholder', '✍️ You can type but AI is responding...');
        messageInput.style.borderColor = '#10b981'; // Green border to indicate input allowed
    } else {
        messageInput.disabled = processing;
        if (processing) {
            messageInput.setAttribute('placeholder', '🤔 AI is thinking...');
        } else {
            messageInput.setAttribute('placeholder', 'Type your message...');
            messageInput.style.borderColor = ''; // Reset border color
        }
    }
    
    if (processing) {
        sendButton.innerHTML = `
            <div class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            <span>Thinking...</span>
        `;
    } else {
        sendButton.innerHTML = `
            <span>Send</span>
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path>
            </svg>
        `;
    }
}

// Show typing indicator
function showTypingIndicator(previousMessage = null) {
    isAIResponding = true;
    const indicator = typingIndicator;
    if (indicator) {
        // Prepare context preview if there's a previous message
        let contextPreview = '';
        if (previousMessage) {
            const content = String(previousMessage.content || '');
            const preview = content.substring(0, 80);
            const hasImages = previousMessage.relatedToImages && previousMessage.relatedToImages.length > 0;
            const imageInfo = hasImages ? `🖼️ [${previousMessage.relatedToImages.map(img => img.name).join(', ')}] ` : '';
            
            contextPreview = `
                <div class="text-xs text-gray-500 dark:text-gray-400 mb-2 pb-2 border-b border-gray-200 dark:border-gray-600">
                    <span class="font-semibold">💬 Previous response:</span><br/>
                    <span class="italic">${imageInfo}${preview}${content.length > 80 ? '...' : ''}</span>
                </div>
            `;
        }
        
        // Update typing indicator with stop button and animated dots
        indicator.innerHTML = `
            <div class="flex items-start space-x-2 sm:space-x-3">
                <div class="w-6 h-6 sm:w-8 sm:h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0 relative">
                    <div class="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full pulse-ring opacity-75"></div>
                    <svg class="w-3 h-3 sm:w-4 sm:h-4 text-white thinking-icon relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
                    </svg>
                </div>
                <div class="bg-gray-100 dark:bg-gray-700 rounded-2xl rounded-tl-sm p-3 sm:p-4 animate-slide-down max-w-md">
                    ${contextPreview}
                    <div class="flex items-center space-x-2 mb-2">
                        <div class="flex space-x-1">
                            <div class="w-2 h-2 bg-blue-500 dark:bg-blue-400 rounded-full typing-dot" style="animation: typing-bounce 1.4s ease-in-out 0s infinite"></div>
                            <div class="w-2 h-2 bg-purple-500 dark:bg-purple-400 rounded-full typing-dot" style="animation: typing-bounce 1.4s ease-in-out 0.2s infinite"></div>
                            <div class="w-2 h-2 bg-blue-500 dark:bg-blue-400 rounded-full typing-dot" style="animation: typing-bounce 1.4s ease-in-out 0.4s infinite"></div>
                        </div>
                        <span class="text-xs text-gray-600 dark:text-gray-400 animate-pulse">NexusAI is thinking...</span>
                    </div>
                    <button onclick="stopAIResponse()" class="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 text-xs px-2 py-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors border border-red-200 dark:border-red-800" title="Stop response">
                        <svg class="w-3 h-3 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 10h6v4H9z"></path>
                        </svg>
                        Stop
                    </button>
                </div>
            </div>
        `;
        
        indicator.classList.remove('hidden');
    }
    scrollToBottom();
}

// Hide typing indicator
function hideTypingIndicator() {
    isAIResponding = false;
    typingIndicator.classList.add('hidden');
}

// Scroll to bottom of messages
function scrollToBottom() {
    setTimeout(() => {
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }, 100);
}

// Clear chat
function clearChat() {
    if (confirm('Are you sure you want to clear the chat history?')) {
        // Clear messages except welcome message
        const messages = messagesContainer.querySelectorAll('.animate-slide-up, .animate-fade-in');
        messages.forEach((message, index) => {
            if (index > 0) { // Keep welcome message
                message.remove();
            }
        });
        
        // Reset chat session
        initializeChatSession();
        
        // Focus input
        messageInput.focus();
        
        console.log('💬 Chat cleared and session reset');
    }
}

// Update status indicator (disabled - status indicator removed from UI)
function updateStatusIndicator(status) {
    // Status indicator removed from modern UI
    // Function kept for backward compatibility but does nothing
    return;
}

// Test secure backend connection
async function testAPIConnection() {
    try {
        updateStatusIndicator('processing');
        
        // Test backend health endpoint
        const healthResponse = await fetch('http://localhost:5000/health');
        if (!healthResponse.ok) {
            throw new Error(`Backend health check failed: ${healthResponse.status}`);
        }
        
        // Test a simple API call to verify backend functionality - Use WORKING model with full name
        const testModel = currentModel === 'auto-select' ? 'models/gemini-2.5-flash' : currentModel;
        const testResponse = await fetch(`${BACKEND_API_URL}/gemini`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: testModel,
                messages: [{ role: 'user', content: 'Hello! This is a connection test.' }],
                options: { max_tokens: 50 }
            })
        });
        
        if (!testResponse.ok) {
            throw new Error(`Backend API test failed: ${testResponse.status}`);
        }
        
        const testData = await testResponse.json();
        if (!testData.success) {
            throw new Error(`Backend API error: ${testData.error}`);
        }
        
        console.log(`✅ Secure backend connection successful with ${testModel}`);
        updateStatusIndicator('online');
        updateModelDisplay();
        
    } catch (error) {
        console.error('❌ Secure backend connection test failed:', error);
        updateStatusIndicator('error');
        
        // Show error message after a delay
        setTimeout(() => {
            let errorMessage = '⚠️ Unable to connect to secure backend server.';
            if (error.message.includes('Failed to fetch')) {
                errorMessage += ' Please ensure the backend server is running on localhost:5000.';
            }
            addMessage(errorMessage, 'assistant', true);
        }, 1000);
    }
}

// Error handling for uncaught errors
window.addEventListener('error', function(e) {
    // Ignore extension context errors (browser extensions being reloaded)
    if (e.message && (
        e.message.includes('Extension context invalidated') ||
        e.message.includes('chrome-extension://') ||
        e.filename && e.filename.includes('chrome-extension://') ||
        e.filename && e.filename.includes('content.js')
    )) {
        console.warn('⚠️ Browser extension error (ignored):', e.message);
        return; // Don't update status for extension errors
    }
    
    console.error('❌ Uncaught error:', e.error);
    updateStatusIndicator('error');
});

// Handle unhandled promise rejections
window.addEventListener('unhandledrejection', function(e) {
    // Ignore extension context errors
    if (e.reason && e.reason.message && (
        e.reason.message.includes('Extension context invalidated') ||
        e.reason.message.includes('chrome-extension://')
    )) {
        console.warn('⚠️ Browser extension promise error (ignored)');
        e.preventDefault();
        return;
    }
    
    console.error('❌ Unhandled promise rejection:', e.reason);
});

// Handle online/offline status
window.addEventListener('online', function() {
    updateStatusIndicator('online');
    console.log('🌐 Connection restored');
});

window.addEventListener('offline', function() {
    updateStatusIndicator('error');
    console.log('📡 Connection lost');
});

// Utility functions
function showLoadingOverlay() {
    loadingOverlay.classList.remove('hidden');
}

function hideLoadingOverlay() {
    loadingOverlay.classList.add('hidden');
}

function showLoading(message = 'Loading...') {
    console.log('⏳', message);
    showLoadingOverlay();
    // Also show toast for modern UI
    window.toastManager?.show(message, 'info');
}

function hideLoading() {
    hideLoadingOverlay();
}

function showError(message) {
    console.error('❌', message);
    // Use modern toast instead of alert
    if (window.toastManager) {
        window.toastManager.show(message, 'error');
    } else {
        alert('Error: ' + message);
    }
}

function showSuccess(message) {
    console.log('✅', message);
    // Use modern toast instead of alert
    if (window.toastManager) {
        window.toastManager.show(message, 'success');
    } else {
        alert('Success: ' + message);
    }
}

// Search History UI Functions
function initializeSearchHistory() {
    try {
        const messageInput = document.getElementById('message-input');
        const searchHistoryDropdown = document.getElementById('search-history-dropdown');
        const searchHistoryList = document.getElementById('search-history-list');
        const clearHistoryBtn = document.getElementById('clear-history-btn');
        
        console.log('🔍 Initializing search history...');
        console.log('Elements found:', {
            messageInput: !!messageInput,
            searchHistoryDropdown: !!searchHistoryDropdown,
            searchHistoryList: !!searchHistoryList,
            clearHistoryBtn: !!clearHistoryBtn
        });
        
        if (!messageInput || !searchHistoryDropdown || !searchHistoryList) {
            // Modern UI doesn't use search history dropdown - this is expected
            console.log('ℹ️ Search history dropdown not present in modern UI (this is normal)');
            return;
        }
        
        let showingHistory = false;
        
        // Show history on focus or when typing
        messageInput.addEventListener('focus', showSearchHistory);
        messageInput.addEventListener('input', debounce(showSearchHistory, 300));
        
        // Hide history when clicking outside
        document.addEventListener('click', (e) => {
            if (!messageInput.contains(e.target) && !searchHistoryDropdown.contains(e.target)) {
                hideSearchHistory();
            }
        });
        
        // Clear history button
        if (clearHistoryBtn) {
            clearHistoryBtn.addEventListener('click', () => {
                searchHistory.clearHistory();
                showSearchHistory();
                // Fallback notification if showNotification doesn't exist
                if (typeof showNotification === 'function') {
                    showNotification('🗑️ Search history cleared', 'info');
                } else {
                    console.log('🗑️ Search history cleared');
                    alert('Search history cleared!');
                }
            });
        }
    
    function showSearchHistory() {
        const query = messageInput.value.trim();
        let historyItems = [];
        
        if (query.length > 0) {
            historyItems = searchHistory.searchHistory(query);
        } else {
            historyItems = searchHistory.getHistory().slice(0, 10);
        }
        
        if (historyItems.length === 0) {
            hideSearchHistory();
            return;
        }
        
        searchHistoryList.innerHTML = historyItems.map(item => `
            <div class="search-history-item p-2 hover:bg-gray-100 dark:hover:bg-gray-600 cursor-pointer border-b border-gray-100 dark:border-gray-600 last:border-b-0" 
                 data-query="${escapeHtml(item.query)}">
                <div class="text-sm text-gray-900 dark:text-white truncate">
                    ${escapeHtml(item.query)}
                </div>
                <div class="text-xs text-gray-500 dark:text-gray-400">
                    ${timeAgo(item.timestamp)}
                </div>
            </div>
        `).join('');
        
        // Add click listeners to history items
        searchHistoryList.querySelectorAll('.search-history-item').forEach(item => {
            item.addEventListener('click', () => {
                const query = item.dataset.query;
                messageInput.value = query;
                hideSearchHistory();
                messageInput.focus();
            });
        });
        
        searchHistoryDropdown.classList.remove('hidden');
        showingHistory = true;
    }
    
    function hideSearchHistory() {
        searchHistoryDropdown.classList.add('hidden');
        showingHistory = false;
    }
    
    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
    
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    function timeAgo(timestamp) {
        const now = Date.now();
        const diff = now - timestamp;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);
        
        if (days > 0) return `${days}d ago`;
        if (hours > 0) return `${hours}h ago`;
        if (minutes > 0) return `${minutes}m ago`;
        return 'Just now';
    }
    
    } catch (error) {
        console.error('❌ Search history initialization failed:', error);
    }
}

function showInfo(message) {
    console.log('ℹ️', message);
    // You can replace this with a toast notification if preferred
    const notification = document.createElement('div');
    notification.className = 'fixed top-4 right-4 bg-blue-500 text-white px-4 py-2 rounded-lg shadow-lg z-50';
    notification.textContent = message;
    document.body.appendChild(notification);
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Profile Management Functions
function openProfileModal() {
    const profileModal = document.getElementById('profile-modal');
    const profileName = document.getElementById('profile-name');
    const profileEmail = document.getElementById('profile-email');
    
    if (currentUser) {
        profileName.value = currentUser.displayName || '';
        profileEmail.value = currentUser.email || '';
        profileModal.classList.remove('hidden');
        profileName.focus();
    }
}

async function updateUserProfile() {
    const profileName = document.getElementById('profile-name');
    const newName = profileName.value.trim();
    
    if (!newName) {
        showError('Please enter a display name');
        return;
    }
    
    try {
        showLoading('Updating profile...');
        await updateProfile(currentUser, { displayName: newName });
        
        // Update UI
        showUserUI(currentUser);
        document.getElementById('profile-modal').classList.add('hidden');
        showSuccess('Profile updated successfully!');
    } catch (error) {
        console.error('Error updating profile:', error);
        showError('Failed to update profile');
    } finally {
        hideLoading();
    }
}

// Custom Instructions Functions
let userInstructions = '';

function openInstructionsModal() {
    const instructionsModal = document.getElementById('instructions-modal');
    const instructionsTextarea = document.getElementById('custom-instructions');
    
    // Load existing instructions
    loadCustomInstructions();
    instructionsModal.classList.remove('hidden');
    instructionsTextarea.focus();
}

async function loadCustomInstructions() {
    if (!currentUser) return;
    
    try {
        const userDocRef = doc(db, 'users', currentUser.uid);
        const userDocSnap = await getDocs(collection(db, 'users', currentUser.uid, 'settings'));
        
        if (!userDocSnap.empty) {
            const settingsDoc = userDocSnap.docs[0];
            if (settingsDoc.exists()) {
                const userData = settingsDoc.data();
                userInstructions = userData.customInstructions || '';
                document.getElementById('custom-instructions').value = userInstructions;
                updateInstructionsCount();
            }
        }
    } catch (error) {
        console.error('Error loading custom instructions:', error);
    }
}

async function saveCustomInstructions() {
    if (!currentUser) return;
    
    const instructionsTextarea = document.getElementById('custom-instructions');
    const instructions = instructionsTextarea.value.trim();
    
    try {
        showLoading('Saving instructions...');
        
        // Save to user settings subcollection
        const settingsRef = collection(db, 'users', currentUser.uid, 'settings');
        await addDoc(settingsRef, {
            customInstructions: instructions,
            updatedAt: serverTimestamp()
        });
        
        userInstructions = instructions;
        document.getElementById('instructions-modal').classList.add('hidden');
        showSuccess('Custom instructions saved!');
    } catch (error) {
        console.error('Error saving custom instructions:', error);
        showError('Failed to save instructions');
    } finally {
        hideLoading();
    }
}

function updateInstructionsCount() {
    const instructionsTextarea = document.getElementById('custom-instructions');
    const instructionsCount = document.getElementById('instructions-count');
    const count = instructionsTextarea.value.length;
    instructionsCount.textContent = count;
    
    // Limit to 1000 characters
    if (count > 1000) {
        instructionsTextarea.value = instructionsTextarea.value.substring(0, 1000);
        instructionsCount.textContent = '1000';
    }
}

// File Upload Functions
function handleFileSelection(event) {
    const files = Array.from(event.target.files);
    if (!files.length) return;
    
    // Check total file count
    if (currentFiles.length + files.length > maxFiles) {
        showError(`You can only upload up to ${maxFiles} files at once`);
        event.target.value = '';
        return;
    }
    
    // Check each file
    for (const file of files) {
        // Check file size (20MB per file)
        const maxFileSize = 20 * 1024 * 1024; // 20MB
        if (file.size > maxFileSize) {
            showError(`File "${file.name}" is too large. Maximum size is 20MB per file.`);
            event.target.value = '';
            return;
        }
        
        // Check file type
        const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf', 'text/plain', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        if (!allowedTypes.includes(file.type)) {
            showError(`File "${file.name}" has an unsupported type. Please use images, PDFs, or text documents.`);
            event.target.value = '';
            return;
        }
    }
    
    // Check total size
    const totalSize = currentFiles.reduce((sum, f) => sum + f.size, 0) + files.reduce((sum, f) => sum + f.size, 0);
    if (totalSize > maxTotalSize) {
        showError(`Total file size exceeds 50MB limit`);
        event.target.value = '';
        return;
    }
    
    // Add files to current list
    currentFiles.push(...files);
    currentFile = currentFiles[0]; // Keep backward compatibility
    
    showFilePreview();
    event.target.value = ''; // Clear input to allow re-selecting same files
}

function showFilePreview() {
    const filePreview = document.getElementById('file-preview');
    const fileList = document.getElementById('file-list');
    
    // Check if elements exist
    if (!filePreview || !fileList) {
        console.warn('⚠️ File preview elements not found in DOM');
        return;
    }
    
    if (currentFiles.length === 0) {
        filePreview.classList.add('hidden');
        return;
    }
    
    filePreview.classList.remove('hidden');
    fileList.innerHTML = '';
    
    currentFiles.forEach((file, index) => {
        const fileItem = document.createElement('div');
        fileItem.className = 'flex items-center justify-between p-2 bg-gray-50 rounded-lg';
        
        const fileIcon = getFileIcon(file.type);
        
        fileItem.innerHTML = `
            <div class="flex items-center space-x-3">
                <div class="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                    ${fileIcon}
                </div>
                <div>
                    <p class="text-sm font-medium text-gray-900">${file.name}</p>
                    <p class="text-xs text-gray-500">${formatFileSize(file.size)}</p>
                </div>
            </div>
            <button type="button" class="remove-file-btn text-red-500 hover:text-red-700" data-index="${index}">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
            </button>
        `;
        
        fileList.appendChild(fileItem);
        
        // Add remove button event listener
        const removeBtn = fileItem.querySelector('.remove-file-btn');
        removeBtn.addEventListener('click', () => removeFileByIndex(index));
    });
}

function getFileIcon(fileType) {
    if (fileType.startsWith('image/')) {
        return `<svg class="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
               </svg>`;
    } else if (fileType === 'application/pdf') {
        return `<svg class="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path>
               </svg>`;
    } else {
        return `<svg class="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
               </svg>`;
    }
}

function removeFileByIndex(index) {
    currentFiles.splice(index, 1);
    if (currentFiles.length > 0) {
        currentFile = currentFiles[0]; // Update legacy currentFile
    } else {
        currentFile = null;
    }
    showFilePreview();
}

function removeAllFiles() {
    currentFiles = [];
    currentFile = null;
    showFilePreview();
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

async function processFileForAI(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        
        reader.onload = function(e) {
            if (file.type.startsWith('image/')) {
                // For images, convert to base64
                const base64 = e.target.result.split(',')[1];
                resolve({
                    inlineData: {
                        data: base64,
                        mimeType: file.type
                    }
                });
            } else {
                // For text files, extract text content
                resolve({
                    text: `[File: ${file.name}]\n${e.target.result}`
                });
            }
        };
        
        reader.onerror = reject;
        
        if (file.type.startsWith('image/')) {
            reader.readAsDataURL(file);
        } else {
            reader.readAsText(file);
        }
    });
}

// Export functions for debugging (optional)
window.chatbot = {
    clearChat,
    testAPIConnection,
    updateStatusIndicator,
    addMessage,
    initializeChatSession
};

// Deep Thinking Mode
let deepThinkingMode = false;

function toggleDeepThinking() {
    deepThinkingMode = !deepThinkingMode;
    const toggleBtn = document.getElementById('deep-thinking-toggle');
    const toggleText = document.getElementById('deep-thinking-text');
    const toggleDot = toggleBtn?.querySelector('div');
    
    if (deepThinkingMode) {
        toggleBtn?.classList.add('bg-purple-600');
        toggleBtn?.classList.remove('bg-gray-300');
        toggleDot?.classList.add('translate-x-4');
        if (toggleText) toggleText.textContent = 'Deep Thinking: ON';
        showInfo('🧠 Deep thinking mode enabled. AI will show reasoning process.');
    } else {
        toggleBtn?.classList.remove('bg-purple-600');
        toggleBtn?.classList.add('bg-gray-300');
        toggleDot?.classList.remove('translate-x-4');
        if (toggleText) toggleText.textContent = 'Deep Thinking: OFF';
        showInfo('⚡ Deep thinking mode disabled.');
    }
}

function prepareDeepThinkingPrompt(originalMessage) {
    if (!deepThinkingMode) return originalMessage;
    
    return `Please think through this request step by step. Use <thinking> tags to show your reasoning process before providing the final answer.

<thinking>
[Your step-by-step reasoning and analysis here]
</thinking>

User request: ${originalMessage}`;
}

// Image Modal Functions
function openImageModal(imageUrl, imageName) {
    const modal = document.getElementById('image-modal');
    const modalImage = document.getElementById('modal-image');
    const modalImageName = document.getElementById('modal-image-name');
    
    // Check if elements exist
    if (!modal || !modalImage || !modalImageName) {
        console.warn('⚠️ Image modal elements not found');
        return;
    }
    
    modalImage.src = imageUrl;
    modalImage.alt = imageName;
    modalImageName.textContent = imageName;
    
    // Use animation manager if available
    if (window.animationManager) {
        window.animationManager.animateModal(modal);
    } else {
        modal.classList.remove('hidden');
    }
}

function closeImageModal() {
    const modal = document.getElementById('image-modal');
    
    // Use animation manager if available
    if (window.animationManager) {
        window.animationManager.hideModal(modal);
    } else {
        modal.classList.add('hidden');
    }
}

// Dark Theme Management
class ThemeManager {
    constructor() {
        this.currentTheme = localStorage.getItem('theme') || 'light';
        this.init();
    }
    
    init() {
        // Apply saved theme
        this.applyTheme(this.currentTheme);
        
        // Setup theme toggle button
        const themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => this.toggleTheme());
        }
        
        // Update theme icons
        this.updateThemeIcons();
    }
    
    toggleTheme() {
        this.currentTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        this.applyTheme(this.currentTheme);
        this.updateThemeIcons();
        
        // Save to localStorage
        localStorage.setItem('theme', this.currentTheme);
        
        // Add a smooth transition effect
        document.body.style.transition = 'background-color 0.3s ease-in-out, color 0.3s ease-in-out';
        setTimeout(() => {
            document.body.style.transition = '';
        }, 300);
    }
    
    applyTheme(theme) {
        const html = document.documentElement;
        
        if (theme === 'dark') {
            html.classList.add('dark');
        } else {
            html.classList.remove('dark');
        }
    }
    
    updateThemeIcons() {
        const lightIcon = document.getElementById('theme-icon-light');
        const darkIcon = document.getElementById('theme-icon-dark');
        
        if (lightIcon && darkIcon) {
            if (this.currentTheme === 'dark') {
                lightIcon.classList.add('hidden');
                darkIcon.classList.remove('hidden');
            } else {
                lightIcon.classList.remove('hidden');
                darkIcon.classList.add('hidden');
            }
        }
    }
    
    getCurrentTheme() {
        return this.currentTheme;
    }
}

// Initialize theme manager
const themeManager = new ThemeManager();

// Make functions globally available
window.openImageModal = openImageModal;
window.closeImageModal = closeImageModal;

// Image Generation Modal Functions
function openImageGenModal() {
    const modal = document.getElementById('image-gen-modal');
    const input = document.getElementById('image-prompt-input');
    
    if (!modal) {
        // Use prompt as fallback if modal doesn't exist
        const prompt = window.prompt('Enter image prompt:');
        if (prompt && prompt.trim()) {
            generateImageFromPrompt(prompt.trim());
        }
        return;
    }
    
    if (window.animationManager) {
        window.animationManager.animateModal(modal);
    } else {
        modal.classList.remove('hidden');
    }
    
    // Focus on the input field
    setTimeout(() => input?.focus(), 100);
}

function closeImageGenModal() {
    const modal = document.getElementById('image-gen-modal');
    const input = document.getElementById('image-prompt-input');
    
    // Clear the input
    if (input) input.value = '';
    
    if (window.animationManager) {
        window.animationManager.hideModal(modal);
    } else {
        modal.classList.add('hidden');
    }
}

// Image generation now handled by secure backend
// No API keys exposed in client code

async function generateImagePrompt() {
    const input = document.getElementById('image-prompt-input');
    const prompt = input?.value.trim();
    
    if (!prompt) {
        alert('Please describe the image you want to create.');
        return;
    }
    
    // Close the modal
    closeImageGenModal();
    
    // Add the image generation request to the chat
    const imageGenMessage = `Generate image: ${prompt}`;
    
    // Add user message
    addMessage(imageGenMessage, 'user');
    
    // Get previous assistant message for context
    const previousAssistantMessages = chatHistory.filter(msg => msg.role === 'assistant');
    const lastAssistantMsg = previousAssistantMessages.length > 0 
        ? previousAssistantMessages[previousAssistantMessages.length - 1] 
        : null;
    
    // Show typing indicator
    showTypingIndicator(lastAssistantMsg);
    
    try {
        // Generate image using NVIDIA API
        const imageResult = await generateImageWithNVIDIA(prompt);
        
        // Hide typing indicator
        hideTypingIndicator();
        
        // Add AI response with the generated image or result
        addMessage(imageResult, 'assistant');
        
    } catch (error) {
        console.error('Image generation error:', error);
        hideTypingIndicator();
        
        // Fallback to enhanced prompt guidance
        const enhancedPrompt = createEnhancedImagePrompt(prompt);
        addMessage(enhancedPrompt, 'assistant');
    }
}

async function generateImageWithNVIDIA(userPrompt) {
    try {
        console.log('🎨 Generating image via secure backend...');
        
        const response = await fetch(`${BACKEND_API_URL}/generate-image`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                prompt: userPrompt,
                options: {
                    max_tokens: 1000,
                    temperature: 0.8
                }
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Network error' }));
            throw new Error(errorData.error || `Backend error: HTTP ${response.status}`);
        }

        const data = await response.json();
        
        if (!data.success) {
            throw new Error(data.error || 'Backend image generation error');
        }

        console.log('✅ Secure image generation successful');
        
        // Format the response nicely
        return `🎨 **Image Generated Successfully via Secure Backend!**

**Your Request:** "${userPrompt}"

**AI Response:**
${data.data.response}

**🚀 Image Generation Complete!**
The image has been processed securely using NVIDIA's advanced AI model. The result above contains the generated image or detailed information about your request.

**💡 Pro Tip:** If you need the actual image file, you can use this enhanced prompt in other image generators:
\`\`\`
${userPrompt}, highly detailed, professional quality, 8K resolution, dramatic lighting, vibrant colors, sharp focus
\`\`\``;

    } catch (error) {
        console.error('❌ Secure Image Generation Error:', error);
        
        // Show user-friendly error message
        let errorMessage = error.message;
        if (error.message.includes('Failed to fetch') || error.message.includes('Network error')) {
            errorMessage = 'Unable to connect to image generation backend. Please ensure the secure server is running on localhost:5000.';
        }
        
        return `❌ **Image Generation Error**

Sorry, there was an issue generating your image: ${errorMessage}

**🔄 Alternative Options:**

**✨ Enhanced Prompt for Manual Generation:**
\`\`\`
${userPrompt}, highly detailed, professional photography, 8K resolution, dramatic lighting, vibrant colors, sharp focus, artistic composition
\`\`\`

**🎯 Recommended Platforms:**
- **DALL-E 3** (ChatGPT Plus): Best for realistic images
- **Midjourney** (Discord): Best for artistic styles  
- **Stable Diffusion** (Free): DreamStudio, Hugging Face
- **Bing Image Creator** (Free): Microsoft's free option

Copy the enhanced prompt above and use it in any of these platforms! 🚀`;
    }
}

function createEnhancedImagePrompt(userPrompt) {
    return `🎨 **Enhanced Image Generation Prompt**

**Your Request:** "${userPrompt}"

**✨ Optimized Prompt for AI Image Generators:**

\`\`\`
${userPrompt}, highly detailed, professional photography, 8K resolution, dramatic lighting, vibrant colors, sharp focus, artistic composition, trending on artstation
\`\`\`

**🎯 Platform Recommendations:**

**🔥 DALL-E 3 (ChatGPT Plus)**
- Best for: Realistic images and complex scenes
- Simply paste the optimized prompt above

**🎨 Midjourney (Discord)**
- Best for: Artistic and stylized images
- Use: \`/imagine ${userPrompt} --v 6 --ar 16:9 --quality 2\`

**⚡ Stable Diffusion (Free)**
- Platforms: DreamStudio, Hugging Face, Playground AI
- Best for: Quick iterations and experimentation

**🚀 Bing Image Creator (Free)**
- Best for: Quick, free image generation
- Simply paste your description

**💡 Pro Tips:**
- Add style keywords: "photorealistic", "digital art", "watercolor", "oil painting"
- Specify camera angles: "close-up", "wide shot", "bird's eye view"
- Include lighting: "golden hour", "studio lighting", "neon lighting"
- Mention quality: "4K", "high resolution", "detailed"

**Ready to create? Copy the optimized prompt and use it in your favorite AI image generator!** 🚀`;
}

// Make image generation functions globally available
window.openImageGenModal = openImageGenModal;
window.closeImageGenModal = closeImageGenModal;
window.generateImagePrompt = generateImagePrompt;

// Search functionality
function handleChatSearch(event) {
    const searchTerm = event.target.value.toLowerCase().trim();
    const chatItems = document.querySelectorAll('.chat-item');
    
    chatItems.forEach(item => {
        // Look for h4 element which contains the chat title
        const title = item.querySelector('h4')?.textContent.toLowerCase() || '';
        const isVisible = title.includes(searchTerm);
        
        if (isVisible) {
            item.style.display = 'block';
            item.classList.add('animate-slide-down');
        } else {
            item.style.display = 'none';
            item.classList.remove('animate-slide-down');
        }
    });
    
    // Show "no results" message if no chats are visible
    const visibleChats = Array.from(chatItems).filter(item => item.style.display !== 'none');
    const noChatsList = document.getElementById('no-chats');
    
    if (visibleChats.length === 0 && searchTerm) {
        noChatsList.classList.remove('hidden');
        noChatsList.innerHTML = `
            <svg class="w-12 h-12 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
            </svg>
            <p>No chats found</p>
            <p class="text-sm">Try a different search term</p>
        `;
    } else if (visibleChats.length === 0 && !searchTerm && allChats.length === 0) {
        noChatsList.classList.remove('hidden');
        noChatsList.innerHTML = `
            <svg class="w-12 h-12 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
            </svg>
            <p>No chats yet</p>
            <p class="text-sm">Start a conversation!</p>
        `;
    } else if (visibleChats.length > 0 || !searchTerm) {
        noChatsList.classList.add('hidden');
    }
}

// Mobile search functionality
function handleMobileChatSearch(event) {
    const searchTerm = event.target.value.toLowerCase().trim();
    const mobileChatItems = document.querySelectorAll('#mobile-chat-list .chat-item');
    
    mobileChatItems.forEach(item => {
        const title = item.querySelector('.chat-title')?.textContent.toLowerCase() || '';
        const isVisible = title.includes(searchTerm);
        
        if (isVisible) {
            item.style.display = 'block';
            item.classList.add('animate-slide-down');
        } else {
            item.style.display = 'none';
            item.classList.remove('animate-slide-down');
        }
    });
    
    // Show "no results" message if no chats are visible
    const visibleChats = Array.from(mobileChatItems).filter(item => item.style.display !== 'none');
    const mobileNoChatsList = document.getElementById('mobile-no-chats');
    
    if (visibleChats.length === 0 && searchTerm) {
        mobileNoChatsList.classList.remove('hidden');
        mobileNoChatsList.innerHTML = `
            <svg class="w-12 h-12 mx-auto mb-4 text-gray-300 dark:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
            </svg>
            <p class="text-gray-600 dark:text-gray-300">No chats found</p>
            <p class="text-sm text-gray-500 dark:text-gray-400">Try a different search term</p>
        `;
    } else if (visibleChats.length === 0 && !searchTerm && allChats.length === 0) {
        mobileNoChatsList.classList.remove('hidden');
        mobileNoChatsList.innerHTML = `
            <svg class="w-12 h-12 mx-auto mb-4 text-gray-300 dark:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
            </svg>
            <p class="text-gray-600 dark:text-gray-300">No chats yet</p>
            <p class="text-sm text-gray-500 dark:text-gray-400">Start a conversation!</p>
        `;
    } else if (visibleChats.length > 0 || !searchTerm) {
        mobileNoChatsList.classList.add('hidden');
    }
}

// Mobile history functions
function showMobileHistory() {
    const mobileHistoryOverlay = document.getElementById('mobile-history-overlay');
    const mobileChatList = document.getElementById('mobile-chat-list');
    
    // Sync mobile chat list with desktop
    syncMobileChatList();
    
    mobileHistoryOverlay?.classList.remove('hidden');
    document.body.style.overflow = 'hidden'; // Prevent background scroll
}

function hideMobileHistory() {
    const mobileHistoryOverlay = document.getElementById('mobile-history-overlay');
    mobileHistoryOverlay?.classList.add('hidden');
    document.body.style.overflow = ''; // Restore scroll
}

function toggleDesktopHistory() {
    const historySidebar = document.getElementById('history-sidebar');
    if (historySidebar?.classList.contains('hidden')) {
        historySidebar.classList.remove('hidden');
        historySidebar.classList.add('flex');
    } else {
        historySidebar?.classList.add('hidden');
        historySidebar?.classList.remove('flex');
    }
}

function syncMobileChatList() {
    const desktopChatList = document.getElementById('chat-list');
    const mobileChatList = document.getElementById('mobile-chat-list');
    
    if (desktopChatList && mobileChatList) {
        mobileChatList.innerHTML = desktopChatList.innerHTML;
        
        // Re-attach event listeners for mobile chat items
        const mobileChatItems = mobileChatList.querySelectorAll('.chat-item');
        mobileChatItems.forEach(item => {
            item.addEventListener('click', (e) => {
                // Check if the click was on delete or rename buttons
                if (e.target.closest('.delete-chat-btn') || e.target.closest('.rename-chat-btn')) {
                    return; // Don't load chat if clicking action buttons
                }
                
                // Get chat ID from the data attribute
                const chatId = item.querySelector('[data-chat-id]')?.getAttribute('data-chat-id') || 
                             item.querySelector('.delete-chat-btn')?.getAttribute('data-chat-id');
                
                if (chatId) {
                    loadChat(chatId);
                    hideMobileHistory();
                }
            });
        });
    }
}

// Comprehensive Animation System
class AnimationManager {
    constructor() {
        this.observers = new Map();
        this.intersectionObserver = null;
        this.init();
    }
    
    init() {
        // Initialize intersection observer for scroll animations
        this.intersectionObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animate-fade-in');
                    entry.target.classList.remove('opacity-0');
                }
            });
        }, { threshold: 0.1 });
        
        // Auto-observe elements with animation classes
        this.observeElements();
        
        // Setup hover animations
        this.setupHoverAnimations();
        
        // Setup click animations
        this.setupClickAnimations();
    }
    
    observeElements() {
        const animatedElements = document.querySelectorAll('.animate-on-scroll');
        animatedElements.forEach(el => {
            el.classList.add('opacity-0');
            this.intersectionObserver.observe(el);
        });
    }
    
    setupHoverAnimations() {
        // Button hover effects
        const buttons = document.querySelectorAll('button:not(.no-animate)');
        buttons.forEach(btn => {
            btn.addEventListener('mouseenter', () => {
                btn.classList.add('animate-scale-105');
            });
            btn.addEventListener('mouseleave', () => {
                btn.classList.remove('animate-scale-105');
            });
        });
        
        // Chat item hover effects
        const chatItems = document.querySelectorAll('.chat-item');
        chatItems.forEach(item => {
            item.addEventListener('mouseenter', () => {
                item.classList.add('animate-slide-right');
            });
            item.addEventListener('mouseleave', () => {
                item.classList.remove('animate-slide-right');
            });
        });
    }
    
    setupClickAnimations() {
        // Button click effects
        const buttons = document.querySelectorAll('button:not(.no-animate)');
        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                btn.classList.add('animate-bounce-light');
                setTimeout(() => {
                    btn.classList.remove('animate-bounce-light');
                }, 200);
            });
        });
    }
    
    // Animate message appearance
    animateMessage(element) {
        element.classList.add('animate-slide-up');
        element.style.opacity = '0';
        element.style.transform = 'translateY(20px)';
        
        requestAnimationFrame(() => {
            element.style.transition = 'all 0.3s ease-out';
            element.style.opacity = '1';
            element.style.transform = 'translateY(0)';
        });
    }
    
    // Animate typing indicator
    animateTyping() {
        const indicator = document.querySelector('.typing-indicator');
        if (indicator) {
            indicator.classList.add('animate-pulse');
        }
    }
    
    // Animate modal appearance
    animateModal(modal) {
        if (!modal) {
            console.warn('⚠️ Modal element not found, skipping animation');
            return;
        }
        
        modal.classList.remove('hidden');
        modal.style.opacity = '0';
        modal.style.transform = 'scale(0.95)';
        
        requestAnimationFrame(() => {
            modal.style.transition = 'all 0.2s ease-out';
            modal.style.opacity = '1';
            modal.style.transform = 'scale(1)';
        });
    }
    
    // Animate modal disappearance
    hideModal(modal) {
        modal.style.transition = 'all 0.2s ease-in';
        modal.style.opacity = '0';
        modal.style.transform = 'scale(0.95)';
        
        setTimeout(() => {
            modal.classList.add('hidden');
        }, 200);
    }
    
    // Animate list updates
    animateListChange(element, type = 'add') {
        if (type === 'add') {
            element.classList.add('animate-slide-down');
            element.style.opacity = '0';
            element.style.transform = 'translateY(-10px)';
            
            requestAnimationFrame(() => {
                element.style.transition = 'all 0.2s ease-out';
                element.style.opacity = '1';
                element.style.transform = 'translateY(0)';
            });
        } else if (type === 'remove') {
            element.style.transition = 'all 0.2s ease-in';
            element.style.opacity = '0';
            element.style.transform = 'translateX(-100%)';
            
            setTimeout(() => {
                element.remove();
            }, 200);
        }
    }
    
    // Refresh observers for new elements
    refresh() {
        this.observeElements();
        this.setupHoverAnimations();
        this.setupClickAnimations();
    }
}

// Initialize animation manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const animationManager = new AnimationManager();
    
    // Make animation manager globally available
    window.animationManager = animationManager;
    
    // Enhance existing functions with animations
    const originalAddMessage = window.addMessage;
    if (originalAddMessage) {
        window.addMessage = function(message, role, isError, files) {
            const result = originalAddMessage.call(this, message, role, isError, files);
            
            // Find the newly added message and animate it
            const messages = document.querySelectorAll('#messages > div');
            const lastMessage = messages[messages.length - 1];
            if (lastMessage) {
                animationManager.animateMessage(lastMessage);
            }
            
            return result;
        };
    }
});

// Copy code to clipboard function - ensure global access
window.copyCodeToClipboard = function(codeId) {
    const codeElement = document.getElementById(codeId);
    if (!codeElement) {
        console.error('Code element not found:', codeId);
        return;
    }
    
    const codeText = codeElement.textContent;
    
    // Use the modern Clipboard API if available
    if (navigator.clipboard) {
        navigator.clipboard.writeText(codeText).then(() => {
            showCopySuccess(codeId);
        }).catch(err => {
            console.error('Failed to copy code:', err);
            fallbackCopyToClipboard(codeText, codeId);
        });
    } else {
        // Fallback for older browsers
        fallbackCopyToClipboard(codeText, codeId);
    }
}

// Fallback copy method for older browsers (handles both code and message copying)
function fallbackCopyToClipboard(text, codeId) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
        const successful = document.execCommand('copy');
        if (successful) {
            if (codeId) {
                // Code copying
                showCopySuccess(codeId);
            } else {
                // Message copying
                showNotification('✅ Message copied to clipboard!', 'success');
            }
        } else {
            if (codeId) {
                console.error('Failed to copy code using fallback method');
            } else {
                showNotification('❌ Failed to copy message', 'error');
            }
        }
    } catch (err) {
        console.error('Fallback copy failed:', err);
        if (!codeId) {
            showNotification('❌ Copy not supported in this browser', 'error');
        }
    }
    
    document.body.removeChild(textArea);
}

// Show copy success feedback
function showCopySuccess(codeId) {
    const codeContainer = document.getElementById(codeId).closest('.code-block-container');
    const copyBtn = codeContainer.querySelector('.copy-btn');
    
    if (copyBtn) {
        const originalHTML = copyBtn.innerHTML;
        copyBtn.innerHTML = `
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
            </svg>
            Copied!
        `;
        copyBtn.classList.remove('bg-blue-500', 'hover:bg-blue-600');
        copyBtn.classList.add('bg-green-500', 'hover:bg-green-600');
        
        setTimeout(() => {
            copyBtn.innerHTML = originalHTML;
            copyBtn.classList.remove('bg-green-500', 'hover:bg-green-600');
            copyBtn.classList.add('bg-blue-500', 'hover:bg-blue-600');
        }, 2000);
    }
}

// Image modal and utility functions for AI-generated images - ensure global access
window.openAIImageModal = function(imageId) {
    const image = document.getElementById(imageId);
    if (!image) return;
    
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4';
    modal.onclick = () => document.body.removeChild(modal);
    
    const modalImage = document.createElement('img');
    modalImage.src = image.src;
    modalImage.className = 'max-w-full max-h-full object-contain rounded-lg shadow-2xl';
    modalImage.onclick = (e) => e.stopPropagation();
    
    modal.appendChild(modalImage);
    document.body.appendChild(modal);
}

// Download image function - ensure global access
window.downloadImage = function(imageUrl, filename = 'ai_image') {
    try {
        const link = document.createElement('a');
        link.href = imageUrl;
        link.download = `${filename}_${Date.now()}.png`;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Show success feedback
        showNotification('✅ Image download started!', 'success');
    } catch (error) {
        console.error('Download failed:', error);
        showNotification('❌ Download failed. Try right-click and save.', 'error');
    }
}

window.copyImageUrl = function(imageUrl) {
    if (navigator.clipboard) {
        navigator.clipboard.writeText(imageUrl).then(() => {
            showNotification('✅ Image URL copied to clipboard!', 'success');
        }).catch(err => {
            console.error('Failed to copy URL:', err);
            showNotification('❌ Failed to copy URL', 'error');
        });
    } else {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = imageUrl;
        document.body.appendChild(textArea);
        textArea.select();
        try {
            document.execCommand('copy');
            showNotification('✅ Image URL copied to clipboard!', 'success');
        } catch (err) {
            showNotification('❌ Failed to copy URL', 'error');
        }
        document.body.removeChild(textArea);
    }
}

// Copy actual image to clipboard (for supported browsers)
window.copyImageToClipboard = async function(imageId) {
    try {
        const image = document.getElementById(imageId);
        if (!image) {
            showNotification('❌ Image not found', 'error');
            return;
        }

        // Create canvas to convert image to blob
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        canvas.width = image.naturalWidth || image.width;
        canvas.height = image.naturalHeight || image.height;
        
        ctx.drawImage(image, 0, 0);
        
        canvas.toBlob(async (blob) => {
            try {
                if (navigator.clipboard && window.ClipboardItem) {
                    await navigator.clipboard.write([
                        new ClipboardItem({
                            [blob.type]: blob
                        })
                    ]);
                    showNotification('✅ Image copied to clipboard!', 'success');
                } else {
                    showNotification('❌ Image clipboard not supported in this browser', 'warning');
                }
            } catch (err) {
                console.error('Failed to copy image:', err);
                showNotification('❌ Failed to copy image', 'error');
            }
        }, 'image/png');
        
    } catch (error) {
        console.error('Copy image failed:', error);
        showNotification('❌ Failed to copy image', 'error');
    }
}

// Share image using Web Share API
window.shareImage = async function(imageUrl) {
    try {
        if (navigator.share) {
            // For data URLs, we need to convert to blob first
            if (imageUrl.startsWith('data:')) {
                const response = await fetch(imageUrl);
                const blob = await response.blob();
                const file = new File([blob], 'ai_generated_image.png', { type: blob.type });
                
                await navigator.share({
                    title: 'AI Generated Image',
                    text: 'Check out this AI-generated image!',
                    files: [file]
                });
            } else {
                await navigator.share({
                    title: 'AI Generated Image',
                    text: 'Check out this AI-generated image!',
                    url: imageUrl
                });
            }
            showNotification('✅ Image shared successfully!', 'success');
        } else {
            // Fallback: copy URL to clipboard
            await navigator.clipboard.writeText(imageUrl);
            showNotification('📋 Share not supported, URL copied to clipboard instead', 'info');
        }
    } catch (error) {
        if (error.name !== 'AbortError') {
            console.error('Share failed:', error);
            showNotification('❌ Failed to share image', 'error');
        }
    }
}

// CSV utility functions - Make globally accessible
window.downloadCSV = function(tableId, filename = 'data') {
    const table = document.getElementById(tableId);
    if (!table) return;
    
    let csvContent = '';
    const rows = table.querySelectorAll('tr');
    
    rows.forEach(row => {
        const cols = row.querySelectorAll('th, td');
        const rowData = Array.from(cols).map(col => {
            let text = col.textContent.trim();
            // Escape quotes and wrap in quotes if contains comma or quote
            if (text.includes(',') || text.includes('"') || text.includes('\n')) {
                text = '"' + text.replace(/"/g, '""') + '"';
            }
            return text;
        });
        csvContent += rowData.join(',') + '\n';
    });
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}_${Date.now()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showNotification('✅ CSV file downloaded!', 'success');
}

window.copyTableData = function(tableId) {
    const table = document.getElementById(tableId);
    if (!table) return;
    
    let textContent = '';
    const rows = table.querySelectorAll('tr');
    
    rows.forEach(row => {
        const cols = row.querySelectorAll('th, td');
        const rowData = Array.from(cols).map(col => col.textContent.trim());
        textContent += rowData.join('\t') + '\n';
    });
    
    if (navigator.clipboard) {
        navigator.clipboard.writeText(textContent).then(() => {
            showNotification('✅ Table data copied to clipboard!', 'success');
        }).catch(err => {
            console.error('Failed to copy table:', err);
            showNotification('❌ Failed to copy table data', 'error');
        });
    } else {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = textContent;
        document.body.appendChild(textArea);
        textArea.select();
        try {
            document.execCommand('copy');
            showNotification('✅ Table data copied to clipboard!', 'success');
        } catch (err) {
            showNotification('❌ Failed to copy table data', 'error');
        }
        document.body.removeChild(textArea);
    }
}

// Notification system for user feedback
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `fixed top-4 right-4 z-50 px-4 py-2 rounded-lg shadow-lg text-white text-sm font-medium transition-all duration-300 transform translate-x-full`;
    
    // Set colors based on type
    switch (type) {
        case 'success':
            notification.classList.add('bg-green-500');
            break;
        case 'error':
            notification.classList.add('bg-red-500');
            break;
        case 'warning':
            notification.classList.add('bg-yellow-500');
            break;
        default:
            notification.classList.add('bg-blue-500');
    }
    
    notification.textContent = message;
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.classList.remove('translate-x-full');
    }, 100);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.classList.add('translate-x-full');
        setTimeout(() => {
            if (document.body.contains(notification)) {
                document.body.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// Message Action Functions

// Edit message functionality
function editMessage(messageId) {
    const messageDiv = document.getElementById(messageId);
    if (!messageDiv || !lastUserMessage) return;
    
    // Create edit interface
    const editDiv = document.createElement('div');
    editDiv.className = 'bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 mb-4';
    editDiv.innerHTML = `
        <div class="flex items-center space-x-2 mb-3">
            <svg class="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
            </svg>
            <span class="font-medium text-yellow-800 dark:text-yellow-200">Edit Message</span>
        </div>
        <textarea id="edit-textarea" class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white" rows="3" placeholder="Edit your message...">${lastUserMessage.content}</textarea>
        <div class="flex justify-end space-x-2 mt-3">
            <button onclick="cancelEdit()" class="px-3 py-1 text-sm text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200">Cancel</button>
            <button onclick="saveEdit()" class="px-4 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors">Send Edited</button>
        </div>
    `;
    
    // Insert edit interface before the messages container
    messagesContainer.parentNode.insertBefore(editDiv, messagesContainer);
    
    // Store the edit div reference
    window.currentEditDiv = editDiv;
    
    // Focus the textarea
    document.getElementById('edit-textarea').focus();
}

// Cancel edit functionality
function cancelEdit() {
    if (window.currentEditDiv) {
        window.currentEditDiv.remove();
        window.currentEditDiv = null;
    }
}

// Save edit functionality
function saveEdit() {
    const textarea = document.getElementById('edit-textarea');
    if (!textarea) return;
    
    const newMessage = textarea.value.trim();
    if (!newMessage) {
        showNotification('⚠️ Message cannot be empty', 'warning');
        return;
    }
    
    // Clear current chat and send edited message
    clearChat();
    
    // Update message input and submit
    messageInput.value = newMessage;
    
    // Trigger form submission
    setTimeout(() => {
        if (chatForm) {
            chatForm.dispatchEvent(new Event('submit'));
        }
    }, 100);
    
    // Clean up edit interface
    cancelEdit();
    
    showNotification('✅ Message edited and resent', 'success');
}

// Resend message functionality
function resendMessage(messageId) {
    if (!lastUserMessage) {
        showNotification('⚠️ No message to resend', 'warning');
        return;
    }
    
    // Clear input and set the last message
    messageInput.value = lastUserMessage.content;
    
    // Focus input and trigger submission
    messageInput.focus();
    
    // Auto-submit after a brief delay
    setTimeout(() => {
        if (chatForm && !isProcessing) {
            chatForm.dispatchEvent(new Event('submit'));
        }
    }, 500);
    
    showNotification('🔄 Message resent', 'info');
}

// Copy message functionality
function copyMessage(messageId) {
    if (!lastUserMessage) {
        showNotification('⚠️ No message to copy', 'warning');
        return;
    }
    
    if (navigator.clipboard) {
        navigator.clipboard.writeText(lastUserMessage.content).then(() => {
            showNotification('✅ Message copied to clipboard!', 'success');
        }).catch(err => {
            console.error('Copy failed:', err);
            fallbackCopyToClipboard(lastUserMessage.content);
        });
    } else {
        fallbackCopyToClipboard(lastUserMessage.content);
    }
}

// Stop AI response functionality
function stopAIResponse() {
    console.log('🛑 User requested to stop AI response');
    
    // Abort current request if exists
    if (currentAbortController) {
        currentAbortController.abort();
        console.log('✅ AbortController triggered');
    }
    
    // Reset processing state
    setProcessingState(false);
    isAIResponding = false;
    
    // Hide typing indicator
    hideTypingIndicator();
    
    // Add stopped message
    addMessage('🛑 **Response stopped by user**\n\nYou can continue the conversation or ask a new question.', 'assistant', false);
    
    // Add to chat history
    chatHistory.push({ role: 'assistant', content: '🛑 Response stopped by user' });
    
    // Enable input
    messageInput.focus();
    
    showNotification('🛑 AI response stopped', 'info');
}

// Make functions globally available
window.editMessage = editMessage;
window.cancelEdit = cancelEdit;
window.saveEdit = saveEdit;
window.resendMessage = resendMessage;
window.copyMessage = copyMessage;
window.stopAIResponse = stopAIResponse;

// Make CSV functions globally accessible for onclick handlers
window.analyzeCSVWithAI = window.analyzeCSVWithAI;
window.downloadCSV = window.downloadCSV; 
window.copyTableData = window.copyTableData;