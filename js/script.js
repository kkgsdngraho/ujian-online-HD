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
let isSubmitted = false; // <-- TAMBAHKAN INI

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

// ================================================================
// LOADING OVERLAY
// ================================================================
function showOverlay(message) {
    var overlay = document.getElementById('loadingOverlay');
    var msg = document.getElementById('loadingMessage');
    if (overlay) {
        overlay.classList.remove('hidden');
        if (msg) msg.textContent = message || 'Memproses...';
    }
}
function hideOverlay() {
    var overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.classList.add('hidden');
    }
}

// ================================================================
// MODAL UTILITY
// ================================================================
function openModal(modalId) {
    var modal = document.getElementById(modalId);
    if (modal) modal.classList.add('open');
}
function closeModal(modalId) {
    var modal = document.getElementById(modalId);
    if (modal) modal.classList.remove('open');
}

// ================================================================
// LOCAL STORAGE HELPER (PER KUIS)
// ================================================================
function getExamDataKey(no_id, nama_kuis) {
    return 'examData_' + no_id + '_' + nama_kuis;
}

function getExamDataListKey(no_id) {
    return 'examDataList_' + no_id;
}

function saveExamData(no_id, nama_kuis, data) {
    var key = getExamDataKey(no_id, nama_kuis);
    localStorage.setItem(key, JSON.stringify(data));
    
    var listKey = getExamDataListKey(no_id);
    var list = JSON.parse(localStorage.getItem(listKey) || '{}');
    list[nama_kuis] = {
        lastUpdated: new Date().toISOString(),
        status: data.status || 'in_progress'
    };
    localStorage.setItem(listKey, JSON.stringify(list));
}

function getExamData(no_id, nama_kuis) {
    var key = getExamDataKey(no_id, nama_kuis);
    var raw = localStorage.getItem(key);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch(e) { return null; }
}

function removeExamData(no_id, nama_kuis) {
    var key = getExamDataKey(no_id, nama_kuis);
    localStorage.removeItem(key);
    
    var listKey = getExamDataListKey(no_id);
    var list = JSON.parse(localStorage.getItem(listKey) || '{}');
    if (list[nama_kuis]) {
        list[nama_kuis].status = 'completed';
        list[nama_kuis].completedAt = new Date().toISOString();
    }
    localStorage.setItem(listKey, JSON.stringify(list));
}

function getExamDataList(no_id) {
    var listKey = getExamDataListKey(no_id);
    var raw = localStorage.getItem(listKey);
    if (!raw) return {};
    try { return JSON.parse(raw); } catch(e) { return {}; }
}

function clearAllExamData(no_id) {
    var list = getExamDataList(no_id);
    for (var nama_kuis in list) {
        if (list.hasOwnProperty(nama_kuis)) {
            var key = getExamDataKey(no_id, nama_kuis);
            localStorage.removeItem(key);
        }
    }
    var listKey = getExamDataListKey(no_id);
    localStorage.removeItem(listKey);
}

// ================================================================
// PENDING SUBMIT
// ================================================================
function savePendingSubmit(data) {
    localStorage.setItem('pendingSubmit', JSON.stringify(data));
}
function getPendingSubmit() {
    var raw = localStorage.getItem('pendingSubmit');
    if (!raw) return null;
    try { return JSON.parse(raw); } catch(e) { return null; }
}
function clearPendingSubmit() {
    localStorage.removeItem('pendingSubmit');
}
function saveSubmitLog(entry) {
    var logs = [];
    try {
        var raw = localStorage.getItem('submitLogs');
        if (raw) logs = JSON.parse(raw);
    } catch(e) {}
    logs.push(entry);
    localStorage.setItem('submitLogs', JSON.stringify(logs));
}
function clearSubmitLogs() {
    localStorage.removeItem('submitLogs');
}

// ================================================================
// LOADING FUNCTIONS
// ================================================================
function showButtonLoading(button, text) {
    if (!button) return;
    button._originalText = button.textContent;
    button.textContent = text || '⏳ Memproses...';
    button.disabled = true;
    button.classList.add('loading');
}
function hideButtonLoading(button) {
    if (!button) return;
    button.textContent = button._originalText || 'Submit';
    button.disabled = false;
    button.classList.remove('loading');
}
function showContainerLoading(container, message) {
    if (!container) return;
    container.innerHTML = `
        <div class="loading-spinner">
            <div class="spinner"></div>
            <p>${message || 'Memuat...'}</p>
        </div>
    `;
}
function hideContainerLoading(container) {
    if (container) container.innerHTML = '';
}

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
// FORMAT TANGGAL INDONESIA
// ================================================================
function formatIndonesianDate(date) {
    if (!date) return '-';
    if (typeof date === 'string') date = new Date(date);
    if (isNaN(date.getTime())) return '-';
    return date.toLocaleString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    });
}
function formatAllDatesInMessage(msg) {
    if (!msg) return msg;
    const regex = /(\d{1,2})\s+(\w+)\s+(\d{4}),\s+(\d{2}):(\d{2})/g;
    return msg.replace(regex, function(match, day, monthStr, year, hour, minute) {
        const months = {
            'January': 0, 'February': 1, 'March': 2, 'April': 3, 'May': 4, 'June': 5,
            'July': 6, 'August': 7, 'September': 8, 'October': 9, 'November': 10, 'December': 11
        };
        const month = months[monthStr];
        if (month !== undefined) {
            const dateObj = new Date(parseInt(year), month, parseInt(day), parseInt(hour), parseInt(minute));
            return formatIndonesianDate(dateObj);
        }
        return match;
    });
}

// ================================================================
// SEEDED RANDOM & SHIFT
// ================================================================
function shiftArray(arr, shift) {
    if (!arr || arr.length === 0) return arr;
    shift = shift % arr.length;
    if (shift < 0) shift += arr.length;
    return [...arr.slice(shift), ...arr.slice(0, shift)];
}
function parseNilaiAcak(str) {
    if (!str) return { shiftSoal: 0, shiftOpsi: 0 };
    var parts = str.split('-');
    if (parts.length !== 2) return { shiftSoal: 0, shiftOpsi: 0 };
    var shiftSoal = parseInt(parts[0]) || 0;
    var shiftOpsi = parseInt(parts[1]) || 0;
    return { shiftSoal: shiftSoal, shiftOpsi: shiftOpsi };
}

// ================================================================
// UTILITY FUNCTIONS
// ================================================================
function showPage(pageId) {
    ['loginPage', 'examPage', 'adminPage', 'resultPage'].forEach(function(id) {
        document.getElementById(id).classList.toggle('hidden', id !== pageId);
    });
}

async function callGAS(action, payload) {
    console.log('📡 [callGAS] action:', action);
    console.log('📡 [callGAS] payload:', payload);
    payload = payload || {};
    var data = { action: action };
    for (var key in payload) {
        data[key] = payload[key];
    }
    var response = await fetch(GAS_URL, {
        method: 'POST',
        mode: 'cors',
        redirect: 'follow',
        headers: {
            'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error('HTTP error! status: ' + response.status);
    var result = await response.json();
    console.log('📡 [callGAS] response:', result);
    return result;
}

// ================================================================
// KONVERSI GAMBAR
// ================================================================
function isGoogleDriveLink(url) {
    if (!url) return false;
    var patterns = [
        /drive\.google\.com/,
        /\/file\/d\//,
        /\/d\//,
        /id=/,
        /\/uc\?/,
        /\/open\?/
    ];
    return patterns.some(function(p) { return p.test(url); });
}
function convertToDirectLink(url) {
    if (!url || url.trim() === '') return null;
    url = url.trim();
    if (!isGoogleDriveLink(url)) return url;
    if (url.includes('drive.google.com/thumbnail?id=')) return url;
    if (url.includes('uc?export=view&id=') || url.includes('uc?id=')) return url;
    var patterns = [
        /\/file\/d\/([a-zA-Z0-9_-]+)/,
        /\/d\/([a-zA-Z0-9_-]+)/,
        /id=([a-zA-Z0-9_-]+)/,
        /\/uc\?id=([a-zA-Z0-9_-]+)/,
        /\/open\?id=([a-zA-Z0-9_-]+)/
    ];
    for (var i = 0; i < patterns.length; i++) {
        var match = url.match(patterns[i]);
        if (match && match[1]) {
            return 'https://drive.google.com/thumbnail?id=' + match[1] + '&sz=w1200';
        }
    }
    return null;
}

// ================================================================
// LIGHTBOX
// ================================================================
function openLightbox(src) {
    if (!src) return;
    lightboxImage.src = src;
    lightboxScale = 1;
    lightboxImage.style.transform = 'scale(' + lightboxScale + ')';
    lightbox.classList.add('open');
    isLightboxOpen = true;
    document.body.style.overflow = 'hidden';
    lightboxImage.addEventListener('wheel', handleLightboxWheel);
    lightboxImage.addEventListener('dblclick', resetLightboxZoom);
}

function closeLightbox() {
    lightbox.classList.remove('open');
    isLightboxOpen = false;
    document.body.style.overflow = '';
    lightboxImage.removeEventListener('wheel', handleLightboxWheel);
    lightboxImage.removeEventListener('dblclick', resetLightboxZoom);
    lightboxImage.style.transform = 'scale(1)';
    lightboxScale = 1;
}
function handleLightboxWheel(e) {
    e.preventDefault();
    e.stopPropagation();
    var delta = e.deltaY > 0 ? -0.1 : 0.1;
    lightboxScale = Math.min(3, Math.max(0.5, lightboxScale + delta));
    lightboxImage.style.transform = 'scale(' + lightboxScale + ')';
}
function resetLightboxZoom(e) {
    e.preventDefault();
    lightboxScale = 1;
    lightboxImage.style.transform = 'scale(1)';
}

// ================================================================
// ZOOM TEKS
// ================================================================
function applyTextZoom() {
    var soalText = document.querySelector('.soal-text');
    var optionCards = document.querySelectorAll('.option-card');
    var kategoriTable = document.querySelector('.kategori-table');
    var baseSize = 1.05;
    var optionBase = 1.05;
    var tableBase = 1.05;
    if (soalText) soalText.style.fontSize = (baseSize * textZoomLevel) + 'rem';
    optionCards.forEach(function(el) { el.style.fontSize = (optionBase * textZoomLevel) + 'rem'; });
    if (kategoriTable) kategoriTable.style.fontSize = (tableBase * textZoomLevel) + 'rem';
}

// ================================================================
// RENDER MATH
// ================================================================
function renderMath() {
    if (window.MathJax && MathJax.typesetPromise) {
        MathJax.typesetPromise().catch(function() {});
    }
}

// ================================================================
// UPDATE GRID & PROGRESS
// ================================================================
function updateGridAndProgress() {
    var html = '';
    allQuestions.forEach(function(q, idx) {
        var no = idx + 1;
        var cls = 'belum';
        if (idx === currentIndex) cls = 'aktif';
        else {
            var jawaban = answers[no];
            if (jawaban) {
                if (typeof jawaban === 'object' && !Array.isArray(jawaban)) {
                    var values = Object.values(jawaban);
                    if (values.some(function(v) { return v && v !== ''; })) cls = 'sudah';
                } else if (Array.isArray(jawaban)) {
                    if (jawaban.length > 0) cls = 'sudah';
                } else if (jawaban !== '' && jawaban !== null && jawaban !== undefined) {
                    cls = 'sudah';
                }
            }
        }
        html += '<div class="nomor ' + cls + '" data-index="' + idx + '" onclick="goToQuestion(' + idx + ')">' + no + '</div>';
    });
    gridSoal.innerHTML = html;

    var total = allQuestions.length;
    var answered = 0;
    allQuestions.forEach(function(q, idx) {
        var no = idx + 1;
        var jawaban = answers[no];
        if (jawaban) {
            if (typeof jawaban === 'object' && !Array.isArray(jawaban)) {
                var values = Object.values(jawaban);
                if (values.some(function(v) { return v && v !== ''; })) answered++;
            } else if (Array.isArray(jawaban)) {
                if (jawaban.length > 0) answered++;
            } else if (jawaban !== '' && jawaban !== null && jawaban !== undefined) {
                answered++;
            }
        }
    });
    var pct = total > 0 ? Math.round((answered / total) * 100) : 0;
    progressFill.style.width = pct + '%';
    progressText.textContent = answered + ' dari ' + total + ' selesai';
    soalIndicator.textContent = 'Soal ' + (currentIndex + 1) + ' dari ' + total;
}

// ================================================================
// RENDER SOAL (dengan petunjuk dinamis & placeholder gambar)
// ================================================================
function renderQuestion() {
    // Cek apakah sudah submit
    if (isSubmitted || (currentUser && currentUser.submitted)) {
        showPage('resultPage');
        return;
    }
    
    console.log('🟢 [renderQuestion] dipanggil, allQuestions.length:', allQuestions.length);
    if (!allQuestions.length) {
        console.warn('⚠️ [renderQuestion] allQuestions kosong!');
        return;
    }

    var q = allQuestions[currentIndex];
    var no = currentIndex + 1;

    // ===== PETUNJUK =====
    var petunjuk = '';
    if (q.jenis_soal === 'PG') {
        petunjuk = '📌 Pilih salah satu jawaban yang paling benar.';
    } else if (q.jenis_soal === 'PGK-MCMA') {
        petunjuk = '📌 Pilih lebih dari satu jawaban yang benar.';
    } else if (q.jenis_soal === 'PGK-KATEGORI') {
        petunjuk = '📌 Tentukan Benar atau Salah untuk setiap pernyataan.';
    }

    // ===== PROSES TEKS SOAL DENGAN PLACEHOLDER GAMBAR =====
    var soalText = q.soal || '';
    var directUrl = q.link_gambar ? convertToDirectLink(q.link_gambar) : null;
    var hasPlaceholder = soalText.includes('<<gambar>>');

    // Jika ada placeholder <<gambar>>, ganti dengan tag img + wrapper + hint
    if (directUrl && hasPlaceholder) {
        var imgTag = '<div class="soal-gambar-inline-wrapper">' +
                     '<img src="' + directUrl + '" class="soal-gambar-inline" alt="Gambar soal" loading="lazy" referrerpolicy="no-referrer" onclick="openLightbox(this.src)" onerror="this.style.display=\'none\'">' +
                     '<p class="gambar-hint">🖱️ Klik gambar untuk memperbesar!</p>' +
                     '</div>';
        soalText = soalText.replace(/<<gambar>>/g, imgTag);
    }

    // ===== BANGUN HTML =====
    var html = '<div class="soal-petunjuk">' + petunjuk + '</div>';
    html += '<div class="soal-text">' + soalText + '</div>';

    // ===== GAMBAR (FALLBACK: jika tidak ada placeholder, tampilkan di bawah) =====
    if (directUrl && !hasPlaceholder) {
        html += '<div class="soal-gambar-wrapper">';
        html += '<img src="' + directUrl + '" class="soal-gambar" alt="Gambar soal" loading="lazy" referrerpolicy="no-referrer" onclick="openLightbox(this.src)" onerror="this.style.display=\'none\'; this.parentElement.nextElementSibling.style.display=\'block\'">';
        html += '<p class="gambar-fallback" style="display:none;">⚠️ Gambar tidak dapat dimuat.</p>';
        html += '<p class="gambar-hint">🖱️ Klik gambar untuk memperbesar!</p>';
        html += '</div>';
    }

    // ===== OPSI JAWABAN =====
    if (q.jenis_soal === 'PG') {
        html += '<div class="options">';
        var selected = answers[no] || '';
        q.opsi.forEach(function(opsi) {
            var val = opsi.label;
            var checked = (selected === val) ? 'checked' : '';
            var cls = checked ? 'selected' : '';
            html += '<label class="option-card ' + cls + '">';
            html += '<input type="radio" name="q' + no + '" value="' + val + '" ' + checked + ' onchange="setAnswer(' + no + ', this.value)">';
            html += '<span>' + opsi.value + '</span>';
            html += '</label>';
        });
        html += '</div>';
    } else if (q.jenis_soal === 'PGK-MCMA') {
        html += '<div class="options">';
        var selected = answers[no] || [];
        q.opsi.forEach(function(opsi) {
            var val = opsi.label;
            var checked = selected.includes(val) ? 'checked' : '';
            var cls = checked ? 'selected' : '';
            html += '<label class="option-card ' + cls + '">';
            html += '<input type="checkbox" name="q' + no + '" value="' + val + '" ' + checked + ' onchange="setCheckboxAnswer(' + no + ', this.value, this.checked)">';
            html += '<span>' + opsi.value + '</span>';
            html += '</label>';
        });
        html += '</div>';
    } else if (q.jenis_soal === 'PGK-KATEGORI') {
        html += '<table class="kategori-table">';
        html += '<tr><th>Pernyataan</th><th>Benar</th><th>Salah</th></tr>';
        var selected = answers[no] || {};
        q.opsi.forEach(function(pernyataan) {
            var val = pernyataan.label;
            var benarChecked = (selected[val] === 'benar') ? 'checked' : '';
            var salahChecked = (selected[val] === 'salah') ? 'checked' : '';
            html += '<tr>';
            html += '<td class="pernyataan">' + pernyataan.value + '</td>';
            html += '<td><input type="radio" name="kategori_' + no + '_' + val + '" value="benar" ' + benarChecked + ' onchange="setKategoriAnswer(' + no + ', \'' + val + '\', \'benar\')"></td>';
            html += '<td><input type="radio" name="kategori_' + no + '_' + val + '" value="salah" ' + salahChecked + ' onchange="setKategoriAnswer(' + no + ', \'' + val + '\', \'salah\')"></td>';
            html += '</tr>';
        });
        html += '</table>';
    }

    questionContainer.innerHTML = html;

    applyTextZoom();
    renderMath();
    updateGridAndProgress();

    if (prevBtn) prevBtn.disabled = (currentIndex === 0);
    if (nextBtn) nextBtn.disabled = (currentIndex === allQuestions.length - 1);
    if (prevBtnTop) prevBtnTop.disabled = (currentIndex === 0);
    if (nextBtnTop) nextBtnTop.disabled = (currentIndex === allQuestions.length - 1);
    console.log('✅ [renderQuestion] Selesai, soal ditampilkan');
}
// ================================================================
// FUNGSI SET JAWABAN (global) - dengan pengecekan submit
// ================================================================
window.setAnswer = function(no, value) {
    if (isSubmitted || (currentUser && currentUser.submitted)) {
        showPage('resultPage');
        return;
    }
    answers[no] = value;
    renderQuestion();
    saveToLocalStorage();
};

window.setCheckboxAnswer = function(no, value, checked) {
    if (isSubmitted || (currentUser && currentUser.submitted)) {
        showPage('resultPage');
        return;
    }
    if (!Array.isArray(answers[no])) answers[no] = [];
    if (checked) {
        if (!answers[no].includes(value)) answers[no].push(value);
    } else {
        answers[no] = answers[no].filter(function(v) { return v !== value; });
    }
    renderQuestion();
    saveToLocalStorage();
};

window.setKategoriAnswer = function(no, opsiKey, kategori) {
    if (isSubmitted || (currentUser && currentUser.submitted)) {
        showPage('resultPage');
        return;
    }
    if (typeof answers[no] !== 'object' || Array.isArray(answers[no])) answers[no] = {};
    answers[no][opsiKey] = kategori;
    renderQuestion();
    saveToLocalStorage();
};
window.goToQuestion = function(index) {
    if (isSubmitted || (currentUser && currentUser.submitted)) {
        showPage('resultPage');
        return;
    }
    if (index >= 0 && index < allQuestions.length) {
        currentIndex = index;
        renderQuestion();
        saveToLocalStorage();
    }
};
// ================================================================
// TIMER
// ================================================================
function startTimer(seconds) {
    console.log('🟢 [startTimer] dipanggil, seconds:', seconds);
    clearInterval(timerInterval);
    timeRemaining = seconds;
    updateTimerDisplay();

    autoPromptShown = { '10min': false, '5min': false, '1min': false };

    timerInterval = setInterval(function() {
        timeRemaining--;

        if (timeRemaining === 600 && !autoPromptShown['10min']) {
            autoPromptShown['10min'] = true;
            showAutoSubmitPrompt('10 menit');
        } else if (timeRemaining === 300 && !autoPromptShown['5min']) {
            autoPromptShown['5min'] = true;
            showAutoSubmitPrompt('5 menit');
        } else if (timeRemaining === 60 && !autoPromptShown['1min']) {
            autoPromptShown['1min'] = true;
            showAutoSubmitPrompt('1 menit');
        }

        if (timeRemaining <= 0) {
            clearInterval(timerInterval);
            showOverlay('⏰ Waktu habis! Mengirim jawaban otomatis...');
            submitExam();
        }

        updateTimerDisplay();
        saveToLocalStorage();
    }, 1000);
}

function updateTimerDisplay() {
    if (timeRemaining < 0) timeRemaining = 0;
    var mins = Math.floor(timeRemaining / 60);
    var secs = timeRemaining % 60;
    timerDisplay.textContent = '⏰ ' + String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
    timerDisplay.classList.toggle('warning', timeRemaining < 300);
}

// ================================================================
// AUTOSUBMIT PROMPT
// ================================================================
function showAutoSubmitPrompt(timeLeft) {
    if (isSubmitting) return;
    if (!currentUser) return;
    if (!localStorage.getItem(getExamDataKey(currentUser.no_id, currentUser.nama_kuis))) return;

    var modal = document.getElementById('autosubmitModal');
    var title = document.getElementById('autosubmitTitle');
    var message = document.getElementById('autosubmitMessage');
    var icon = document.getElementById('autosubmitIcon');

    if (!modal) {
        console.warn('⚠️ Modal autosubmit tidak ditemukan!');
        return;
    }

    title.textContent = '⏰ Waktu Tersisa ' + timeLeft + '!';
    message.textContent = 'Apakah kamu sudah selesai mengerjakan semua soal?';
    icon.textContent = '⏰';

    modal.classList.remove('hidden');
    modal.classList.add('open');

    var yesBtn = document.getElementById('autosubmitYes');
    var noBtn = document.getElementById('autosubmitNo');

    function yesHandler() {
        modal.classList.remove('open');
        modal.classList.add('hidden');
        yesBtn.removeEventListener('click', yesHandler);
        noBtn.removeEventListener('click', noHandler);
        submitExam();
    }

    function noHandler() {
        modal.classList.remove('open');
        modal.classList.add('hidden');
        yesBtn.removeEventListener('click', yesHandler);
        noBtn.removeEventListener('click', noHandler);
    }

    yesBtn.removeEventListener('click', yesHandler);
    noBtn.removeEventListener('click', noHandler);
    yesBtn.addEventListener('click', yesHandler);
    noBtn.addEventListener('click', noHandler);
}

// ================================================================
// LOGIN
// ================================================================
async function handleLogin() {
    console.log('🔐 [handleLogin] START');
    var role = roleSelect.value;
    var username = usernameInput.value.trim();
    var password = passwordInput.value.trim();

    if (!username || !password) {
        loginError.textContent = 'Username dan password harus diisi';
        console.warn('⚠️ [handleLogin] Username atau password kosong');
        return;
    }
    loginError.textContent = '';
    showButtonLoading(loginBtn, '⏳ Memproses...');

    try {
        console.log('📡 [handleLogin] Memanggil GAS dengan action: login');
        var result = await callGAS('login', {
            username: username,
            password: password,
            role: role
        });
        console.log('📡 [handleLogin] Response:', result);

        if (result.status !== 'success') {
            var formattedMsg = formatAllDatesInMessage(result.message || 'Login gagal');
            loginError.innerHTML = formattedMsg.replace(/\n/g, '<br>');
            console.warn('❌ [handleLogin] Login gagal:', result.message);
            hideButtonLoading(loginBtn);
            return;
        }

        currentUser = result.data;
        console.log('✅ [handleLogin] currentUser:', currentUser);

        if (role === 'admin') {
            showPage('adminPage');
            if (typeof loadAdminData === 'function') loadAdminData();
            hideButtonLoading(loginBtn);
            console.log('✅ [handleLogin] Login admin sukses');
            return;
        }

        // ===== PESERTA =====
        // Simpan daftar kuis dengan status dari server
        if (currentUser.daftar_kuis && currentUser.daftar_kuis.length > 0) {
            daftarKuis = currentUser.daftar_kuis; // array of {nama, status, skor}
            console.log('🔵 [handleLogin] daftarKuis dengan status:', daftarKuis);
        }

        // Jika hanya 1 kuis
        if (daftarKuis.length === 1) {
            // Ambil data kuis pertama
            var kuis = daftarKuis[0];
            // Jika status completed, tolak akses
            if (kuis.status === 'completed') {
                alert('Anda sudah menyelesaikan ujian ini! Nilai Anda: ' + (kuis.skor || 'telah dihitung'));
                hideButtonLoading(loginBtn);
                return;
            }
            currentUser.nama_kuis = kuis.nama;
            // Cek apakah ujian sudah dimulai (isStarted dari server)
            if (currentUser.isStarted === false) {
                preloadMode = true;
                console.log('🟢 [handleLogin] Mode PRELOAD diaktifkan');
                showOverlay('⏳ Ujian akan dimulai...');
                showPage('examPage');
                userDisplay.textContent = '👤 ' + currentUser.nama;
                examTitle.textContent = '📝 ' + (currentUser.nama_kuis || 'Ujian');
                loadQuestions();
                hideButtonLoading(loginBtn);
                return;
            }
            preloadMode = false;
            console.log('🟢 [handleLogin] Mode NORMAL, tampilkan overlay loading');
            showOverlay('⏳ Memuat soal...');
            proceedAfterLogin();
            hideButtonLoading(loginBtn);
            return;
        }

        // Jika lebih dari 1 kuis, tampilkan modal pilihan
        showKuisSelection(daftarKuis);
        hideButtonLoading(loginBtn);
        console.log('🔵 [handleLogin] Menampilkan modal pilihan kuis');

    } catch (error) {
        console.error('❌ [handleLogin] Error:', error);
        loginError.textContent = 'Gagal terhubung ke server: ' + error.message;
        hideButtonLoading(loginBtn);
        hideOverlay();
    }
}

// ================================================================
// AMBIL SOAL
// ================================================================
async function loadQuestions() {
    console.log('🟢 [loadQuestions] START, nama_kuis:', currentUser.nama_kuis);
    showOverlay('⏳ Memuat soal, tunggu sebentar...');
    showContainerLoading(questionContainer, '⏳ Memuat soal...');

    try {
        var result = await callGAS('getQuestions', {
            no_id: currentUser.no_id,
            nama_kuis: currentUser.nama_kuis
        });
        console.log('📡 [loadQuestions] Response getQuestions:', result);

        if (result.status === 'success') {
            var seedUsed = result.data.seed_used || '0-0';
            console.log('🔑 [loadQuestions] Seed yang digunakan:', seedUsed);
            
            var questions = result.data.questions;
            var config = result.data.config;
            
            var parsed = parseNilaiAcak(seedUsed);
            shiftSoal = parsed.shiftSoal || 0;
            var shiftOpsi = parsed.shiftOpsi || 0;
            totalSoal = questions.length;
            console.log('🔄 [loadQuestions] shiftSoal:', shiftSoal, 'shiftOpsi:', shiftOpsi);

            // Acak urutan soal (shift)
            if (shiftSoal > 0) {
                questions = shiftArray(questions, shiftSoal);
            }

            // Acak urutan opsi (shift) untuk tipe soal PG dan PGK-MCMA
            questions = questions.map(function(q, idx) {
                var opsiData = q.opsi.map(function(val, i) {
                    return { label: 'opsi' + (i+1), value: val };
                });
                
                if (q.jenis_soal === 'PG' || q.jenis_soal === 'PGK-MCMA') {
                    if (shiftOpsi > 0) {
                        opsiData = shiftArray(opsiData, shiftOpsi);
                    }
                }
                // Untuk PGK-KATEGORI, kita tetap gunakan opsiData asli (tidak diacak)
                return { ...q, opsi: opsiData };
            });

            allQuestions = questions;
            if (!currentUser.endTimestamp) {
                currentUser.endTimestamp = config.endTimestamp;
            }
            examTitle.textContent = '📝 ' + (config.nama_kuis || 'Ujian');
            userDisplay.textContent = '👤 ' + currentUser.nama;

            if (preloadMode) {
                console.log('🟢 [loadQuestions] Preload mode, update overlay countdown');
                startCountdownTimer(currentUser.startTimestamp);
                saveToLocalStorage();
                return;
            }

            // ===== NORMAL =====
            var serverTime = config.serverTime;
            var now = Date.now();
            var offset = now - serverTime;
            var startTime = config.startTimestamp;
            var endTime = config.endTimestamp;
            var serverNow = now - offset;

            if (serverNow < startTime) {
                var startDate = new Date(startTime);
                var startStr = formatIndonesianDate(startDate);
                alert('Ujian belum dimulai. Tunggu hingga ' + startStr);
                hideOverlay();
                hideContainerLoading(questionContainer);
                return;
            }

            timeRemaining = Math.floor((endTime - serverNow) / 1000);
            if (timeRemaining < 0) {
                alert('Waktu ujian telah habis. Silakan hubungi guru.');
                hideOverlay();
                hideContainerLoading(questionContainer);
                return;
            }

            answers = {};
            allQuestions.forEach(function(q, idx) {
                var no = idx + 1;
                answers[no] = (q.jenis_soal === 'PGK-KATEGORI') ? {} : '';
            });
            currentIndex = 0;

            hideOverlay();
            hideContainerLoading(questionContainer);
            showPage('examPage');
            renderQuestion();
            startTimer(timeRemaining);
            saveToLocalStorage();

        } else {
            alert('Gagal mengambil soal: ' + result.message);
            hideOverlay();
            hideContainerLoading(questionContainer);
        }
    } catch (error) {
        alert('Error: ' + error.message);
        hideOverlay();
        hideContainerLoading(questionContainer);
    }
}

async function submitExam() {
    // ===== CEK APAKAH SUDAH SUBMIT =====
    if (isSubmitted || (currentUser && currentUser.submitted)) {
        alert('Anda sudah mengirim jawaban.');
        showPage('resultPage');
        return;
    }

    if (preloadMode) {
        alert('⏳ Ujian belum dimulai! Anda belum bisa mengirim jawaban.');
        return;
    }

    if (isSubmitting) return;
    isSubmitting = true;
    showOverlay('⏳ Mengirim jawaban...');

    if (submitBtnLeft) showButtonLoading(submitBtnLeft, '⏳ Mengirim...');
    if (submitBtnRight) showButtonLoading(submitBtnRight, '⏳ Mengirim...');
    if (submitBtnTop) showButtonLoading(submitBtnTop, '⏳ Mengirim...');

    document.querySelectorAll('.option-card input').forEach(function(el) { el.disabled = true; });

    var originalAnswers = {};
    for (var i = 0; i < totalSoal; i++) {
        var tampilanIndex = (i - shiftSoal + totalSoal) % totalSoal;
        originalAnswers[i+1] = answers[tampilanIndex+1];
    }

    var timestampSubmit = Date.now();

    try {
        var result = await callGAS('submitAnswers', {
            no_id: currentUser.no_id,
            nama_kuis: currentUser.nama_kuis,
            answers: originalAnswers,
            timestamp_submit: timestampSubmit
        });

        if (result.status !== 'success') {
            alert('Gagal menyimpan jawaban: ' + result.message);
            isSubmitting = false;
            hideOverlay();
            if (submitBtnLeft) hideButtonLoading(submitBtnLeft);
            if (submitBtnRight) hideButtonLoading(submitBtnRight);
            if (submitBtnTop) hideButtonLoading(submitBtnTop);
            return;
        }

        showOverlay('⏳ Menghitung skor...');
        var scoreResult = await callGAS('processScores', {
            no_id: currentUser.no_id,
            nama_kuis: currentUser.nama_kuis
        });

        // ===== TANDAI SUDAH SUBMIT (APAPUN HASIL SKOR) =====
        isSubmitted = true;
        if (currentUser) currentUser.submitted = true;

        if (scoreResult.status !== 'success') {
            alert('Gagal menghitung skor: ' + scoreResult.message);
            // Hapus data agar status menjadi 'completed' di server (tapi server masih pending)
            // Di frontend, kita hapus localStorage agar tidak bisa lanjut
            removeExamData(currentUser.no_id, currentUser.nama_kuis);
            showPage('resultPage');
            skorBesar.textContent = '0';
            nilaiText.textContent = 'Benar 0 dari ' + allQuestions.length + ' soal';
            medali.textContent = '📚';
        } else {
            // Hapus data kuis dari localStorage setelah sukses
            removeExamData(currentUser.no_id, currentUser.nama_kuis);
            clearInterval(timerInterval);
            hideOverlay();
            showPage('resultPage');
            var skor = scoreResult.data.skor || 0;
            var total = allQuestions.length;
            var nilai = scoreResult.data.nilai || 0;
            skorBesar.textContent = nilai.toFixed(2);
            nilaiText.textContent = 'Benar ' + skor + ' dari ' + total + ' soal';
            var persentase = (skor / total) * 100;
            if (persentase === 100) medali.textContent = '🏆';
            else if (persentase >= 70) medali.textContent = '🥇';
            else if (persentase >= 50) medali.textContent = '🥈';
            else medali.textContent = '📚';
        }

    } catch (error) {
        alert('Error: ' + error.message);
        hideOverlay();
    } finally {
        isSubmitting = false;
        if (submitBtnLeft) hideButtonLoading(submitBtnLeft);
        if (submitBtnRight) hideButtonLoading(submitBtnRight);
        if (submitBtnTop) hideButtonLoading(submitBtnTop);
    }
}

// ================================================================
// RETRY PENDING SUBMIT
// ================================================================
window.retryPendingSubmit = async function() {
    var pending = getPendingSubmit();
    if (!pending) {
        alert('Tidak ada data pending.');
        return;
    }

    showOverlay('⏳ Mengirim ulang jawaban...');

    var payload = {
        no_id: pending.no_id,
        nama_kuis: pending.nama_kuis,
        answers: pending.answers,
        timestamp_submit: pending.timestamp_submit
    };

    currentUser = { no_id: pending.no_id, nama_kuis: pending.nama_kuis };
    var examDataRaw = localStorage.getItem(getExamDataKey(currentUser.no_id, currentUser.nama_kuis));
    if (examDataRaw) {
        try {
            var data = JSON.parse(examDataRaw);
            allQuestions = data.allQuestions || [];
            totalSoal = data.totalSoal || 0;
            shiftSoal = pending.shiftSoal || 0;
        } catch(e) {
            allQuestions = [];
            totalSoal = pending.totalSoal || 0;
        }
    } else {
        allQuestions = [];
        totalSoal = pending.totalSoal || 0;
    }

    var maxRetries = 3;
    var retryDelay = 3000;
    var attempt = 0;
    var success = false;
    var resultData = null;

    while (attempt < maxRetries && !success) {
        try {
            var result = await callGAS('submitAnswers', payload);
            if (result.status === 'success') {
                success = true;
                resultData = result.data;
                break;
            } else {
                saveSubmitLog({
                    timestamp: new Date().toISOString(),
                    message: 'Gagal: ' + result.message,
                    retry: attempt
                });
            }
        } catch (error) {
            saveSubmitLog({
                timestamp: new Date().toISOString(),
                message: error.message || 'Unknown error',
                retry: attempt
            });
        }
        attempt++;
        if (attempt < maxRetries) {
            showOverlay('⏳ Gagal mengirim, mencoba ulang (' + attempt + '/' + maxRetries + ')...');
            await new Promise(resolve => setTimeout(resolve, retryDelay));
        }
    }

    hideOverlay();

    if (success) {
        clearPendingSubmit();
        clearSubmitLogs();
        removeExamData(currentUser.no_id, currentUser.nama_kuis);
        clearInterval(timerInterval);
        showPage('resultPage');
        var skor = resultData.skor;
        var total = allQuestions.length;
        var nilai = resultData.nilai || 0;
        skorBesar.textContent = nilai.toFixed(2);
        nilaiText.textContent = 'Benar ' + skor + ' dari ' + total + ' soal';
        var persentase = (skor / total) * 100;
        if (persentase === 100) medali.textContent = '🏆';
        else if (persentase >= 70) medali.textContent = '🥇';
        else if (persentase >= 50) medali.textContent = '🥈';
        else medali.textContent = '📚';
    } else {
        alert('Maaf, kami tidak dapat mengirim jawaban Anda. Silakan hubungi panitia untuk bantuan.');
        showPage('loginPage');
    }
};

function proceedAfterLogin() {
    console.log('🔵 [proceedAfterLogin] START');
    if (!currentUser.nama_kuis && daftarKuis && daftarKuis.length === 1) {
        currentUser.nama_kuis = daftarKuis[0].nama;
        console.log('🔵 [proceedAfterLogin] Set nama_kuis dari daftar_kuis:', currentUser.nama_kuis);
    }
    if (!currentUser.nama_kuis) {
        currentUser.nama_kuis = 'Ujian';
        console.warn('⚠️ [proceedAfterLogin] Nama kuis masih kosong, set default');
    }
    console.log('🔵 [proceedAfterLogin] currentUser.nama_kuis:', currentUser.nama_kuis);

    // Cek status dari server (daftarKuis)
    var kuisInfo = null;
    if (daftarKuis && daftarKuis.length > 0) {
        kuisInfo = daftarKuis.find(function(item) { return item.nama === currentUser.nama_kuis; });
    }
    if (kuisInfo && kuisInfo.status === 'completed') {
        alert('Anda sudah menyelesaikan ujian ini! Nilai Anda: ' + (kuisInfo.skor || 'telah dihitung'));
        // Kembali ke pilihan kuis atau login
        if (daftarKuis && daftarKuis.length > 1) {
            showKuisSelection(daftarKuis);
        } else {
            showPage('loginPage');
        }
        return;
    }

    var pending = getPendingSubmit();
    if (pending && pending.no_id === currentUser.no_id && pending.nama_kuis === currentUser.nama_kuis) {
        console.log('🔵 [proceedAfterLogin] Ada pending submit, tanyakan user');
        if (confirm('📤 Ada jawaban yang belum terkirim. Kirim ulang sekarang?')) {
            retryPendingSubmit();
            return;
        }
    }

    // Cek data per kuis di localStorage
    var saved = getExamData(currentUser.no_id, currentUser.nama_kuis);
    console.log('🔵 [proceedAfterLogin] Data dari localStorage untuk kuis ini:', saved ? 'ada' : 'tidak ada');
    if (saved) {
        // Jika status completed di localStorage (bisa terjadi jika server belum sync)
        if (saved.status === 'completed') {
            console.log('🔵 [proceedAfterLogin] Kuis ini sudah selesai dikerjakan (dari localStorage).');
            // Hapus data lokal, karena server seharusnya sudah punya
            removeExamData(currentUser.no_id, currentUser.nama_kuis);
            // Refresh status dari server (redirect ke pilihan)
            if (daftarKuis && daftarKuis.length > 1) {
                showKuisSelection(daftarKuis);
            } else {
                showPage('loginPage');
            }
            return;
        }

        if (saved.preloadMode === true) {
            console.log('🟢 [proceedAfterLogin] Restore PRELOAD dari localStorage');
            allQuestions = saved.allQuestions;
            preloadMode = true;
            if (saved.endTimestamp) {
                currentUser.endTimestamp = saved.endTimestamp;
            }
            userDisplay.textContent = '👤 ' + currentUser.nama;
            examTitle.textContent = '📝 ' + (saved.nama_kuis || currentUser.nama_kuis || 'Ujian');
            showPage('examPage');
            showOverlay('⏳ Ujian akan dimulai...');
            startCountdownTimer(currentUser.startTimestamp);
            return;
        }

        console.log('🟢 [proceedAfterLogin] Restore UJIAN NORMAL dari localStorage');
        console.log('🟢 [proceedAfterLogin] Restore UJIAN NORMAL dari localStorage');
if (confirm('Anda memiliki jawaban yang belum disimpan. Lanjutkan?')) {
    allQuestions = saved.allQuestions;
    answers = saved.answers;
    currentIndex = saved.currentIndex || 0;
    timeRemaining = saved.timeRemaining || 0;
    shiftSoal = saved.shiftSoal || 0;
    totalSoal = saved.totalSoal || allQuestions.length;
    userDisplay.textContent = '👤 ' + currentUser.nama;
    examTitle.textContent = '📝 ' + (saved.nama_kuis || currentUser.nama_kuis || 'Ujian');
    showOverlay('⏳ Memuat soal...'); // <-- TAMBAHKAN INI
    showPage('examPage');
    renderQuestion();
    if (timeRemaining > 0) startTimer(timeRemaining);
    hideOverlay(); // Sembunyikan setelah render
    return;
} else {
            removeExamData(currentUser.no_id, currentUser.nama_kuis);
            console.log('🔵 [proceedAfterLogin] User tidak melanjutkan, hapus examData');
        }
    }

    // Jika tidak ada data, jalankan loadQuestions
    console.log('🔵 [proceedAfterLogin] Memanggil loadQuestions dengan nama_kuis:', currentUser.nama_kuis);
    loadQuestions(currentUser.nama_kuis);
}

function showKuisSelection(kuisList) {
    var modal = document.getElementById('kuisSelectionModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'kuisSelectionModal';
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content">
                <h2>📚 Pilih Ujian</h2>
                <p id="kuisSelectionMessage">Halo, ${currentUser.nama}! Pilih ujian yang akan kamu kerjakan:</p>
                <div id="kuisButtonContainer" style="display:flex; flex-direction:column; gap:12px; margin-top:20px;"></div>
            </div>
        `;
        document.body.appendChild(modal);
    }
    modal.classList.remove('hidden');
    var container = document.getElementById('kuisButtonContainer');
    container.innerHTML = '';

    kuisList.forEach(function(item) {
        var nama = item.nama;
        var status = item.status || 'not_started';
        var skor = item.skor || null;
        var isStarted = item.isStarted !== undefined ? item.isStarted : true;
        var startTimestamp = item.startTimestamp || null;
        var endTimestamp = item.endTimestamp || null;

        var btn = document.createElement('button');
        btn.className = 'btn btn-primary';
        btn.style.width = '100%';
        btn.style.display = 'flex';
        btn.style.justifyContent = 'space-between';
        btn.style.alignItems = 'center';

        var statusText = '';
        var statusColor = '';
        var disabled = false;

        if (status === 'completed') {
            statusText = '✅ Selesai (Nilai: ' + (skor !== null ? skor : '?') + ')';
            statusColor = '#4caf50';
            disabled = true;
            btn.style.opacity = '0.7';
            btn.style.cursor = 'not-allowed';
        } else {
            var saved = getExamData(currentUser.no_id, nama);
            if (saved && saved.status === 'in_progress') {
                statusText = '⏳ Lanjutkan';
                statusColor = '#ff9800';
            } else {
                statusText = '📝 Mulai';
                statusColor = '#2196f3';
            }
        }

        btn.innerHTML = '<span>📝 ' + nama + '</span><span style="font-size:0.8rem; color:' + statusColor + ';">' + statusText + '</span>';
        btn.disabled = disabled;

        btn.onclick = function() {
            if (disabled) {
                alert('Ujian ini sudah selesai dikerjakan.');
                return;
            }
            currentUser.nama_kuis = nama;
            currentUser.isStarted = isStarted;
            currentUser.startTimestamp = startTimestamp;
            currentUser.endTimestamp = endTimestamp;
            localStorage.setItem('selectedKuis', nama);
            modal.classList.add('hidden');
            modal.classList.remove('open');
            
            // Tampilkan overlay sebelum proceed
            showOverlay('⏳ Memuat soal...');
            
            // Jika ujian belum dimulai, aktifkan preload
            if (isStarted === false) {
                preloadMode = true;
                console.log('🟢 [showKuisSelection] Mode PRELOAD diaktifkan untuk kuis:', nama);
                showOverlay('⏳ Ujian akan dimulai...');
                showPage('examPage');
                userDisplay.textContent = '👤 ' + currentUser.nama;
                examTitle.textContent = '📝 ' + (currentUser.nama_kuis || 'Ujian');
                loadQuestions();
            } else {
                preloadMode = false;
                proceedAfterLogin();
            }
        };
        container.appendChild(btn);
    });
    modal.classList.add('open');
}

// ================================================================
// LOCAL STORAGE (save)
// ================================================================
function saveToLocalStorage() {
    if (!currentUser) return;
    var data = {
        no_id: currentUser.no_id,
        allQuestions: allQuestions,
        answers: answers,
        currentIndex: currentIndex,
        timeRemaining: timeRemaining,
        shiftSoal: shiftSoal,
        totalSoal: totalSoal,
        nama_kuis: currentUser.nama_kuis,
        preloadMode: preloadMode,
        endTimestamp: currentUser.endTimestamp,
        status: preloadMode ? 'preload' : 'in_progress'  // status untuk localStorage
    };
    saveExamData(currentUser.no_id, currentUser.nama_kuis, data);
}

// ================================================================
// LOGOUT (dengan reset isSubmitted)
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
        this.textContent = type === 'password' ? '👁️' : '🙈';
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
    
    // Cek apakah sudah submit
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
// START COUNTDOWN TIMER (PRELOAD)
// ================================================================
function startCountdownTimer(startTimestamp) {
    console.log('⏳ [startCountdownTimer] START, startTimestamp:', startTimestamp);
    if (countdownInterval) {
        clearInterval(countdownInterval);
        countdownInterval = null;
    }

    function updateCountdown() {
        var now = Date.now();
        var diff = startTimestamp - now;

        if (diff <= 0) {
            console.log('⏳ [startCountdownTimer] Waktu mulai tiba!');
            clearInterval(countdownInterval);
            countdownInterval = null;

            hideOverlay();
            hideContainerLoading(questionContainer);
            preloadMode = false;

            var endTime = currentUser.endTimestamp;
            if (!endTime) {
                console.warn('⚠️ [startCountdownTimer] endTimestamp tidak ditemukan, coba ambil dari localStorage');
                var saved = getExamData(currentUser.no_id, currentUser.nama_kuis);
                if (saved) {
                    endTime = saved.endTimestamp || currentUser.endTimestamp;
                }
            }
            if (!endTime) {
                console.error('❌ [startCountdownTimer] endTimestamp tetap tidak ditemukan!');
                alert('Terjadi kesalahan: waktu akhir ujian tidak ditemukan. Hubungi panitia.');
                return;
            }

            var timeRemainingCalc = Math.floor((endTime - Date.now()) / 1000);
            if (timeRemainingCalc < 0) timeRemainingCalc = 0;
            console.log('🟢 [startCountdownTimer] timeRemainingCalc:', timeRemainingCalc, 'allQuestions.length:', allQuestions.length);

            showPage('examPage');
            renderQuestion();
            startTimer(timeRemainingCalc);
            saveToLocalStorage();
            return;
        }

        var totalSeconds = Math.floor(diff / 1000);
        var mins = Math.floor(totalSeconds / 60);
        var secs = totalSeconds % 60;
        var timeStr = String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');

        var overlayMsg = document.getElementById('loadingMessage');
        if (overlayMsg) {
            overlayMsg.textContent = '⏳ Ujian akan dimulai dalam ' + timeStr;
        }

        timerDisplay.textContent = '⏳ ' + timeStr;
        timerDisplay.classList.remove('warning');
    }

    updateCountdown();
    countdownInterval = setInterval(updateCountdown, 1000);
}

// ================================================================
// GLOBAL SUBMIT EXAM
// ================================================================
window.submitExam = submitExam;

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
});