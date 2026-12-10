///! 1. Elements & State
const form = document.querySelector(".form-control");

const fields = {
    serviceName: document.getElementById("serviceName"),
    licenseKey: document.getElementById("licenseKey"),
    accountEmail: document.getElementById("accountEmail"),
    dashboardUrl: document.getElementById("dashboardUrl"),
    monthlyCost: document.getElementById("monthlyCost"),
    renewalDate: document.getElementById("renewalDate"),
};

const currencyInput = document.getElementById("currency");
const statusInput = document.getElementById("status");
const search_subscription = document.getElementById("search_subscription");
const status_subscription = document.getElementById("status_subscription");
const tableBody = document.getElementById("subscription-tbody");
const deleteModal = document.getElementById("delete-modal");
const cancelModal = document.getElementById("cancel-modal");
const deleteSub = document.getElementById("delete-modal");

const STORAGE_KEY = "subTrack_Storage";

let subscriptions = [];
let editingId = null;
let deleteId = null;


//! Create OR Update
function handleSubmit(e) {
    e.preventDefault();

    if (!validationForm()) {
        showMessage("Please. fix the highlight fields");
        return;
    }

    const data = readForm();

    if (editingId == null) {
        subscriptions.unshift({
            id: crypto.randomUUID(),
            ...data,
        });

        showMessage("subscription Added");

    } else {
        const index = subscriptions.findIndex(item => item.id === editingId);

        if (index !== -1) {
            subscriptions[index] = {
                ...subscriptions[index],
                ...data
            };

            showMessage("Subscription Updated");
        }

        editingId = null;
    }

    saveSubscription();
    resetForm();
    render();
}


//! Notification
function showMessage(message) {
    const container = document.getElementById("toast-container");

    if (!container) return;

    const toast = document.createElement("p");

    toast.className = "bg-blue-50 text-blue-800 border border-blue-400 fixed bottom-5 right-5 p-3 rounded-xl";

    toast.textContent = message;

    container.append(toast);

    setTimeout(() => toast.remove(), 3000);
}


//! Save Subscription
function loadSubscription() {
    try {
        const save = localStorage.getItem(STORAGE_KEY);
        const data = JSON.parse(save);

        return data;

    } catch {
        showMessage("Saved Data Could not be , Showing");
        return [];
    }
}

function saveSubscription() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(subscriptions));

    } catch {
        showMessage("Changes could not be saved");
    }
}


//! Search & Filter
function getFilteredSubscriptions() {

    const search = search_subscription.value.trim().toLowerCase();
    const status = status_subscription.value;

    return subscriptions.filter(item => {

        const matchSearch =
            item.serviceName.toLowerCase().includes(search) ||
            item.licenseKey.toLowerCase().includes(search) ||
            item.accountEmail.toLowerCase().includes(search);

        const matchStatus =
            status == "all" || item.status === status;

        return matchSearch && matchStatus;
    });
}


//! Table Rendering
function createRow(item) {

    const row = document.createElement("tr");

    row.className = "text-xs";

    row.innerHTML = `
        <td class="py-3.5 px-5">
            <p class="font-bold">${item.serviceName}</p>

            <a href="#" class="text-blue-700">
                <span>${item.dashboardUrl}
                <i class="ph ph-arrow-up-right"></i></span>
            </a>
        </td>

        <td class="py-3.5 px-5">${item.licenseKey}</td>

        <td class="py-3.5 px-5">${item.accountEmail}</td>

        <td class="py-3.5 px-5">
            ${item.monthlyCost} ${item.currency}
        </td>

        <td class="py-3.5 px-5">${item.renewalDate}</td>

        <td class="py-3.5 px-5">${item.status}</td>

        <td class="py-3.5 px-5 flex items-center justify-center gap-2">

            <button class="text-gray-700 bg-gray-100 border border-gray-500 flex items-center justify-center rounded-xl text-xl w-8 h-8">
                <i class="ph ph-pencil-simple-line"></i>
            </button>

            <button data-delete class="text-red-700 bg-red-100 border border-red-500 flex items-center justify-center rounded-xl text-xl w-8 h-8">
                <i class="ph ph-trash"></i>
            </button>

        </td>
    `;

    row.querySelector("[data-delete]")
        .addEventListener("click", () => openDeleteModal(item.id));

    row.querySelector("button")
        .addEventListener("click", () => editSubscription(item.id));

    return row;
}


function renderTable() {

    const filtered = getFilteredSubscriptions();

    tableBody.replaceChildren();

    filtered.forEach(item => {
        tableBody.append(createRow(item));
    });

    // Show Length Items
    const lengthElement = document.getElementById("items-length");

    if (lengthElement) {
        lengthElement.textContent =
            `Showing ${filtered.length} of ${subscriptions.length} items`;
    }
}


//! Update Row
function editSubscription(id) {

    const item = subscriptions.find(item => item.id === id);

    if (!item) return;

    editingId = id;

    fields.serviceName.value = item.serviceName;
    fields.licenseKey.value = item.licenseKey;
    fields.accountEmail.value = item.accountEmail;
    fields.dashboardUrl.value = item.dashboardUrl;
    fields.monthlyCost.value = item.monthlyCost;
    fields.renewalDate.value = item.renewalDate;

    currencyInput.value = item.currency;
    statusInput.value = item.status;

    form.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    showMessage("You can now update this subscription");
}


//! Delete Subscription
function openDeleteModal(id) {

    const item = subscriptions.find(item => item.id == id);

    if (!item) return;

    deleteId = id;

    document.getElementById("delete-target-name").textContent =
        item.serviceName;

    deleteModal.classList.remove("hidden");
}


function closeDeleteModal() {

    deleteId = null;

    deleteModal.classList.add("hidden");
}


function deleteSubscription() {

    if (deleteId == null) return;

    subscriptions = subscriptions.filter(item => item.id != deleteId);

    saveSubscription();

    closeDeleteModal();

    render();

    showMessage("Subscription Deleted..");
}


//! Render Statistics
function renderStatistics() {

    const total = subscriptions.length;

    const active = subscriptions.filter(item =>
        String(item.status).toLowerCase() === "active"
    ).length;

    const inactive = total - active;

    const monthlyCosts = subscriptions.reduce((totals, item) => {

        const currency = item.currency || "";

        totals[currency] =
            (totals[currency] || 0) + Number(item.monthlyCost || 0);

        return totals;

    }, {});

    const costsText = Object.entries(monthlyCosts)
        .map(([currency, amount]) =>
            `${amount.toFixed(2)} ${currency}`
        )
        .join(" / ") || "0";


    let statisticsContainer =
        document.getElementById("subscription-statistics");


    if (!statisticsContainer) {

        statisticsContainer = document.createElement("div");

        statisticsContainer.id = "subscription-statistics";

        statisticsContainer.className =
            "grid grid-cols-1 sm:grid-cols-3 gap-4 my-6";

        const table = tableBody.closest("table");

        if (table && table.parentElement) {

            table.parentElement.insertBefore(
                statisticsContainer,
                table
            );

        } else {

            document.body.prepend(statisticsContainer);
        }
    }


    statisticsContainer.innerHTML = `

        <div class="rounded-xl border p-4 bg-white">

            <p class="text-sm text-gray-500">
                Total Subscriptions
            </p>

            <p class="text-2xl font-bold">
                ${total}
            </p>

        </div>


        <div class="rounded-xl border p-4 bg-white">

            <p class="text-sm text-gray-500">
                Active Subscriptions
            </p>

            <p class="text-2xl font-bold">
                ${active}
            </p>

        </div>


        <div class="rounded-xl border p-4 bg-white">

            <p class="text-sm text-gray-500">
                Monthly Cost by Currency
            </p>

            <p class="text-xl font-bold">
                ${costsText}
            </p>

            <p class="text-xs text-gray-500">
                ${inactive} non-active subscriptions
            </p>

        </div>

    `;
}


//! Reset Filter
function resetFilters() {

    search_subscription.value = "";

    status_subscription.value = "all";

    render();
}


//! Render
function render() {

    renderStatistics();

    renderTable();
}


//! Validation
const patterns = {

    serviceName: /^[A-Za-z0-9 -]{3,30}$/,

    licenseKey: /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/,

    accountEmail: /^((?!\.)[\w\-_.]*[^.])(@\w+)(\.\w+(\.\w+)?[^.\W])$/,

    monthlyCost: /^\d+(?:\.\d{1,2})?$/,

    renewalDate: /^\d{4}-\d{2}-\d{2}$/,

};


function validationField(name) {

    const input = fields[name];

    if (name === "licenseKey") {

        input.value = input.value.toUpperCase();
    }

    const valid = isValidValue(name, input.value.trim());

    document.getElementById(`error-${name}`)
        .classList.toggle("hidden", valid);

    input.style.outline = valid ? "" : "2px solid #f43f5e";

    return valid;
}


function isValidValue(name, value) {

    if (name === "dashboardUrl") {

        return isValidUrl(value);
    }

    if (name === "renewalDate") {

        return isValidDate(value);
    }

    if (name === "monthlyCost") {

        return patterns.monthlyCost.test(value);
    }

    return patterns[name].test(value);
}


function isValidDate(value) {

    if (!patterns.renewalDate.test(value)) return false;

    const date = new Date(`${value}T00:00:00Z`);

    return date.toISOString().slice(0, 10) === value;
}


function isValidUrl(value) {

    try {

        const url = new URL(value);

        return url.protocol === "https:" &&
            url.hostname.includes(".") &&
            url.username === "" &&
            url.password === "";

    } catch {

        return false;
    }
}


function validationForm() {

    let valid = true;

    console.log("Valid");

    for (const inputName of Object.keys(fields)) {

        if (!validationField(inputName)) {

            valid = false;
        }
    }

    return valid;
}


//! Generate Sample Key
function generateSampleKey() {

    const characters = "ABCDEFGHJKLMNPQRSTUWXZ123456789";

    const segments = [];

    for (let group = 0; group < 3; group++) {

        let segment = "";

        for (let index = 0; index < 4; index++) {

            const randomIndex =
                Math.floor(Math.random() * characters.length);

            segment += characters[randomIndex];
        }

        segments.push(segment);
    }

    fields.licenseKey.value = segments.join("-");

    validationField("licenseKey");
}


//! Read & Reset Form
function readForm() {

    return {

        serviceName: fields.serviceName.value.trim(),

        licenseKey: fields.licenseKey.value.trim().toUpperCase(),

        accountEmail: fields.accountEmail.value.trim(),

        dashboardUrl: fields.dashboardUrl.value.trim(),

        monthlyCost: Number(fields.monthlyCost.value),

        renewalDate: fields.renewalDate.value,

        currency: currencyInput.value,

        status: statusInput.value,

    };
}


function resetForm() {

    form.reset();

    editingId = null;
}


//! Events
form.addEventListener("submit", handleSubmit);

search_subscription.addEventListener("input", renderTable);

status_subscription.addEventListener("change", renderTable);

cancelModal.addEventListener("click", closeDeleteModal);

deleteSub.addEventListener("click", deleteSubscription);

document.querySelector(".geberate-key-btn")
    .addEventListener("click", generateSampleKey);


//! Reset Filter Button
let resetFilterButton =
    document.getElementById("reset-filter") ||
    document.querySelector("[data-reset-filter]") ||
    document.querySelector(".reset-filter-btn");


if (!resetFilterButton) {

    resetFilterButton = document.createElement("button");

    resetFilterButton.id = "reset-filter";

    resetFilterButton.type = "button";

    resetFilterButton.textContent = "Reset Filter";

    resetFilterButton.className =
        "px-4 py-2 rounded-lg border text-sm";

    status_subscription.parentElement.append(resetFilterButton);
}


resetFilterButton.addEventListener("click", resetFilters);


//! Items Length
if (!document.getElementById("items-length")) {

    const itemsLength = document.createElement("p");

    itemsLength.id = "items-length";

    itemsLength.className = "text-sm text-gray-500 my-3";

    tableBody.closest("table")?.insertAdjacentElement(
        "beforebegin",
        itemsLength
    );
}


//! Validation Events
for (const name of Object.keys(fields)) {

    fields[name].addEventListener("input", () => validationField(name));
}


//! Initial Render
subscriptions = loadSubscription() || [];

if (!Array.isArray(subscriptions)) {
    subscriptions = [];
}

render();