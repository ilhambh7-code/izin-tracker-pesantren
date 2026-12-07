
async function muatIdentitasAplikasi() {
    const { data, error } = await supabaseClient
        .from("pengaturan_aplikasi")
        .select("nama_aplikasi, nama_pesantren")
        .eq("id", 1)
        .single();

    if (error) {
        console.error("Gagal memuat identitas aplikasi:", error);
        return;
    }

    const namaAplikasi =
        document.getElementById("sidebarNamaAplikasi");

    const namaPesantren =
        document.getElementById("sidebarNamaPesantren");

    if (namaAplikasi) {
        namaAplikasi.textContent = data.nama_aplikasi;
    }

    if (namaPesantren) {
        namaPesantren.textContent = data.nama_pesantren;
    }
    document.title = data.nama_aplikasi;
}

document.addEventListener("DOMContentLoaded", () => {
    muatIdentitasAplikasi();
});
