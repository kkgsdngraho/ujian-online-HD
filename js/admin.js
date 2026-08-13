// ================================================================
// ADMIN.JS - Fitur Admin (Generate, Kartu Login, Refresh)
// ================================================================

// Variabel global untuk kartu
let kartuData = [];
let kartuNamaKuis = 'Ujian Online SD';
let kartuJadwal = ''; // Tambahan untuk menyimpan jadwal dari CONFIG

// ================================================================
// LOAD ADMIN DATA (dashboard)
// ================================================================
async function loadAdminData() {
    var refreshBtn = document.getElementById('refreshAdminBtn');
    if (refreshBtn) showButtonLoading(refreshBtn, '⏳ Refresh...');
    try {
        var result = await callGAS('adminMonitor', {});
        console.log('📊 [loadAdminData] Response:', result);
        if (result.status === 'success') {
            var data = result.data;
            var html = '<p>Total Peserta: <strong>' + data.total + '</strong> | Sudah Submit: <strong>' + data.submitted + '</strong></p><h3>📋 Daftar Peserta</h3>';
            data.peserta.forEach(function(p) {
                var badge = p.sudahSubmit ? 'badge' : 'badge badge-warning';
                html += '<div class="status-item"><span>' + p.nama + ' (' + (p.nama_kuis || '') + ')</span><span class="' + badge + '">' + (p.sudahSubmit ? '✅ Selesai' : '⏳ Mengerjakan') + '</span></div>';
            });
            document.getElementById('adminContent').innerHTML = html;
        } else {
            document.getElementById('adminContent').innerHTML = 'Gagal memuat data: ' + result.message;
        }
    } catch (error) {
        document.getElementById('adminContent').innerHTML = 'Error: ' + error.message;
        console.error('❌ [loadAdminData] Error:', error);
    } finally {
        if (refreshBtn) hideButtonLoading(refreshBtn);
    }
}

// ================================================================
// GENERATE PESERTA
// ================================================================
async function handleGenerate() {
    var modeRadio = document.querySelector('input[name="generateMode"]:checked');
    var mode = modeRadio ? modeRadio.value : 'all';
    var resultDiv = document.getElementById('generateResult');
    var genBtn = document.getElementById('generateBtn');
    resultDiv.textContent = '⏳ Sedang memproses...';
    resultDiv.style.color = 'orange';
    showButtonLoading(genBtn, '⏳ Generate...');
    try {
        var result = await callGAS('generatePeserta', { mode: mode });
        console.log('🔧 [handleGenerate] Response:', result);
        if (result.status === 'success') {
            resultDiv.textContent = result.data.message || 'Berhasil generate!';
            resultDiv.style.color = 'green';
            loadAdminData(); // refresh dashboard
        } else {
            resultDiv.textContent = 'Gagal: ' + result.message;
            resultDiv.style.color = 'red';
        }
    } catch (error) {
        resultDiv.textContent = 'Error: ' + error.message;
        resultDiv.style.color = 'red';
        console.error('❌ [handleGenerate] Error:', error);
    } finally {
        hideButtonLoading(genBtn);
    }
}

// ================================================================
// KARTU LOGIN - BUKA POPUP
// ================================================================
// ================================================================
// KARTU LOGIN - BUKA POPUP
// ================================================================
async function bukaPopupKartu() {
    console.log('🟢 [bukaPopupKartu] dipanggil');
    var popup = document.getElementById('kartuPopup');
    var totalSpan = document.getElementById('kartuTotal');
    var skippedSpan = document.getElementById('kartuSkipped');
    var kartuBtn = document.getElementById('kartuBtn');
    
    if (!popup) {
        console.error('❌ [bukaPopupKartu] Elemen popup tidak ditemukan!');
        alert('Terjadi kesalahan: elemen popup tidak ditemukan.');
        return;
    }
    
    showButtonLoading(kartuBtn, '⏳ Memuat...');
    try {
        var result = await callGAS('getKartuData', {});
        console.log('📦 [bukaPopupKartu] Data kartu dari GAS:', JSON.stringify(result));
        if (result.status === 'success') {
            var rawKartu = result.data.kartu || [];
            var total = result.data.total || 0;
            var skipped = result.data.skipped || 0;
            
            // Jadwal diambil dari data pertama (jika ada) untuk fallback
            kartuJadwal = '';
            if (rawKartu.length > 0 && rawKartu[0].tanggal_pelaksanaan) {
                kartuJadwal = rawKartu[0].tanggal_pelaksanaan;
                console.log('📅 [bukaPopupKartu] Jadwal dari data pertama:', kartuJadwal);
            } else {
                console.warn('⚠️ [bukaPopupKartu] Tidak ada jadwal di data kartu.');
            }
            
            // SIMPAN DATA KE KARTU (pastikan setiap item punya nama_kuis)
            kartuData = rawKartu.map(function(item) {
                // Jika item tidak punya tanggal_pelaksanaan, gunakan kartuJadwal (fallback)
                if (!item.tanggal_pelaksanaan && kartuJadwal) {
                    item.tanggal_pelaksanaan = kartuJadwal;
                }
                // Pastikan nama_kuis ada (jika kosong, gunakan default)
                if (!item.nama_kuis) {
                    item.nama_kuis = 'Ujian Online SD';
                }
                return item;
            });
            
            console.log('✅ [bukaPopupKartu] kartuData dengan jadwal:', kartuData);
            
            totalSpan.textContent = total;
            if (skipped > 0) {
                skippedSpan.textContent = '⚠️ ' + skipped + ' peserta belum memiliki username/password (tidak dicetak).';
            } else {
                skippedSpan.textContent = '';
            }
            
            popup.classList.add('open');
            console.log('✅ [bukaPopupKartu] Popup dibuka, total kartu:', total);
            console.log('🔍 [bukaPopupKartu] Contoh data pertama (dengan jadwal):', kartuData[0]);
        } else {
            alert('Gagal mengambil data: ' + result.message);
            console.error('❌ [bukaPopupKartu] Gagal getKartuData:', result.message);
        }
    } catch (error) {
        alert('Error: ' + error.message);
        console.error('❌ [bukaPopupKartu] Error:', error);
    } finally {
        hideButtonLoading(kartuBtn);
    }
}

function tutupPopupKartu() {
    var popup = document.getElementById('kartuPopup');
    if (popup) popup.classList.remove('open');
    console.log('🔒 [tutupPopupKartu] Popup ditutup');
}

// ================================================================
// KARTU LOGIN - CETAK (buka halaman terpisah)
// ================================================================
window.cetakKartu = function() {
    console.log('🖨️ [cetakKartu] dipanggil');
    try {
        var kertasInput = document.querySelector('input[name="kertas"]:checked');
        var warnaInput = document.querySelector('input[name="warna"]:checked');
        if (!kertasInput || !warnaInput) {
            alert('Pilih ukuran kertas dan warna terlebih dahulu.');
            return;
        }
        var kertas = kertasInput.value;
        var warna = warnaInput.value;
        
        if (!kartuData || kartuData.length === 0) {
            alert('Tidak ada data kartu untuk dicetak.');
            console.warn('⚠️ [cetakKartu] kartuData kosong');
            return;
        }

        // Pastikan setiap item memiliki jadwal (gunakan kartuJadwal jika tidak ada)
        var dataWithJadwal = kartuData.map(function(item) {
            if (!item.tanggal_pelaksanaan && kartuJadwal) {
                item.tanggal_pelaksanaan = kartuJadwal;
            }
            if (!item.nama_kuis) {
                item.nama_kuis = 'Ujian Online SD';
            }
            return item;
        });

        console.log('📦 [cetakKartu] Data yang akan dicetak:', dataWithJadwal);

        // Simpan data ke localStorage (tanpa kartuNamaKuis global)
        var printData = {
            kartuData: dataWithJadwal,
            kertas: kertas,
            warna: warna
        };
        localStorage.setItem('kartuPrintData', JSON.stringify(printData));
        console.log('✅ [cetakKartu] Data disimpan ke localStorage, total kartu:', dataWithJadwal.length);

        var win = window.open('cetak-kartu.html', '_blank');
        if (!win) {
            alert('Pop-up diblokir. Izinkan pop-up untuk halaman ini.');
            return;
        }
        win.focus();

        tutupPopupKartu();

    } catch (error) {
        console.error('❌ [cetakKartu] Error:', error);
        alert('Terjadi kesalahan: ' + error.message);
    }
};

// ================================================================
// EVENT LISTENER ADMIN
// ================================================================
function setupAdminListeners() {
    console.log('🔧 [setupAdminListeners] Memasang event listener admin...');
    
    var generateBtn = document.getElementById('generateBtn');
    if (generateBtn) generateBtn.addEventListener('click', handleGenerate);
    
    var refreshBtn = document.getElementById('refreshAdminBtn');
    if (refreshBtn) refreshBtn.addEventListener('click', loadAdminData);
    
    var kartuBtn = document.getElementById('kartuBtn');
    if (kartuBtn) kartuBtn.addEventListener('click', bukaPopupKartu);
    
    var tutupBtn = document.getElementById('tutupKartuBtn');
    if (tutupBtn) tutupBtn.addEventListener('click', tutupPopupKartu);
    
    var popup = document.getElementById('kartuPopup');
    if (popup) {
        popup.addEventListener('click', function(e) {
            if (e.target === this) tutupPopupKartu();
        });
    }
    
    var cetakBtn = document.getElementById('cetakKartuBtn');
    if (cetakBtn) {
        cetakBtn.addEventListener('click', window.cetakKartu);
        console.log('✅ [setupAdminListeners] Event listener cetakKartuBtn terpasang');
    }
}

// Jalankan setup admin saat DOM siap
document.addEventListener('DOMContentLoaded', function() {
    setupAdminListeners();
    console.log('✅ [DOMContentLoaded] Admin listeners terpasang');
});