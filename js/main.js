// ================================================================
// MAIN.JS — Init DOM refs + event listeners utama + logout
// ================================================================

// ================================================================
// INIT DOM REFS
// ================================================================
function initDomRefs() {
    console.log('🔧 initDomRefs dipanggil');
    loginPage = document.getElementById('loginPage');
    examPage = document.getElementById('examPage');
    adminPage = document.getElementById('adminPage');
    resultPage = document.getElementById('resultPage');

    loginBtn = document.getElementById('loginBtn');
    usernameInput = document.getElementById('username');
    passwordInput = document.getElementById('password');
    roleSelect = document.getElementById('roleSelect');
    loginError = document.getElementById('loginError');

    examTitle = document.getElementById('examTitle');
    userDisplay = document.getElementById('userDisplay');
    timerDisplay = document.getElementById('timerDisplay');

    gridSoal = document.getElementById('gridSoal');
    progressFill = document.getElementById('progressFill');
    progressText = document.getElementById('progressText');
    soalIndicator = document.getElementById('soalIndicator');

    questionContainer = document.getElementById('questionContainer');

    prevBtn = document.getElementById('prevBtn');
    nextBtn = document.getElementById('nextBtn');
    submitBtnLeft = document.getElementById('submitBtnLeft');
    submitBtnRight = document.getElementById('submitBtnRight');

    prevBtnTop = document.getElementById('prevBtnTop');
    nextBtnTop = document.getElementById('nextBtnTop');
    submitBtnTop = document.getElementById('submitBtnTop');
    console.log('🔧 prevBtnTop:', prevBtnTop, 'nextBtnTop:', nextBtnTop, 'submitBtnTop:', submitBtnTop);

    refreshAdminBtn = document.getElementById('refreshAdminBtn');
    logoutAdminBtn = document.getElementById('logoutAdminBtn');
    logoutResultBtn = document.getElementById('logoutResultBtn');

    skorBesar = document.getElementById('skorBesar');
    nilaiText = document.getElementById('nilaiText');
    medali = document.getElementById('medali');

    togglePassword = document.getElementById('togglePassword');
    textSmaller = document.getElementById('textSmaller');
    textBigger = document.getElementById('textBigger');
    resetText = document.getElementById('resetText');

    lightbox = document.getElementById('imageLightbox');
    lightboxImage = document.getElementById('lightboxImage');
}

// ================================================================
// LOGOUT
// ================================================================
function logout() {
    if (confirm('Logout?')) {
        isSubmitted = false;
        if (currentUser) {
            currentUser.submitted = false;
        }
        showPage('loginPage');
        currentUser = null;
        localStorage.removeItem('examData');
        clearInterval(timerInterval);
        hideOverlay();
    }
}

// ================================================================
// EVENT LISTENERS
// ================================================================
function setupEventListeners() {
    console.log('🔧 setupEventListeners dipanggil');
    loginBtn.addEventListener('click', handleLogin);

    togglePassword.addEventListener('click', function() {
    var type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
    passwordInput.setAttribute('type', type);
    this.innerHTML = getEyeIcon(type === 'password' ? 'open' : 'closed');
});

    textBigger.addEventListener('click', function() {
        textZoomLevel = Math.min(1.8, textZoomLevel + 0.1);
        applyTextZoom();
    });
    textSmaller.addEventListener('click', function() {
        textZoomLevel = Math.max(0.7, textZoomLevel - 0.1);
        applyTextZoom();
    });
    resetText.addEventListener('click', function() {
        textZoomLevel = 1;
        applyTextZoom();
    });

    if (prevBtn) {
        prevBtn.addEventListener('click', function() {
            if (isSubmitted || (currentUser && currentUser.submitted)) {
                showPage('resultPage');
                return;
            }
            if (currentIndex > 0) {
                currentIndex--;
                renderQuestion();
                saveToLocalStorage();
            }
        });
    }
    if (nextBtn) {
        nextBtn.addEventListener('click', function() {
            if (isSubmitted || (currentUser && currentUser.submitted)) {
                showPage('resultPage');
                return;
            }
            if (currentIndex < allQuestions.length - 1) {
                currentIndex++;
                renderQuestion();
                saveToLocalStorage();
            }
        });
    }
	
	    if (prevBtnTop) {
        prevBtnTop.addEventListener('click', function() {
            if (isSubmitted || (currentUser && currentUser.submitted)) {
                showPage('resultPage');
                return;
            }
            if (currentIndex > 0) {
                currentIndex--;
                renderQuestion();
                saveToLocalStorage();
            }
        });
    }
    if (nextBtnTop) {
        nextBtnTop.addEventListener('click', function() {
            if (isSubmitted || (currentUser && currentUser.submitted)) {
                showPage('resultPage');
                return;
            }
            if (currentIndex < allQuestions.length - 1) {
                currentIndex++;
                renderQuestion();
                saveToLocalStorage();
            }
        });
    }
	
    if (submitBtnLeft) {
        submitBtnLeft.addEventListener('click', function() {
            if (isSubmitted || (currentUser && currentUser.submitted)) {
                showPage('resultPage');
                return;
            }
            if (confirm('Yakin ingin menyelesaikan ujian?')) submitExam();
        });
    }
    if (submitBtnRight) {
        submitBtnRight.addEventListener('click', function() {
            if (isSubmitted || (currentUser && currentUser.submitted)) {
                showPage('resultPage');
                return;
            }
            if (confirm('Yakin ingin menyelesaikan ujian?')) submitExam();
        });
    }
    if (submitBtnTop) {
        submitBtnTop.addEventListener('click', function() {
            if (isSubmitted || (currentUser && currentUser.submitted)) {
                showPage('resultPage');
                return;
            }
            if (confirm('Yakin ingin menyelesaikan ujian?')) submitExam();
        });
    }

    if (logoutAdminBtn) logoutAdminBtn.addEventListener('click', logout);
    if (logoutResultBtn) logoutResultBtn.addEventListener('click', logout);

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && isLightboxOpen) closeLightbox();
        if (examPage.classList.contains('hidden')) return;
        
        if (isSubmitted || (currentUser && currentUser.submitted)) {
            showPage('resultPage');
            return;
        }
        
        if (e.key === 'ArrowLeft' && currentIndex > 0) {
            e.preventDefault();
            currentIndex--;
            renderQuestion();
            saveToLocalStorage();
        } else if (e.key === 'ArrowRight' && currentIndex < allQuestions.length - 1) {
            e.preventDefault();
            currentIndex++;
            renderQuestion();
            saveToLocalStorage();
        }
    });
}

// ================================================================
// INIT
// ================================================================
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 DOMContentLoaded');
    initDomRefs();
    setupEventListeners();
    showPage('loginPage');
    console.log('✅ Sistem Ujian Online SD siap!');
    console.log('📡 GAS URL: ' + GAS_URL);
	
	    // Muat pengaturan (nama aplikasi)
    if (typeof loadPengaturan === 'function') {
        loadPengaturan().then(function() {
            if (typeof applyAppNameToDom === 'function') applyAppNameToDom();
        });
    }
	
});