// ================================================================
// CONFIG.JS — Konfigurasi global dan state
// ================================================================

// ================================================================
// KONFIGURASI
// ================================================================
const GAS_URL = 'https://script.google.com/macros/s/AKfycbwBOG_ct1gacITL-wrBUs8zaJ3Y9xe5W3GRZ7GRl9Teqs1O_mpd7CHbiAOYP85DU2B0/exec';

// ================================================================
// VARIABEL GLOBAL
// ================================================================
let currentUser = null;
let allQuestions = [];
let currentIndex = 0;
let answers = {};
let timerInterval = null;
let timeRemaining = 0;
let isSubmitting = false;
let textZoomLevel = 1;

let lightboxScale = 1;
let isLightboxOpen = false;

let shiftSoal = 0;
let totalSoal = 0;

let daftarKuis = [];
let autoPromptShown = {
    '10min': false,
    '5min': false,
    '1min': false
};
let preloadMode = false;
let countdownInterval = null;
let isSubmitted = false;

// ================================================================
// DOM REFS
// ================================================================
let loginPage, examPage, adminPage, resultPage;
let loginBtn, usernameInput, passwordInput, roleSelect, loginError;
let examTitle, userDisplay, timerDisplay;
let gridSoal, progressFill, progressText, soalIndicator;
let questionContainer;
let prevBtn, nextBtn, submitBtnLeft, submitBtnRight;
let prevBtnTop, nextBtnTop, submitBtnTop;
let refreshAdminBtn, logoutAdminBtn, logoutResultBtn;
let skorBesar, nilaiText, medali;
let togglePassword, textSmaller, textBigger, resetText;
let lightbox, lightboxImage;