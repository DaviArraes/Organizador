const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

const taskForm = $("#taskForm");
const modalBackdrop = $("#modalBackdrop");
const toast = $("#toast");

let tasks = JSON.parse(localStorage.getItem("studyflow_tasks")) || [];
let currentView = "dashboard";
let calendarDate = new Date();

const defaultSubjects = [
    "Matemática",
    "Linguagens",
    "Humanas",
    "Natureza",
    "Projeto de Vida",
    
];

function save() {
    localStorage.setItem("studyflow_tasks", JSON.stringify(tasks));
}

function formatDate(dateString) {
    if (!dateString) return "Sem data";

    const [y, m, d] = dateString.split("-");

    return `${d}/${m}/${y}`;
}

function localISO(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");

    return `${y}-${m}-${d}`;
}

function daysUntil(dateString) {
    const today = new Date();

    today.setHours(0, 0, 0, 0);

    const date = new Date(`${dateString}T00:00:00`);

    return Math.ceil((date - today) / 86400000);
}

function deadlineLabel(dateString) {
    const days = daysUntil(dateString);

    if (days < 0) {
        return `Atrasada • ${formatDate(dateString)}`;
    }

    if (days === 0) {
        return "Entrega hoje";
    }

    if (days === 1) {
        return "Entrega amanhã";
    }

    if (days <= 7) {
        return `Em ${days} dias`;
    }

    return formatDate(dateString);
}

function showToast(message) {
    toast.textContent = message;

    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 2200);
}

function renderTask(task) {
    const card = document.createElement("article");

    card.className = "task-card";

    const isOverdue =
        !task.completed &&
        daysUntil(task.endDate) < 0;

    card.innerHTML = `
        <button
            class="check ${task.completed ? "done" : ""}"
            title="Alterar status"
        >
            ${task.completed ? "✓" : ""}
        </button>

        <div class="task-main">

            <strong class="${task.completed ? "done" : ""}">
                ${escapeHTML(task.title)}
            </strong>

            <div class="meta">

                <span class="badge">
                    ${escapeHTML(task.subject)}
                </span>

                <span class="badge">
                    ${escapeHTML(task.type)}
                </span>

                ${
                    task.graded
                        ? '<span class="badge graded">★ Avaliativa</span>'
                        : ""
                }

                <span class="badge date ${isOverdue ? "overdue" : ""}">
                    📅 ${deadlineLabel(task.endDate)}
                </span>

            </div>

            ${
                task.description
                    ? `
                    <p class="description">
                        ${escapeHTML(task.description)}
                    </p>
                    `
                    : ""
            }

        </div>

        <div class="task-actions">

            <button
                class="small-btn delete"
                title="Excluir"
            >
                Excluir
            </button>

        </div>
    `;

    const checkButton = card.querySelector(".check");

    checkButton.addEventListener("click", () => {

        task.completed = !task.completed;

        save();

        render();

        if (task.completed) {
            showToast("Atividade concluída! 🎉");
        } else {
            showToast("Atividade voltou para pendentes.");
        }
    });

    const deleteButton = card.querySelector(".delete");

    deleteButton.addEventListener("click", () => {

        tasks = tasks.filter(item => item.id !== task.id);

        save();

        render();

        showToast("Atividade excluída.");
    });

    return card;
}

function renderUpcoming() {

    const list = $("#upcomingList");

    list.innerHTML = "";

    const upcoming = [...tasks]
        .filter(task => !task.completed)
        .sort((a, b) =>
            a.endDate.localeCompare(b.endDate)
        )
        .slice(0, 5);

    if (!upcoming.length) {

        list.innerHTML = `
            <div class="empty">
                Tudo em dia! 🎉
                <br>
                Adicione uma nova atividade para começar.
            </div>
        `;

        return;
    }

    upcoming.forEach(task => {
        list.appendChild(renderTask(task));
    });
}

function renderAllTasks() {

    const list = $("#allTasksList");

    list.innerHTML = "";

    const query =
        $("#searchInput").value.toLowerCase();

    const subject =
        $("#subjectFilter").value;

    const type =
        $("#typeFilter").value;

    const status =
        $("#statusFilter").value;

    let filtered = tasks.filter(task => {

        const matchesSearch =
            task.title
                .toLowerCase()
                .includes(query) ||

            task.description
                .toLowerCase()
                .includes(query);

        const matchesSubject =
            subject === "all" ||
            task.subject === subject;

        const matchesType =
            type === "all" ||
            task.type === type;

        const matchesStatus =
            status === "all" ||
            (
                status === "completed"
                    ? task.completed
                    : !task.completed
            );

        return (
            matchesSearch &&
            matchesSubject &&
            matchesType &&
            matchesStatus
        );
    });

    filtered.sort((a, b) =>
        a.endDate.localeCompare(b.endDate)
    );

    if (!filtered.length) {

        list.innerHTML = `
            <div class="empty">
                Nenhuma atividade encontrada.
            </div>
        `;

        return;
    }

    filtered.forEach(task => {
        list.appendChild(renderTask(task));
    });
}

function renderStats() {

    const total = tasks.length;

    const done =
        tasks.filter(task => task.completed).length;

    const pending =
        total - done;

    const upcoming =
        tasks.filter(task =>
            !task.completed &&
            daysUntil(task.endDate) >= 0 &&
            daysUntil(task.endDate) <= 7
        ).length;

    const percent =
        total
            ? Math.round((done / total) * 100)
            : 0;

    $("#totalStat").textContent = total;

    $("#doneStat").textContent = done;

    $("#pendingStat").textContent = pending;

    $("#upcomingStat").textContent = upcoming;

    $("#progressPercent").textContent =
        `${percent}%`;

    $("#progressText").textContent =
        `${done} de ${total} concluídas`;

    $("#progressRing").style.background =
        `conic-gradient(
            var(--primary)
            ${percent * 3.6}deg,
            var(--line) 0deg
        )`;
}

function renderSubjects() {

    const chart = $("#subjectChart");

    const counts = {};

    tasks.forEach(task => {

        counts[task.subject] =
            (counts[task.subject] || 0) + 1;
    });

    const entries =
        Object.entries(counts)
            .sort((a, b) => b[1] - a[1]);

    chart.innerHTML =
        entries.length
            ? ""
            : `
                <div class="empty">
                    As matérias aparecerão aqui.
                </div>
            `;

    const max =
        entries[0]?.[1] || 1;

    entries.forEach(([subject, count]) => {

        const row =
            document.createElement("div");

        row.className =
            "subject-row";

        row.innerHTML = `
            <div class="subject-line">

                <span>
                    ${escapeHTML(subject)}
                </span>

                <span>
                    ${count}
                </span>

            </div>

            <div class="bar">

                <i
                    style="width:${(count / max) * 100}%"
                ></i>

            </div>
        `;

        chart.appendChild(row);
    });
}

function populateFilters() {

    const subjects =
        [
            ...new Set([
                ...defaultSubjects,
                ...tasks.map(task => task.subject)
            ])
        ].sort();

    const types =
        [
            ...new Set(
                tasks.map(task => task.type)
            )
        ].sort();

    $("#subjectFilter").innerHTML =
        `
        <option value="all">
            Todas as matérias
        </option>
        ` +
        subjects
            .map(subject =>
                `
                <option value="${escapeAttr(subject)}">
                    ${escapeHTML(subject)}
                </option>
                `
            )
            .join("");

    $("#typeFilter").innerHTML =
        `
        <option value="all">
            Todos os tipos
        </option>
        ` +
        types
            .map(type =>
                `
                <option value="${escapeAttr(type)}">
                    ${escapeHTML(type)}
                </option>
                `
            )
            .join("");

    $("#subjectOptions").innerHTML =
        subjects
            .map(subject =>
                `
                <option
                    value="${escapeAttr(subject)}"
                >
                `
            )
            .join("");
}

function renderCalendar() {

    const year =
        calendarDate.getFullYear();

    const month =
        calendarDate.getMonth();

    $("#calendarTitle").textContent =
        calendarDate.toLocaleDateString(
            "pt-BR",
            {
                month: "long",
                year: "numeric"
            }
        );

    const calendar =
        $("#calendar");

    calendar.innerHTML = "";

    const weekdays = [
        "Dom",
        "Seg",
        "Ter",
        "Qua",
        "Qui",
        "Sex",
        "Sáb"
    ];

    weekdays.forEach(day => {

        const element =
            document.createElement("div");

        element.className =
            "calendar-weekday";

        element.textContent =
            day;

        calendar.appendChild(element);
    });

    const firstDay =
        new Date(
            year,
            month,
            1
        ).getDay();

    const lastDay =
        new Date(
            year,
            month + 1,
            0
        ).getDate();

    const previousLastDay =
        new Date(
            year,
            month,
            0
        ).getDate();

    for (
        let i = firstDay - 1;
        i >= 0;
        i--
    ) {

        addCalendarDay(
            calendar,
            new Date(
                year,
                month - 1,
                previousLastDay - i
            ),
            true
        );
    }

    for (
        let day = 1;
        day <= lastDay;
        day++
    ) {

        addCalendarDay(
            calendar,
            new Date(
                year,
                month,
                day
            ),
            false
        );
    }

    const cells =
        calendar.children.length - 7;

    const remaining =
        (7 - (cells % 7)) % 7;

    for (
        let day = 1;
        day <= remaining;
        day++
    ) {

        addCalendarDay(
            calendar,
            new Date(
                year,
                month + 1,
                day
            ),
            true
        );
    }
}

function addCalendarDay(
    calendar,
    date,
    muted
) {

    const iso =
        localISO(date);

    const cell =
        document.createElement("div");

    cell.className =
        `calendar-day ${muted ? "muted" : ""}`;

    const dayTasks =
        tasks.filter(
            task => task.endDate === iso
        );

    cell.innerHTML = `
        <div class="day-number">
            ${date.getDate()}
        </div>
    `;

    dayTasks
        .slice(0, 3)
        .forEach(task => {

            const element =
                document.createElement("div");

            element.className =
                "calendar-task";

            element.textContent =
                task.title;

            cell.appendChild(element);
        });

    calendar.appendChild(cell);
}

function render() {

    populateFilters();

    renderStats();

    renderUpcoming();

    renderAllTasks();

    renderSubjects();

    renderCalendar();
}

function switchView(view) {

    currentView = view;

    $$(".view").forEach(element => {

        element.classList.remove(
            "active-view"
        );
    });

    $(`#${view}View`)
        .classList.add("active-view");

    $$(".nav-item").forEach(button => {

        button.classList.toggle(
            "active",
            button.dataset.view === view
        );
    });

    const titles = {
        dashboard: "Visão geral",
        tasks: "Atividades",
        calendar: "Calendário"
    };

    $("#pageTitle").textContent =
        titles[view];
}

function openModal() {

    modalBackdrop.classList.add("open");

    $("#startDate").value =
        localISO(new Date());

    $("#endDate").value =
        localISO(new Date());

    setTimeout(() => {
        $("#title").focus();
    }, 50);
}

function closeModal() {

    modalBackdrop.classList.remove("open");

    taskForm.reset();
}

taskForm.addEventListener(
    "submit",
    event => {

        event.preventDefault();

        const startDate =
            $("#startDate").value;

        const endDate =
            $("#endDate").value;

        if (
            startDate &&
            endDate &&
            startDate > endDate
        ) {

            showToast(
                "A data de início não pode ser depois da entrega."
            );

            return;
        }

        const task = {

            id: Date.now(),

            title:
                $("#title").value.trim(),

            subject:
                $("#subject").value.trim(),

            type:
                $("#type").value,

            startDate,

            endDate,

            graded:
                $("#graded").checked,

            description:
                $("#description")
                    .value
                    .trim(),

            completed: false
        };

        tasks.push(task);

        save();

        closeModal();

        render();

        switchView("tasks");

        showToast(
            "Atividade adicionada com sucesso! ✨"
        );
    }
);

$("#openModal")
    .addEventListener(
        "click",
        openModal
    );

$("#closeModal")
    .addEventListener(
        "click",
        closeModal
    );

modalBackdrop.addEventListener(
    "click",
    event => {

        if (
            event.target ===
            modalBackdrop
        ) {
            closeModal();
        }
    }
);

$$(".nav-item").forEach(button => {

    button.addEventListener(
        "click",
        () => switchView(
            button.dataset.view
        )
    );
});

$$("[data-view-link]")
    .forEach(button => {

        button.addEventListener(
            "click",
            () => switchView(
                button.dataset.viewLink
            )
        );
    });

[
    "searchInput",
    "subjectFilter",
    "typeFilter",
    "statusFilter"
].forEach(id => {

    $(`#${id}`).addEventListener(
        id === "searchInput"
            ? "input"
            : "change",
        renderAllTasks
    );
});

$("#prevMonth")
    .addEventListener(
        "click",
        () => {

            calendarDate.setMonth(
                calendarDate.getMonth() - 1
            );

            renderCalendar();
        }
    );

$("#nextMonth")
    .addEventListener(
        "click",
        () => {

            calendarDate.setMonth(
                calendarDate.getMonth() + 1
            );

            renderCalendar();
        }
    );

$("#themeToggle")
    .addEventListener(
        "click",
        () => {

            document.body.classList.toggle(
                "dark"
            );

            localStorage.setItem(
                "studyflow_dark",
                document.body.classList.contains(
                    "dark"
                )
            );
        }
    );

if (
    localStorage.getItem(
        "studyflow_dark"
    ) === "true"
) {

    document.body.classList.add("dark");
}

function escapeHTML(value) {

    return String(value ?? "")
        .replace(
            /[&<>"']/g,
            character => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            }[character])
        );
}

function escapeAttr(value) {

    return escapeHTML(value);
}

render();