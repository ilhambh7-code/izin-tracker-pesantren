// Memeriksa apakah pengguna adalah admin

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



// Menyimpan data santri untuk pencarian
let daftarSantri = [];

// Menghitung durasi izin secara otomatis
function hitungDurasiIzin() {
    const tanggalPulang =
        document.getElementById("tanggalPulang").value;

    const tanggalKembali =
        document.getElementById("tanggalKembali").value;

    const hasilDurasi =
        document.getElementById("durasiIzin");

    if (!tanggalPulang || !tanggalKembali) {
        hasilDurasi.value = "";
        return;
    }

    const awal = new Date(tanggalPulang + "T00:00:00");
    const akhir = new Date(tanggalKembali + "T00:00:00");

    if (akhir < awal) {
        hasilDurasi.value = "";
        return;
    }

    const selisih = Math.round(
        (akhir - awal) / (1000 * 60 * 60 * 24)
    );

    hasilDurasi.value = `${selisih + 1} hari`;
}

// Menjalankan perhitungan saat tanggal berubah
document.getElementById("tanggalPulang")
    .addEventListener("change", hitungDurasiIzin);

document.getElementById("tanggalKembali")
    .addEventListener("change", hitungDurasiIzin);


// Memuat daftar santri aktif
async function muatDaftarSantri() {
    const tombolSimpan = document.getElementById("simpanIzin");

    const { data, error } = await supabaseClient
        .from("santri")
        .select("id, nama, nis, asrama")
        .eq("status", "aktif")
        .order("nama", { ascending: true });

    if (error) {
        console.error(error);
        tombolSimpan.disabled = true;
        alert("Gagal memuat data santri: " + error.message);
        return;
    }

    daftarSantri = data || [];

    if (daftarSantri.length === 0) {
        tombolSimpan.disabled = true;
        alert("Belum ada santri aktif.");
        return;
    }

    tombolSimpan.disabled = false;
}


// Fungsi pencarian nama atau NIS
function cariDataSantri() {
    const input = document.getElementById("cariSantri");
    const hasil = document.getElementById("hasilPencarianSantri");
    const santriId = document.getElementById("santriId");

    const kataKunci = input.value.trim().toLowerCase();

    santriId.value = "";
    hasil.innerHTML = "";

    if (kataKunci.length === 0) return;

    const ditemukan = daftarSantri.filter(function (santri) {
        return santri.nama.toLowerCase().includes(kataKunci) ||
            santri.nis.toLowerCase().includes(kataKunci);
    });

    if (ditemukan.length === 0) {
        hasil.innerHTML =
            '<p class="hasil-kosong">Santri tidak ditemukan.</p>';
        return;
    }

    ditemukan.forEach(function (santri) {
        const item = document.createElement("button");

        item.type = "button";
        item.className = "item-pencarian-santri";

        const nama = document.createElement("strong");
        nama.textContent = santri.nama;

        const detail = document.createElement("small");
        detail.textContent =
            `NIS: ${santri.nis} | Asrama: ${santri.asrama}`;

        item.appendChild(nama);
        item.appendChild(detail);

        item.addEventListener("click", function () {
            santriId.value = santri.id;
            input.value = `${santri.nama} — ${santri.nis}`;
            hasil.innerHTML = "";
        });

        hasil.appendChild(item);
    });
}


// Menjalankan pencarian saat mengetik
document.getElementById("cariSantri")
    .addEventListener("input", cariDataSantri);


// Menyimpan izin pulang
document.getElementById("izinForm")
    .addEventListener("submit", async function (e) {
        e.preventDefault();

        const santriId =
            document.getElementById("santriId").value;

        if (!santriId) {
            alert("Silakan cari dan pilih santri terlebih dahulu.");
            return;
        }

        const tanggalPulang =
            document.getElementById("tanggalPulang").value;

        const tanggalKembali =
            document.getElementById("tanggalKembali").value;

        // Memvalidasi tanggal kembali
        if (tanggalKembali < tanggalPulang) {
            alert("Tanggal kembali tidak boleh lebih awal dari tanggal pulang.");
            return;
        }

        // Menghitung durasi izin
        const awal = new Date(tanggalPulang + "T00:00:00");
        const akhir = new Date(tanggalKembali + "T00:00:00");

        const durasiIzin = Math.round(
            (akhir - awal) / (1000 * 60 * 60 * 24)
        ) + 1;

        const tujuan =
            document.getElementById("tujuan").value.trim();

        const alasan =
            document.getElementById("alasan").value.trim();

        const tombol = document.getElementById("simpanIzin");

        tombol.disabled = true;
        tombol.textContent = "Menyimpan...";

        const { error } = await supabaseClient
            .from("izin")
            .insert([{
                santri_id: Number(santriId),
                tanggal_pulang: tanggalPulang,
                tanggal_kembali: tanggalKembali,
                durasi_izin: durasiIzin,
                tujuan: tujuan,
                alasan: alasan || null
            }]);

        tombol.disabled = false;
        tombol.textContent = "Simpan Izin";

        if (error) {
            console.error(error);
            alert("Gagal menyimpan izin: " + error.message);
            return;
        }

        // Mencatat aktivitas izin pulang
        if (typeof window.catatAktivitas === "function") {
            const santriTerpilih = daftarSantri.find(
                santri => santri.id === Number(santriId)
            );

            await window.catatAktivitas(
                "Mengajukan izin pulang",
                `Santri: ${santriTerpilih?.nama || "-"}, Tujuan: ${tujuan}, Tanggal: ${tanggalPulang}`
            );
        }

        alert("Data izin pulang berhasil disimpan!");

        document.getElementById("izinForm").reset();
        document.getElementById("santriId").value = "";
        document.getElementById("hasilPencarianSantri").innerHTML = "";
    });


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

    await muatDaftarSantri();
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