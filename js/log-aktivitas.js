// SISTEM LOG AKTIVITAS

window.catatAktivitas = async function (aktivitas, keterangan) {
    try {
        const {
            data: { user },
            error: authError
        } = await supabaseClient.auth.getUser();

        if (authError || !user) return;

        const { data: admin, error: adminError } =
            await supabaseClient
                .from("admins")
                .select("nama")
                .eq("id", user.id)
                .maybeSingle();

        if (adminError || !admin) return;

        const { error } = await supabaseClient
            .from("log_aktivitas")
            .insert({
                admin_id: user.id,
                nama_pengguna: admin.nama,
                aktivitas: aktivitas,
                keterangan: keterangan
            });

        if (error) {
            console.error("Gagal mencatat aktivitas:", error);
        }

    } catch (error) {
        console.error("Kesalahan log aktivitas:", error);
    }
};