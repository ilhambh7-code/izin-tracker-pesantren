
const loginForm = document.getElementById("loginForm");
const errorMessage = document.getElementById("errorMessage");

loginForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const identifier = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    errorMessage.textContent = "";

    try {
        // Menghubungi Edge Function untuk login email atau username
        const { data: loginData, error: loginError } =
            await supabaseClient.functions.invoke("rapid-endpoint", {
                body: {
                    identifier: identifier,
                    password: password
                }
            });

        if (loginError) {
            console.error("Login error:", loginError);
            errorMessage.textContent =
                "Login gagal. Periksa username/email dan password.";
            return;
        }

        if (!loginData?.access_token || !loginData?.refresh_token) {
            errorMessage.textContent =
                "Server tidak memberikan sesi login yang valid.";
            return;
        }

        // Menyimpan sesi login Supabase
        const { error: sessionError } =
            await supabaseClient.auth.setSession({
                access_token: loginData.access_token,
                refresh_token: loginData.refresh_token
            });

        if (sessionError) {
            console.error("Session error:", sessionError);
            errorMessage.textContent =
                "Gagal membuat sesi login.";
            return;
        }

        // Mengambil identitas pengguna yang berhasil login
        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError || !userData.user) {
            errorMessage.textContent =
                "Gagal membaca identitas pengguna.";
            return;
        }

        // Memeriksa data admin
        const { data: admin, error: adminError } =
            await supabaseClient
                .from("admins")
                .select("id, role")
                .eq("id", userData.user.id)
                .maybeSingle();

        if (adminError) {
            console.error("Admin query error:", adminError);
            errorMessage.textContent =
                "Gagal membaca data admin.";
            return;
        }

        if (!admin) {
            await supabaseClient.auth.signOut();
            errorMessage.textContent =
                "Data admin tidak ditemukan.";
            return;
        }

        // Login berhasil
        window.location.href = "dashboard.html";

    } catch (error) {
        console.error("Unexpected login error:", error);
        errorMessage.textContent =
            "Terjadi kesalahan. Silakan coba lagi.";
    }
});
