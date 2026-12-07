
// ===================================
// WEEKLY WORK HOURS TRACKER
// ===================================

function loadShifts() {
    try {
        const saved = localStorage.getItem("workShifts");

        if (!saved) return [];

        const data = JSON.parse(saved);

        return Array.isArray(data) ? data : [];

    } catch (error) {
        console.error("Data loading error:", error);
        return [];
    }
}

let shifts = loadShifts();

let currentWeek = new Date();
let editingId = null;

const days = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday"
];

// ===================================
// DATE FUNCTIONS
// ===================================

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getWeekStart(date) {
    const result = new Date(date);
    result.setHours(0, 0, 0, 0);

    const day = result.getDay();
    const difference = day === 0 ? -6 : 1 - day;

    result.setDate(result.getDate() + difference);

    return result;
}

function getWeekDates() {
    const monday = getWeekStart(currentWeek);

    return days.map((day, index) => {
        const date = new Date(monday);
        date.setDate(monday.getDate() + index);

        return {
            name: day,
            date: formatDate(date)
        };
    });
}

function formatDisplayDate(dateString) {
    const date = new Date(dateString + "T12:00:00");

    return date.toLocaleDateString("en-US", {
        day: "numeric",
        month: "short"
    });
}

// ===================================
// TIME CALCULATION
// ===================================

function calculateMinutes(start, end) {
    const [startHour, startMinute] = start.split(":").map(Number);
    const [endHour, endMinute] = end.split(":").map(Number);

    const startTotal = startHour * 60 + startMinute;
    const endTotal = endHour * 60 + endMinute;

    let difference = endTotal - startTotal;

    if (difference <= 0) {
        difference += 1440;
    }

    return difference;
}

function formatHours(minutes) {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    return `${hours}h ${remainingMinutes}m`;
}

function formatMoney(amount) {
    return Math.round(amount).toLocaleString("en-US") + " KRW";
}

// ===================================
// SAVE DATA
// ===================================

function saveData() {
    localStorage.setItem(
        "workShifts",
        JSON.stringify(shifts)
    );
}

// ===================================
// ADD / EDIT SHIFT
// ===================================

document.getElementById("shiftForm")
    .addEventListener("submit", function(event) {

    event.preventDefault();

    const date = document.getElementById("date").value;
    const start = document.getElementById("start").value;
    const end = document.getElementById("end").value;
    const rate = Number(document.getElementById("rate").value);

    if (!date || !start || !end || !Number.isFinite(rate) || rate <= 0) {
        alert("Please enter valid information.");
        return;
    }

    const minutes = calculateMinutes(start, end);

    const shift = {
        id: editingId || Date.now(),
        date,
        start,
        end,
        minutes,
        rate
    };

    if (editingId !== null) {

        const index = shifts.findIndex(
            item => item.id === editingId
        );

        if (index !== -1) {
            shifts[index] = shift;
        }

    } else {
        shifts.push(shift);
    }

    saveData();

    cancelEdit();
    displayWeeklyData();

});

// ===================================
// EDIT SHIFT
// ===================================

function editShift(id) {

    const shift = shifts.find(
        item => item.id === id
    );

    if (!shift) return;

    editingId = id;

    document.getElementById("date").value = shift.date;
    document.getElementById("start").value = shift.start;
    document.getElementById("end").value = shift.end;
    document.getElementById("rate").value = shift.rate;

    document.getElementById("formTitle").textContent =
        "Edit Shift";

    document.getElementById("saveBtn").textContent =
        "Save Changes";

    document.getElementById("cancelBtn")
        .classList.remove("hidden");

    updatePreview();

    document.getElementById("date").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

// ===================================
// CANCEL EDIT
// ===================================

function cancelEdit() {

    editingId = null;

    document.getElementById("shiftForm").reset();

    document.getElementById("date").value =
        formatDate(new Date());

    document.getElementById("formTitle").textContent =
        "Add Daily Shift";

    document.getElementById("saveBtn").textContent =
        "+ Add Shift";

    document.getElementById("cancelBtn")
        .classList.add("hidden");

    updatePreview();
}

// ===================================
// DELETE SHIFT
// ===================================

function deleteShift(id) {

    if (!confirm("Delete this work record?")) {
        return;
    }

    shifts = shifts.filter(
        item => item.id !== id
    );

    saveData();
    displayWeeklyData();

}

// ===================================
// CHANGE WEEK
// ===================================

function changeWeek(amount) {

    currentWeek.setDate(
        currentWeek.getDate() + (amount * 7)
    );

    displayWeeklyData();
}

function goToCurrentWeek() {

    currentWeek = new Date();

    displayWeeklyData();
}

// ===================================
// WEEKLY DASHBOARD
// ===================================

function displayWeeklyData() {

    const weekDates = getWeekDates();

    const firstDate = weekDates[0].date;
    const lastDate = weekDates[6].date;

    const monday = new Date(firstDate + "T12:00:00");
    const sunday = new Date(lastDate + "T12:00:00");

    const dateOptions = {
        day: "numeric",
        month: "short"
    };

    document.getElementById("weekDates").textContent =
        monday.toLocaleDateString("en-US", dateOptions) +
        " - " +
        sunday.toLocaleDateString("en-US", dateOptions);

    const now = new Date();
    const thisMonday = formatDate(getWeekStart(now));

    document.getElementById("weekLabel").textContent =
        firstDate === thisMonday
            ? "This Week ♡"
            : "Weekly Report";

    const weeklyShifts = shifts.filter(shift =>
        shift.date >= firstDate &&
        shift.date <= lastDate
    );

    let totalMinutes = 0;
    let totalPay = 0;

    weeklyShifts.forEach(shift => {
        totalMinutes += shift.minutes;
        totalPay += (shift.minutes / 60) * shift.rate;
    });

    document.getElementById("totalHours").textContent =
        formatHours(totalMinutes);

    document.getElementById("totalPay").textContent =
        formatMoney(totalPay);

    // Daily overview

    const overview = document.getElementById("weeklyOverview");

    overview.innerHTML = "";

    weekDates.forEach(day => {

        const dailyShifts = weeklyShifts.filter(
            shift => shift.date === day.date
        );

        const dailyMinutes = dailyShifts.reduce(
            (sum, shift) => sum + shift.minutes,
            0
        );

        const row = document.createElement("div");
        row.className = "day-row";

        const name = document.createElement("span");
        name.className = "day-name";
        name.textContent = day.name.slice(0, 3);

        const date = document.createElement("span");
        date.textContent = formatDisplayDate(day.date);
        date.style.color = "#987E8B";

        const hours = document.createElement("span");
        hours.className = "day-hours";
        hours.textContent = dailyMinutes > 0
            ? formatHours(dailyMinutes)
            : "OFF";

        row.append(name, date, hours);
        overview.appendChild(row);
    });

    // Daily records

    const history = document.getElementById("history");

    history.innerHTML = "";

    const sortedShifts = [...weeklyShifts].sort((a, b) =>
        b.date.localeCompare(a.date) ||
        b.start.localeCompare(a.start)
    );

    if (sortedShifts.length === 0) {

        history.innerHTML =
            '<div class="empty">No shifts this week ♡</div>';

        return;
    }

    sortedShifts.forEach(shift => {

        const record = document.createElement("div");
        record.className = "record";

        const top = document.createElement("div");
        top.className = "record-top";

        const date = document.createElement("strong");
        date.textContent = formatDisplayDate(shift.date);

        const duration = document.createElement("strong");
        duration.textContent = formatHours(shift.minutes);

        top.append(date, duration);

        const time = document.createElement("p");
        time.className = "record-time";
        time.textContent =
            `${shift.start} - ${shift.end}`;

        const pay = document.createElement("p");
        pay.className = "record-pay";
        pay.textContent = formatMoney(
            shift.minutes / 60 * shift.rate
        );

        const actions = document.createElement("div");
        actions.className = "record-actions";

        const edit = document.createElement("button");
        edit.className = "small-btn edit-btn";
        edit.textContent = "Edit";
        edit.onclick = () => editShift(shift.id);

        const remove = document.createElement("button");
        remove.className = "small-btn delete-btn";
        remove.textContent = "Delete";
        remove.onclick = () => deleteShift(shift.id);

        actions.append(edit, remove);

        record.append(top, time, pay, actions);
        history.appendChild(record);
    });
}

// ===================================
// LIVE DURATION PREVIEW
// ===================================

function updatePreview() {

    const start = document.getElementById("start").value;
    const end = document.getElementById("end").value;

    const preview = document.getElementById("durationPreview");

    if (!start || !end) {
        preview.textContent = "Shift duration: 0h 0m";
        return;
    }

    const minutes = calculateMinutes(start, end);

    preview.textContent =
        "Shift duration: " + formatHours(minutes);
}

document.getElementById("start")
    .addEventListener("input", updatePreview);

document.getElementById("end")
    .addEventListener("input", updatePreview);

// ===================================
// INITIALIZE APP
// ===================================

document.getElementById("date").value =
    formatDate(new Date());

displayWeeklyData();
updatePreview();



// Register Progressive Web App
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js")
            .then(() => {
                console.log("PWA is ready ♡");
            })
            .catch(error => {
                console.error(
                    "PWA registration failed:",
                    error
                );
            });
    });
}
