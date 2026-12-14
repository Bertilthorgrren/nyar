
const SUPABASE_URL = "https://mnmqsilscoriwrnhepgs.supabase.co";
const SUPABASE_KEY = "sb_publishable_0VvQcdz_XLqTKZl6Am3tmQ_65_gJ-tv";

const MAX_GUESTS = 5;

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// ==========================================
// HÄMTA GÄSTER
// ==========================================

async function loadGuests() {
    const list = document.getElementById("guestList");
    const count = document.getElementById("guestCount");

    if (!list || !count) return;

    const { data, error } = await supabaseClient
        .from("guests")
        .select("id, name, created_at")
        .order("created_at", { ascending: true });

    if (error) {
        console.error("Fel vid hämtning av gäster:", error);
        list.textContent = "Kunde inte hämta gästlistan.";
        return;
    }

    if (!data) {
        list.textContent = "Gästlistan är för tillfället tom.";
        count.textContent = "0";
        return;
    }

    list.replaceChildren();

    data.forEach((guest, index) => {
        const li = document.createElement("li");

        const number = document.createElement("span");
        number.textContent = `${index + 1}. `;

        const name = document.createElement("span");
        name.textContent = guest.name;

        li.append(number, name);
        list.appendChild(li);
    });

    count.textContent = data.length;
}

// ==========================================
// LÄGG TILL NAMNFÄLT
// ==========================================

function addGuestField() {
    const container = document.getElementById("guestFields");

    if (!container) return;

    const fieldCount = container.querySelectorAll(".guest-row").length;

    if (fieldCount >= MAX_GUESTS) {
        alert(`Max ${MAX_GUESTS} personer per anmälan.`);
        return;
    }

    const row = document.createElement("div");
    row.className = "guest-row";

    const input = document.createElement("input");
    input.type = "text";
    input.className = "guest-name";
    input.placeholder = `Namn ${fieldCount + 1}`;
    input.maxLength = 50;
    input.required = true;

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "Ta bort";
    removeButton.className = "remove-guest";

    removeButton.addEventListener("click", () => {
        row.remove();
        updateFieldNumbers();
        updateAddButton();
    });

    row.append(input, removeButton);
    container.appendChild(row);

    updateAddButton();
    input.focus();
}

// ==========================================
// UPPDATERA NUMRERING
// ==========================================

function updateFieldNumbers() {
    const inputs = document.querySelectorAll(".guest-name");

    inputs.forEach((input, index) => {
        input.placeholder = `Namn ${index + 1}`;
    });
}

// ==========================================
// UPPDATERA LÄGG TILL-KNAPPEN
// ==========================================

function updateAddButton() {
    const button = document.getElementById("addGuestButton");
    const fieldCount = document.querySelectorAll(".guest-row").length;

    if (!button) return;

    button.disabled = fieldCount >= MAX_GUESTS;

    button.textContent = fieldCount >= MAX_GUESTS
        ? "Max 5 personer"
        : "+ Lägg till person";
}

// ==========================================
// REGISTRERA FLERA GÄSTER
// ==========================================

async function registerGuests(event) {
    event.preventDefault();

    const button = document.getElementById("registerButton");
    const inputs = document.querySelectorAll(".guest-name");

    const names = [...inputs].map(input => input.value.trim());

    if (names.length === 0 || names.length > MAX_GUESTS) {
        alert(`Du kan anmäla mellan 1 och ${MAX_GUESTS} personer.`);
        return;
    }

    if (names.some(name => name.length < 2 || name.length > 50)) {
        alert("Fyll i alla namn korrekt (2–50 tecken).");
        return;
    }

    const uniqueNames = names.map(name => name.toLowerCase());

    if (new Set(uniqueNames).size !== uniqueNames.length) {
        alert("Samma namn finns flera gånger i din anmälan.");
        return;
    }

    button.disabled = true;
    button.textContent = "Anmäler...";

    try {
        const { error } = await supabaseClient
            .from("guests")
            .insert(names.map(name => ({ name })));

        if (error) {
            throw error;
        }

        const form = document.getElementById("guestForm");
        const container = document.getElementById("guestFields");

        form.reset();
        container.replaceChildren();

        addGuestField();

        await loadGuests();

        alert("Tack! Hela sällskapet är nu anmält!");

    } catch (error) {
        console.error("Anmälningsfel:", error);
        alert("Något gick fel. Försök igen!");
    } finally {
        button.disabled = false;
        button.textContent = "Skicka anmälan";
        updateAddButton();
    }
}

// ==========================================
// REALTIDSUPPDATERING
// ==========================================

function subscribeToGuestUpdates() {
    supabaseClient
        .channel("guest-list-live")
        .on(
            "postgres_changes",
            {
                event: "*",
                schema: "public",
                table: "guests"
            },
            () => {
                loadGuests();
            }
        )
        .subscribe((status) => {
            console.log("Realtime status:", status);
        });
}

// ==========================================
// STARTA HEMSIDAN
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("guestForm");

    if (form) {
        form.addEventListener("submit", registerGuests);
    }

    const addButton = document.getElementById("addGuestButton");

    if (addButton) {
        addButton.addEventListener("click", addGuestField);
    }

    // Skapa första namnfältet
    addGuestField();

    // Hämta befintliga gäster
    loadGuests();

    // Starta realtidsuppdatering
    subscribeToGuestUpdates();

});
