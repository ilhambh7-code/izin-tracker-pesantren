
async function initDashboard() {
    // Memeriksa sesi login
    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user) {
        window.location.href = "index.html";
        return;
    }

    // Mengambil identitas admin
    const { data: admin, error: adminError } =
        await supabaseClient
            .from("admins")
            .select("nama, role")
            .eq("id", user.id)
            .maybeSingle();

    if (adminError || !admin) {
        alert("Gagal memuat data admin.");
        return;
    }

    document.getElementById("namaAdmin").textContent =
        admin.nama;

    const roleAdmin = document.getElementById("roleAdmin");

    roleAdmin.textContent =
        admin.role === "admin"
            ? "Administrator"
            : "Petugas Kamtib";


    // Menghitung total santri
    const { count: totalSantri, error: santriError } =
        await supabaseClient
            .from("santri")
            .select("*", { count: "exact", head: true });

    // Menghitung total izin bulan ini
    const sekarang = new Date();

    const awalBulan = new Date(
        sekarang.getFullYear(),
        sekarang.getMonth(),
        1
    ).toLocaleDateString("en-CA");

    const awalBulanBerikutnya = new Date(
        sekarang.getFullYear(),
        sekarang.getMonth() + 1,
        1
    ).toLocaleDateString("en-CA");

    const { count: totalIzin, error: izinError } =
        await supabaseClient
            .from("izin")
            .select("*", { count: "exact", head: true })
            .gte("tanggal_pulang", awalBulan)
            .lt("tanggal_pulang", awalBulanBerikutnya);

    // Menghitung izin yang belum kembali
    const { count: belumKembali, error: belumError } =
        await supabaseClient
            .from("izin")
            .select("*", { count: "exact", head: true })
            .eq("status", "belum_kembali");

    // Menghitung izin yang sudah kembali
    const { count: sudahKembali, error: sudahError } =
        await supabaseClient
            .from("izin")
            .select("*", { count: "exact", head: true })
            .eq("status", "sudah_kembali");

    if (santriError || izinError || belumError || sudahError) {
        console.error({
            santriError,
            izinError,
            belumError,
            sudahError
        });

        alert("Gagal mengambil statistik dari database.");
        return;
    }

    // Menampilkan statistik
    document.getElementById("totalSantri").textContent =
        totalSantri ?? 0;

    document.getElementById("totalIzin").textContent =
        totalIzin ?? 0;

    document.getElementById("belumKembali").textContent =
        belumKembali ?? 0;

    document.getElementById("sudahKembali").textContent =
        sudahKembali ?? 0;

    

    // Memuat aktivitas perizinan terbaru
    await muatAktivitasTerbaru();

    // Memuat grafik statistik perizinan
    await muatGrafikPerizinan();
}

initDashboard();

function hitungKeterlambatan(tanggalKembali) {
        if (!tanggalKembali) return 0;

        const sekarang = new Date();

        const hariIni = new Date(
            sekarang.getFullYear(),
            sekarang.getMonth(),
            sekarang.getDate()
        );

        const batasKembali = new Date(
            tanggalKembali + "T00:00:00"
        );

        const selisih = Math.floor(
            (hariIni - batasKembali) / (1000 * 60 * 60 * 24)
        );

        return Math.max(0, selisih);
    }

// Tombol logout
document.getElementById("logoutButton")
    .addEventListener("click", async function () {

        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            alert("Gagal keluar: " + error.message);
            return;
        }

        window.location.replace("index.html");
    });

// Memeriksa sesi ketika halaman dibuka kembali dari cache browser
window.addEventListener("pageshow", async function (event) {
    if (event.persisted) {
        const { data: { user }, error } =
            await supabaseClient.auth.getUser();

        if (error || !user) {
            window.location.replace("index.html");
        }
    }
});


// Memuat aktivitas perizinan terbaru

// Memuat aktivitas perizinan terbaru
async function muatAktivitasTerbaru() {
    const container = document.getElementById("aktivitasTerbaru");

    const { data, error } = await supabaseClient
        .from("izin")
        .select(`
        id,
        tanggal_pulang,
        tanggal_kembali,
        durasi_izin,
        terlambat_hari,
        tujuan,
        alasan,
        status,
        created_at,
        santri (
            nama,
            nis
        )
    `)
        .order("created_at", { ascending: false })
        .limit(5);

    if (error) {
        console.error("Gagal memuat aktivitas:", error);
        container.textContent = "Gagal memuat aktivitas perizinan.";
        return;
    }

    if (!data || data.length === 0) {
        container.textContent = "Belum ada aktivitas perizinan.";
        return;
    }

    const tabel = document.createElement("table");
    tabel.className = "tabel-aktivitas";

    tabel.innerHTML = `
        <thead>
            <tr>
                <th>Nama Santri</th>
                <th>NIS</th>
                <th>Tanggal Pulang</th>
                <th>Tanggal Batas Kembali</th>
                <th>Durasi Izin</th>
                <th>Keterlambatan</th>
                <th>Tujuan</th>
                <th>Alasan Izin</th>
                <th>Status</th>
            </tr>
        </thead>
        <tbody></tbody>
    `;

    const tbody = tabel.querySelector("tbody");

    data.forEach(function (izin) {
        const santri = izin.santri || {};

        const baris = document.createElement("tr");

        const terlambatHari = izin.status === "sudah_kembali"
            ? Number(izin.terlambat_hari || 0)
            : hitungKeterlambatan(izin.tanggal_kembali);

        const nilai = [
            santri.nama || "-",
            santri.nis || "-",
            izin.tanggal_pulang || "-",
            izin.tanggal_kembali || "-",
            izin.durasi_izin
                ? `${izin.durasi_izin} hari`
                : "-",
            izin.tanggal_kembali
                ? `${terlambatHari} hari`
                : "-",
            izin.tujuan || "-",
            izin.alasan || "-",
            izin.status === "sudah_kembali"
                ? "Sudah Kembali"
                : "Belum Kembali"
        ];

        nilai.forEach(function (teks, index) {
            const sel = document.createElement("td");
            sel.textContent = teks;

            if (index === 8) {
                sel.className = izin.status === "sudah_kembali"
                    ? "status-sudah"
                    : "status-belum";
            }

            baris.appendChild(sel);
        });

        tbody.appendChild(baris);
    });

    container.innerHTML = "";
    container.appendChild(tabel);
}


// ========================================
// GRAFIK STATISTIK PERIZINAN BULANAN
// ========================================


let grafikPerizinan = null;

async function muatGrafikPerizinan() {
    const elemenTahun = document.getElementById("pilihTahunGrafik");
    const canvas = document.getElementById("grafikPerizinan");

    const tahunSekarang = new Date().getFullYear();

    // Menyiapkan pilihan tahun
    elemenTahun.innerHTML = "";

    for (let tahun = tahunSekarang; tahun >= tahunSekarang - 4; tahun--) {
        const pilihan = document.createElement("option");
        pilihan.value = tahun;
        pilihan.textContent = tahun;
        elemenTahun.appendChild(pilihan);
    }

    // Memuat grafik pertama kali
    await perbaruiGrafik(tahunSekarang);

    // Memperbarui grafik saat tahun diganti
    elemenTahun.addEventListener("change", function () {
        perbaruiGrafik(Number(this.value));
    });
}

async function perbaruiGrafik(tahun) {
    const canvas = document.getElementById("grafikPerizinan");

    const awalTahun = `${tahun}-01-01`;
    const tahunBerikutnya = `${tahun + 1}-01-01`;

    const { data, error } = await supabaseClient
        .from("izin")
        .select("tanggal_pulang")
        .gte("tanggal_pulang", awalTahun)
        .lt("tanggal_pulang", tahunBerikutnya);

    if (error) {
        console.error("Gagal memuat grafik:", error);
        alert("Gagal memuat statistik perizinan.");
        return;
    }

    const jumlahBulanan = Array(12).fill(0);

    (data || []).forEach(function (izin) {
        if (!izin.tanggal_pulang) return;

        const bulan = Number(izin.tanggal_pulang.split("-")[1]);

        if (bulan >= 1 && bulan <= 12) {
            jumlahBulanan[bulan - 1]++;
        }
    });

    const namaBulan = [
        "Jan", "Feb", "Mar", "Apr",
        "Mei", "Jun", "Jul", "Agu",
        "Sep", "Okt", "Nov", "Des"
    ];

    if (grafikPerizinan) {
        grafikPerizinan.destroy();
    }

    grafikPerizinan = new Chart(canvas, {
        type: "bar",
        data: {
            labels: namaBulan,
            datasets: [{
                label: "Jumlah Izin",
                data: jumlahBulanan,
                backgroundColor: "#1c5944",
                hoverBackgroundColor: "#c4ad78",
                borderRadius: 7,
                maxBarThickness: 38
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: "#173d31",
                    titleColor: "#ffffff",
                    bodyColor: "#ffffff",
                    padding: 12,
                    displayColors: false,
                    callbacks: {
                        label: function (context) {
                            return context.parsed.y + " izin";
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: "#64756b" }
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0,
                        color: "#64756b"
                    },
                    grid: { color: "#edf0eb" }
                }
            }
        }
    });
}

// Pengaturan sidebar
const toggleSidebar = document.getElementById("toggleSidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");

// Mengambil status sidebar yang tersimpan
const statusSidebar = localStorage.getItem("sidebarHidden");

if (statusSidebar === "true") {
    document.body.classList.add("sidebar-hidden");
} else if (statusSidebar === "false") {
    document.body.classList.remove("sidebar-hidden");
} else if (window.innerWidth <= 600) {
    document.body.classList.add("sidebar-hidden");
}

// Tombol buka dan tutup sidebar
if (toggleSidebar) {
    toggleSidebar.addEventListener("click", function () {
        document.body.classList.toggle("sidebar-hidden");

        localStorage.setItem(
            "sidebarHidden",
            document.body.classList.contains("sidebar-hidden")
        );
    });
}

// Klik area gelap untuk menutup sidebar
if (sidebarOverlay) {
    sidebarOverlay.addEventListener("click", function () {
        document.body.classList.add("sidebar-hidden");
        localStorage.setItem("sidebarHidden", "true");
    });
}