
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

// Menghitung keterlambatan secara otomatis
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

// Mengambil daftar izin yang belum kembali

async function tampilkanKedatangan() {
    const wadah = document.getElementById("daftarKedatangan");

    const { data, error } = await supabaseClient
        .from("izin")
        .select(`
            id,
            tanggal_pulang,
            tanggal_kembali,
            durasi_izin,
            tujuan,
            alasan,
            santri (
                nama,
                nis,
                asrama
            )
        `)
        .eq("status", "belum_kembali")
        .order("tanggal_pulang", { ascending: true });

    if (error) {
        console.error(error);
        wadah.innerHTML =
            `<p>Gagal memuat data: ${error.message}</p>`;
        return;
    }

    if (!data || data.length === 0) {
        wadah.innerHTML = `
            <div class="kosong-kedatangan">
                Tidak ada santri yang belum kembali.
            </div>
        `;
        return;
    }

    const tabel = document.createElement("table");
    tabel.className = "kedatangan-table";

    tabel.innerHTML = `
        <thead>
            <tr>
                <th>No.</th>
                <th>Nama Santri</th>
                <th>NIS</th>
                <th>Asrama</th>
                <th>Tanggal Pulang</th>
                <th>Tanggal Kembali</th>
                <th>Durasi Izin</th>
                <th>Keterlambatan</th>
                <th>Tujuan</th>
                <th>Alasan Izin</th>
                <th>Status</th>
                <th>Aksi</th>
            </tr>
        </thead>
        <tbody></tbody>
    `;

    const tbody = tabel.querySelector("tbody");

    data.forEach(function (izin, index) {
        const santri = izin.santri;

        const baris = document.createElement("tr");

        const terlambatHari = hitungKeterlambatan(
            izin.tanggal_kembali
        );

        const kolom = [
            index + 1,
            santri?.nama || "-",
            santri?.nis || "-",
            santri?.asrama || "-",
            izin.tanggal_pulang,
            izin.tanggal_kembali || "-",
            izin.durasi_izin ? `${izin.durasi_izin} hari` : "-",
            izin.tanggal_kembali
                ? `${terlambatHari} hari`
                : "-",
            izin.tujuan || "-",
            izin.alasan || "-"
        ];

        kolom.forEach(function (nilai) {
            const td = document.createElement("td");
            td.textContent = nilai;
            baris.appendChild(td);
        });

        const statusTd = document.createElement("td");

        const statusBelum = document.createElement("span");
        statusBelum.className = "status-belum";
        statusBelum.textContent = "Belum Kembali";

        statusTd.appendChild(statusBelum);

        baris.appendChild(statusTd);

        const aksiTd = document.createElement("td");
        const tombol = document.createElement("button");

        tombol.type = "button";
        tombol.className = "tombol-konfirmasi";
        tombol.textContent = "Konfirmasi";
        tombol.addEventListener("click", function () {
            konfirmasiKedatangan(izin.id);
        });

        aksiTd.appendChild(tombol);
        baris.appendChild(aksiTd);

        tbody.appendChild(baris);
    });

    wadah.innerHTML = "";
    wadah.appendChild(tabel);
}



async function konfirmasiKedatangan(izinId) {
    const konfirmasi = confirm(
        "Apakah kamu yakin ingin mengonfirmasi kedatangan santri ini?"
    );

    if (!konfirmasi) return;

    // Mengambil data izin untuk menghitung keterlambatan
    const { data: dataIzin, error: dataIzinError } =
        await supabaseClient
            .from("izin")
            .select("tanggal_kembali")
            .eq("id", izinId)
            .single();

    if (dataIzinError || !dataIzin) {
        alert("Gagal mengambil data izin santri.");
        return;
    }

    // Menghitung keterlambatan saat konfirmasi
    const terlambatHari = hitungKeterlambatan(
        dataIzin.tanggal_kembali
    );

    // Simpan catatan kedatangan
    const { error: kedatanganError } = await supabaseClient
        .from("kedatangan")
        .insert([
            {
                izin_id: izinId,
                tanggal_kembali: new Date().toISOString()
            }
        ]);

    if (kedatanganError) {
        console.error(kedatanganError);
        alert(
            "Gagal menyimpan kedatangan: " +
            kedatanganError.message
        );
        return;
    }

    // Perbarui status izin
    const { error: izinError } = await supabaseClient
        .from("izin")
        .update({
            status: "sudah_kembali",
            terlambat_hari: terlambatHari
        })
        .eq("id", izinId);

    if (izinError) {
        console.error(izinError);
        alert(
            "Catatan kedatangan tersimpan, tetapi status izin gagal diperbarui: " +
            izinError.message
        );
        return;
    }

    // Mencatat aktivitas konfirmasi kedatangan
    if (typeof window.catatAktivitas === "function") {
        await window.catatAktivitas(
            "Mengonfirmasi kedatangan santri",
            `ID Izin: ${izinId}`
        );
    }

    alert("Kedatangan santri berhasil dikonfirmasi!");

    await tampilkanKedatangan();
}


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

    await tampilkanKedatangan();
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