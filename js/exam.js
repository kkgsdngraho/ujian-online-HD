// ================================================================
// EXAM.JS — Logika ujian (soal, jawaban, timer, submit, kuis selection)
// ================================================================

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
// RENDER SOAL
// ================================================================
function renderQuestion() {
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

    var petunjuk = '';
    var petunjukClass = '';
    if (q.jenis_soal === 'PG') {
        petunjuk = '📌 Pilih salah satu jawaban yang paling benar.';
        petunjukClass = 'petunjuk-pg';
    } else if (q.jenis_soal === 'PGK-MCMA') {
        petunjuk = '📌 Pilih lebih dari satu jawaban yang benar.';
        petunjukClass = 'petunjuk-mcma';
    } else if (q.jenis_soal === 'PGK-KATEGORI') {
        petunjuk = '📌 Tentukan Benar atau Salah untuk setiap pernyataan.';
        petunjukClass = 'petunjuk-kategori';
    }

    var soalText = q.soal || '';
    var directUrl = q.link_gambar ? convertToDirectLink(q.link_gambar) : null;
    var hasPlaceholder = soalText.includes('<<gambar>>');

    if (directUrl && hasPlaceholder) {
        var imgTag = '<div class="soal-gambar-inline-wrapper">' +
                     '<img src="' + directUrl + '" class="soal-gambar-inline" alt="Gambar soal" loading="lazy" referrerpolicy="no-referrer" onclick="openLightbox(this.src)" onerror="this.style.display=\'none\'">' +
                     '<p class="gambar-hint">🖱️ Klik gambar untuk memperbesar!</p>' +
                     '</div>';
        soalText = soalText.replace(/<<gambar>>/g, imgTag);
    }

    var html = '<div class="soal-petunjuk ' + petunjukClass + '">' + petunjuk + '</div>';
    html += '<div class="soal-text">' + soalText + '</div>';

    if (directUrl && !hasPlaceholder) {
        html += '<div class="soal-gambar-wrapper">';
        html += '<img src="' + directUrl + '" class="soal-gambar" alt="Gambar soal" loading="lazy" referrerpolicy="no-referrer" onclick="openLightbox(this.src)" onerror="this.style.display=\'none\'; this.parentElement.nextElementSibling.style.display=\'block\'">';
        html += '<p class="gambar-fallback" style="display:none;">⚠️ Gambar tidak dapat dimuat.</p>';
        html += '<p class="gambar-hint">🖱️ Klik gambar untuk memperbesar!</p>';
        html += '</div>';
    }

    if (q.jenis_soal === 'PG') {
        html += '<div class="options">';
        var selected = answers[no] || '';
        q.opsi.forEach(function(opsi) {
            var val = opsi.label;
            var checked = (selected === val) ? 'checked' : '';
            var cls = checked ? 'selected' : '';
            
            // Cek apakah opsi berisi URL Gambar
            var isImg = /^https?:\/\/.+\.(png|jpe?g|gif|webp|svg)(\?.*)?$/i.test(opsi.value.trim()) || opsi.value.includes('drive.google.com');
            var directUrl = isImg ? convertToDirectLink(opsi.value.trim()) : null;
            
            var opsiHtml = directUrl 
                ? '<img src="' + directUrl + '" class="img-opsi" onclick="event.preventDefault(); event.stopPropagation(); openLightbox(this.src)" referrerpolicy="no-referrer">' 
                : '<span>' + opsi.value + '</span>';

            html += '<label class="option-card ' + cls + '">';
            html += '<input type="radio" name="q' + no + '" value="' + val + '" ' + checked + ' onchange="setAnswer(' + no + ', this.value)">';
            html += opsiHtml;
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
            
            var isImg = /^https?:\/\/.+\.(png|jpe?g|gif|webp|svg)(\?.*)?$/i.test(opsi.value.trim()) || opsi.value.includes('drive.google.com');
            var directUrl = isImg ? convertToDirectLink(opsi.value.trim()) : null;
            
            var opsiHtml = directUrl 
                ? '<img src="' + directUrl + '" class="img-opsi" onclick="event.preventDefault(); event.stopPropagation(); openLightbox(this.src)" referrerpolicy="no-referrer">' 
                : '<span>' + opsi.value + '</span>';

            html += '<label class="option-card ' + cls + '">';
            html += '<input type="checkbox" name="q' + no + '" value="' + val + '" ' + checked + ' onchange="setCheckboxAnswer(' + no + ', this.value, this.checked)">';
            html += opsiHtml;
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
// FUNGSI SET JAWABAN (global)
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

// ==========================================
// ANTI-CHEAT: DETEKSI PINDAH TAB
// ==========================================
var waktuMulaiHilang = null;

document.addEventListener('visibilitychange', function() {
    // Hanya jalankan jika sedang di halaman ujian dan belum submit
    if (document.getElementById('examPage').classList.contains('hidden')) return;
    if (isSubmitted || (currentUser && currentUser.submitted)) return;

    var now = new Date();

    if (document.hidden) {
        // Siswa meninggalkan tab
        waktuMulaiHilang = now.getTime();
    } else {
        // Siswa kembali ke tab
                // Siswa kembali ke tab
        if (waktuMulaiHilang) {
            var durasi = Math.round((now.getTime() - waktuMulaiHilang) / 1000);
            
            // Hanya catat jika durasi 1 detik atau lebih
            if (durasi >= 1) {
                var logKey = 'logFokus_' + currentUser.no_id + '_' + currentUser.nama_kuis;
                var logs = JSON.parse(localStorage.getItem(logKey) || '[]');
                
                logs.push({
                    no_id: currentUser.no_id,
                    nama_kuis: currentUser.nama_kuis,
                    event: 'pindah_tab',
                    timestamp: now.toISOString(),
                    durasi: durasi,
                    user_agent: navigator.userAgent
                });
                
                localStorage.setItem(logKey, JSON.stringify(logs));
                console.log('⚠️ [Anti-Cheat] Meninggalkan tab selama ' + durasi + ' detik. Log disimpan.');
            }
            
            waktuMulaiHilang = null;
        }
    }
});


function updateTimerDisplay() {
    if (timeRemaining < 0) timeRemaining = 0;
    var mins = Math.floor(timeRemaining / 60);
    var secs = timeRemaining % 60;
    timerDisplay.textContent = '⏰ ' + String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
    timerDisplay.classList.toggle('warning', timeRemaining < 300);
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

            if (shiftSoal > 0) {
                questions = shiftArray(questions, shiftSoal);
            }

            questions = questions.map(function(q, idx) {
                var opsiData = q.opsi.map(function(val, i) {
                    return { label: 'opsi' + (i+1), value: val };
                });
                
                if (q.jenis_soal === 'PG' || q.jenis_soal === 'PGK-MCMA') {
                    if (shiftOpsi > 0) {
                        opsiData = shiftArray(opsiData, shiftOpsi);
                    }
                }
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

// ================================================================
// SUBMIT
// ================================================================
async function submitExam() {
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

    // ... kode sebelumnya (document.querySelectorAll('.option-card input')...)

    // KIRIM LOG ANTI-CHEAT (Jika ada)
    var logKey = 'logFokus_' + currentUser.no_id + '_' + currentUser.nama_kuis;
    var logs = JSON.parse(localStorage.getItem(logKey) || '[]');
    
    if (logs.length > 0) {
        console.log('📡 Mengirim ' + logs.length + ' log anti-cheat...');
        try {
            await callGAS('logFokus', { logs: logs });
            localStorage.removeItem(logKey); // Hapus setelah terkirim
        } catch (e) {
            console.warn('⚠️ Gagal mengirim log anti-cheat, tapi submit tetap lanjut.', e);
        }
    }

    // ... lanjut ke callGAS('submitAnswers') ...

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

        isSubmitted = true;
        if (currentUser) currentUser.submitted = true;

        if (scoreResult.status !== 'success') {
            alert('Gagal menghitung skor: ' + scoreResult.message);
            removeExamData(currentUser.no_id, currentUser.nama_kuis);
            showPage('resultPage');
            skorBesar.textContent = '0';
            nilaiText.textContent = 'Benar 0 dari ' + allQuestions.length + ' soal';
            medali.textContent = '📚';
        } else {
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

// ================================================================
// PROCEED AFTER LOGIN
// ================================================================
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

    var kuisInfo = null;
    if (daftarKuis && daftarKuis.length > 0) {
        kuisInfo = daftarKuis.find(function(item) { return item.nama === currentUser.nama_kuis; });
    }
    if (kuisInfo && kuisInfo.status === 'completed') {
        alert('Anda sudah menyelesaikan ujian ini! Nilai Anda: ' + (kuisInfo.skor || 'telah dihitung'));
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

    var saved = getExamData(currentUser.no_id, currentUser.nama_kuis);
    console.log('🔵 [proceedAfterLogin] Data dari localStorage untuk kuis ini:', saved ? 'ada' : 'tidak ada');
    if (saved) {
        if (saved.status === 'completed') {
            console.log('🔵 [proceedAfterLogin] Kuis ini sudah selesai dikerjakan (dari localStorage).');
            removeExamData(currentUser.no_id, currentUser.nama_kuis);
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
        if (confirm('Anda memiliki jawaban yang belum disimpan. Lanjutkan?')) {
            allQuestions = saved.allQuestions;
            answers = saved.answers;
            currentIndex = saved.currentIndex || 0;
            timeRemaining = saved.timeRemaining || 0;
            shiftSoal = saved.shiftSoal || 0;
            totalSoal = saved.totalSoal || allQuestions.length;
            userDisplay.textContent = '👤 ' + currentUser.nama;
            examTitle.textContent = '📝 ' + (saved.nama_kuis || currentUser.nama_kuis || 'Ujian');
            showOverlay('⏳ Memuat soal...');
            showPage('examPage');
            renderQuestion();
            if (timeRemaining > 0) startTimer(timeRemaining);
            hideOverlay();
            return;
        } else {
            removeExamData(currentUser.no_id, currentUser.nama_kuis);
            console.log('🔵 [proceedAfterLogin] User tidak melanjutkan, hapus examData');
        }
    }

    console.log('🔵 [proceedAfterLogin] Memanggil loadQuestions dengan nama_kuis:', currentUser.nama_kuis);
    loadQuestions(currentUser.nama_kuis);
}

// ================================================================
// SHOW KUIS SELECTION
// ================================================================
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
            
            showOverlay('⏳ Memuat soal...');
            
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
        status: preloadMode ? 'preload' : 'in_progress'
    };
    saveExamData(currentUser.no_id, currentUser.nama_kuis, data);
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