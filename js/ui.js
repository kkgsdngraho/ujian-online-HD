// ================================================================
// UI.JS — Interaksi visual (lightbox, zoom, MathJax, autosubmit modal)
// ================================================================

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
    
    if (soalText) {
        soalText.style.fontSize = (baseSize * textZoomLevel) + 'rem';
        soalText.style.setProperty('overflow', 'visible', 'important');
        // ⚠️ JANGAN set line-height di sini — biarkan default agar MathJax bisa atur baseline
    }
    
    optionCards.forEach(function(el) { 
        el.style.fontSize = (optionBase * textZoomLevel) + 'rem';
        el.style.setProperty('overflow', 'visible', 'important');
    });
    
    if (kategoriTable) {
        kategoriTable.style.fontSize = (tableBase * textZoomLevel) + 'rem';
        kategoriTable.style.setProperty('overflow', 'visible', 'important');
    }
}

// ================================================================
// RENDER MATH
// ================================================================
function renderMath() {
    if (window.MathJax && MathJax.typesetPromise) {
        MathJax.typesetPromise().then(function() {
            console.log('✅ MathJax selesai dirender.');
        }).catch(function(err) {
            console.warn('MathJax Error:', err);
        });
    }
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