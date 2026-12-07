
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


// Mengambil data berdasarkan bulan dan tahun
async function tampilkanRekap() {
    const bulan = Number(
        document.getElementById("bulan").value
    );

    const tahun = Number(
        document.getElementById("tahun").value
    );

    const tanggalAwal =
        `${tahun}-${String(bulan).padStart(2, "0")}-01`;

    const bulanBerikutnya = new Date(tahun, bulan, 1);

    const tanggalAkhir =
        `${bulanBerikutnya.getFullYear()}-${String(
            bulanBerikutnya.getMonth() + 1
        ).padStart(2, "0")}-01`;

    document.getElementById("judulRekap").textContent =
        `Laporan Perizinan Bulan ${namaBulan(bulan)} ${tahun}`;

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
            santri (
                nama,
                nis,
                asrama
            ),
            kedatangan (
                tanggal_kembali
            )
        `)
        .gte("tanggal_pulang", tanggalAwal)
        .lt("tanggal_pulang", tanggalAkhir)
        .order("tanggal_pulang", { ascending: true });

    if (error) {
        console.error(error);
        alert("Gagal mengambil data rekap: " + error.message);
        return;
    }

    const semua = data || [];

    const sudah = semua.filter(
        izin => izin.status === "sudah_kembali"
    );

    const belum = semua.filter(
        izin => izin.status === "belum_kembali"
    );

    // Memperbarui statistik
    document.getElementById("totalTransaksi").textContent =
        semua.length;

    document.getElementById("totalSudah").textContent =
        sudah.length;

    document.getElementById("totalBelum").textContent =
        belum.length;

    // Menampilkan ketiga laporan
    buatTabel("daftarSudah", sudah);
    buatTabel("daftarBelum", belum);
    buatTabel("daftarSemua", semua);
}

// Nama bulan
function namaBulan(bulan) {
    const daftarBulan = [
        "Januari", "Februari", "Maret", "April",
        "Mei", "Juni", "Juli", "Agustus",
        "September", "Oktober", "November", "Desember"
    ];

    return daftarBulan[bulan - 1];
}

// Format tanggal
function formatTanggal(tanggal) {
    if (!tanggal) return "-";

    return new Date(tanggal).toLocaleDateString("id-ID");
}

// Membuat tabel laporan

function buatTabel(idWadah, data) {
    const wadah = document.getElementById(idWadah);

    if (!data || data.length === 0) {
        wadah.innerHTML =
            '<p class="kosong-kedatangan">Tidak ada transaksi pada bagian ini.</p>';
        return;
    }

    const tabel = document.createElement("table");
    tabel.className = "tabel-rekap";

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

    data.forEach(function (izin, index) {
        const santri = izin.santri || {};

        const kedatangan = Array.isArray(izin.kedatangan)
            ? izin.kedatangan[0]
            : izin.kedatangan;

        const tanggalKembali = kedatangan?.tanggal_kembali
            ? new Date(
                kedatangan.tanggal_kembali
            ).toLocaleString("id-ID")
            : "-";

        const baris = document.createElement("tr");

        const nilai = [
            index + 1,
            santri.nama || "-",
            santri.nis || "-",
            santri.asrama || "-",
            formatTanggal(izin.tanggal_pulang),
            formatTanggal(izin.tanggal_kembali),
            izin.durasi_izin
                ? `${izin.durasi_izin} hari`
                : "-",
            izin.tujuan || "-",
            izin.alasan || "-",
            tanggalKembali,
            izin.status === "sudah_kembali"
                ? `${izin.terlambat_hari || 0} hari`
                : "-",
            izin.status === "sudah_kembali"
                ? "Sudah Kembali"
                : "Belum Kembali"
        ];

        nilai.forEach(function (item) {
            const td = document.createElement("td");
            td.textContent = item;
            baris.appendChild(td);
        });

        tbody.appendChild(baris);
    });

    const kontainer = document.createElement("div");
    kontainer.className = "kontainer-tabel-rekap";
    kontainer.appendChild(tabel);

    wadah.innerHTML = "";
    wadah.appendChild(kontainer);
}


// Mengatur filter ke bulan dan tahun sekarang
function aturFilterAwal() {
    const sekarang = new Date();

    document.getElementById("bulan").value =
        String(sekarang.getMonth() + 1);

    document.getElementById("tahun").value =
        sekarang.getFullYear();
}

// Tombol tampilkan rekap
document.getElementById("tampilkanRekap")
    .addEventListener("click", tampilkanRekap);

// Tombol cetak
document.getElementById("cetakRekap")
    .addEventListener("click", function () {
        window.print();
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

    aturFilterAwal();
    await tampilkanRekap();
}

mulaiHalaman();

// Menyiapkan data laporan untuk export

async function ambilDataExport() {
    const bulan = Number(
        document.getElementById("bulan").value
    );

    const tahun = Number(
        document.getElementById("tahun").value
    );

    const tanggalAwal =
        `${tahun}-${String(bulan).padStart(2, "0")}-01`;

    const bulanBerikutnya = new Date(tahun, bulan, 1);

    const tanggalAkhir =
        `${bulanBerikutnya.getFullYear()}-${String(
            bulanBerikutnya.getMonth() + 1
        ).padStart(2, "0")}-01`;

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
            santri (
                nama,
                nis,
                asrama
            ),
            kedatangan (
                tanggal_kembali
            )
        `)
        .gte("tanggal_pulang", tanggalAwal)
        .lt("tanggal_pulang", tanggalAkhir)
        .order("tanggal_pulang", { ascending: true });

    if (error) {
        alert("Gagal mengambil data export: " + error.message);
        return null;
    }

    return data || [];
}


// Menyusun data menjadi baris laporan

function susunDataExport(data) {
    return data.map(function (izin, index) {
        const santri = izin.santri || {};

        const kedatangan = Array.isArray(izin.kedatangan)
            ? izin.kedatangan[0]
            : izin.kedatangan;

        return {
            "No": index + 1,
            "Nama Santri": santri.nama || "-",
            "NIS": santri.nis || "-",
            "Asrama": santri.asrama || "-",
            "Tanggal Pulang": formatTanggal(izin.tanggal_pulang),
            "Tanggal Batas Kembali": formatTanggal(izin.tanggal_kembali),
            "Durasi Izin": izin.durasi_izin
                ? `${izin.durasi_izin} hari`
                : "-",
            "Tujuan": izin.tujuan || "-",
            "Alasan Izin": izin.alasan || "-",
            "Tanggal Aktual Kembali": kedatangan?.tanggal_kembali
                ? new Date(kedatangan.tanggal_kembali).toLocaleString("id-ID")
                : "-",
            "Keterlambatan": izin.status === "sudah_kembali"
                ? `${izin.terlambat_hari || 0} hari`
                : "-",
            "Status": izin.status === "sudah_kembali"
                ? "Sudah Kembali"
                : "Belum Kembali"
        };
    });
}


// Export Excel
async function exportExcel() {
    if (typeof XLSX === "undefined") {
        alert("Library Excel belum berhasil dimuat.");
        return;
    }

    const data = await ambilDataExport();
    if (!data) return;

    const semua = susunDataExport(data);

    const sudah = semua.filter(
        item => item.Status === "Sudah Kembali"
    );

    const belum = semua.filter(
        item => item.Status === "Belum Kembali"
    );

    const workbook = XLSX.utils.book_new();

    const sheetSemua = XLSX.utils.json_to_sheet(semua);
    const sheetSudah = XLSX.utils.json_to_sheet(sudah);
    const sheetBelum = XLSX.utils.json_to_sheet(belum);

    XLSX.utils.book_append_sheet(
        workbook, sheetSemua, "Semua Transaksi"
    );

    XLSX.utils.book_append_sheet(
        workbook, sheetSudah, "Sudah Kembali"
    );

    XLSX.utils.book_append_sheet(
        workbook, sheetBelum, "Belum Kembali"
    );

    const bulan = document.getElementById("bulan").value;
    const tahun = document.getElementById("tahun").value;

    XLSX.writeFile(
        workbook,
        `Rekap_Izin_${namaBulan(Number(bulan))}_${tahun}.xlsx`
    );
}

// Export PDF
async function exportPDF() {
    if (!window.jspdf) {
        alert("Library PDF belum berhasil dimuat.");
        return;
    }

    const data = await ambilDataExport();
    if (!data) return;

    const semua = susunDataExport(data);

    const sudah = semua.filter(
        item => item.Status === "Sudah Kembali"
    );

    const belum = semua.filter(
        item => item.Status === "Belum Kembali"
    );

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4"
    });

    const bulan = document.getElementById("bulan").value;
    const tahun = document.getElementById("tahun").value;

    doc.setFontSize(16);
    doc.text("LAPORAN PERIZINAN SANTRI", 14, 15);

    doc.setFontSize(11);
    doc.text(
        `Periode: ${namaBulan(Number(bulan))} ${tahun}`,
        14, 23
    );

    doc.setFontSize(10);
    doc.text(
        `Total: ${semua.length} | Sudah Kembali: ${sudah.length} | Belum Kembali: ${belum.length}`,
        14, 31
    );


    function buatTabelPDF(judul, rows, posisi) {
        doc.setFontSize(12);
        doc.text(judul, 14, posisi);

        doc.autoTable({
            startY: posisi + 5,
            head: [[
                "No",
                "Nama",
                "NIS",
                "Asrama",
                "Tgl Pulang",
                "Batas Kembali",
                "Durasi",
                "Tujuan",
                "Alasan Izin",
                "Aktual Kembali",
                "Terlambat",
                "Status"
            ]],
            body: rows.map(item => [
                item["No"],
                item["Nama Santri"],
                item["NIS"],
                item["Asrama"],
                item["Tanggal Pulang"],
                item["Tanggal Batas Kembali"],
                item["Durasi Izin"],
                item["Tujuan"],
                item["Alasan Izin"],
                item["Tanggal Aktual Kembali"],
                item["Keterlambatan"],
                item["Status"]
            ]),
            styles: {
                fontSize: 6,
                cellPadding: 2,
                overflow: "linebreak"
            },
            theme: "grid",
            margin: { left: 10, right: 10 }
        });

        return doc.lastAutoTable.finalY + 12;
    }


    let posisi = 40;

    posisi = buatTabelPDF(
        "1. SELURUH TRANSAKSI",
        semua,
        posisi
    );

    if (posisi > 170) {
        doc.addPage();
        posisi = 20;
    }

    posisi = buatTabelPDF(
        "2. SANTRI SUDAH KEMBALI",
        sudah,
        posisi
    );

    if (posisi > 170) {
        doc.addPage();
        posisi = 20;
    }

    buatTabelPDF(
        "3. SANTRI BELUM KEMBALI",
        belum,
        posisi
    );

    doc.save(
        `Rekap_Izin_${namaBulan(Number(bulan))}_${tahun}.pdf`
    );
}

// Menghubungkan tombol export
document.getElementById("excelRekap")
    .addEventListener("click", exportExcel);

document.getElementById("pdfRekap")
    .addEventListener("click", exportPDF);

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