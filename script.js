// ================= PENYIMPANAN LOCALSTORAGE & DATA CONTOH =================
const STORAGE_KEYS = {
    VENDORS: 'vendortrack_vendors',
    CRITERIA: 'vendortrack_criteria',
    SCORES: 'vendortrack_scores',
    LOGS: 'vendortrack_logs'
};

const DEFAULT_DATA = {
    vendors: [
        { id: 'v1', kode: 'V-01', nama: 'PT Nusantara Tech', alamat: 'Jl. Gatot Subroto Kav. 12, Jakarta', telepon: '021-5550192', email: 'sales@nusantaratech.id', deskripsi: 'Supplier perangkat keras IT dan server enterprise' },
        { id: 'v2', kode: 'V-02', nama: 'CV Mitra Abadi Jaya', alamat: 'Jl. Ahmad Yani No. 88, Bandung', telepon: '022-7204411', email: 'admin@mitraabadi.co.id', deskripsi: 'Distributor peralatan kantor dan solusi jaringan' },
        { id: 'v3', kode: 'V-03', nama: 'PT Global Solusindo', alamat: 'Jl. HR Muhammad No. 45, Surabaya', telepon: '031-7348890', email: 'info@globalsolusindo.com', deskripsi: 'Vendor pengadaan perangkat elektronik & sistem keamanan' },
        { id: 'v4', kode: 'V-04', nama: 'PT Prima Karya Logistik', alamat: 'Jl. Merdeka No. 19, Tangerang', telepon: '021-5987721', email: 'kontak@primakarya.id', deskripsi: 'Penyedia perlengkapan industri dan pengadaan umum' }
    ],
    criteria: [
        { id: 'c1', kode: 'C1', nama: 'Harga Penawaran', bobot: 25, jenis: 'Cost' },
        { id: 'c2', kode: 'C2', nama: 'Kualitas Produk', bobot: 30, jenis: 'Benefit' },
        { id: 'c3', kode: 'C3', nama: 'Ketepatan Pengiriman', bobot: 20, jenis: 'Benefit' },
        { id: 'c4', kode: 'C4', nama: 'Pelayanan & Garansi', bobot: 15, jenis: 'Benefit' },
        { id: 'c5', kode: 'C5', nama: 'Pengalaman Vendor', bobot: 10, jenis: 'Benefit' }
    ],
    scores: {
        v1: { c1: 4, c2: 5, c3: 4, c4: 5, c5: 5 },
        v2: { c1: 2, c2: 4, c3: 5, c4: 4, c5: 3 },
        v3: { c1: 3, c2: 5, c3: 3, c4: 4, c5: 4 },
        v4: { c1: 2, c2: 3, c3: 4, c4: 3, c5: 4 }
    },
    logs: [
        { text: 'Inisialisasi sistem VendorTrack dengan 4 vendor dan 5 kriteria TOPSIS.', time: 'Sistem Awal' }
    ]
};

let vendors = [];
let criteria = [];
let scores = {};
let logs = [];

function loadData() {
    const savedVendors = localStorage.getItem(STORAGE_KEYS.VENDORS);
    if (!savedVendors) {
        vendors = JSON.parse(JSON.stringify(DEFAULT_DATA.vendors));
        criteria = JSON.parse(JSON.stringify(DEFAULT_DATA.criteria));
        scores = JSON.parse(JSON.stringify(DEFAULT_DATA.scores));
        logs = JSON.parse(JSON.stringify(DEFAULT_DATA.logs));
        saveData();
    } else {
        vendors = JSON.parse(savedVendors);
        criteria = JSON.parse(localStorage.getItem(STORAGE_KEYS.CRITERIA) || '[]');
        scores = JSON.parse(localStorage.getItem(STORAGE_KEYS.SCORES) || '{}');
        logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOGS) || '[]');
    }
}

function saveData() {
    localStorage.setItem(STORAGE_KEYS.VENDORS, JSON.stringify(vendors));
    localStorage.setItem(STORAGE_KEYS.CRITERIA, JSON.stringify(criteria));
    localStorage.setItem(STORAGE_KEYS.SCORES, JSON.stringify(scores));
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
}

function addLog(text) {
    const now = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    logs.unshift({ text, time: `Hari ini, ${now}` });
    if (logs.length > 8) logs.pop();
    saveData();
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<i class="fa-solid ${type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation'}"></i> <span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
}

// ================= MESIN PERHITUNGAN METODE TOPSIS =================
function calculateTOPSIS() {
    if (vendors.length === 0 || criteria.length === 0) {
        return { valid: false, message: 'Minimal harus ada 1 vendor dan 1 kriteria untuk menghitung TOPSIS.' };
    }

    const totalBobotRaw = criteria.reduce((sum, c) => sum + Number(c.bobot), 0);
    if (totalBobotRaw <= 0) {
        return { valid: false, message: 'Total bobot kriteria harus lebih besar dari 0.' };
    }

    const normalizedWeights = criteria.map(c => ({
        ...c,
        w: Number(c.bobot) / totalBobotRaw
    }));

    const matrixX = vendors.map(v => {
        const row = {};
        criteria.forEach(c => {
            const val = scores[v.id] && scores[v.id][c.id] !== undefined ? Number(scores[v.id][c.id]) : 1;
            row[c.id] = val > 0 ? val : 1;
        });
        return { vendor: v, values: row };
    });

    const divisors = {};
    criteria.forEach(c => {
        const sumSq = matrixX.reduce((sum, item) => sum + Math.pow(item.values[c.id], 2), 0);
        divisors[c.id] = Math.sqrt(sumSq);
    });

    const matrixR = matrixX.map(item => {
        const row = {};
        criteria.forEach(c => {
            row[c.id] = divisors[c.id] === 0 ? 0 : item.values[c.id] / divisors[c.id];
        });
        return { vendor: item.vendor, values: row };
    });

    const matrixY = matrixR.map(item => {
        const row = {};
        normalizedWeights.forEach(c => {
            row[c.id] = c.w * item.values[c.id];
        });
        return { vendor: item.vendor, values: row };
    });

    const idealPos = {};
    const idealNeg = {};
    normalizedWeights.forEach(c => {
        const colValues = matrixY.map(item => item.values[c.id]);
        if (c.jenis === 'Benefit') {
            idealPos[c.id] = Math.max(...colValues);
            idealNeg[c.id] = Math.min(...colValues);
        } else {
            idealPos[c.id] = Math.min(...colValues);
            idealNeg[c.id] = Math.max(...colValues);
        }
    });

    const results = matrixY.map(item => {
        let sumDistPos = 0;
        let sumDistNeg = 0;
        normalizedWeights.forEach(c => {
            sumDistPos += Math.pow(item.values[c.id] - idealPos[c.id], 2);
            sumDistNeg += Math.pow(item.values[c.id] - idealNeg[c.id], 2);
        });
        const dPlus = Math.sqrt(sumDistPos);
        const dMinus = Math.sqrt(sumDistNeg);
        const denom = dPlus + dMinus;
        const preference = denom === 0 ? 0 : dMinus / denom;
        return { vendor: item.vendor, dPlus, dMinus, preference };
    });

    const topScore = results.reduce((maxVal, r) => Math.max(maxVal, r.preference), 0);

    const ranked = [...results]
        .sort((a, b) => b.preference - a.preference)
        .map((item, idx) => ({
            ...item,
            rank: idx + 1,
            status: idx === 0 ? 'Rekomendasi Utama' : (idx === 1 ? 'Alternatif Cadangan' : 'Dipertimbangkan'),
            keterangan: idx === 0
                ? 'Memiliki kedekatan tertinggi terhadap solusi ideal positif.'
                : `Selisih ${(topScore - item.preference).toFixed(4)} poin dari peringkat 1.`
        }));

    return {
        valid: true, totalBobotRaw, normalizedWeights, matrixX, divisors,
        matrixR, matrixY, idealPos, idealNeg, results, ranked
    };
}

// ================= NAVIGASI =================
function initNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    const pages = document.querySelectorAll('.page-section');
    const pageTitle = document.getElementById('pageTitle');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');

    const titles = {
        dashboard: 'Dashboard',
        vendor: 'Data Vendor',
        kriteria: 'Data Kriteria',
        penilaian: 'Penilaian Vendor',
        perhitungan: 'Perhitungan Metode TOPSIS',
        perangkingan: 'Hasil Perangkingan',
        laporan: 'Laporan Lengkap'
    };

    window.navigateTo = function(target) {
        navLinks.forEach(l => l.classList.toggle('active', l.getAttribute('data-page') === target));
        pages.forEach(p => p.classList.toggle('active', p.id === `page-${target}`));
        pageTitle.textContent = titles[target] || 'VendorTrack';
        sidebar.classList.remove('open');
        overlay.classList.remove('active');
        refreshAllViews();
    };

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            navigateTo(link.getAttribute('data-page'));
        });
    });

    document.getElementById('menuToggle').addEventListener('click', () => {
        sidebar.classList.add('open');
        overlay.classList.add('active');
    });

    const closeSidebar = () => {
        sidebar.classList.remove('open');
        overlay.classList.remove('active');
    };
    document.getElementById('closeSidebarBtn').addEventListener('click', closeSidebar);
    overlay.addEventListener('click', closeSidebar);

    document.getElementById('btnKeDetailPerhitungan').addEventListener('click', () => navigateTo('perhitungan'));
}

// ================= HELPER IKON MEDALI & GRAFIK =================
function getRankMedalIcon(rank) {
    if (rank === 1) return '<i class="fa-solid fa-medal" style="color:#059669;"></i> ';
    if (rank === 2) return '<i class="fa-solid fa-medal" style="color:#64748B;"></i> ';
    if (rank === 3) return '<i class="fa-solid fa-medal" style="color:#B45309;"></i> ';
    return '';
}

function renderBarChart(containerId, rankedData) {
    const container = document.getElementById(containerId);
    if (!rankedData || rankedData.length === 0) {
        container.innerHTML = `<p class="text-muted">Belum ada data perhitungan.</p>`;
        return;
    }

    container.innerHTML = rankedData.map(item => {
        const pct = Math.max(5, Math.min(100, item.preference * 100)).toFixed(1);
        const isBest = item.rank === 1;
        return `
            <div class="chart-row">
                <div class="chart-label-row">
                    <span>${getRankMedalIcon(item.rank)}#${item.rank} ${item.vendor.nama}</span>
                    <span>${item.preference.toFixed(4)}</span>
                </div>
                <div class="chart-track">
                    <div class="chart-fill ${isBest ? 'best' : ''}" style="width: ${pct}%">
                        ${pct}%
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// ================= A. RENDER DASHBOARD =================
function renderDashboard(topsis) {
    document.getElementById('dashTotalVendor').textContent = vendors.length;
    document.getElementById('dashTotalKriteria').textContent = criteria.length;
    document.getElementById('dashTotalAlternatif').textContent = topsis.valid ? topsis.ranked.length : 0;

    const top3Grid = document.getElementById('top3Grid');

    if (topsis.valid && topsis.ranked.length > 0) {
        const best = topsis.ranked[0];
        document.getElementById('dashTopVendor').textContent = best.vendor.nama;
        document.getElementById('dashTopScore').textContent = `Nilai Preferensi: ${best.preference.toFixed(4)}`;

        if (top3Grid) {
            top3Grid.innerHTML = topsis.ranked.slice(0, 3).map(r => `
                <div class="top3-card ${r.rank === 1 ? 'rank-1' : ''}">
                    <div class="top3-top">
                        <span class="rank-pill">${getRankMedalIcon(r.rank)}Peringkat #${r.rank}</span>
                        <span class="top3-score">${r.preference.toFixed(4)}</span>
                    </div>
                    <div class="top3-name">${r.vendor.nama}</div>
                    <div class="top3-meta">${r.status} &bull; ${r.keterangan}</div>
                </div>
            `).join('');
        }

        renderBarChart('dashboardChartContainer', topsis.ranked);

        document.getElementById('dashRankingBody').innerHTML = topsis.ranked.map(r => `
            <tr class="${r.rank === 1 ? 'row-best' : ''}">
                <td>${getRankMedalIcon(r.rank)}<strong>#${r.rank}</strong></td>
                <td>${r.vendor.nama}</td>
                <td><strong>${r.preference.toFixed(4)}</strong></td>
                <td><span class="badge ${r.rank === 1 ? 'badge-best' : 'badge-normal'}">${r.status}</span></td>
            </tr>
        `).join('');
    } else {
        document.getElementById('dashTopVendor').textContent = '-';
        document.getElementById('dashTopScore').textContent = 'Nilai: 0.0000';
        if (top3Grid) top3Grid.innerHTML = `<div class="top3-card"><span class="text-muted">Belum ada data peringkat.</span></div>`;
        document.getElementById('dashboardChartContainer').innerHTML = `<p class="text-muted">Tambahkan vendor & kriteria untuk melihat grafik.</p>`;
        document.getElementById('dashRankingBody').innerHTML = `<tr><td colspan="4" class="text-muted">Belum ada data.</td></tr>`;
    }

    document.getElementById('activityList').innerHTML = logs.map(l => `
        <li>
            <span><i class="fa-solid fa-circle-info text-primary"></i> ${l.text}</span>
            <small class="text-muted">${l.time}</small>
        </li>
    `).join('');
}

// ================= B. CRUD DATA VENDOR =================
function renderVendorTable() {
    const keyword = document.getElementById('searchVendor').value.toLowerCase();
    const tbody = document.getElementById('vendorTableBody');

    const filtered = vendors.filter(v =>
        v.kode.toLowerCase().includes(keyword) ||
        v.nama.toLowerCase().includes(keyword) ||
        v.alamat.toLowerCase().includes(keyword) ||
        v.email.toLowerCase().includes(keyword)
    );

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-muted">Data vendor tidak ditemukan.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map(v => `
        <tr>
            <td><strong>${v.kode}</strong></td>
            <td>${v.nama}</td>
            <td>${v.alamat}</td>
            <td>${v.telepon}</td>
            <td>${v.email}</td>
            <td>${v.deskripsi}</td>
            <td>
                <div class="action-btns">
                    <button class="btn btn-warning btn-sm" onclick="editVendor('${v.id}')" title="Edit"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn btn-danger btn-sm" onclick="deleteVendor('${v.id}')" title="Hapus"><i class="fa-solid fa-trash"></i></button>
                </div>
            </td>
        </tr>
    `).join('');
}

function initVendorCRUD() {
    const modal = document.getElementById('modalVendor');
    const form = document.getElementById('formVendor');

    document.getElementById('btnOpenModalVendor').addEventListener('click', () => {
        form.reset();
        document.getElementById('vendorEditId').value = '';
        document.getElementById('modalVendorTitle').textContent = 'Tambah Vendor Baru';
        modal.classList.add('active');
    });

    const close = () => modal.classList.remove('active');
    document.getElementById('btnCloseModalVendor').addEventListener('click', close);
    document.getElementById('btnCancelModalVendor').addEventListener('click', close);

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const editId = document.getElementById('vendorEditId').value;
        const kode = document.getElementById('vendorKode').value.trim().toUpperCase();
        const nama = document.getElementById('vendorNama').value.trim();
        const alamat = document.getElementById('vendorAlamat').value.trim();
        const telepon = document.getElementById('vendorTelepon').value.trim();
        const email = document.getElementById('vendorEmail').value.trim();
        const deskripsi = document.getElementById('vendorDeskripsi').value.trim();

        if (vendors.some(v => v.kode.toUpperCase() === kode && v.id !== editId)) {
            showToast(`Kode vendor "${kode}" sudah digunakan!`, 'error');
            return;
        }

        if (editId) {
            const idx = vendors.findIndex(v => v.id === editId);
            if (idx !== -1) vendors[idx] = { id: editId, kode, nama, alamat, telepon, email, deskripsi };
            addLog(`Memperbarui data vendor ${nama} (${kode}).`);
            showToast('Data vendor berhasil diperbarui.');
        } else {
            const newId = 'v' + Date.now();
            vendors.push({ id: newId, kode, nama, alamat, telepon, email, deskripsi });
            scores[newId] = {};
            criteria.forEach(c => { scores[newId][c.id] = 3; });
            addLog(`Menambahkan vendor baru: ${nama} (${kode}).`);
            showToast('Vendor baru berhasil ditambahkan.');
        }

        saveData();
        close();
        refreshAllViews();
    });

    document.getElementById('searchVendor').addEventListener('input', renderVendorTable);
}

window.editVendor = function(id) {
    const v = vendors.find(item => item.id === id);
    if (!v) return;
    document.getElementById('vendorEditId').value = v.id;
    document.getElementById('modalVendorTitle').textContent = 'Edit Data Vendor';
    document.getElementById('vendorKode').value = v.kode;
    document.getElementById('vendorNama').value = v.nama;
    document.getElementById('vendorAlamat').value = v.alamat;
    document.getElementById('vendorTelepon').value = v.telepon;
    document.getElementById('vendorEmail').value = v.email;
    document.getElementById('vendorDeskripsi').value = v.deskripsi;
    document.getElementById('modalVendor').classList.add('active');
};

window.deleteVendor = function(id) {
    const v = vendors.find(item => item.id === id);
    if (!v) return;
    if (confirm(`Hapus vendor "${v.nama}"?`)) {
        vendors = vendors.filter(item => item.id !== id);
        delete scores[id];
        addLog(`Menghapus vendor ${v.nama}.`);
        saveData();
        showToast('Vendor berhasil dihapus.');
        refreshAllViews();
    }
};

// ================= C. CRUD DATA KRITERIA =================
function renderKriteriaTable() {
    const totalRaw = criteria.reduce((sum, c) => sum + Number(c.bobot), 0);
    document.getElementById('totalBobotRaw').textContent = totalRaw;
    document.getElementById('totalBobotNorm').textContent = criteria.length > 0 ? '1.00 (100%)' : '0%';

    const tbody = document.getElementById('kriteriaTableBody');
    if (criteria.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-muted">Belum ada kriteria penilaian.</td></tr>`;
        return;
    }

    tbody.innerHTML = criteria.map(c => {
        const w = totalRaw > 0 ? (Number(c.bobot) / totalRaw) : 0;
        const badgeJenis = c.jenis === 'Benefit' ? 'badge-benefit' : 'badge-cost';
        return `
            <tr>
                <td><strong>${c.kode}</strong></td>
                <td>${c.nama}</td>
                <td><span class="badge ${badgeJenis}">${c.jenis}</span></td>
                <td>${c.bobot}</td>
                <td><strong>${w.toFixed(4)}</strong></td>
                <td>${(w * 100).toFixed(2)}%</td>
                <td>
                    <div class="action-btns">
                        <button class="btn btn-warning btn-sm" onclick="editKriteria('${c.id}')" title="Edit"><i class="fa-solid fa-pen"></i></button>
                        <button class="btn btn-danger btn-sm" onclick="deleteKriteria('${c.id}')" title="Hapus"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function initKriteriaCRUD() {
    const modal = document.getElementById('modalKriteria');
    const form = document.getElementById('formKriteria');

    document.getElementById('btnOpenModalKriteria').addEventListener('click', () => {
        form.reset();
        document.getElementById('kriteriaEditId').value = '';
        document.getElementById('modalKriteriaTitle').textContent = 'Tambah Kriteria Penilaian';
        modal.classList.add('active');
    });

    const close = () => modal.classList.remove('active');
    document.getElementById('btnCloseModalKriteria').addEventListener('click', close);
    document.getElementById('btnCancelModalKriteria').addEventListener('click', close);

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const editId = document.getElementById('kriteriaEditId').value;
        const kode = document.getElementById('kriteriaKode').value.trim().toUpperCase();
        const nama = document.getElementById('kriteriaNama').value.trim();
        const jenis = document.getElementById('kriteriaJenis').value;
        const bobot = parseFloat(document.getElementById('kriteriaBobot').value);

        if (criteria.some(c => c.kode.toUpperCase() === kode && c.id !== editId)) {
            showToast(`Kode kriteria "${kode}" sudah digunakan!`, 'error');
            return;
        }

        if (editId) {
            const idx = criteria.findIndex(c => c.id === editId);
            if (idx !== -1) criteria[idx] = { id: editId, kode, nama, bobot, jenis };
            addLog(`Memperbarui kriteria ${nama} (${jenis}, bobot ${bobot}).`);
            showToast('Kriteria berhasil diperbarui.');
        } else {
            const newId = 'c' + Date.now();
            criteria.push({ id: newId, kode, nama, bobot, jenis });
            vendors.forEach(v => {
                if (!scores[v.id]) scores[v.id] = {};
                scores[v.id][newId] = 3;
            });
            addLog(`Menambahkan kriteria baru: ${nama} (${kode}).`);
            showToast('Kriteria baru berhasil ditambahkan.');
        }

        saveData();
        close();
        refreshAllViews();
    });
}

window.editKriteria = function(id) {
    const c = criteria.find(item => item.id === id);
    if (!c) return;
    document.getElementById('kriteriaEditId').value = c.id;
    document.getElementById('modalKriteriaTitle').textContent = 'Edit Kriteria Penilaian';
    document.getElementById('kriteriaKode').value = c.kode;
    document.getElementById('kriteriaNama').value = c.nama;
    document.getElementById('kriteriaJenis').value = c.jenis;
    document.getElementById('kriteriaBobot').value = c.bobot;
    document.getElementById('modalKriteria').classList.add('active');
};

window.deleteKriteria = function(id) {
    const c = criteria.find(item => item.id === id);
    if (!c) return;
    if (confirm(`Hapus kriteria "${c.nama}"?`)) {
        criteria = criteria.filter(item => item.id !== id);
        Object.keys(scores).forEach(vId => delete scores[vId][id]);
        addLog(`Menghapus kriteria ${c.nama}.`);
        saveData();
        showToast('Kriteria berhasil dihapus.');
        refreshAllViews();
    }
};

// ================= D. PENILAIAN VENDOR =================
function renderPenilaianMatrix() {
    const thead = document.getElementById('penilaianThead');
    const tbody = document.getElementById('penilaianTbody');

    if (vendors.length === 0 || criteria.length === 0) {
        thead.innerHTML = '';
        tbody.innerHTML = `<tr><td class="text-muted">Pastikan data vendor dan data kriteria sudah terisi.</td></tr>`;
        return;
    }

    thead.innerHTML = `
        <tr>
            <th>Kode</th>
            <th>Nama Vendor</th>
            ${criteria.map(c => `<th>${c.kode} - ${c.nama}<br><small class="text-muted">(${c.jenis})</small></th>`).join('')}
        </tr>
    `;

    tbody.innerHTML = vendors.map(v => `
        <tr>
            <td><strong>${v.kode}</strong></td>
            <td><strong>${v.nama}</strong></td>
            ${criteria.map(c => {
                const currentVal = (scores[v.id] && scores[v.id][c.id] !== undefined) ? scores[v.id][c.id] : 3;
                return `
                    <td>
                        <input type="number" step="0.01" min="0.1" class="score-input"
                               data-vendor="${v.id}" data-kriteria="${c.id}" value="${currentVal}" required>
                    </td>
                `;
            }).join('')}
        </tr>
    `).join('');
}

function initPenilaian() {
    document.getElementById('btnSimpanPenilaian').addEventListener('click', () => {
        const inputs = document.querySelectorAll('.score-input');
        let isValid = true;

        inputs.forEach(inp => {
            const val = parseFloat(inp.value);
            if (isNaN(val) || val <= 0) isValid = false;
        });

        if (!isValid) {
            showToast('Semua nilai penilaian harus berupa angka positif (> 0)!', 'error');
            return;
        }

        inputs.forEach(inp => {
            const vId = inp.getAttribute('data-vendor');
            const cId = inp.getAttribute('data-kriteria');
            if (!scores[vId]) scores[vId] = {};
            scores[vId][cId] = parseFloat(inp.value);
        });

        addLog('Menyimpan pembaruan matriks penilaian vendor & menghitung ulang TOPSIS.');
        saveData();
        refreshAllViews();
        showToast('Seluruh nilai penilaian berhasil disimpan & dihitung!');
    });
}

// ================= E. RENDER TAHAPAN PERHITUNGAN TOPSIS =================
function renderPerhitunganTOPSIS(topsis) {
    const containers = ['step1Container', 'step2Container', 'step3Container', 'step45Container', 'step678Container'];
    if (!topsis.valid) {
        containers.forEach(id => {
            document.getElementById(id).innerHTML = `<p class="text-muted">${topsis.message}</p>`;
        });
        return;
    }

    const headerKriteria = criteria.map(c => `<th>${c.kode} (${c.nama})</th>`).join('');

    document.getElementById('step1Container').innerHTML = `
        <table class="data-table">
            <thead><tr><th>Alternatif</th>${headerKriteria}</tr></thead>
            <tbody>
                ${topsis.matrixX.map(row => `
                    <tr>
                        <td><strong>${row.vendor.kode} - ${row.vendor.nama}</strong></td>
                        ${criteria.map(c => `<td>${row.values[c.id]}</td>`).join('')}
                    </tr>
                `).join('')}
                <tr style="background:#EFF6FF; font-weight:600;">
                    <td>Pembagi (&radic;&Sigma;x<sub>ij</sub>&sup2;)</td>
                    ${criteria.map(c => `<td>${topsis.divisors[c.id].toFixed(4)}</td>`).join('')}
                </tr>
            </tbody>
        </table>
    `;

    document.getElementById('step2Container').innerHTML = `
        <table class="data-table">
            <thead><tr><th>Alternatif</th>${headerKriteria}</tr></thead>
            <tbody>
                ${topsis.matrixR.map(row => `
                    <tr>
                        <td><strong>${row.vendor.kode} - ${row.vendor.nama}</strong></td>
                        ${criteria.map(c => `<td>${row.values[c.id].toFixed(4)}</td>`).join('')}
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;

    document.getElementById('step3Container').innerHTML = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>Alternatif</th>
                    ${topsis.normalizedWeights.map(c => `<th>${c.kode}<br><small>w = ${c.w.toFixed(4)}</small></th>`).join('')}
                </tr>
            </thead>
            <tbody>
                ${topsis.matrixY.map(row => `
                    <tr>
                        <td><strong>${row.vendor.kode} - ${row.vendor.nama}</strong></td>
                        ${criteria.map(c => `<td>${row.values[c.id].toFixed(4)}</td>`).join('')}
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;

    document.getElementById('step45Container').innerHTML = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>Solusi Ideal</th>
                    ${criteria.map(c => `<th>${c.kode} (${c.jenis})</th>`).join('')}
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td><strong class="text-green">Solusi Ideal Positif (A<sup>+</sup>)</strong></td>
                    ${criteria.map(c => `<td><strong>${topsis.idealPos[c.id].toFixed(4)}</strong></td>`).join('')}
                </tr>
                <tr>
                    <td><strong style="color:#DC2626;">Solusi Ideal Negatif (A<sup>&minus;</sup>)</strong></td>
                    ${criteria.map(c => `<td><strong>${topsis.idealNeg[c.id].toFixed(4)}</strong></td>`).join('')}
                </tr>
            </tbody>
        </table>
    `;

    document.getElementById('step678Container').innerHTML = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>Peringkat</th>
                    <th>Kode</th>
                    <th>Nama Vendor</th>
                    <th>Jarak Positif (D<sup>+</sup>)</th>
                    <th>Jarak Negatif (D<sup>&minus;</sup>)</th>
                    <th>Nilai Preferensi (V)</th>
                </tr>
            </thead>
            <tbody>
                ${topsis.ranked.map(r => `
                    <tr class="${r.rank === 1 ? 'row-best' : ''}">
                        <td>${getRankMedalIcon(r.rank)}<strong>#${r.rank}</strong></td>
                        <td>${r.vendor.kode}</td>
                        <td><strong>${r.vendor.nama}</strong></td>
                        <td>${r.dPlus.toFixed(4)}</td>
                        <td>${r.dMinus.toFixed(4)}</td>
                        <td><strong>${r.preference.toFixed(4)}</strong></td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

// ================= F. RENDER HASIL PERANGKINGAN =================
function renderPerangkingan(topsis) {
    const banner = document.getElementById('winnerBanner');
    const tbody = document.getElementById('rankingFullBody');

    if (!topsis.valid || topsis.ranked.length === 0) {
        banner.innerHTML = `<div>Data vendor atau kriteria belum mencukupi untuk perangkingan.</div>`;
        tbody.innerHTML = '';
        return;
    }

    const best = topsis.ranked[0];
    banner.innerHTML = `
        <div class="winner-banner-left">
            <div class="winner-trophy"><i class="fa-solid fa-trophy"></i></div>
            <div>
                <small style="text-transform:uppercase; letter-spacing:0.5px; opacity:0.9;">Rekomendasi Vendor Terbaik (Peringkat 1)</small>
                <h2 style="font-size:1.45rem; margin:2px 0;">${best.vendor.nama} (${best.vendor.kode})</h2>
                <p style="font-size:0.88rem; opacity:0.95;">${best.vendor.deskripsi} &bull; Kontak: ${best.vendor.telepon}</p>
            </div>
        </div>
        <div style="text-align:right; z-index:1;">
            <small style="opacity:0.9;">Nilai Preferensi Akhir (V)</small>
            <div style="font-size:1.8rem; font-weight:700;">${best.preference.toFixed(4)}</div>
        </div>
    `;

    tbody.innerHTML = topsis.ranked.map(r => `
        <tr class="${r.rank === 1 ? 'row-best' : ''}">
            <td>${getRankMedalIcon(r.rank)}<strong>Peringkat ${r.rank}</strong></td>
            <td><strong>${r.vendor.nama}</strong></td>
            <td><strong>${r.preference.toFixed(4)}</strong></td>
            <td><span class="badge ${r.rank === 1 ? 'badge-best' : 'badge-normal'}">${r.status}</span></td>
            <td>${r.keterangan}</td>
        </tr>
    `).join('');

    renderBarChart('rankingChartContainer', topsis.ranked);
}

// ================= G. RENDER LAPORAN LENGKAP =================
function renderLaporanLengkap(topsis) {
    const container = document.getElementById('laporanFullContainer');
    if (!topsis.valid) {
        container.innerHTML = `<div class="card"><div class="card-body"><p class="text-muted">${topsis.message}</p></div></div>`;
        return;
    }

    container.innerHTML = `
        <div class="card mb-4">
            <div class="card-header"><h3>1. Data Alternatif Vendor</h3></div>
            <div class="card-body table-responsive">
                <table class="data-table">
                    <thead><tr><th>Kode</th><th>Nama Vendor</th><th>Alamat</th><th>Telepon</th><th>Email</th></tr></thead>
                    <tbody>${vendors.map(v => `<tr><td>${v.kode}</td><td>${v.nama}</td><td>${v.alamat}</td><td>${v.telepon}</td><td>${v.email}</td></tr>`).join('')}</tbody>
                </table>
            </div>
        </div>

        <div class="card mb-4">
            <div class="card-header"><h3>2. Data Kriteria & Bobot Normalisasi</h3></div>
            <div class="card-body table-responsive">
                <table class="data-table">
                    <thead><tr><th>Kode</th><th>Nama Kriteria</th><th>Jenis</th><th>Bobot Awal</th><th>Bobot Normalisasi (w)</th></tr></thead>
                    <tbody>${topsis.normalizedWeights.map(c => `<tr><td>${c.kode}</td><td>${c.nama}</td><td>${c.jenis}</td><td>${c.bobot}</td><td>${c.w.toFixed(4)}</td></tr>`).join('')}</tbody>
                </table>
            </div>
        </div>

        <div class="card mb-4">
            <div class="card-header"><h3>3. Matriks Keputusan (X)</h3></div>
            <div class="card-body table-responsive">${document.getElementById('step1Container').innerHTML}</div>
        </div>

        <div class="card mb-4">
            <div class="card-header"><h3>4. Matriks Normalisasi (R)</h3></div>
            <div class="card-body table-responsive">${document.getElementById('step2Container').innerHTML}</div>
        </div>

        <div class="card mb-4">
            <div class="card-header"><h3>5. Matriks Normalisasi Terbobot (Y)</h3></div>
            <div class="card-body table-responsive">${document.getElementById('step3Container').innerHTML}</div>
        </div>

        <div class="card mb-4">
            <div class="card-header"><h3>6. Solusi Ideal Positif (A+) & Negatif (A-)</h3></div>
            <div class="card-body table-responsive">${document.getElementById('step45Container').innerHTML}</div>
        </div>

        <div class="card">
            <div class="card-header"><h3>7. Jarak Ideal, Nilai Preferensi & Hasil Akhir Perangkingan</h3></div>
            <div class="card-body table-responsive">${document.getElementById('step678Container').innerHTML}</div>
        </div>
    `;
}

// ================= SINKRONISASI & INIT =================
function refreshAllViews() {
    const topsis = calculateTOPSIS();
    renderDashboard(topsis);
    renderVendorTable();
    renderKriteriaTable();
    renderPenilaianMatrix();
    renderPerhitunganTOPSIS(topsis);
    renderPerangkingan(topsis);
    renderLaporanLengkap(topsis);
}

window.cetakHalaman = function() {
    const todayFormatted = new Date().toLocaleDateString('id-ID', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
    document.getElementById('printDate').textContent = todayFormatted;
    window.print();
};

document.addEventListener('DOMContentLoaded', () => {
    const todayFormatted = new Date().toLocaleDateString('id-ID', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
    document.getElementById('currentDate').textContent = todayFormatted;

    loadData();
    initNavigation();
    initVendorCRUD();
    initKriteriaCRUD();
    initPenilaian();
    refreshAllViews();

    document.getElementById('btnResetDemo').addEventListener('click', () => {
        if (confirm('Kembalikan ke data contoh awal (4 Vendor & 5 Kriteria)?')) {
            localStorage.removeItem(STORAGE_KEYS.VENDORS);
            localStorage.removeItem(STORAGE_KEYS.CRITERIA);
            localStorage.removeItem(STORAGE_KEYS.SCORES);
            localStorage.removeItem(STORAGE_KEYS.LOGS);
            loadData();
            refreshAllViews();
            showToast('Data contoh berhasil dimuat ulang.');
        }
    });
});