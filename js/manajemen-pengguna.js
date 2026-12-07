
async function initManajemenPengguna() {

    // Memeriksa sesi login
    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user) {
        window.location.href = "index.html";
        return;
    }

    // Memeriksa role pengguna
    const { data: admin, error: adminError } =
        await supabaseClient
            .from("admins")
            .select("nama, role")
            .eq("id", user.id)
            .maybeSingle();

    if (adminError || !admin) {
        alert("Gagal memeriksa hak akses.");
        window.location.href = "dashboard.html";
        return;
    }

    // Hanya administrator yang boleh masuk
    if (admin.role !== "admin") {
        alert("Akses ditolak. Halaman ini khusus Administrator.");
        window.location.href = "dashboard.html";
        return;
    }

    // Menampilkan identitas administrator
    document.getElementById("namaAdmin").textContent =
        admin.nama;

    document.getElementById("roleAdmin").textContent =
        "Administrator";

    // Memuat daftar pengguna
    await tampilkanDaftarPengguna();
}

// Menjalankan pemeriksaan
initManajemenPengguna();

async function tampilkanDaftarPengguna() {

    const { data, error } =
        await supabaseClient.functions.invoke(
            "manajemen-pengguna",
            {
                body: {}
            }
        );

    if (error || data?.error) {
        console.error(error || data?.error);
        alert(data?.error || "Gagal mengambil daftar pengguna.");
        return;
    }

    const pengguna = data.pengguna || [];

    // Menghitung statistik
    document.getElementById("totalPengguna").textContent =
        pengguna.length;

    document.getElementById("totalAdmin").textContent =
        pengguna.filter(p => p.role === "admin").length;

    document.getElementById("totalKamtib").textContent =
        pengguna.filter(p => p.role === "non_admin").length;

    // Menampilkan tabel
    const daftar = document.getElementById("daftarPengguna");

    daftar.innerHTML = "";


    pengguna.forEach((user, index) => {

        const baris = document.createElement("tr");

        const data = [
            index + 1,
            user.nama,
            user.username || "-",
            user.role === "admin"
                ? "Administrator"
                : "Petugas Kamtib",
            user.status
        ];

        data.forEach(nilai => {
            const kolom = document.createElement("td");
            kolom.textContent = nilai;
            baris.appendChild(kolom);
        });

        const kolomAksi = document.createElement("td");

        const tombolEdit = document.createElement("button");
        tombolEdit.textContent = "Edit";
        tombolEdit.className = "btn-edit-pengguna";

        tombolEdit.addEventListener("click", () => {
            bukaFormEdit(
                user.id,
                user.nama,
                user.username || "",
                user.role
            );
        });

        kolomAksi.appendChild(tombolEdit);
        // Tombol aktifkan / nonaktifkan
        const tombolStatus = document.createElement("button");

        const sedangAktif = user.status === "Aktif";

        tombolStatus.textContent = sedangAktif
            ? "Nonaktifkan"
            : "Aktifkan";

        tombolStatus.className = "btn-status-pengguna";

        tombolStatus.addEventListener("click", () => {
            ubahStatusPengguna(user.id, !sedangAktif);
        });

        kolomAksi.appendChild(tombolStatus);
        baris.appendChild(kolomAksi);

        daftar.appendChild(baris);

    });

}

// Membuka form tambah pengguna
document.getElementById("btnTambahPengguna")
    .addEventListener("click", function () {

        document.getElementById("formPengguna").style.display =
            "block";

    });


// Menutup form tambah pengguna
document.getElementById("btnTutupForm")
    .addEventListener("click", function () {

        document.getElementById("formPengguna").style.display =
            "none";

    });


// Proses tambah pengguna
document.getElementById("formTambahPengguna")
    .addEventListener("submit", async function (e) {

        e.preventDefault();

        const tombol = document.getElementById("btnSimpanPengguna");

        tombol.disabled = true;
        tombol.textContent = "Menyimpan...";

        const dataPengguna = {
            action: "create",
            nama: document.getElementById("inputNama").value.trim(),
            email: document.getElementById("inputEmail").value.trim(),
            username: document.getElementById("inputUsername").value.trim(),
            password: document.getElementById("inputPassword").value,
            role: document.getElementById("inputRole").value
        };

        try {
            const { data, error } =
                await supabaseClient.functions.invoke(
                    "manajemen-pengguna",
                    {
                        body: dataPengguna
                    }
                );

            if (error || data?.error) {
                alert(data?.error || "Gagal menambahkan pengguna.");
                return;
            }

            // Mencatat aktivitas penambahan pengguna
            if (typeof window.catatAktivitas === "function") {
                await window.catatAktivitas(
                    "Menambahkan pengguna",
                    `Nama: ${dataPengguna.nama}, Username: ${dataPengguna.username}, Role: ${dataPengguna.role}`
                );
            }

            alert("Pengguna berhasil ditambahkan!");

            this.reset();

            document.getElementById("formPengguna").style.display =
                "none";

            await tampilkanDaftarPengguna();

        } catch (error) {
            console.error(error);
            alert("Terjadi kesalahan saat menambahkan pengguna.");

        } finally {
            tombol.disabled = false;
            tombol.textContent = "Simpan Pengguna";
        }

    });

// Membuka form edit pengguna
function bukaFormEdit(id, nama, username, role) {

    document.getElementById("formPengguna").style.display =
        "none";

    document.getElementById("formEditPengguna").style.display =
        "block";

    document.getElementById("editUserId").value = id;
    document.getElementById("editNama").value = nama;
    document.getElementById("editUsername").value = username;
    document.getElementById("editRole").value = role;

    document.getElementById("formEditPengguna")
        .scrollIntoView({ behavior: "smooth" });
}


// Menutup form edit
document.getElementById("btnTutupEdit")
    .addEventListener("click", function () {

        document.getElementById("formEditPengguna").style.display =
            "none";

    });


// Proses menyimpan perubahan pengguna
document.getElementById("formSimpanEdit")
    .addEventListener("submit", async function (e) {

        e.preventDefault();

        const tombol = document.getElementById("btnSimpanEdit");

        tombol.disabled = true;
        tombol.textContent = "Menyimpan...";

        const dataEdit = {
            action: "update",
            id: document.getElementById("editUserId").value,
            nama: document.getElementById("editNama").value.trim(),
            username: document.getElementById("editUsername").value.trim(),
            role: document.getElementById("editRole").value
        };

        try {
            const { data, error } =
                await supabaseClient.functions.invoke(
                    "manajemen-pengguna",
                    {
                        body: dataEdit
                    }
                );

            if (error || data?.error) {
                alert(data?.error || "Gagal memperbarui pengguna.");
                return;
            }

            // Mencatat aktivitas perubahan pengguna
            if (typeof window.catatAktivitas === "function") {
                await window.catatAktivitas(
                    "Memperbarui data pengguna",
                    `Nama: ${dataEdit.nama}, Username: ${dataEdit.username}, Role: ${dataEdit.role}`
                );
            }

            alert("Data pengguna berhasil diperbarui!");

            this.reset();

            document.getElementById("formEditPengguna").style.display =
                "none";

            await tampilkanDaftarPengguna();

        } catch (error) {
            console.error(error);
            alert("Terjadi kesalahan saat menyimpan perubahan.");
        } finally {
            tombol.disabled = false;
            tombol.textContent = "Simpan Perubahan";
        }

    });

// Mengubah status pengguna
async function ubahStatusPengguna(id, aktif) {

    const konfirmasi = confirm(
        aktif
            ? "Aktifkan kembali akun pengguna ini?"
            : "Nonaktifkan akun pengguna ini?"
    );

    if (!konfirmasi) return;

    try {
        const { data, error } =
            await supabaseClient.functions.invoke(
                "manajemen-pengguna",
                {
                    body: {
                        action: "status",
                        id: id,
                        aktif: aktif
                    }
                }
            );

        if (error || data?.error) {
            alert(data?.error || "Gagal mengubah status pengguna.");
            return;
        }

        // Mencatat aktivitas perubahan status pengguna
        if (typeof window.catatAktivitas === "function") {
            await window.catatAktivitas(
                aktif
                    ? "Mengaktifkan akun pengguna"
                    : "Menonaktifkan akun pengguna",
                `ID Pengguna: ${id}`
            );
        }

        alert(data.message);

        await tampilkanDaftarPengguna();

    } catch (error) {
        console.error(error);
        alert("Terjadi kesalahan saat mengubah status pengguna.");
    }
}

// Fungsi logout
document.getElementById("logoutButton")
    .addEventListener("click", async function () {

        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            alert("Gagal keluar: " + error.message);
            return;
        }

        window.location.replace("index.html");
    });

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