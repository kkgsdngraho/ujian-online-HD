// ================================================================
// AUTH.JS — Login (peserta/admin/proktor) + registrasi proktor
// ================================================================

var kodeProktorVerified = '';

// ================================================================
// LOGIN UTAMA
// ================================================================
async function handleLogin() {
    console.log('🔐 [handleLogin] START');
    var role = roleSelect.value;
    var username = usernameInput.value.trim();
    var password = passwordInput.value.trim();

    if (!username || !password) {
        loginError.style.display = 'block';
        loginError.textContent = 'Username dan password harus diisi';
        console.warn('⚠️ [handleLogin] Username atau password kosong');
        return;
    }
        loginError.style.display = 'none';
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
            loginError.style.display = 'block';
            loginError.innerHTML = formattedMsg.replace(/\n/g, '<br>');
            console.warn('❌ [handleLogin] Login gagal:', result.message);
            hideButtonLoading(loginBtn);
            return;
        }

        currentUser = result.data;
        console.log('✅ [handleLogin] currentUser:', currentUser);

                if (role === 'admin') {
            // Simpan sesi admin
            sessionStorage.setItem('adminSession', JSON.stringify({
                username: username,
                nama: currentUser.name || 'Administrator',
                role: 'admin',
                loginAt: new Date().toISOString()
            }));
            console.log('✅ [handleLogin] Login admin sukses, redirect ke admin.html');
            window.location.href = 'admin.html';
            return;
        }

        if (role === 'proktor') {
            sessionStorage.setItem('proktorSession', JSON.stringify({
                username: currentUser.username,
                nama: currentUser.nama,
                sekolah: currentUser.sekolah,
                npsn: currentUser.npsn || '',
                loginAt: new Date().toISOString()
            }));
            console.log('✅ [handleLogin] Login proktor sukses, redirect ke proktor.html');
            window.location.href = 'proktor.html';
            return;
        }

        if (currentUser.daftar_kuis && currentUser.daftar_kuis.length > 0) {
            daftarKuis = currentUser.daftar_kuis;
            console.log('🔵 [handleLogin] daftarKuis dengan status:', daftarKuis);
        }

        if (daftarKuis.length === 1) {
            var kuis = daftarKuis[0];
            if (kuis.status === 'completed') {
                alert('Anda sudah menyelesaikan ujian ini! Nilai Anda: ' + (kuis.skor || 'telah dihitung'));
                hideButtonLoading(loginBtn);
                return;
            }
            currentUser.nama_kuis = kuis.nama;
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

        showKuisSelection(daftarKuis);
        hideButtonLoading(loginBtn);
        console.log('🔵 [handleLogin] Menampilkan modal pilihan kuis');

    } catch (error) {
        console.error('❌ [handleLogin] Error:', error);
        loginError.style.display = 'block';
        loginError.textContent = 'Gagal terhubung ke server: ' + error.message;
        hideButtonLoading(loginBtn);
        hideOverlay();
    }
}

// ================================================================
// REGISTRASI PROKTOR MANDIRI (Fase 1.5)
// ================================================================
function openProktorKodeModal() {
    var modal = document.getElementById('proktorKodeModal');
    if (!modal) return;
    modal.classList.remove('hidden');
    modal.classList.add('open');
    var input = document.getElementById('kodeProktorInput');
    if (input) input.value = '';
    var err = document.getElementById('kodeErrorMsg');
    if (err) err.textContent = '';
}

function closeProktorKodeModal() {
    var modal = document.getElementById('proktorKodeModal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.classList.add('hidden');
}

function closeProktorFormModal() {
    var modal = document.getElementById('proktorFormModal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.classList.add('hidden');
}

async function cekKodeProktor() {
    var kode = document.getElementById('kodeProktorInput').value.trim();
    var err = document.getElementById('kodeErrorMsg');
    var btn = document.getElementById('cekKodeBtn');
    if (!kode) {
        err.textContent = 'Kode tidak boleh kosong';
        return;
    }
    showButtonLoading(btn, '⏳ Mengecek...');
    try {
        var result = await callGAS('validateKodeProktor', { kode: kode });
        if (result.status === 'success') {
            kodeProktorVerified = kode;
            closeProktorKodeModal();
            openProktorFormModal();
        } else {
            err.textContent = result.message || 'Kode salah';
        }
    } catch (e) {
        err.textContent = 'Error: ' + e.message;
    } finally {
        hideButtonLoading(btn);
    }
}

function openProktorFormModal() {
    var modal = document.getElementById('proktorFormModal');
    if (!modal) return;
    modal.classList.remove('hidden');
    modal.classList.add('open');

    // Reset form
    document.getElementById('regUsername').value = '';
    document.getElementById('regPassword').value = '';
    document.getElementById('regPasswordConfirm').value = '';
    document.getElementById('regNama').value = '';
    document.getElementById('regSekolah').value = '';
    document.getElementById('regNpsn').value = '';
    document.getElementById('regErrorMsg').textContent = '';

    // Reset toggle password ke kondisi tersembunyi
    var pw = document.getElementById('regPassword');
    var pwC = document.getElementById('regPasswordConfirm');
    if (pw) pw.type = 'password';
    if (pwC) pwC.type = 'password';
        var allToggles = document.querySelectorAll('#proktorFormModal .password-toggle');
    allToggles.forEach(function(b) { b.innerHTML = getEyeIcon('open'); });
}

async function submitRegistrasiProktor() {
    var username = document.getElementById('regUsername').value.trim().toLowerCase();
    var password = document.getElementById('regPassword').value.trim();
    var confirmPw = document.getElementById('regPasswordConfirm').value.trim();
    var nama = document.getElementById('regNama').value.trim();
    var sekolah = document.getElementById('regSekolah').value.trim();
    var npsn = document.getElementById('regNpsn').value.trim();
    var err = document.getElementById('regErrorMsg');
    var btn = document.getElementById('submitRegBtn');

    if (!username || username.length < 3) { err.textContent = 'Username minimal 3 karakter'; return; }
    if (!/^[a-z0-9_]+$/.test(username)) { err.textContent = 'Username hanya huruf kecil, angka, underscore'; return; }
    if (!password || password.length < 6) { err.textContent = 'Password minimal 6 karakter'; return; }
    if (password !== confirmPw) { err.textContent = 'Konfirmasi password tidak cocok'; return; }
    if (!nama) { err.textContent = 'Nama wajib diisi'; return; }
    if (!sekolah) { err.textContent = 'Nama sekolah wajib diisi'; return; }
    if (!/^\d{8}$/.test(npsn)) { err.textContent = 'NPSN harus 8 digit angka'; return; }

    showButtonLoading(btn, '⏳ Mendaftar...');
    try {
        var result = await callGAS('registerProktor', {
            kode: kodeProktorVerified,
            username: username,
            password: password,
            nama: nama,
            sekolah: sekolah,
            npsn: npsn
        });
        if (result.status === 'success') {
            closeProktorFormModal();
            alert('✅ Pendaftaran berhasil!\n\nTunggu persetujuan admin sebelum bisa login.');
        } else {
            err.textContent = result.message || 'Pendaftaran gagal';
        }
    } catch (e) {
        err.textContent = 'Error: ' + e.message;
    } finally {
        hideButtonLoading(btn);
    }
}

window.togglePw = function(inputId, btn) {
    var input = document.getElementById(inputId);
    if (!input) return;
    if (input.type === 'password') {
        input.type = 'text';
        btn.innerHTML = getEyeIcon('closed');
    } else {
        input.type = 'password';
        btn.innerHTML = getEyeIcon('open');
    }
};

// ================================================================
// EVENT LISTENER REGISTRASI PROKTOR
// ================================================================
document.addEventListener('DOMContentLoaded', function() {
    var link = document.getElementById('daftarProktorLink');
    if (link) {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            openProktorKodeModal();
        });
    }
    var cekBtn = document.getElementById('cekKodeBtn');
    if (cekBtn) cekBtn.addEventListener('click', cekKodeProktor);
    var tutupKode = document.getElementById('tutupKodeBtn');
    if (tutupKode) tutupKode.addEventListener('click', closeProktorKodeModal);
    var submitReg = document.getElementById('submitRegBtn');
    if (submitReg) submitReg.addEventListener('click', submitRegistrasiProktor);
    var tutupReg = document.getElementById('tutupRegBtn');
    if (tutupReg) tutupReg.addEventListener('click', closeProktorFormModal);
});