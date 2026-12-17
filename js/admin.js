// ================================================================
// ADMIN.JS - Fitur Admin (Generate, Kartu Login, Refresh)
// ================================================================

// ================================================================
// LOAD ADMIN DATA (dengan timestamp & cooldown untuk lindungi kuota)
// ================================================================
var lastSyncTime = null;
var isSyncing = false;

async function loadAdminData() {
    // Cegah klik ganda / spam
    if (isSyncing) {
        console.warn('⚠️ Sinkronisasi sedang berjalan, tunggu sebentar.');
        return;
    }
    
    isSyncing = true;
    var refreshBtn = document.getElementById('refreshAdminBtn');
    if (refreshBtn) showButtonLoading(refreshBtn, '⏳ Sinkronisasi...');

    try {
        var result = await callGAS('adminMonitor', {});
        console.log('📊 [loadAdminData] Response:', result);
        
        if (result.status === 'success') {
            var data = result.data;
            
            // 1. Update Stats Card
            var statTotalSiswa = document.getElementById('statTotalSiswa');
            if (statTotalSiswa) statTotalSiswa.textContent = data.total || 0;
            
            var statSubmit = document.getElementById('statSubmit');
            if (statSubmit) statSubmit.textContent = data.submitted || 0;
            
            var statKuis = document.getElementById('statKuis');
            if (statKuis) {
                var uniqueKuis = new Set();
                (data.peserta || []).forEach(function(p) {
                    if (p.nama_kuis) uniqueKuis.add(p.nama_kuis);
                });
                statKuis.textContent = uniqueKuis.size;
            }

            // 2. Simpan Data & Render Tabel Peserta (via fungsi pagination)
                        // 2. Simpan Data & Render
            allPesertaData = data.peserta || [];
            daftarKuisAdmin = data.daftar_kuis || [];
            daftarSekolahAdmin = data.daftar_sekolah || [];

            if (!activeKuisTab || daftarKuisAdmin.indexOf(activeKuisTab) === -1) {
                activeKuisTab = daftarKuisAdmin[0] || '';
            }
            filterText = '';
            filterSekolah = '';
            filterStatus = '';
            currentPage = 1;

            renderAdminKuisTabs();
            renderAdminSekolahFilter();
            renderPesertaTable();

            // 3. Update Timestamp
            lastSyncTime = new Date();
            updateLastSyncDisplay();
        } else {
            document.getElementById('adminContent').innerHTML = '<div class="dash-empty">Gagal memuat data: ' + result.message + '</div>';
        }
        
        // Muat daftar pending proktor (hanya saat pertama atau sync manual)
        if (typeof loadPendingProktor === 'function') loadPendingProktor();

    } catch (error) {
        document.getElementById('adminContent').innerHTML = '<div class="dash-empty" style="color:#c62828;">Error: ' + error.message + '</div>';
        console.error('❌ [loadAdminData] Error:', error);
    } finally {
        if (refreshBtn) hideButtonLoading(refreshBtn);
        
        // Cooldown 5 detik untuk cegah spam klik
        if (refreshBtn) {
            refreshBtn.style.pointerEvents = 'none';
            refreshBtn.style.opacity = '0.5';
            setTimeout(function() {
                refreshBtn.style.pointerEvents = '';
                refreshBtn.style.opacity = '';
            }, 5000);
        }
        
        isSyncing = false;
    }
}

// ================================================================
// Update teks "Terakhir diperbarui" di UI
// ================================================================
function updateLastSyncDisplay() {
    var el = document.getElementById('lastSyncText');
    if (!el) return;
    if (!lastSyncTime) {
        el.textContent = '⏱️ Belum pernah disinkronkan pada sesi ini';
        return;
    }
    var hh = String(lastSyncTime.getHours()).padStart(2, '0');
    var mm = String(lastSyncTime.getMinutes()).padStart(2, '0');
    var ss = String(lastSyncTime.getSeconds()).padStart(2, '0');
    el.textContent = '⏱️ Terakhir diperbarui: ' + hh + ':' + mm + ':' + ss;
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
// KARTU LOGIN - LANGSUNG CETAK (Tanpa Popup)
// ================================================================
async function cetakKartuAdmin() {
    var kartuBtn = document.getElementById('kartuBtn');
    showButtonLoading(kartuBtn, '⏳ Memuat...');
    
    try {
        var result = await callGAS('getKartuData', {});
        if (result.status === 'success') {
            var kartuData = result.data.kartu || [];
            if (kartuData.length === 0) {
                alert('Tidak ada data siswa yang siap dicetak. Pastikan data sudah di-generate.');
                return;
            }

            var printData = {
                kartuData: kartuData,
                kertas: 'a4-portrait',
                warna: 'putih'
            };
            localStorage.setItem('kartuPrintData', JSON.stringify(printData));

            var win = window.open('cetak-kartu.html', '_blank');
            if (!win) {
                alert('Pop-up diblokir. Izinkan pop-up untuk halaman ini.');
            } else {
                win.focus();
            }
        } else {
            alert('Gagal mengambil data: ' + result.message);
        }
    } catch (error) {
        alert('Error: ' + error.message);
    } finally {
        hideButtonLoading(kartuBtn);
    }
}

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
    if (kartuBtn) kartuBtn.addEventListener('click', cetakKartuAdmin);
}

// Jalankan setup admin saat DOM siap
document.addEventListener('DOMContentLoaded', function() {
    setupAdminListeners();
    console.log('✅ [DOMContentLoaded] Admin listeners terpasang');
});

// ================================================================
// EVENT LISTENER UNTUK PENCARIAN & DROPDOWN BARIS
// ================================================================
document.addEventListener('DOMContentLoaded', function() {
    var searchInput = document.getElementById('filterPesertaInput');
    if (searchInput) {
        searchInput.addEventListener('input', function(e) {
            filterText = e.target.value;
            currentPage = 1; // Reset halaman saat mencari
            renderPesertaTable();
        });
    }

    var rowsSelect = document.getElementById('rowsPerPageSelect');
    if (rowsSelect) {
        rowsSelect.addEventListener('change', function(e) {
            rowsPerPage = parseInt(e.target.value) || 20;
            currentPage = 1; // Reset halaman
            renderPesertaTable();
        });
    }
});

// ================================================================
// PENDING PROKTOR (Fase 1.5)
// ================================================================
async function loadPendingProktor() {
    var container = document.getElementById('pendingProktorList');
    if (!container) return;
    container.innerHTML = '<div class="dash-loading">Memuat...</div>';
    try {
        var result = await callGAS('getPendingProktor', {});
        if (result.status === 'success') {
            var pending = result.data.pending || [];
            
            // Update Stats Card & Badge Sidebar
            var statPending = document.getElementById('statPending');
            if (statPending) statPending.textContent = pending.length;
            
            var badge = document.getElementById('pendingBadge');
            if (badge) {
                if (pending.length > 0) {
                    badge.style.display = 'inline-block';
                    badge.textContent = pending.length;
                } else {
                    badge.style.display = 'none';
                }
            }

            if (pending.length === 0) {
                container.innerHTML = '<div class="dash-empty">Tidak ada pendaftaran menunggu.</div>';
                return;
            }
            
            var html = '<div class="dash-table-wrap"><table class="dash-table">';
            html += '<thead><tr><th>Username</th><th>Nama</th><th>Sekolah</th><th>NPSN</th><th>Aksi</th></tr></thead><tbody>';
            
            pending.forEach(function(p) {
                var u = String(p.username).replace(/'/g, "\\'");
                html += '<tr>';
                html += '<td><strong>' + p.username + '</strong></td>';
                html += '<td>' + p.nama + '</td>';
                html += '<td>' + p.sekolah + '</td>';
                html += '<td>' + (p.npsn || '-') + '</td>';
                html += '<td>';
                html += '<button class="dash-btn success" onclick="approveProktor(\'' + u + '\')" style="padding:6px 12px; font-size:12px; margin-right:5px;">✅ Izinkan</button>';
                html += '<button class="dash-btn danger" onclick="rejectProktor(\'' + u + '\')" style="padding:6px 12px; font-size:12px;">❌ Tolak</button>';
                html += '</td></tr>';
            });
            html += '</tbody></table></div>';
            container.innerHTML = html;
        } else {
            container.innerHTML = '<div class="dash-empty" style="color:#c62828;">Gagal: ' + result.message + '</div>';
        }
    } catch (e) {
        container.innerHTML = '<div class="dash-empty" style="color:#c62828;">Error: ' + e.message + '</div>';
    }
}

window.approveProktor = async function(username) {
    if (!confirm('Izinkan "' + username + '" menjadi proktor?')) return;
    try {
        var result = await callGAS('approveProktor', { username: username });
        if (result.status === 'success') {
            alert('✅ ' + result.data.message);
            loadPendingProktor();
        } else {
            alert('Gagal: ' + result.message);
        }
    } catch (e) {
        alert('Error: ' + e.message);
    }
};

window.rejectProktor = async function(username) {
    if (!confirm('Tolak dan HAPUS pendaftaran "' + username + '"?\n\nTindakan ini tidak bisa dibatalkan.')) return;
    try {
        var result = await callGAS('rejectProktor', { username: username });
        if (result.status === 'success') {
            alert('❌ ' + result.data.message);
            loadPendingProktor();
        } else {
            alert('Gagal: ' + result.message);
        }
    } catch (e) {
        alert('Error: ' + e.message);
    }
};

// ================================================================
// VARIABEL FILTER & PAGINATION
// ================================================================
// ================================================================
// VARIABEL FILTER & PAGINATION
// ================================================================
let allPesertaData = [];
let currentPage = 1;
let rowsPerPage = 20;
let filterText = '';
let filterSekolah = '';
let filterStatus = '';
let activeKuisTab = '';
let daftarKuisAdmin = [];
let daftarSekolahAdmin = [];

// ================================================================
// RENDER TAB KUIS
// ================================================================
function renderAdminKuisTabs() {
    var container = document.getElementById('adminTabKuisContainer');
    if (!container) return;
    container.innerHTML = '';

    if (daftarKuisAdmin.length === 0) {
        container.innerHTML = '<span style="font-size:13px; color:#7a8a9e;">Belum ada kuis.</span>';
        return;
    }

    daftarKuisAdmin.forEach(function(kuis) {
        var total = allPesertaData.filter(s => s.nama_kuis === kuis).length;
        var selesai = allPesertaData.filter(s => s.nama_kuis === kuis && s.sudahSubmit).length;

        var tab = document.createElement('button');
        tab.style.cssText = 'padding:8px 14px; font-size:12px; font-weight:700; border-radius:8px; border:none; cursor:pointer; transition:0.2s;';
        if (kuis === activeKuisTab) {
            tab.style.background = '#4fc3f7';
            tab.style.color = '#fff';
        } else {
            tab.style.background = '#f1f5f9';
            tab.style.color = '#475569';
            tab.style.border = '1px solid #cbd5e1';
        }
        tab.innerHTML = `${kuis} <span style="font-weight:500; opacity:0.85;">(${selesai}/${total})</span>`;
        tab.onclick = function() {
            activeKuisTab = kuis;
            currentPage = 1;
            renderAdminKuisTabs();
            renderPesertaTable();
        };
        container.appendChild(tab);
    });
}

// ================================================================
// RENDER FILTER SEKOLAH
// ================================================================
function renderAdminSekolahFilter() {
    var sel = document.getElementById('filterSekolahAdmin');
    if (!sel) return;
    var currentVal = sel.value;
    sel.innerHTML = '<option value="">-- Semua Sekolah --</option>';
    daftarSekolahAdmin.forEach(function(s) {
        var opt = document.createElement('option');
        opt.value = s.npsn;
        opt.textContent = s.sekolah;
        sel.appendChild(opt);
    });
    if (currentVal) sel.value = currentVal;
}

// ================================================================
// RENDER TABEL PESERTA
// ================================================================
function renderPesertaTable() {
    var container = document.getElementById('adminContent');
    var pagination = document.getElementById('paginationControls');
    if (!container) return;

    // 1. Filter
    var filtered = allPesertaData.filter(function(p) {
        if (activeKuisTab && p.nama_kuis !== activeKuisTab) return false;
        if (filterSekolah && p.npsn !== filterSekolah) return false;
        if (filterStatus === 'selesai' && !p.sudahSubmit) return false;
        if (filterStatus === 'belum' && p.sudahSubmit) return false;

        if (filterText) {
            var t = filterText.toLowerCase();
            var matchNama = (p.nama || '').toLowerCase().includes(t);
            var matchSekolah = (p.sekolah || '').toLowerCase().includes(t);
            var matchNoId = (p.no_id || '').toLowerCase().includes(t);
            if (!matchNama && !matchSekolah && !matchNoId) return false;
        }
        return true;
    });

    // 2. Pagination
    var totalRows = filtered.length;
    var totalPages = Math.ceil(totalRows / rowsPerPage) || 1;
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    var startIdx = (currentPage - 1) * rowsPerPage;
    var endIdx = startIdx + rowsPerPage;
    var pageData = filtered.slice(startIdx, endIdx);

    // 3. Render Tabel
    var html = '<div class="dash-table-wrap"><table class="dash-table">';
    html += '<thead><tr><th>No ID</th><th>Nama</th><th>Sekolah</th><th>Status Generate</th><th>Status Ujian</th></tr></thead><tbody>';
    
    if (pageData.length === 0) {
        html += '<tr><td colspan="5" style="text-align:center; color:#7a8a9e;">Tidak ada data yang sesuai filter.</td></tr>';
    } else {
        pageData.forEach(function(p) {
            var genClass = p.status === 'Siap Ujian' ? 'dash-badge-pill success' : 'dash-badge-pill warning';
            var ujianClass = p.sudahSubmit ? 'dash-badge-pill success' : 'dash-badge-pill warning';
            var ujianText = p.sudahSubmit ? '✅ Selesai' : '⏳ Mengerjakan';
            
            html += '<tr>';
            html += '<td style="font-family:monospace; color:#64748b;">' + (p.no_id || '-') + '</td>';
            html += '<td><strong>' + (p.nama || '-') + '</strong></td>';
            html += '<td>' + (p.sekolah || '-') + '</td>';
            html += '<td><span class="' + genClass + '">' + (p.status === 'Siap Ujian' ? '✅ ' : '⏳ ') + p.status + '</span></td>';
            html += '<td><span class="' + ujianClass + '">' + ujianText + '</span></td>';
            html += '</tr>';
        });
    }
    html += '</tbody></table></div>';
    container.innerHTML = html;

    // 4. Pagination
    if (totalRows === 0) {
        pagination.innerHTML = '<span style="font-size:12px; color:#7a8a9e;">Menampilkan 0 baris</span><div></div>';
        return;
    }

    var startShow = startIdx + 1;
    var endShow = Math.min(endIdx, totalRows);
    
    var pagHtml = '<span style="font-size:12px; color:#7a8a9e;">Menampilkan ' + startShow + '–' + endShow + ' dari ' + totalRows + ' baris</span>';
    pagHtml += '<div style="display:flex; gap:5px;">';
    
    var prevDisabled = currentPage === 1 ? 'disabled style="opacity:0.5; cursor:not-allowed;"' : '';
    pagHtml += '<button ' + prevDisabled + ' onclick="changePage(' + (currentPage - 1) + ')" class="dash-btn outline" style="padding:6px 12px; font-size:12px;"><i class="fas fa-chevron-left"></i> Prev</button>';
    
    pagHtml += '<span style="padding:6px 12px; font-weight:600; font-size:12px; background:#f1f5f9; border-radius:6px;">Hal ' + currentPage + ' / ' + totalPages + '</span>';
    
    var nextDisabled = currentPage === totalPages ? 'disabled style="opacity:0.5; cursor:not-allowed;"' : '';
    pagHtml += '<button ' + nextDisabled + ' onclick="changePage(' + (currentPage + 1) + ')" class="dash-btn outline" style="padding:6px 12px; font-size:12px;">Next <i class="fas fa-chevron-right"></i></button>';
    
    pagHtml += '</div>';
    pagination.innerHTML = pagHtml;
}

// ================================================================
// GANTI HALAMAN
// ================================================================
window.changePage = function(page) {
    currentPage = page;
    renderPesertaTable();
};

// ================================================================
// EVENT LISTENER — FILTER (Bagian Baru)
// ================================================================
document.addEventListener('DOMContentLoaded', function() {
    // Filter sekolah
    var selSekolah = document.getElementById('filterSekolahAdmin');
    if (selSekolah) {
        selSekolah.addEventListener('change', function(e) {
            filterSekolah = e.target.value;
            currentPage = 1;
            renderPesertaTable();
        });
    }

    // Filter status
    var selStatus = document.getElementById('filterStatusAdmin');
    if (selStatus) {
        selStatus.addEventListener('change', function(e) {
            filterStatus = e.target.value;
            currentPage = 1;
            renderPesertaTable();
        });
    }

    // Reset filter
    var btnReset = document.getElementById('btnResetFilterAdmin');
    if (btnReset) {
        btnReset.addEventListener('click', function() {
            filterText = '';
            filterSekolah = '';
            filterStatus = '';
            currentPage = 1;
            var inp = document.getElementById('filterPesertaInput');
            if (inp) inp.value = '';
            var s1 = document.getElementById('filterSekolahAdmin');
            if (s1) s1.value = '';
            var s2 = document.getElementById('filterStatusAdmin');
            if (s2) s2.value = '';
            renderPesertaTable();
        });
    }
});