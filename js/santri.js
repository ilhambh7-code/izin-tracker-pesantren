// Menyimpan ID santri yang sedang diedit
let idSantriDiedit = null;
// Menyimpan role pengguna yang sedang login
window.rolePengguna = null;

// Pengaturan pagination
let halamanSaatIni = 1;
const dataPerHalaman = 10;

// Memeriksa sesi admin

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
        alert("Akses admin tidak ditemukan.");
        window.location.href = "index.html";
        return false;
    }

    // Menyimpan role pengguna
    window.rolePengguna = admin.role;

    // Mengatur menu khusus administrator
    const menuManajemenPengguna =
        document.getElementById("menuManajemenPengguna");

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



// Mengambil dan menampilkan data santri

async function tampilkanSantri(keyword = "") {

    const daftarSantri = document.getElementById("daftarSantri");

    daftarSantri.innerHTML = `
        <tr>
            <td colspan="5">Memuat data...</td>
        </tr>
    `;

    // Mengambil seluruh data santri
    let query = supabaseClient
        .from("santri")
        .select("*")
        .order("id", { ascending: true });

    // Fitur pencarian
    if (keyword.trim()) {
        query = query.or(
            `nama.ilike.%${keyword}%,nis.ilike.%${keyword}%`
        );
    }

    const { data, error } = await query;

    // Jika gagal mengambil data
    if (error) {
        console.error(error);

        daftarSantri.innerHTML = `
            <tr>
                <td colspan="5">Gagal memuat data santri.</td>
            </tr>
        `;
        return;
    }

    // Informasi hasil pencarian
    const infoHasil = document.getElementById("infoHasilSantri");

    if (infoHasil) {
        infoHasil.textContent = keyword.trim()
            ? `Ditemukan ${data.length} santri.`
            : `Menampilkan ${data.length} santri.`;
    }

    // Jika data kosong
    if (!data || data.length === 0) {

        daftarSantri.innerHTML = `
        <tr>
            <td colspan="5">Belum ada data santri.</td>
        </tr>
    `;

        document.getElementById("pageInfo").textContent =
            "Halaman 0 dari 0";

        document.getElementById("prevPage").disabled = true;
        document.getElementById("nextPage").disabled = true;

        document.querySelector(".pagination-container").style.display =
            "none";

        return;
    }

    // Menghitung jumlah halaman
    const totalHalaman = Math.ceil(
        data.length / dataPerHalaman
    );

    if (halamanSaatIni > totalHalaman) {
        halamanSaatIni = Math.max(1, totalHalaman);
    }

    // Menentukan data yang ditampilkan
    const mulai = (halamanSaatIni - 1) * dataPerHalaman;
    const akhir = mulai + dataPerHalaman;

    const dataHalaman = data.slice(mulai, akhir);

    // Menampilkan data pada tabel
    daftarSantri.innerHTML = dataHalaman.map((santri, index) => `
        <tr>
            <td>${mulai + index + 1}</td>
            <td>${escapeHTML(santri.nama)}</td>
            <td>${escapeHTML(santri.nis)}</td>
            <td>${escapeHTML(santri.asrama)}</td>
            <td>
                <button
                    type="button"
                    onclick="editSantri(${santri.id})"
                    style="background: #2563eb; width: auto;">
                    Edit
                </button>

                ${window.rolePengguna === "admin" ? `
    <button
        type="button"
        onclick="hapusSantri(${santri.id})"
        style="background: #dc2626; width: auto;">
        Hapus
    </button>
` : ""}
            </td>
        </tr>
    `).join("");

    // Memperbarui informasi halaman
    document.getElementById("pageInfo").textContent =
        `Halaman ${halamanSaatIni} dari ${totalHalaman}`;

    // Mengatur tombol pagination
    document.getElementById("prevPage").disabled =
        halamanSaatIni <= 1;

    document.getElementById("nextPage").disabled =
        halamanSaatIni >= totalHalaman;

    // Menyembunyikan pagination jika hanya satu halaman
    document.querySelector(".pagination-container").style.display =
        totalHalaman <= 1 ? "none" : "flex";
}

// Menghitung seluruh data santri
async function tampilkanTotalSantri() {

    const { count, error } = await supabaseClient
        .from("santri")
        .select("*", { count: "exact", head: true });

    if (error) {
        console.error("Gagal menghitung santri:", error);
        return;
    }

    document.getElementById("totalSantri").textContent = count;
}

// Mengamankan teks yang ditampilkan di tabel
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}


// Menyimpan data santri
document.getElementById("santriForm")
    .addEventListener("submit", async function (e) {

        e.preventDefault();

        const nama = document.getElementById("nama").value.trim();
        const nis = document.getElementById("nis").value.trim();
        const asrama = document.getElementById("asrama").value.trim();

        const tombol = document.getElementById("simpanButton");

        if (!nama || !nis || !asrama) {
            alert("Semua kolom wajib diisi.");
            return;
        }

        tombol.disabled = true;
        tombol.textContent = "Menyimpan...";

        let error;

        if (idSantriDiedit !== null) {

            // Memperbarui data santri
            const { error: updateError } = await supabaseClient
                .from("santri")
                .update({
                    nama: nama,
                    nis: nis,
                    asrama: asrama
                })
                .eq("id", idSantriDiedit);

            error = updateError;

        } else {

            // Menambahkan data santri baru
            const { error: insertError } = await supabaseClient
                .from("santri")
                .insert([{
                    nama: nama,
                    nis: nis,
                    asrama: asrama
                }]);

            error = insertError;
        }

        tombol.disabled = false;
        tombol.textContent = "Simpan Santri";

        if (error) {
            console.error(error);
            alert("Gagal menyimpan: " + error.message);
            return;
        }

        // Mencatat aktivitas penyimpanan santri
        if (typeof window.catatAktivitas === "function") {
            await window.catatAktivitas(
                idSantriDiedit !== null
                    ? "Memperbarui data santri"
                    : "Menambahkan data santri",
                `Nama: ${nama}, NIS: ${nis}, Asrama: ${asrama}`
            );
        }

        if (idSantriDiedit !== null) {
            alert("Data santri berhasil diperbarui!");
        } else {
            alert("Data santri berhasil ditambahkan!");
        }

        // Bersihkan formulir
        document.getElementById("santriForm").reset();

        // Kembalikan ke mode tambah
        idSantriDiedit = null;

        document.getElementById("simpanButton").textContent =
            "Simpan Santri";

        // Muat ulang tabel
        // Muat ulang tabel dan jumlah santri
        await tampilkanSantri();
        await tampilkanTotalSantri();
    });


// Fitur pencarian
document.getElementById("cariSantri")
    .addEventListener("input", function () {
        halamanSaatIni = 1;
        tampilkanSantri(this.value);
    });


// Tombol halaman sebelumnya
document.getElementById("prevPage")
    .addEventListener("click", function () {

        if (halamanSaatIni > 1) {
            halamanSaatIni--;

            tampilkanSantri(
                document.getElementById("cariSantri").value
            );
        }
    });


// Tombol halaman berikutnya
document.getElementById("nextPage")
    .addEventListener("click", function () {

        halamanSaatIni++;

        tampilkanSantri(
            document.getElementById("cariSantri").value
        );
    });


// Tombol logout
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

    await tampilkanSantri();
    await tampilkanTotalSantri();
}

mulaiHalaman();

async function editSantri(id) {

    const { data, error } = await supabaseClient
        .from("santri")
        .select("*")
        .eq("id", id)
        .single();

    if (error) {
        alert("Gagal mengambil data: " + error.message);
        return;
    }

    // Masukkan data ke formulir
    document.getElementById("nama").value = data.nama;
    document.getElementById("nis").value = data.nis;
    document.getElementById("asrama").value = data.asrama;

    // Simpan ID santri yang diedit
    idSantriDiedit = data.id;

    // Ubah tulisan tombol
    document.getElementById("simpanButton").textContent =
        "Update Data";

    // Arahkan layar ke formulir
    document.getElementById("santriForm").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

async function hapusSantri(id) {

    // Memastikan hanya admin yang bisa menghapus
    if (window.rolePengguna !== "admin") {
        alert("Hanya Administrator yang dapat menghapus data santri.");
        return;
    }

    // Mengambil identitas santri
    const { data: santri, error: dataError } =
        await supabaseClient
            .from("santri")
            .select("nama, nis")
            .eq("id", id)
            .single();

    if (dataError || !santri) {
        alert("Gagal mengambil data santri.");
        return;
    }

    // Konfirmasi penghapusan
    const konfirmasi = confirm(
        `Apakah kamu yakin ingin menghapus santri berikut?\n\n` +
        `Nama: ${santri.nama}\n` +
        `NIS: ${santri.nis}\n\n` +
        `PERHATIAN:\n` +
        `Seluruh riwayat izin dan catatan kedatangan santri ini juga akan dihapus permanen.`
    );

    if (!konfirmasi) return;

    // Menghapus data santri
    const { error } = await supabaseClient
        .from("santri")
        .delete()
        .eq("id", id);

    if (error) {
        console.error(error);
        alert("Gagal menghapus data: " + error.message);
        return;
    }

    // Mencatat aktivitas penghapusan
    if (typeof window.catatAktivitas === "function") {
        await window.catatAktivitas(
            "Menghapus data santri",
            `Nama: ${santri.nama}, NIS: ${santri.nis}`
        );
    }

    alert("Data santri dan seluruh riwayat terkait berhasil dihapus.");

    // Memuat ulang tabel dan jumlah santri
    await tampilkanSantri(
        document.getElementById("cariSantri").value
    );

    await tampilkanTotalSantri();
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