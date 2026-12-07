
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

    if (adminError || !admin || admin.role !== "admin") {
        alert("Akses ditolak. Halaman ini khusus Administrator.");
        window.location.href = "dashboard.html";
        return false;
    }

    document.getElementById("namaAdmin").textContent =
        admin.nama;

    document.getElementById("infoNamaAdmin").value =
        admin.nama;

    document.getElementById("roleAdmin").textContent =
        "Administrator";

    return true;
}

async function logout() {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert("Gagal keluar. Silakan coba lagi.");
        return;
    }

    window.location.href = "index.html";
}

document.addEventListener("DOMContentLoaded", async () => {
    const bolehMasuk = await cekAdmin();

    if (!bolehMasuk) return;

    await muatPengaturan();

    document.getElementById("simpanIdentitas")
        .addEventListener("click", simpanIdentitas);

    document.getElementById("logoutButton")
        .addEventListener("click", logout);
});

// Memuat pengaturan aplikasi
async function muatPengaturan() {
    const { data, error } = await supabaseClient
        .from("pengaturan_aplikasi")
        .select("*")
        .eq("id", 1)
        .single();

    if (error) {
        alert("Gagal memuat pengaturan aplikasi.");
        console.error(error);
        return;
    }

    document.getElementById("namaAplikasi").value =
        data.nama_aplikasi;

    document.getElementById("namaPesantren").value =
        data.nama_pesantren;

    document.getElementById("sidebarNamaAplikasi").textContent =
        data.nama_aplikasi;

    document.getElementById("sidebarNamaPesantren").textContent =
        data.nama_pesantren;
}

// Menyimpan pengaturan aplikasi
async function simpanIdentitas() {
    const namaAplikasi =
        document.getElementById("namaAplikasi").value.trim();

    const namaPesantren =
        document.getElementById("namaPesantren").value.trim();

    if (!namaAplikasi || !namaPesantren) {
        alert("Semua kolom harus diisi.");
        return;
    }

    const { error } = await supabaseClient
        .from("pengaturan_aplikasi")
        .update({
            nama_aplikasi: namaAplikasi,
            nama_pesantren: namaPesantren,
            updated_at: new Date().toISOString()
        })
        .eq("id", 1);

    if (error) {
        alert("Gagal menyimpan pengaturan.");
        console.error(error);
        return;
    }

    document.getElementById("sidebarNamaAplikasi").textContent =
        namaAplikasi;

    document.getElementById("sidebarNamaPesantren").textContent =
        namaPesantren;

    alert("Pengaturan berhasil disimpan.");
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