// ==========================================
// STUDY PLANNER v1.0
// ==========================================


// ================= DATA =================

let schedules =
    JSON.parse(localStorage.getItem("studySchedules")) || [];


let selectedDate = new Date();


let editingId = null;


// ================= DOM =================

const modal =
    document.getElementById("modal");

const form =
    document.getElementById("scheduleForm");

const todayList =
    document.getElementById("todayList");

const scheduleList =
    document.getElementById("scheduleList");

const subject =
    document.getElementById("subject");

const date =
    document.getElementById("date");

const startTime =
    document.getElementById("startTime");

const endTime =
    document.getElementById("endTime");

const content =
    document.getElementById("content");

const note =
    document.getElementById("note");

const color =
    document.getElementById("color");

const editId =
    document.getElementById("editId");


// ================= DATE =================

function formatDate(dateObj) {

    const year =
        dateObj.getFullYear();

    const month =
        String(dateObj.getMonth() + 1)
        .padStart(2, "0");

    const day =
        String(dateObj.getDate())
        .padStart(2, "0");

    return `${year}-${month}-${day}`;
}


function formatDateVN(dateString) {

    const d =
        new Date(dateString + "T00:00:00");

    return d.toLocaleDateString(
        "vi-VN",
        {
            weekday: "long",
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        }
    );
}


// ================= TODAY =================

function updateTodayText() {

    const today = new Date();

    document.getElementById("todayText")
        .textContent =
        today.toLocaleDateString(
            "vi-VN",
            {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            }
        );
}


// ================= SAVE DATA =================

function saveData() {

    localStorage.setItem(
        "studySchedules",
        JSON.stringify(schedules)
    );

}


// ================= OPEN MODAL =================

document
    .getElementById("addBtn")
    .addEventListener("click", () => {

        openAddModal();

    });


function openAddModal() {

    editingId = null;

    document.getElementById("modalTitle")
        .textContent =
        "Thêm lịch học";

    form.reset();

    date.value =
        formatDate(new Date());

    modal.classList.add("show");

}


// ================= CLOSE MODAL =================

document
    .getElementById("closeModal")
    .addEventListener("click", closeModal);


modal.addEventListener("click", (e) => {

    if (e.target === modal) {

        closeModal();

    }

});


function closeModal() {

    modal.classList.remove("show");

}


// ================= ADD / EDIT =================

form.addEventListener("submit", function(e) {

    e.preventDefault();


    const data = {

        id: editingId || Date.now(),

        subject:
            subject.value.trim(),

        date:
            date.value,

        startTime:
            startTime.value,

        endTime:
            endTime.value,

        content:
            content.value.trim(),

        note:
            note.value.trim(),

        color:
            color.value,

        completed:
            editingId
                ? schedules.find(
                    x => x.id === editingId
                  ).completed
                : false

    };


    if (editingId) {

        schedules =
            schedules.map(item =>
                item.id === editingId
                    ? data
                    : item
            );

    } else {

        schedules.push(data);

    }


    saveData();

    closeModal();

    renderAll();

});


// ================= EDIT =================

function editSchedule(id) {

    const item =
        schedules.find(
            x => x.id === id
        );

    if (!item) return;


    editingId = id;


    document.getElementById("modalTitle")
        .textContent =
        "Chỉnh sửa lịch học";


    subject.value =
        item.subject;

    date.value =
        item.date;

    startTime.value =
        item.startTime;

    endTime.value =
        item.endTime;

    content.value =
        item.content;

    note.value =
        item.note;

    color.value =
        item.color;


    modal.classList.add("show");

}


// ================= DELETE =================

function deleteSchedule(id) {

    const confirmDelete =
        confirm(
            "Bạn có chắc muốn xóa lịch học này?"
        );


    if (!confirmDelete) return;


    schedules =
        schedules.filter(
            item => item.id !== id
        );


    saveData();

    renderAll();

}


// ================= COMPLETE =================

function toggleComplete(id) {

    schedules =
        schedules.map(item => {

            if (item.id === id) {

                return {

                    ...item,

                    completed:
                        !item.completed

                };

            }

            return item;

        });


    saveData();

    renderAll();

}


// ================= COLOR =================

function getColor(colorName) {

    const colors = {

        blue: "#3b82f6",

        red: "#ef4444",

        green: "#22c55e",

        orange: "#f97316",

        purple: "#8b5cf6"

    };


    return colors[colorName] ||
        colors.blue;

}


// ================= CREATE CARD =================

function createCard(item) {

    const card =
        document.createElement("div");


    card.className =
        "schedule-card";


    if (item.completed) {

        card.classList.add("completed");

    }


    card.innerHTML = `

        <div
            class="color-line"
            style="
                background:${getColor(item.color)}
            "
        ></div>


        <div class="time">

            ${item.startTime}

            <br>

            <span style="
                color:#9ca3af;
                font-size:12px;
            ">
                ${item.endTime}
            </span>

        </div>


        <div>

            <div class="subject">
                ${escapeHTML(item.subject)}
            </div>

            <div class="content">
                ${escapeHTML(item.content)}
            </div>

            ${
                item.note
                ?
                `
                <div class="note">
                    📝 ${escapeHTML(item.note)}
                </div>
                `
                :
                ""
            }

        </div>


        <div class="card-actions">

            <button
                class="complete-btn"
                onclick="
                    toggleComplete(${item.id})
                "
            >
                ${
                    item.completed
                    ? "✓"
                    : ""
                }
            </button>


            <button
                class="card-btn"
                onclick="
                    editSchedule(${item.id})
                "
            >
                ✏️
            </button>


            <button
                class="card-btn"
                onclick="
                    deleteSchedule(${item.id})
                "
            >
                🗑️
            </button>

        </div>

    `;


    return card;

}


// ================= SECURITY =================

function escapeHTML(text) {

    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

}


// ================= TODAY =================

function renderToday() {

    todayList.innerHTML = "";


    const today =
        formatDate(new Date());


    const todaySchedules =
        schedules
            .filter(item =>
                item.date === today
            )
            .sort(
                (a, b) =>
                    a.startTime.localeCompare(
                        b.startTime
                    )
            );


    document.getElementById("todayCount")
        .textContent =
        `${todaySchedules.length} lịch`;


    if (todaySchedules.length === 0) {

        todayList.innerHTML = `

            <div class="empty">

                <div>📚</div>

                <p>
                    Hôm nay chưa có lịch học.
                </p>

                <br>

                <button
                    class="add-btn"
                    onclick="openAddModal()"
                >
                    ＋ Thêm lịch
                </button>

            </div>

        `;

        return;

    }


    todaySchedules.forEach(item => {

        todayList.appendChild(
            createCard(item)
        );

    });

}


// ================= SELECTED DATE =================

function renderSchedule() {

    scheduleList.innerHTML = "";


    const dateString =
        formatDate(selectedDate);


    document.getElementById(
        "selectedDateText"
    ).textContent =
        formatDateVN(dateString);


    const list =
        schedules
            .filter(item =>
                item.date === dateString
            )
            .sort(
                (a, b) =>
                    a.startTime.localeCompare(
                        b.startTime
                    )
            );


    if (list.length === 0) {

        scheduleList.innerHTML = `

            <div class="empty">

                <div>📅</div>

                <p>
                    Ngày này chưa có lịch học.
                </p>

            </div>

        `;

        return;

    }


    list.forEach(item => {

        scheduleList.appendChild(
            createCard(item)
        );

    });

}


// ================= CHANGE DAY =================

document
    .getElementById("prevDay")
    .addEventListener("click", () => {

        selectedDate.setDate(
            selectedDate.getDate() - 1
        );

        renderSchedule();

    });


document
    .getElementById("nextDay")
    .addEventListener("click", () => {

        selectedDate.setDate(
            selectedDate.getDate() + 1
        );

        renderSchedule();

    });


// ================= STATISTICS =================

function renderStatistics() {

    const total =
        schedules.length;


    const completed =
        schedules.filter(
            item => item.completed
        ).length;


    const pending =
        total - completed;


    const progress =
        total === 0
            ? 0
            : Math.round(
                completed / total * 100
            );


    document.getElementById("totalTasks")
        .textContent = total;


    document.getElementById("completedTasks")
        .textContent = completed;


    document.getElementById("pendingTasks")
        .textContent = pending;


    document.getElementById("statProgress")
        .textContent =
        progress + "%";


    document.getElementById("progressText")
        .textContent =
        progress + "%";


    document.getElementById("progressBar")
        .style.width =
        progress + "%";


    renderSubjectStats();

}


// ================= SUBJECT STATISTICS =================

function renderSubjectStats() {

    const container =
        document.getElementById(
            "subjectStats"
        );


    container.innerHTML = "";


    const subjects = {};


    schedules.forEach(item => {

        if (!subjects[item.subject]) {

            subjects[item.subject] = {

                total: 0,

                completed: 0

            };

        }


        subjects[item.subject].total++;


        if (item.completed) {

            subjects[item.subject]
                .completed++;

        }

    });


    Object.keys(subjects)
        .forEach(name => {

            const data =
                subjects[name];


            const percent =
                Math.round(
                    data.completed /
                    data.total *
                    100
                );


            container.innerHTML += `

                <div class="subject-row">

                    <div class="
                        subject-row-header
                    ">

                        <span>
                            ${escapeHTML(name)}
                        </span>

                        <span>
                            ${data.completed}
                            /
                            ${data.total}
                        </span>

                    </div>


                    <div class="
                        subject-progress
                    ">

                        <div
                            style="
                                width:${percent}%
                            "
                        ></div>

                    </div>

                </div>

            `;

        });


    if (
        Object.keys(subjects).length === 0
    ) {

        container.innerHTML = `

            <p style="
                color:#9ca3af;
                margin-top:15px;
            ">
                Chưa có dữ liệu.
            </p>

        `;

    }

}


// ================= NAVIGATION =================

const menuItems =
    document.querySelectorAll(
        ".menu-item[data-page]"
    );


menuItems.forEach(button => {

    button.addEventListener(
        "click",
        () => {

            menuItems.forEach(btn =>
                btn.classList.remove(
                    "active"
                )
            );


            button.classList.add(
                "active"
            );


            const page =
                button.dataset.page;


            document
                .querySelectorAll(".page")
                .forEach(p =>
                    p.classList.remove(
                        "active-page"
                    )
                );


            document.getElementById(
                page + "Page"
            )
                .classList.add(
                    "active-page"
                );


            const titles = {

                home: "Hôm nay",

                schedule:
                    "Thời khóa biểu",

                statistics:
                    "Thống kê"

            };


            document.getElementById(
                "pageTitle"
            ).textContent =
                titles[page];

        }
    );

});


// ================= DARK MODE =================

document
    .getElementById("themeBtn")
    .addEventListener("click", () => {

        document.body.classList.toggle(
            "dark"
        );


        const dark =
            document.body.classList.contains(
                "dark"
            );


        localStorage.setItem(
            "darkMode",
            dark
        );

    });


if (
    localStorage.getItem("darkMode")
    === "true"
) {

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