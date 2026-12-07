
// Memeriksa akses admin

async function cekAdmin() {
    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user) {
        window.location.href = "index.html";
        return false;
    }

    const { data: admin, error: adminError } =
        await supabaseClient
            .from("admins")
            .select("nama, role")
            .eq("id", user.id)
            .maybeSingle();

    if (adminError || !admin) {
        alert("Akses hanya untuk admin.");
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
        return false;
    }

    // Menampilkan nama admin
    const elemenNama = document.getElementById("namaAdmin");

    if (elemenNama) {
        elemenNama.textContent = admin.nama;
    }
    const elemenRole = document.getElementById("roleAdmin");

    if (elemenRole) {
        elemenRole.textContent =
            admin.role === "admin"
                ? "Administrator"
                : "Petugas Kamtib";
    }
    return true;
}

// Menghitung keterlambatan izin yang belum kembali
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

// Mengambil dan menampilkan riwayat izin

async function tampilkanRiwayat() {
    const wadah = document.getElementById("tabelRiwayat");

    const keyword =
        document.getElementById("cariRiwayat").value.trim();

    const status =
        document.getElementById("filterStatus").value;

    let query = supabaseClient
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
            santri (
                nama,
                nis,
                asrama
            ),
            kedatangan (
                tanggal_kembali
            )
        `)
        .order("tanggal_pulang", { ascending: false });

    if (status) {
        query = query.eq("status", status);
    }

    const { data, error } = await query;

    if (error) {
        console.error(error);
        wadah.textContent =
            "Gagal memuat riwayat: " + error.message;
        return;
    }

    const hasil = (data || []).filter(function (izin) {
        const nama = izin.santri?.nama || "";
        const nis = izin.santri?.nis || "";

        const teks = (nama + " " + nis).toLowerCase();

        return teks.includes(keyword.toLowerCase());
    });

    if (hasil.length === 0) {
        wadah.innerHTML = `
            <div class="kosong-kedatangan">
                Tidak ada riwayat izin yang ditemukan.
            </div>
        `;
        return;
    }

    const tabel = document.createElement("table");
    tabel.className = "tabel-riwayat";

    tabel.innerHTML = `
        <thead>
            <tr>
                <th>No.</th>
                <th>Nama Santri</th>
                <th>NIS</th>
                <th>Asrama</th>
                <th>Tanggal Pulang</th>
                <th>Tanggal Batas Kembali</th>
                <th>Durasi Izin</th>
                <th>Tujuan</th>
                <th>Alasan Izin</th>
                <th>Tanggal Aktual Kembali</th>
                <th>Keterlambatan</th>
                <th>Status</th>
            </tr>
        </thead>
        <tbody></tbody>
    `;

    const tbody = tabel.querySelector("tbody");

    hasil.forEach(function (izin, index) {
        const santri = izin.santri || {};
        const kedatangan = Array.isArray(izin.kedatangan)
            ? izin.kedatangan[0]
            : izin.kedatangan;

        const tanggalKembali = kedatangan?.tanggal_kembali
            ? new Date(kedatangan.tanggal_kembali).toLocaleString("id-ID")
            : "-";

        const baris = document.createElement("tr");

        const nilai = [
            index + 1,
            santri.nama || "-",
            santri.nis || "-",
            santri.asrama || "-",
            izin.tanggal_pulang || "-",
            izin.tanggal_kembali || "-",
            izin.durasi_izin
                ? `${izin.durasi_izin} hari`
                : "-",
            izin.tujuan || "-",
            izin.alasan || "-",
            tanggalKembali,
            izin.tanggal_kembali
                ? `${izin.status === "sudah_kembali"
                    ? Number(izin.terlambat_hari || 0)
                    : hitungKeterlambatan(izin.tanggal_kembali)
                } hari`
                : "-"
        ];

        nilai.forEach(function (item) {
            const td = document.createElement("td");
            td.textContent = item;
            baris.appendChild(td);
        });

        const statusTd = document.createElement("td");
        const badge = document.createElement("span");

        if (izin.status === "sudah_kembali") {
            badge.className = "status-sudah";
            badge.textContent = "Sudah Kembali";
        } else {
            badge.className = "status-belum";
            badge.textContent = "Belum Kembali";
        }

        statusTd.appendChild(badge);
        baris.appendChild(statusTd);

        tbody.appendChild(baris);
    });

    const kontainer = document.createElement("div");
    kontainer.className = "kontainer-tabel-riwayat";
    kontainer.appendChild(tabel);

    wadah.innerHTML = "";
    wadah.appendChild(kontainer);
}


// Pencarian
document.getElementById("cariRiwayat")
    .addEventListener("input", tampilkanRiwayat);

// Filter status
document.getElementById("filterStatus")
    .addEventListener("change", tampilkanRiwayat);

// Tombol keluar
document.getElementById("logoutButton")
    .addEventListener("click", async function () {
        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            alert("Gagal keluar: " + error.message);
            return;
        }

        window.location.href = "index.html";
    });

// Menjalankan halaman
async function mulaiHalaman() {
    const bolehMasuk = await cekAdmin();

    if (!bolehMasuk) return;

    await tampilkanRiwayat();
}

mulaiHalaman();

// Pengaturan sidebar
const toggleSidebar = document.getElementById("toggleSidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");

const statusSidebar = localStorage.getItem("sidebarHidden");

if (statusSidebar === "true") {
    document.body.classList.add("sidebar-hidden");
} else if (statusSidebar === "false") {
    document.body.classList.remove("sidebar-hidden");
} else if (window.innerWidth <= 600) {
    document.body.classList.add("sidebar-hidden");
}

if (toggleSidebar) {
    toggleSidebar.addEventListener("click", function () {
        document.body.classList.toggle("sidebar-hidden");

        localStorage.setItem(
            "sidebarHidden",
            document.body.classList.contains("sidebar-hidden")
        );
    });
}

if (sidebarOverlay) {
    sidebarOverlay.addEventListener("click", function () {
        document.body.classList.add("sidebar-hidden");
        localStorage.setItem("sidebarHidden", "true");
    });
}