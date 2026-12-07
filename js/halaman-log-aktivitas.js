
// Menyimpan seluruh data log aktivitas
let dataLogAktivitas = [];

// Pengaturan pagination
let halamanLogAktivitas = 1;
const jumlahPerHalaman = 10;


// Menampilkan log aktivitas
async function tampilkanLogAktivitas() {
    const wadah = document.getElementById("tabelLogAktivitas");

    const {
        data: { user },
        error: authError
    } = await supabaseClient.auth.getUser();

    if (authError || !user) {
        window.location.href = "index.html";
        return;
    }

    // Memeriksa hak akses admin
    const { data: admin, error: adminError } =
        await supabaseClient
            .from("admins")
            .select("nama, role")
            .eq("id", user.id)
            .maybeSingle();

    if (adminError || !admin || admin.role !== "admin") {
        wadah.textContent =
            "Akses ditolak. Halaman ini hanya untuk Administrator.";
        return;
    }

    document.getElementById("namaAdmin").textContent = admin.nama;
    document.getElementById("roleAdmin").textContent = "Administrator";

    // Mengambil data aktivitas
    const { data: log, error } = await supabaseClient
        .from("log_aktivitas")
        .select("id, nama_pengguna, aktivitas, keterangan, created_at")
        .order("created_at", { ascending: false });

    if (error) {
        wadah.textContent = "Gagal memuat log aktivitas.";
        console.error(error);
        return;
    }

    dataLogAktivitas = log || [];

    // Mengisi pilihan filter pengguna
    const filterPengguna = document.getElementById("filterPengguna");

    if (filterPengguna) {
        const daftarPengguna = [
            ...new Set(dataLogAktivitas.map(item => item.nama_pengguna))
        ];

        filterPengguna.innerHTML = '<option value="">Semua Pengguna</option>';

        daftarPengguna.forEach(nama => {
            const option = document.createElement("option");
            option.value = nama;
            option.textContent = nama;
            filterPengguna.appendChild(option);
        });
    }

    // Menampilkan data pertama kali
    renderLogAktivitas("");

    // Mengaktifkan pencarian
    const kolomCari = document.getElementById("cariLogAktivitas");

    if (kolomCari) {
        kolomCari.addEventListener("input", function () {
            halamanLogAktivitas = 1;
            renderLogAktivitas(this.value);
        });
    }

    if (filterPengguna) {
        filterPengguna.addEventListener("change", function () {
            halamanLogAktivitas = 1;

            renderLogAktivitas(
                document.getElementById("cariLogAktivitas").value
            );
        });
    }

    // Mengaktifkan filter tanggal
    const filterTanggal = document.getElementById("filterTanggal");

    if (filterTanggal) {
        filterTanggal.addEventListener("change", function () {
            halamanLogAktivitas = 1;

            renderLogAktivitas(
                document.getElementById("cariLogAktivitas").value
            );
        });
    }
}


// Menampilkan tabel dan melakukan pencarian
function renderLogAktivitas(keyword = "") {
    const wadah = document.getElementById("tabelLogAktivitas");

    const kataKunci = keyword.toLowerCase().trim();

    const penggunaDipilih =
        document.getElementById("filterPengguna")?.value || "";

    const tanggalDipilih =
        document.getElementById("filterTanggal")?.value || "";

    const hasil = dataLogAktivitas.filter(item => {
        const cocokPencarian =
            item.nama_pengguna.toLowerCase().includes(kataKunci) ||
            item.aktivitas.toLowerCase().includes(kataKunci);

        const cocokPengguna =
            penggunaDipilih === "" ||
            item.nama_pengguna === penggunaDipilih;

        const tanggalAktivitas = new Date(item.created_at)
            .toLocaleDateString("en-CA");

        const cocokTanggal =
            tanggalDipilih === "" ||
            tanggalAktivitas === tanggalDipilih;

        return cocokPencarian && cocokPengguna && cocokTanggal;
    });

    if (dataLogAktivitas.length === 0) {
        wadah.textContent = "Belum ada aktivitas yang tercatat.";
        return;
    }

    if (hasil.length === 0) {
        wadah.textContent = "Aktivitas yang dicari tidak ditemukan.";
        return;
    }

    // Menghitung jumlah halaman
    const totalHalaman = Math.ceil(hasil.length / jumlahPerHalaman);

    if (halamanLogAktivitas > totalHalaman) {
        halamanLogAktivitas = totalHalaman;
    }

    // Mengambil data sesuai halaman
    const indeksAwal = (halamanLogAktivitas - 1) * jumlahPerHalaman;

    const dataHalaman = hasil.slice(
        indeksAwal,
        indeksAwal + jumlahPerHalaman
    );

    // Membuat tabel
    const tabel = document.createElement("table");
    tabel.className = "kedatangan-table";

    const thead = document.createElement("thead");
    const barisHeader = document.createElement("tr");

    ["No", "Pengguna", "Aktivitas", "Keterangan", "Waktu"].forEach(teks => {
        const th = document.createElement("th");
        th.textContent = teks;
        barisHeader.appendChild(th);
    });

    thead.appendChild(barisHeader);
    tabel.appendChild(thead);

    const tbody = document.createElement("tbody");

    dataHalaman.forEach((item, index) => {
        const tr = document.createElement("tr");

        const waktu = new Date(item.created_at).toLocaleString("id-ID", {
            dateStyle: "medium",
            timeStyle: "short"
        });

        [
            indeksAwal + index + 1,
            item.nama_pengguna,
            item.aktivitas,
            item.keterangan || "-",
            waktu
        ].forEach(nilai => {
            const td = document.createElement("td");
            td.textContent = nilai;
            tr.appendChild(td);
        });

        tbody.appendChild(tr);
    });

    tabel.appendChild(tbody);

    const pembungkus = document.createElement("div");
    pembungkus.className = "table-wrapper";
    pembungkus.appendChild(tabel);

    wadah.replaceChildren(pembungkus);

    // Membuat tombol pagination
    const pagination = document.getElementById("paginationLogAktivitas");

    pagination.innerHTML = "";

    if (totalHalaman > 1) {
        const tombolSebelumnya = document.createElement("button");
        tombolSebelumnya.textContent = "Sebelumnya";
        tombolSebelumnya.disabled = halamanLogAktivitas === 1;

        tombolSebelumnya.addEventListener("click", function () {
            halamanLogAktivitas--;
            renderLogAktivitas(
                document.getElementById("cariLogAktivitas").value
            );
        });

        const informasiHalaman = document.createElement("span");
        informasiHalaman.textContent =
            `Halaman ${halamanLogAktivitas} dari ${totalHalaman}`;

        const tombolSelanjutnya = document.createElement("button");
        tombolSelanjutnya.textContent = "Selanjutnya";
        tombolSelanjutnya.disabled = halamanLogAktivitas === totalHalaman;

        tombolSelanjutnya.addEventListener("click", function () {
            halamanLogAktivitas++;
            renderLogAktivitas(
                document.getElementById("cariLogAktivitas").value
            );
        });

        pagination.append(
            tombolSebelumnya,
            informasiHalaman,
            tombolSelanjutnya
        );
    }
}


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


// Tombol keluar
const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {
    logoutButton.addEventListener("click", async function () {
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
    });
}


// Menjalankan halaman
tampilkanLogAktivitas();
