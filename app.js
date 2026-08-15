// ==========================================
// STUDY PLANNER v2.0 (Supabase Integrated)
// ==========================================

// 1. SUPABASE CONFIGURATION
const SUPABASE_URL = "https://lrjdytpwdibebvlcdkxj.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_9pRWNhwrAu4ggdSWSxy0uw_NbREtSNw";

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

// ================= DATA STATE =================
let schedules = [];
let currentUser = null;
let selectedDate = new Date();
let editingId = null;
let realtimeChannel = null;

// ================= DOM ELEMENTS =================
const modal = document.getElementById("modal");
const form = document.getElementById("scheduleForm");
const todayList = document.getElementById("todayList");
const scheduleList = document.getElementById("scheduleList");

const subject = document.getElementById("subject");
const date = document.getElementById("date");
const startTime = document.getElementById("startTime");
const endTime = document.getElementById("endTime");
const content = document.getElementById("content");
const note = document.getElementById("note");
const color = document.getElementById("color");
const editId = document.getElementById("editId");

// Auth DOM
const authModal = document.getElementById("authModal");
const authForm = document.getElementById("authForm");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");
const authTitle = document.getElementById("authModalTitle");
const authSubmitBtn = document.getElementById("authSubmitBtn");
const authError = document.getElementById("authError");
const authBtn = document.getElementById("authBtn");
const closeAuthModalBtn = document.getElementById("closeAuthModal");
const userProfile = document.getElementById("userProfile");
const userEmailText = document.getElementById("userEmailText");
const logoutBtn = document.getElementById("logoutBtn");
const authToggleBtn = document.getElementById("authToggleBtn");
const authToggleQuestion = document.getElementById("authToggleQuestion");

let isSignUpMode = false;

// ================= AUTHENTICATION LOGIC =================

// Bắt sự kiện chuyển trạng thái Login / Register
supabaseClient.auth.onAuthStateChange(async (event, session) => {
    if (session && session.user) {
        currentUser = session.user;
        updateUIForUser();
        await fetchSchedulesFromCloud();
        setupRealtimeSubscription();
    } else {
        currentUser = null;
        schedules = [];
        updateUIForUser();
        renderAll();
        if (realtimeChannel) {
            supabaseClient.removeChannel(realtimeChannel);
        }
        openAuthModal(); // Mở modal yêu cầu đăng nhập nếu chưa auth
    }
});

function updateUIForUser() {
    if (currentUser) {
        userProfile.classList.remove("hidden");
        userEmailText.textContent = currentUser.email;
        authBtn.classList.add("hidden");
    } else {
        userProfile.classList.add("hidden");
        authBtn.classList.remove("hidden");
    }
}

// Modal Auth Handlers
authBtn.addEventListener("click", openAuthModal);
closeAuthModalBtn.addEventListener("click", closeAuthModal);

function openAuthModal() {
    authError.textContent = "";
    authForm.reset();
    authModal.classList.add("show");
}

function closeAuthModal() {
    authModal.classList.remove("show");
}

authToggleBtn.addEventListener("click", (e) => {
    e.preventDefault();
    isSignUpMode = !isSignUpMode;
    authError.textContent = "";

    if (isSignUpMode) {
        authTitle.textContent = "Đăng ký Tài khoản";
        authSubmitBtn.textContent = "📝 Tạo tài khoản";
        authToggleQuestion.textContent = "Đã có tài khoản?";
        authToggleBtn.textContent = "Đăng nhập";
    } else {
        authTitle.textContent = "Đăng nhập Tài khoản";
        authSubmitBtn.textContent = "🔑 Đăng nhập";
        authToggleQuestion.textContent = "Chưa có tài khoản?";
        authToggleBtn.textContent = "Đăng ký ngay";
    }
});

authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    authError.textContent = "Đang xử lý...";

    const email = authEmail.value.trim();
    const password = authPassword.value;

    if (isSignUpMode) {
        const { data, error } = await supabaseClient.auth.signUp({ email, password });
        if (error) {
            authError.textContent = error.message;
        } else {
            authError.style.color = "#22c55e";
            authError.textContent = "Đăng ký thành công! Vui lòng đăng nhập.";
            setTimeout(() => {
                authError.style.color = "";
                authToggleBtn.click();
            }, 1500);
        }
    } else {
        const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
        if (error) {
            authError.textContent = "Lỗi: Email hoặc mật khẩu không chính xác.";
        } else {
            authError.textContent = "";
            closeAuthModal();
        }
    }
});

logoutBtn.addEventListener("click", async () => {
    await supabaseClient.auth.signOut();
});


// ================= SUPABASE DATABASE CRUD =================

async function fetchSchedulesFromCloud() {
    if (!currentUser) return;

    const { data, error } = await supabaseClient
        .from("schedules")
        .select("*")
        .order("start_time", { ascending: true });

    if (error) {
        console.error("Lỗi tải dữ liệu:", error.message);
        return;
    }

    // Map các trường dữ liệu Supabase sang format JS App
    schedules = data.map(item => ({
        id: item.id,
        subject: item.subject,
        date: item.date,
        startTime: item.start_time ? item.start_time.substring(0, 5) : "",
        endTime: item.end_time ? item.end_time.substring(0, 5) : "",
        content: item.content,
        note: item.note,
        color: item.color,
        completed: item.completed
    }));

    renderAll();
}

function setupRealtimeSubscription() {
    if (realtimeChannel) {
        supabaseClient.removeChannel(realtimeChannel);
    }

    realtimeChannel = supabaseClient
        .channel('public:schedules')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'schedules' }, payload => {
            fetchSchedulesFromCloud();
        })
        .subscribe();
}


// ================= DATE HELPERS =================

function formatDate(dateObj) {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const day = String(dateObj.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function formatDateVN(dateString) {
    const d = new Date(dateString + "T00:00:00");
    return d.toLocaleDateString("vi-VN", {
        weekday: "long",
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });
}

function updateTodayText() {
    const today = new Date();
    document.getElementById("todayText").textContent =
        today.toLocaleDateString("vi-VN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });
}

// ================= MODAL HANDLERS =================

document.getElementById("addBtn").addEventListener("click", () => {
    if (!currentUser) {
        openAuthModal();
        return;
    }
    openAddModal();
});

function openAddModal() {
    editingId = null;
    document.getElementById("modalTitle").textContent = "Thêm lịch học";
    form.reset();
    date.value = formatDate(new Date());
    modal.classList.add("show");
}

document.getElementById("closeModal").addEventListener("click", closeModal);

modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
});

function closeModal() {
    modal.classList.remove("show");
}

// ================= ADD / EDIT / DELETE / COMPLETE =================

form.addEventListener("submit", async function (e) {
    e.preventDefault();

    if (!currentUser) {
        alert("Vui lòng đăng nhập để lưu lịch học!");
        openAuthModal();
        return;
    }

    const payload = {
        user_id: currentUser.id,
        subject: subject.value.trim(),
        date: date.value,
        start_time: startTime.value,
        end_time: endTime.value,
        content: content.value.trim(),
        note: note.value.trim(),
        color: color.value,
        completed: editingId ? schedules.find(x => x.id === editingId).completed : false
    };

    if (editingId) {
        const { error } = await supabaseClient
            .from("schedules")
            .update(payload)
            .eq("id", editingId);

        if (error) alert("Lỗi khi cập nhật: " + error.message);
    } else {
        const { error } = await supabaseClient
            .from("schedules")
            .insert([payload]);

        if (error) alert("Lỗi khi thêm lịch: " + error.message);
    }

    closeModal();
    fetchSchedulesFromCloud();
});

function editSchedule(id) {
    const item = schedules.find(x => x.id === id);
    if (!item) return;

    editingId = id;
    document.getElementById("modalTitle").textContent = "Chỉnh sửa lịch học";

    subject.value = item.subject;
    date.value = item.date;
    startTime.value = item.startTime;
    endTime.value = item.endTime;
    content.value = item.content;
    note.value = item.note;
    color.value = item.color;

    modal.classList.add("show");
}

async function deleteSchedule(id) {
    const confirmDelete = confirm("Bạn có chắc muốn xóa lịch học này?");
    if (!confirmDelete) return;

    const { error } = await supabaseClient
        .from("schedules")
        .delete()
        .eq("id", id);

    if (error) {
        alert("Lỗi khi xóa lịch: " + error.message);
    } else {
        fetchSchedulesFromCloud();
    }
}

async function toggleComplete(id) {
    const item = schedules.find(x => x.id === id);
    if (!item) return;

    const newStatus = !item.completed;

    // Optimistic UI update
    item.completed = newStatus;
    renderAll();

    const { error } = await supabaseClient
        .from("schedules")
        .update({ completed: newStatus })
        .eq("id", id);

    if (error) {
        alert("Lỗi khi cập nhật trạng thái: " + error.message);
        fetchSchedulesFromCloud(); // Rollback nếu lỗi
    }
}

// ================= COLOR & CARDS =================

function getColor(colorName) {
    const colors = {
        blue: "#3b82f6",
        red: "#ef4444",
        green: "#22c55e",
        orange: "#f97316",
        purple: "#8b5cf6"
    };
    return colors[colorName] || colors.blue;
}

function createCard(item) {
    const card = document.createElement("div");
    card.className = "schedule-card";

    if (item.completed) card.classList.add("completed");

    // Xử lý an toàn ID khi truyền vào inline onclick
    const safeId = typeof item.id === 'string' ? `'${item.id}'` : item.id;

    card.innerHTML = `
        <div class="color-line" style="background:${getColor(item.color)}"></div>

        <div class="time">
            ${item.startTime}
            <br>
            <span style="color:#9ca3af; font-size:12px;">
                ${item.endTime}
            </span>
        </div>

        <div>
            <div class="subject">${escapeHTML(item.subject)}</div>
            <div class="content">${escapeHTML(item.content)}</div>
            ${item.note ? `<div class="note">📝 ${escapeHTML(item.note)}</div>` : ""}
        </div>

        <div class="card-actions">
            <button class="complete-btn" onclick="toggleComplete(${safeId})">
                ${item.completed ? "✓" : ""}
            </button>
            <button class="card-btn" onclick="editSchedule(${safeId})">✏️</button>
            <button class="card-btn" onclick="deleteSchedule(${safeId})">🗑️</button>
        </div>
    `;

    return card;
}

function escapeHTML(text) {
    if (!text) return "";
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// ================= RENDER FUNCTIONS =================

function renderToday() {
    todayList.innerHTML = "";
    const today = formatDate(new Date());

    const todaySchedules = schedules
        .filter(item => item.date === today)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

    document.getElementById("todayCount").textContent = `${todaySchedules.length} lịch`;

    if (todaySchedules.length === 0) {
        todayList.innerHTML = `
            <div class="empty">
                <div>📚</div>
                <p>Hôm nay chưa có lịch học.</p>
                <br>
                <button class="add-btn" onclick="openAddModal()">＋ Thêm lịch</button>
            </div>
        `;
        return;
    }

    todaySchedules.forEach(item => {
        todayList.appendChild(createCard(item));
    });
}

function renderSchedule() {
    scheduleList.innerHTML = "";
    const dateString = formatDate(selectedDate);

    document.getElementById("selectedDateText").textContent = formatDateVN(dateString);

    const list = schedules
        .filter(item => item.date === dateString)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

    if (list.length === 0) {
        scheduleList.innerHTML = `
            <div class="empty">
                <div>📅</div>
                <p>Ngày này chưa có lịch học.</p>
            </div>
        `;
        return;
    }

    list.forEach(item => {
        scheduleList.appendChild(createCard(item));
    });
}

// ================= CHANGE DAY =================

document.getElementById("prevDay").addEventListener("click", () => {
    selectedDate.setDate(selectedDate.getDate() - 1);
    renderSchedule();
});

document.getElementById("nextDay").addEventListener("click", () => {
    selectedDate.setDate(selectedDate.getDate() + 1);
    renderSchedule();
});

// ================= STATISTICS =================

function renderStatistics() {
    const total = schedules.length;
    const completed = schedules.filter(item => item.completed).length;
    const pending = total - completed;
    const progress = total === 0 ? 0 : Math.round((completed / total) * 100);

    document.getElementById("totalTasks").textContent = total;
    document.getElementById("completedTasks").textContent = completed;
    document.getElementById("pendingTasks").textContent = pending;
    document.getElementById("statProgress").textContent = progress + "%";
    document.getElementById("progressText").textContent = progress + "%";
    document.getElementById("progressBar").style.width = progress + "%";

    renderSubjectStats();
}

function renderSubjectStats() {
    const container = document.getElementById("subjectStats");
    container.innerHTML = "";

    const subjects = {};

    schedules.forEach(item => {
        if (!subjects[item.subject]) {
            subjects[item.subject] = { total: 0, completed: 0 };
        }
        subjects[item.subject].total++;
        if (item.completed) subjects[item.subject].completed++;
    });

    Object.keys(subjects).forEach(name => {
        const data = subjects[name];
        const percent = Math.round((data.completed / data.total) * 100);

        container.innerHTML += `
            <div class="subject-row">
                <div class="subject-row-header">
                    <span>${escapeHTML(name)}</span>
                    <span>${data.completed} / ${data.total}</span>
                </div>
                <div class="subject-progress">
                    <div style="width:${percent}%"></div>
                </div>
            </div>
        `;
    });

    if (Object.keys(subjects).length === 0) {
        container.innerHTML = `
            <p style="color:#9ca3af; margin-top:15px;">Chưa có dữ liệu.</p>
        `;
    }
}

// ================= NAVIGATION =================

const menuItems = document.querySelectorAll(".menu-item[data-page]");

menuItems.forEach(button => {
    button.addEventListener("click", () => {
        menuItems.forEach(btn => btn.classList.remove("active"));
        button.classList.add("active");

        const page = button.dataset.page;

        document.querySelectorAll(".page").forEach(p => p.classList.remove("active-page"));
        document.getElementById(page + "Page").classList.add("active-page");

        const titles = {
            home: "Hôm nay",
            schedule: "Thời khóa biểu",
            statistics: "Thống kê"
        };

        document.getElementById("pageTitle").textContent = titles[page];
    });
});

// ================= DARK MODE =================

document.getElementById("themeBtn").addEventListener("click", () => {
    document.body.classList.toggle("dark");
    const dark = document.body.classList.contains("dark");
    localStorage.setItem("darkMode", dark);
});

if (localStorage.getItem("darkMode") === "true") {
    document.body.classList.add("dark");
}

// ================= RENDER ALL =================

function renderAll() {
    renderToday();
    renderSchedule();
    renderStatistics();
    updateTodayText();
}

// ================= START APP =================

renderAll();