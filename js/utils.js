// ================================================================
// UTILS.JS — Helper functions (storage, format, loading, API, image)
// ================================================================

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
        var el = document.getElementById(id);
        if (el) el.classList.toggle('hidden', id !== pageId);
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
// PENGATURAN APP (Nama Kuis / Nama Aplikasi)
// ================================================================
var _pengaturanCache = null;

async function loadPengaturan(force) {
    var CACHE_KEY = 'pengaturan_cache';
    var CACHE_AT_KEY = 'pengaturan_cachedAt';
    var TTL = 24 * 60 * 60 * 1000; // 24 jam
    var now = Date.now();

    if (!force) {
        var cached = localStorage.getItem(CACHE_KEY);
        var cachedAt = localStorage.getItem(CACHE_AT_KEY);
        if (cached && cachedAt && (now - parseInt(cachedAt)) < TTL) {
            try {
                _pengaturanCache = JSON.parse(cached);
                return _pengaturanCache;
            } catch(e) {}
        }
    }

    try {
        var result = await callGAS('getPengaturan', {});
        if (result.status === 'success') {
            _pengaturanCache = result.data || {};
            localStorage.setItem(CACHE_KEY, JSON.stringify(_pengaturanCache));
            localStorage.setItem(CACHE_AT_KEY, String(now));
            return _pengaturanCache;
        }
    } catch(e) {
        console.warn('⚠️ Gagal memuat pengaturan:', e);
    }
    return _pengaturanCache || {};
}

function getAppName() {
    if (_pengaturanCache && _pengaturanCache.nama_kuis) return _pengaturanCache.nama_kuis;
    try {
        var cached = localStorage.getItem('pengaturan_cache');
        if (cached) {
            var p = JSON.parse(cached);
            if (p.nama_kuis) return p.nama_kuis;
        }
    } catch(e) {}
    return 'UJIAN ONLINE SD';
}

function applyAppNameToDom() {
    var name = getAppName();
    document.querySelectorAll('[data-app-name]').forEach(function(el) {
        el.textContent = name;
    });
}

// ================================================================
// IKON MATA UNTUK PASSWORD TOGGLE
// ================================================================
window.getEyeIcon = function(state) {
    var openSvg = '<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>';
    var closedSvg = '<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"></path></svg>';
    return state === 'closed' ? closedSvg : openSvg;
};