const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);


/* =========================
   STATUS
   ========================= */

let huidigeTaal = null;
let huidigHoofdstuk = null;

/* =========================
   TALEN
   ========================= */

// Let op: de slug "engels" bevat in de database de Nederlandse
// woorden en omschrijvingen van Mats. Die slug blijft daarom
// intern bestaan, maar heet in de app "Nederlands". Het echte
// Engels staat onder de nieuwe slug "engels-nieuw".
const BASIS_TALEN = [
    {
        slug: "frans",
        naam: "Frans",
        icoon: "🇫🇷",
        omschrijving: "Franse woordenschat",
        veld1: "Nederlands",
        veld2: "Frans",
        richting1: "Nederlands → Frans",
        richting2: "Frans → Nederlands",
        antwoord1: "Frans",
        antwoord2: "Nederlands",
        instructie1: "Zeg dit hardop in het Frans:",
        instructie2: "Zeg dit hardop in het Nederlands:",
        spraak1: "fr-FR",
        spraak2: "nl-BE"
    },
    {
        slug: "engels",
        naam: "Nederlands",
        icoon: "🇧🇪",
        omschrijving: "Woorden en omschrijvingen",
        veld1: "Woord",
        veld2: "Omschrijving",
        richting1: "Woord → Omschrijving",
        richting2: "Omschrijving → Woord",
        antwoord1: "Omschrijving",
        antwoord2: "Woord",
        instructie1: "Zeg de omschrijving hardop:",
        instructie2: "Zeg het woord hardop:",
        spraak1: "nl-BE",
        spraak2: "nl-BE"
    },
    {
        slug: "engels-nieuw",
        naam: "Engels",
        icoon: "🇬🇧",
        omschrijving: "Engelse woordenschat",
        veld1: "Nederlands",
        veld2: "Engels",
        richting1: "Nederlands → Engels",
        richting2: "Engels → Nederlands",
        antwoord1: "Engels",
        antwoord2: "Nederlands",
        instructie1: "Zeg dit hardop in het Engels:",
        instructie2: "Zeg dit hardop in het Nederlands:",
        spraak1: "en-GB",
        spraak2: "nl-BE"
    }
];

let extraTalen = [];

try {
    extraTalen = JSON.parse(
        localStorage.getItem("vocabulaireExtraTalen") || "[]"
    );
} catch (e) {
    extraTalen = [];
}

function maakTaalInfo(slug, naam, spraak) {

    return {
        slug: slug,
        naam: naam,
        icoon: "🌍",
        omschrijving: `${naam} woordenschat`,
        veld1: "Nederlands",
        veld2: naam,
        richting1: `Nederlands → ${naam}`,
        richting2: `${naam} → Nederlands`,
        antwoord1: naam,
        antwoord2: "Nederlands",
        instructie1: `Zeg dit hardop in het ${naam}:`,
        instructie2: "Zeg dit hardop in het Nederlands:",
        spraak1: spraak,
        spraak2: "nl-BE"
    };

}

// Een extra taal zit gecodeerd in haar slug, bv.
// "extra-duits-de-de". Zo herkent elk toestel de taal zodra
// er een hoofdstuk in bestaat, zonder extra tabel.
function taalInfo(slug) {

    const basis =
        BASIS_TALEN.find(t => t.slug === slug);

    if (basis) {
        return basis;
    }

    const extra =
        extraTalen.find(t => t.slug === slug);

    if (extra) {
        return maakTaalInfo(
            extra.slug,
            extra.naam,
            extra.spraak
        );
    }

    if (slug && slug.startsWith("extra-")) {

        const delen = slug.split("-");
        const spraak =
            delen.slice(-2).join("-").toLowerCase();
        const naamSlug =
            delen.slice(1, -2).join("-");
        const naam = naamSlug
            .split("-")
            .map(w =>
                w.charAt(0).toUpperCase() + w.slice(1)
            )
            .join(" ");

        const spraakCode =
            spraak.slice(0, 2) + "-" +
            spraak.slice(3).toUpperCase();

        return maakTaalInfo(slug, naam, spraakCode);

    }

    return maakTaalInfo(slug, slug, "nl-BE");

}

function huidigeTaalInfo() {
    return taalInfo(huidigeTaal);
}

function alleTalen() {

    const talen = [...BASIS_TALEN];

    extraTalen.forEach(extra => {

        if (!talen.some(t => t.slug === extra.slug)) {
            talen.push(
                maakTaalInfo(
                    extra.slug,
                    extra.naam,
                    extra.spraak
                )
            );
        }

    });

    return talen;

}

async function laadTalen() {

    // Extra talen ontdekken via bestaande hoofdstukken,
    // zodat ze ook op andere toestellen verschijnen.
    try {

        const { data, error } = await supabaseClient
            .from("hoofdstukken")
            .select("taal");

        if (!error && data) {

            let gewijzigd = false;

            data.forEach(rij => {

                const slug = rij.taal;

                if (
                    slug &&
                    slug.startsWith("extra-") &&
                    !extraTalen.some(
                        t => t.slug === slug
                    )
                ) {

                    const info = taalInfo(slug);

                    extraTalen.push({
                        slug: slug,
                        naam: info.naam,
                        spraak: info.spraak1
                    });

                    gewijzigd = true;

                }

            });

            if (gewijzigd) {
                localStorage.setItem(
                    "vocabulaireExtraTalen",
                    JSON.stringify(extraTalen)
                );
            }

        }

    } catch (e) {
        console.error("Talen laden mislukt:", e);
    }

    toonTalen();

}

function toonTalen() {

    const grid =
        document.getElementById("languageGrid");

    if (!grid) {
        return;
    }

    grid.innerHTML = "";

    alleTalen().forEach(taal => {

        const button =
            document.createElement("button");

        button.className = "language-card";
        button.dataset.language = taal.slug;

        button.innerHTML = `
            <span class="language-icon">${taal.icoon}</span>
            <span class="language-name">${escapeHtml(taal.naam)}</span>
            <span class="language-description">${escapeHtml(taal.omschrijving)}</span>
        `;

        button.addEventListener("click", function () {
            openTaal(taal.slug);
        });

        grid.appendChild(button);

    });

    const addButton =
        document.createElement("button");

    addButton.className =
        "language-card language-card-add";

    addButton.innerHTML = `
        <span class="language-icon">➕</span>
        <span class="language-name">Taal toevoegen</span>
        <span class="language-description">Bijvoorbeeld Duits</span>
    `;

    addButton.addEventListener("click", function () {

        document
            .getElementById("newLanguageName")
            .value = "";

        document
            .getElementById("languageModal")
            .classList.remove("hidden");

    });

    grid.appendChild(addButton);

}

async function openTaal(slug) {

    huidigeTaal = slug;

    const info = huidigeTaalInfo();

    languageTitle.textContent = info.naam;
    languageSubtitle.textContent = info.omschrijving;

    toonScherm(languageScreen);

    await laadHoofdstukken();

}

document
    .getElementById("cancelLanguageButton")
    .addEventListener("click", function () {

        document
            .getElementById("languageModal")
            .classList.add("hidden");

    });

document
    .getElementById("saveLanguageButton")
    .addEventListener("click", function () {

        const naam =
            document
                .getElementById("newLanguageName")
                .value
                .trim();

        const spraak =
            document
                .getElementById("newLanguageSpeech")
                .value;

        if (!naam) {
            alert("Vul een naam in voor de taal.");
            return;
        }

        const naamSlug = naam
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");

        if (!naamSlug) {
            alert("Die naam kan niet gebruikt worden.");
            return;
        }

        const slug =
            `extra-${naamSlug}-${spraak.toLowerCase()}`;

        if (
            alleTalen().some(
                t =>
                    t.slug === slug ||
                    t.naam.toLowerCase() ===
                        naam.toLowerCase()
            )
        ) {
            alert("Die taal bestaat al.");
            return;
        }

        extraTalen.push({
            slug: slug,
            naam: naam,
            spraak: spraak
        });

        localStorage.setItem(
            "vocabulaireExtraTalen",
            JSON.stringify(extraTalen)
        );

        document
            .getElementById("languageModal")
            .classList.add("hidden");

        toonTalen();
        openTaal(slug);

    });

function werkWoordLabelsBij() {

    const info = huidigeTaalInfo();

    const labels = {
        dutchWordLabel: info.veld1,
        translatedWordLabel: info.veld2,
        bulkDutchLabel: info.veld1,
        bulkTranslatedLabel: info.veld2
    };

    Object.entries(labels).forEach(([id, tekst]) => {

        const element = document.getElementById(id);

        if (element) {
            element.textContent = tekst;
        }

    });

}



async function huidigeGebruikerId() {

    const {
        data: { user },
        error
    } = await supabaseClient.auth.getUser();

    if (error || !user) {
        console.error(
            "Geen ingelogde gebruiker:",
            error
        );

        return null;
    }

    return user.id;
}

async function toonIngelogdeGebruiker() {

    const {
        data: { user },
        error
    } = await supabaseClient.auth.getUser();

    const element =
        document.getElementById("loggedInUser");

    if (!element) {
        return;
    }

    if (error || !user) {
        element.textContent = "";
        return;
    }

    element.textContent =
        `👤 ${user.email}`;
}

/* =========================
   ELEMENTEN
   ========================= */

const loginScreen = document.getElementById("loginScreen");
const homeScreen = document.getElementById("homeScreen");
const languageScreen = document.getElementById("languageScreen");
const chapterScreen = document.getElementById("chapterScreen");

const loginError = document.getElementById("loginError");

const logoutButton =
    document.getElementById("logoutButton");

const languageTitle =
    document.getElementById("languageTitle");

const languageSubtitle =
    document.getElementById("languageSubtitle");

const chaptersList =
    document.getElementById("chaptersList");

const chapterTitle =
    document.getElementById("chapterTitle");

const chapterSubtitle =
    document.getElementById("chapterSubtitle");

const wordsList =
    document.getElementById("wordsList");


/* =========================
   SCHERMEN
   ========================= */

function toonScherm(screen) {

    [
        loginScreen,
        homeScreen,
        languageScreen,
        chapterScreen
    ].forEach(element => {

        element.classList.add("hidden");

    });

    screen.classList.remove("hidden");
}


/* =========================
   UITLOGGEN
   ========================= */

logoutButton.addEventListener("click", async function () {

    const { error } =
        await supabaseClient.auth.signOut();

    if (error) {

        console.error(
            "Fout bij uitloggen:",
            error
        );

        alert(
            "Uitloggen is mislukt."
        );

        return;
    }

    await toonTalen();

controleerSessie();

});

document
    .getElementById("loginButton")
    .addEventListener("click", async function () {

        const email =
            document
                .getElementById("loginEmail")
                .value
                .trim();

        const password =
            document
                .getElementById("loginPassword")
                .value;

        const errorElement =
            document.getElementById("loginError");

        errorElement.textContent = "";

        if (!email || !password) {

            errorElement.textContent =
                "Vul e-mail en wachtwoord in.";

            return;
        }

        const {
            error
        } =
            await supabaseClient.auth.signInWithPassword({
                email: email,
                password: password
            });

        if (error) {

            console.error(
                "Login fout:",
                error
            );

            errorElement.textContent =
                "E-mail of wachtwoord is niet correct.";

            return;
        }

// Sessie controleren en app laden
await controleerSessie();

    });

/* =========================
   ENTER = INLOGGEN
   ========================= */

document
    .getElementById("loginPassword")
    .addEventListener("keydown", function (event) {

        if (event.key === "Enter") {

            event.preventDefault();

            document
                .getElementById("loginButton")
                .click();

        }

    });

/* =========================
   SESSIE CONTROLEREN
   ========================= */

async function controleerSessie() {

    const {
        data: { session }
    } = await supabaseClient.auth.getSession();

    const mainTopbar =
        document.getElementById("mainTopbar");

    if (session) {

        // Header tonen
        if (mainTopbar) {
            mainTopbar.style.display = "flex";
        }

        // Ingelogde gebruiker tonen
        await toonIngelogdeGebruiker();

        // Hoofdscherm tonen
        toonScherm(homeScreen);

        await laadTalen();

    } else {

        // Header verbergen
        if (mainTopbar) {
            mainTopbar.style.display = "none";
        }

        // Mailadres verwijderen
        const loggedInUser =
            document.getElementById("loggedInUser");

        if (loggedInUser) {
            loggedInUser.textContent = "";
        }

        // Login-scherm tonen
        toonScherm(loginScreen);
    }
}

/* =========================
   TAAL KIEZEN
   ========================= */

/* =========================
   TERUG NAAR HOME
   ========================= */

document
    .getElementById("backHomeButton")
    .addEventListener("click", function () {

        toonScherm(homeScreen);
        laadTalen();

    });


/* =========================
   HOOFDSTUKKEN LADEN
   ========================= */

async function laadHoofdstukken() {

    chaptersList.innerHTML =
        "<p>Laden...</p>";

    const {
        data,
        error
    } = await supabaseClient
        .from("hoofdstukken")
        .select("*")
        .eq("taal", huidigeTaal)
        .order("volgorde", {
            ascending: true
        });

    if (error) {

        chaptersList.innerHTML =
            "<p>Er ging iets mis bij het laden.</p>";

        console.error(
            "Fout bij laden hoofdstukken:",
            error
        );

        return;
    }

    chaptersList.innerHTML = "";

    if (!data || data.length === 0) {

        chaptersList.innerHTML =
            "<p>Nog geen hoofdstukken.</p>";

        return;
    }

    data.forEach(hoofdstuk => {

        const item =
            document.createElement("div");

        item.className =
            "chapter-item";

        item.innerHTML = `
            <span class="chapter-name">
                ${escapeHtml(hoofdstuk.naam)}
            </span>

            <span class="chapter-actions">

                <button
                    class="edit-chapter-button"
                    type="button">
                    ✏️
                </button>

                <button
                    class="delete-chapter-button"
                    type="button">
                    🗑️
                </button>

                <span class="chapter-arrow">
                    →
                </span>

            </span>
        `;

        // Hoofdstuk openen
        item.addEventListener("click", function () {

            openHoofdstuk(hoofdstuk);

        });

        chaptersList.appendChild(item);

    });
}

async function bewerkHoofdstuk(hoofdstuk) {

    const nieuweNaam =
        prompt(
            "Nieuwe naam voor het hoofdstuk:",
            hoofdstuk.naam
        );

    if (nieuweNaam === null) {
        return;
    }

    const naam =
        nieuweNaam.trim();

    if (!naam) {
        alert("De naam mag niet leeg zijn.");
        return;
    }

    const {
        error
    } = await supabaseClient
        .from("hoofdstukken")
        .update({
            naam: naam
        })
        .eq("id", hoofdstuk.id);

    if (error) {

        console.error(
            "Fout bij wijzigen hoofdstuk:",
            error
        );

        alert(
            "Fout bij wijzigen:\n\n" +
            error.message
        );

        return;
    }

    await laadHoofdstukken();
}


async function verwijderHoofdstuk(hoofdstuk) {

    const bevestiging =
        confirm(
            'Ben je zeker dat je hoofdstuk "' +
            hoofdstuk.naam +
            '" wilt verwijderen?'
        );

    if (!bevestiging) {
        return;
    }

    const {
        error
    } = await supabaseClient
        .from("hoofdstukken")
        .delete()
        .eq("id", hoofdstuk.id);

    if (error) {

        console.error(
            "Fout bij verwijderen hoofdstuk:",
            error
        );

        alert(
            "Fout bij verwijderen:\n\n" +
            error.message
        );

        return;
    }

    await laadHoofdstukken();
}

/* =========================
   HOOFDSTUK OPENEN
   ========================= */

function openHoofdstuk(hoofdstuk) {

    huidigHoofdstuk =
        hoofdstuk;

    chapterTitle.textContent =
        hoofdstuk.naam;

    chapterSubtitle.textContent =
        huidigeTaalInfo().omschrijving;

    toonScherm(chapterScreen);

    laadWoorden();
}


/* =========================
   TERUG NAAR TAAL
   ========================= */

document
    .getElementById("backLanguageButton")
    .addEventListener("click", function () {

        toonScherm(languageScreen);

    });


/* =========================
   HOOFDSTUK TOEVOEGEN
   ========================= */

const chapterModal =
    document.getElementById("chapterModal");

document
    .getElementById("addChapterButton")
    .addEventListener("click", function () {

        document
            .getElementById("chapterName")
            .value = "";

        chapterModal.classList.remove("hidden");

    });


document
    .getElementById("cancelChapterButton")
    .addEventListener("click", function () {

        chapterModal.classList.add("hidden");

    });


document
    .getElementById("saveChapterButton")
    .addEventListener("click", async function () {

        const naam =
            document
                .getElementById("chapterName")
                .value
                .trim();

        if (!naam) {
            return;
        }

        // Ingelogde gebruiker ophalen
        const gebruikerId =
            await huidigeGebruikerId();

        if (!gebruikerId) {

            alert(
                "Je bent niet ingelogd."
            );

            return;
        }

        const {
            data: bestaandeHoofdstukken,
            error: laadFout
        } = await supabaseClient
            .from("hoofdstukken")
            .select("volgorde")
            .eq("taal", huidigeTaal)
            .order("volgorde", {
                ascending: false
            })
            .limit(1);

        if (laadFout) {

            console.error(
                "Fout bij laden hoofdstukken:",
                laadFout
            );

            alert(
                "Fout bij bepalen van de volgorde."
            );

            return;
        }

        let volgorde = 1;

        if (
            bestaandeHoofdstukken &&
            bestaandeHoofdstukken.length > 0
        ) {

            volgorde =
                bestaandeHoofdstukken[0].volgorde + 1;

        }

        const {
            error
        } = await supabaseClient
            .from("hoofdstukken")
            .insert({
                gebruiker_id: gebruikerId,
                taal: huidigeTaal,
                naam: naam,
                volgorde: volgorde
            });

        if (error) {

            console.error(
                "Fout bij opslaan hoofdstuk:",
                error
            );

            alert(
                "Fout bij opslaan:\n\n" +
                error.message
            );

            return;
        }

        chapterModal.classList.add("hidden");

        await laadHoofdstukken();

    });


 /* =========================
    WOORDEN LADEN
    ========================= */

async function laadWoorden() {

    wordsList.innerHTML =
        "<p>Laden...</p>";

    const {
        data,
        error
    } = await supabaseClient
        .from("woorden")
        .select("*")
        .eq(
            "hoofdstuk_id",
            huidigHoofdstuk.id
        )
        .order("created_at", {
            ascending: true
        });

    if (error) {

        wordsList.innerHTML =
            "<p>Er ging iets mis bij het laden.</p>";

        console.error(
            "Fout bij laden woorden:",
            error
        );

        return;
    }

    wordsList.innerHTML = "";

    if (!data || data.length === 0) {

        wordsList.innerHTML =
            "<p>Nog geen woorden.</p>";

        return;
    }

    data.forEach(woord => {

        const item =
            document.createElement("div");

        item.className =
            "word-item";

        item.innerHTML = `
            <span class="word-dutch">
                ${escapeHtml(woord.nederlands)}
            </span>

            <span class="word-translation">
                ${escapeHtml(woord.vertaling)}
            </span>

            <span class="word-actions">

                <button
                    class="edit-word-button"
                    type="button">
                    ✏️
                </button>

                <button
                    class="delete-word-button"
                    type="button">
                    🗑️
                </button>

            </span>
        `;

        // Bewerken
        item
            .querySelector(".edit-word-button")
            .addEventListener("click", function () {

                bewerkWoord(woord);

            });

        // Verwijderen
        item
            .querySelector(".delete-word-button")
            .addEventListener("click", function () {

                verwijderWoord(woord);

            });

        wordsList.appendChild(item);

    });
}

async function bewerkWoord(woord) {

    const nieuwNederlands =
        prompt(
            huidigeTaalInfo().veld1 + ":",
            woord.nederlands
        );

    if (nieuwNederlands === null) {
        return;
    }

    const nieuwVertaling =
        prompt(
            huidigeTaalInfo().veld2 + ":",
            woord.vertaling
        );

    if (nieuwVertaling === null) {
        return;
    }

    const nederlands =
        nieuwNederlands.trim();

    const vertaling =
        nieuwVertaling.trim();

    if (!nederlands || !vertaling) {

        alert(
            "Beide velden moeten ingevuld zijn."
        );

        return;
    }

    const {
        error
    } = await supabaseClient
        .from("woorden")
        .update({
            nederlands: nederlands,
            vertaling: vertaling
        })
        .eq("id", woord.id);

    if (error) {

        console.error(
            "Fout bij wijzigen woord:",
            error
        );

        alert(
            "Fout bij wijzigen:\n\n" +
            error.message
        );

        return;
    }

    await laadWoorden();
}


async function verwijderWoord(woord) {

    const bevestiging =
        confirm(
            'Ben je zeker dat je "' +
            woord.nederlands +
            '" wilt verwijderen?'
        );

    if (!bevestiging) {
        return;
    }

    const {
        error
    } = await supabaseClient
        .from("woorden")
        .delete()
        .eq("id", woord.id);

    if (error) {

        console.error(
            "Fout bij verwijderen woord:",
            error
        );

        alert(
            "Fout bij verwijderen:\n\n" +
            error.message
        );

        return;
    }

    await laadWoorden();
}

/* =========================
   WOORD TOEVOEGEN
   ========================= */

const wordModal =
    document.getElementById("wordModal");

const bulkWordModal =
    document.getElementById("bulkWordModal");


/* =========================
   ENKEL WOORD
   ========================= */

document
    .getElementById("addWordButton")
    .addEventListener("click", function () {

        document
            .getElementById("dutchWord")
            .value = "";

        document
            .getElementById("translatedWord")
            .value = "";

        werkWoordLabelsBij();

        wordModal.classList.remove("hidden");

    });


document
    .getElementById("cancelWordButton")
    .addEventListener("click", function () {

        wordModal.classList.add("hidden");

    });


document
    .getElementById("saveWordButton")
    .addEventListener("click", async function () {

        const nederlands =
            document
                .getElementById("dutchWord")
                .value
                .trim();

        const vertaling =
            document
                .getElementById("translatedWord")
                .value
                .trim();

        if (!nederlands || !vertaling) {
            return;
        }

        const gebruikerId =
            await huidigeGebruikerId();

        if (!gebruikerId) {

            alert(
                "Je bent niet ingelogd."
            );

            return;
        }

        const {
            error
        } = await supabaseClient
            .from("woorden")
            .insert({

                gebruiker_id:
                    gebruikerId,

                hoofdstuk_id:
                    huidigHoofdstuk.id,

                nederlands:
                    nederlands,

                vertaling:
                    vertaling

            });

        if (error) {

            console.error(
                "Fout bij opslaan woord:",
                error
            );

            alert(
                "Het woord kon niet worden opgeslagen."
            );

            return;
        }

        wordModal.classList.add("hidden");

        await laadWoorden();

    });


/* =========================
   MEERDERE WOORDEN
   ========================= */

const bulkWordsList =
    document.getElementById("bulkWordsList");


function voegBulkWoordRegelToe() {

    const row =
        document.createElement("div");

    row.className =
        "bulk-word-row";

    row.innerHTML = `

        <input
            type="text"
            class="bulk-dutch-word"
            placeholder="${huidigeTaalInfo().veld1}"
            autocomplete="off">

        <input
            type="text"
            class="bulk-translated-word"
            placeholder="${huidigeTaalInfo().veld2}"
            autocomplete="off">

        <button
            type="button"
            class="bulk-remove-row"
            title="Regel verwijderen">

            ×

        </button>

    `;

    row
        .querySelector(".bulk-remove-row")
        .addEventListener("click", function () {

            row.remove();

        });

    bulkWordsList.appendChild(row);
}


function maakBulkWoordenLeeg() {

    bulkWordsList.innerHTML = "";

    // Start met 5 regels
    for (let i = 0; i < 5; i++) {

        voegBulkWoordRegelToe();

    }
}


/* =========================
   BULK MODAL OPENEN
   ========================= */

document
    .getElementById("bulkWordButton")
    .addEventListener("click", function () {

        // Gewone woord-modal sluiten
        wordModal.classList.add("hidden");

        werkWoordLabelsBij();

        // Bulkformulier opnieuw opbouwen
        maakBulkWoordenLeeg();

        // Bulk-modal openen
        bulkWordModal.classList.remove("hidden");

        // Cursor meteen in eerste veld
        const eersteVeld =
            bulkWordsList.querySelector(
                ".bulk-dutch-word"
            );

        if (eersteVeld) {
            eersteVeld.focus();
        }

    });


/* =========================
   EXTRA REGEL
   ========================= */

document
    .getElementById("addBulkWordRowButton")
    .addEventListener("click", function () {

        voegBulkWoordRegelToe();

        const rijen =
            bulkWordsList.querySelectorAll(
                ".bulk-word-row"
            );

        const laatsteRij =
            rijen[rijen.length - 1];

        laatsteRij
            .querySelector(".bulk-dutch-word")
            .focus();

    });


/* =========================
   BULK ANNULEREN
   ========================= */

document
    .getElementById("cancelBulkWordButton")
    .addEventListener("click", function () {

        bulkWordModal.classList.add("hidden");

    });


/* =========================
   ALLE WOORDEN OPSLAAN
   ========================= */

document
    .getElementById("saveBulkWordsButton")
    .addEventListener("click", async function () {

        const rijen =
            bulkWordsList.querySelectorAll(
                ".bulk-word-row"
            );

        const woorden =
            [];

        rijen.forEach(row => {

            const nederlands =
                row
                    .querySelector(".bulk-dutch-word")
                    .value
                    .trim();

            const vertaling =
                row
                    .querySelector(".bulk-translated-word")
                    .value
                    .trim();

            // Volledig lege regel overslaan
            if (!nederlands && !vertaling) {
                return;
            }

            // Half ingevulde regel
            if (!nederlands || !vertaling) {

                return;

            }

            woorden.push({

                nederlands:
                    nederlands,

                vertaling:
                    vertaling

            });

        });


        if (woorden.length === 0) {

            alert(
                "Vul minstens één woord in."
            );

            return;

        }


        // Controleer of er half ingevulde regels zijn
        let onvolledigeRegel = false;

        rijen.forEach(row => {

            const nederlands =
                row
                    .querySelector(".bulk-dutch-word")
                    .value
                    .trim();

            const vertaling =
                row
                    .querySelector(".bulk-translated-word")
                    .value
                    .trim();

            if (
                (nederlands && !vertaling) ||
                (!nederlands && vertaling)
            ) {

                onvolledigeRegel = true;

            }

        });


        if (onvolledigeRegel) {

            alert(
                "Vul bij elk gebruikt woord zowel Nederlands als de vertaling in."
            );

            return;

        }


        const gebruikerId =
            await huidigeGebruikerId();

        if (!gebruikerId) {

            alert(
                "Je bent niet ingelogd."
            );

            return;

        }


        // Gegevens klaarzetten voor Supabase
        const records =
            woorden.map(woord => ({

                gebruiker_id:
                    gebruikerId,

                hoofdstuk_id:
                    huidigHoofdstuk.id,

                nederlands:
                    woord.nederlands,

                vertaling:
                    woord.vertaling

            }));


        const {
            error
        } = await supabaseClient
            .from("woorden")
            .insert(records);


        if (error) {

            console.error(
                "Fout bij bulk toevoegen:",
                error
            );

            alert(
                "De woorden konden niet worden opgeslagen.\n\n" +
                error.message
            );

            return;

        }


        bulkWordModal.classList.add("hidden");

        await laadWoorden();

    });

/* =========================
   HTML VEILIG MAKEN
   ========================= */

function escapeHtml(value) {

    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");

}


/* =========================
   START
   ========================= */

controleerSessie();

document
    .getElementById("practiceButton")
    .addEventListener("click", async function () {

        document
            .getElementById("languageScreen")
            .classList.add("hidden");

        document
            .getElementById("practiceSetupScreen")
            .classList.remove("hidden");

        document
            .getElementById("practiceLanguageLabel")
            .textContent =
                huidigeTaalInfo().naam;

        werkRichtingLabelsBij();

        await laadOefenHoofdstukken();

    });

async function laadOefenHoofdstukken() {

    const select =
        document.getElementById(
            "practiceChapter"
        );

    select.innerHTML = "";

    const {
        data,
        error
    } = await supabaseClient
        .from("hoofdstukken")
        .select("*")
        .eq("taal", huidigeTaal)
        .order("volgorde", {
            ascending: true
        });

    if (error) {

        console.error(
            "Fout bij laden oefenhoofdstukken:",
            error
        );

        return;
    }

    data.forEach(hoofdstuk => {

        const option =
            document.createElement("option");

        option.value =
            hoofdstuk.id;

        option.textContent =
            hoofdstuk.naam;

        select.appendChild(option);

    });
}

let gekozenPercentage = 75;

document
    .querySelectorAll(".percentage-button")
    .forEach(button => {

        button.addEventListener("click", function () {

            document
                .querySelectorAll(".percentage-button")
                .forEach(b => {
                    b.classList.remove("selected");
                });

            this.classList.add("selected");

            gekozenPercentage =
                Number(
                    this.dataset.percentage
                );


        });

    });

async function selecteerOefenWoorden() {

    const select =
        document.getElementById(
            "practiceChapter"
        );

    const geselecteerdeIds =
        Array.from(
            select.selectedOptions
        ).map(option => option.value);


    // Geen selectie = alle hoofdstukken
    let hoofdstukIds =
        geselecteerdeIds;

    if (hoofdstukIds.length === 0) {

        const {
            data: hoofdstukken,
            error
        } = await supabaseClient
            .from("hoofdstukken")
            .select("id")
            .eq("taal", huidigeTaal)
            .order("volgorde", {
                ascending: true
            });

        if (error) {
            console.error(error);
            return [];
        }

        hoofdstukIds =
            hoofdstukken.map(
                hoofdstuk => hoofdstuk.id
            );
    }


    // Alle woorden ophalen
    const {
        data: woorden,
        error: woordenError
    } = await supabaseClient
        .from("woorden")
        .select("*")
        .in(
            "hoofdstuk_id",
            hoofdstukIds
        );

    if (woordenError) {

        console.error(
            "Fout bij ophalen woorden:",
            woordenError
        );

        return [];
    }


    if (!woorden || woorden.length === 0) {
        return [];
    }


    // Statistieken ophalen
    const woordIds =
        woorden.map(
            woord => woord.id
        );

    const {
        data: statistieken,
        error: statistiekenError
    } = await supabaseClient
        .from("woord_statistieken")
        .select("*")
        .in(
            "woord_id",
            woordIds
        );

    if (statistiekenError) {

        console.error(
            "Fout bij ophalen statistieken:",
            statistiekenError
        );

        return [];
    }


    // Statistieken makkelijk terugvindbaar maken
    const statistiekMap = {};

    (statistieken || []).forEach(stat => {

        statistiekMap[stat.woord_id] =
            stat;

    });


    const geselecteerdeWoorden = [];


    // Per hoofdstuk selecteren
    for (
        const hoofdstukId
        of hoofdstukIds
    ) {

        const woordenHoofdstuk =
            woorden.filter(
                woord =>
                    woord.hoofdstuk_id ===
                    hoofdstukId
            );


        if (
            woordenHoofdstuk.length === 0
        ) {
            continue;
        }


        const aantalTeOefenen =
            Math.max(
                1,
                Math.ceil(
                    woordenHoofdstuk.length *
                    gekozenPercentage /
                    100
                )
            );


// Gewicht berekenen
const gewogenWoorden =
    woordenHoofdstuk.map(woord => {

        const stat =
            statistiekMap[woord.id];

        // Nieuw woord
        if (!stat) {
            return {
                woord: woord,
                gewicht: 5
            };
        }

        const juist =
            stat.juiste_antwoorden || 0;

        const fout =
            stat.foute_antwoorden || 0;

        const totaal =
            juist + fout;

        // Nog nooit geoefend
        if (totaal === 0) {
            return {
                woord: woord,
                gewicht: 5
            };
        }

        // Foutpercentage
        const foutPercentage =
            fout / totaal;

        // Moeilijkheid:
        // 1 = gemakkelijk
        // 10 = zeer moeilijk
        const moeilijkheidsGewicht =
            1 +
            (foutPercentage * 9);

        // Hoe lang geleden geoefend?
        let dagenSindsOefening = 0;

        if (stat.laatste_oefening) {

            const laatsteOefening =
                new Date(
                    stat.laatste_oefening
                );

            const nu =
                new Date();

            const verschil =
                nu.getTime() -
                laatsteOefening.getTime();

            dagenSindsOefening =
                verschil /
                (1000 * 60 * 60 * 24);
        }

        // Na 14 dagen maximaal 2x zoveel gewicht
        const recencyGewicht =
            1 +
            Math.min(
                Math.max(
                    dagenSindsOefening,
                    0
                ) / 14,
                1
            );

        // Moeilijkheid × ouderdom
        const gewicht =
            moeilijkheidsGewicht *
            recencyGewicht;

        return {
            woord: woord,
            gewicht: gewicht
        };

    });
        // Gewogen willekeurige selectie
        const gekozen =
            gewogenSelectie(
                gewogenWoorden,
                aantalTeOefenen
            );


        geselecteerdeWoorden.push(
            ...gekozen
        );

    }


    return geselecteerdeWoorden;
}

function gewogenSelectie(
    items,
    aantal
) {

    const resultaat = [];
    const over =
        [...items];


    while (
        resultaat.length < aantal &&
        over.length > 0
    ) {

        const totaalGewicht =
            over.reduce(
                (som, item) =>
                    som + item.gewicht,
                0
            );


        let willekeurig =
            Math.random() *
            totaalGewicht;


        let gekozenIndex = 0;


        for (
            let i = 0;
            i < over.length;
            i++
        ) {

            willekeurig -=
                over[i].gewicht;


            if (
                willekeurig <= 0
            ) {

                gekozenIndex = i;
                break;

            }

        }


        const gekozen =
            over.splice(
                gekozenIndex,
                1
            )[0];


        resultaat.push(
            gekozen.woord
        );

    }


    return resultaat;
}


/* =========================
   OEFENMODUS EN RICHTING
   ========================= */

let gekozenModus = "schrijven";
let gekozenRichting = "nl-vreemd";
let oefenRichtingen = [];
let mondelingIndex = 0;
let mondelingStatistieken = [];
let mondelingBezig = false;

function vreemdeTaalNaam() {
    return huidigeTaalInfo().naam;
}

function werkRichtingLabelsBij() {

    const nlVreemd =
        document.getElementById("directionNlForeignLabel");

    const vreemdNl =
        document.getElementById("directionForeignNlLabel");

    if (nlVreemd) {
        nlVreemd.textContent =
            huidigeTaalInfo().richting1;
    }

    if (vreemdNl) {
        vreemdNl.textContent =
            huidigeTaalInfo().richting2;
    }
}

document
    .querySelectorAll(".mode-button")
    .forEach(button => {

        button.addEventListener("click", function () {

            document
                .querySelectorAll(".mode-button")
                .forEach(b => b.classList.remove("selected"));

            this.classList.add("selected");
            gekozenModus = this.dataset.mode;

        });

    });

document
    .querySelectorAll(".direction-button")
    .forEach(button => {

        button.addEventListener("click", function () {

            document
                .querySelectorAll(".direction-button")
                .forEach(b => b.classList.remove("selected"));

            this.classList.add("selected");
            gekozenRichting = this.dataset.direction;

        });

    });

function bepaalOefenRichtingen() {

    oefenRichtingen = oefenWoorden.map(() => {

        if (gekozenRichting === "gemengd") {
            return Math.random() < 0.5
                ? "nl-vreemd"
                : "vreemd-nl";
        }

        return gekozenRichting;

    });

}

function vraagEnAntwoord(woord, index) {

    const richting =
        oefenRichtingen[index] || "nl-vreemd";

    const info = huidigeTaalInfo();

    if (richting === "vreemd-nl") {

        return {
            vraag: woord.vertaling,
            antwoord: woord.nederlands,
            antwoordTaalCode: info.spraak2,
            antwoordTaalNaam: info.antwoord2,
            instructie: info.instructie2
        };

    }

    return {
        vraag: woord.nederlands,
        antwoord: woord.vertaling,
        antwoordTaalCode: info.spraak1,
        antwoordTaalNaam: info.antwoord1,
        instructie: info.instructie1
    };

}

function startOefening() {

    bepaalOefenRichtingen();

    document
        .getElementById("practiceSetupScreen")
        .classList.add("hidden");

    document
        .getElementById("practiceResultScreen")
        .classList.add("hidden");

    document
        .getElementById("practiceScreen")
        .classList.remove("hidden");

    const mondeling = gekozenModus === "mondeling";

    document
        .getElementById("oralPractice")
        .classList.toggle("hidden", !mondeling);

    document
        .getElementById("practiceWordsList")
        .classList.toggle("hidden", mondeling);

    document
        .getElementById("checkAllAnswersButton")
        .classList.toggle("hidden", mondeling);

    if (mondeling) {

        mondelingIndex = 0;
        mondelingStatistieken = [];
        toonMondelingWoord();

    } else {

        toonOefenWoorden();

    }

}

/* =========================
   MONDELING OEFENEN
   ========================= */

function stopSpraak() {

    if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
    }

}

function spreekUit(tekst, taalCode) {

    const foutElement =
        document.getElementById("oralSpeechError");

    if (!("speechSynthesis" in window)) {

        foutElement.textContent =
            "Uitspreken lukt niet op dit toestel, maar je ziet het juiste antwoord hierboven.";

        return;

    }

    foutElement.textContent = "";

    // Spreek alleen het eerste alternatief uit en laat
    // toevoegingen tussen haakjes weg.
    const uitTeSpreken = String(tekst)
        .split("/")[0]
        .replace(/\([^)]*\)/g, "")
        .trim();

    stopSpraak();

    const uitspraak =
        new SpeechSynthesisUtterance(uitTeSpreken);

    uitspraak.lang = taalCode;
    uitspraak.rate = 0.85;

    const stem = window.speechSynthesis
        .getVoices()
        .find(v =>
            v.lang &&
            v.lang.toLowerCase().startsWith(
                taalCode.slice(0, 2).toLowerCase()
            )
        );

    if (stem) {
        uitspraak.voice = stem;
    }

    uitspraak.onerror = function (event) {

        if (
            event.error !== "canceled" &&
            event.error !== "interrupted"
        ) {

            foutElement.textContent =
                "Uitspreken lukte niet. Tik nog eens op ‘Opnieuw horen’.";

        }

    };

    window.speechSynthesis.speak(uitspraak);

}

function toonMondelingWoord() {

    const woord = oefenWoorden[mondelingIndex];

    if (!woord) {
        return;
    }

    const {
        vraag,
        instructie
    } = vraagEnAntwoord(woord, mondelingIndex);

    document
        .getElementById("practiceProgress")
        .textContent =
            `Woord ${mondelingIndex + 1} van ${oefenWoorden.length} · mondeling`;

    document
        .getElementById("oralInstruction")
        .textContent =
            instructie;

    document
        .getElementById("oralPrompt")
        .textContent = vraag;

    document
        .getElementById("oralAnswerBox")
        .classList.add("hidden");

    document
        .getElementById("oralRevealButton")
        .classList.remove("hidden");

    document
        .getElementById("oralSpeechError")
        .textContent = "";

    document
        .getElementById("oralCorrectButton")
        .disabled = false;

    document
        .getElementById("oralWrongButton")
        .disabled = false;

    mondelingBezig = false;

}

document
    .getElementById("oralRevealButton")
    .addEventListener("click", function () {

        const woord = oefenWoorden[mondelingIndex];

        if (!woord) {
            return;
        }

        const {
            antwoord,
            antwoordTaalCode
        } = vraagEnAntwoord(woord, mondelingIndex);

        document
            .getElementById("oralAnswer")
            .textContent = antwoord;

        document
            .getElementById("oralAnswerBox")
            .classList.remove("hidden");

        this.classList.add("hidden");

        spreekUit(antwoord, antwoordTaalCode);

    });

document
    .getElementById("oralReplayButton")
    .addEventListener("click", function () {

        const woord = oefenWoorden[mondelingIndex];

        if (!woord) {
            return;
        }

        const {
            antwoord,
            antwoordTaalCode
        } = vraagEnAntwoord(woord, mondelingIndex);

        spreekUit(antwoord, antwoordTaalCode);

    });

async function beoordeelMondeling(juist) {

    if (mondelingBezig) {
        return;
    }

    mondelingBezig = true;
    stopSpraak();

    document
        .getElementById("oralCorrectButton")
        .disabled = true;

    document
        .getElementById("oralWrongButton")
        .disabled = true;

    const woord = oefenWoorden[mondelingIndex];

    mondelingStatistieken.push({
        woordId: woord.id,
        juist: juist,
        index: mondelingIndex
    });

    mondelingIndex++;

    if (mondelingIndex >= oefenWoorden.length) {

        await slaAlleWoordStatistiekenOp(
            mondelingStatistieken
        );

        const aantalJuist =
            mondelingStatistieken.filter(
                stat => stat.juist
            ).length;

        toonResultaat(
            aantalJuist,
            oefenWoorden.length,
            mondelingStatistieken
        );

        return;

    }

    toonMondelingWoord();

}

document
    .getElementById("oralCorrectButton")
    .addEventListener("click", function () {
        beoordeelMondeling(true);
    });

document
    .getElementById("oralWrongButton")
    .addEventListener("click", function () {
        beoordeelMondeling(false);
    });

if ("speechSynthesis" in window) {
    // Stemmen alvast laden, zodat de eerste uitspraak
    // meteen de juiste taal gebruikt.
    window.speechSynthesis.getVoices();
}

/* =========================
   OEFENING STARTEN
   ========================= */

let oefenWoorden = [];


document
    .getElementById("startPracticeButton")
    .addEventListener("click", async function () {

        // Controleer-knop opnieuw activeren
        document
            .getElementById("checkAllAnswersButton")
            .disabled = false;

        oefenWoorden =
            await selecteerOefenWoorden();

        if (
            !oefenWoorden ||
            oefenWoorden.length === 0
        ) {

            alert(
                "Er zijn geen woorden om te oefenen."
            );

            return;
        }

        startOefening();

    });


function toonOefenWoorden() {

    const lijst =
        document.getElementById(
            "practiceWordsList"
        );

    lijst.innerHTML = "";

    document
        .getElementById("practiceProgress")
        .textContent =
            `${oefenWoorden.length} woorden`;

    oefenWoorden.forEach(
        (woord, index) => {

            const {
                vraag,
                antwoordTaalNaam
            } = vraagEnAntwoord(woord, index);

            const item =
                document.createElement("div");

            item.className =
                "practice-word-item";

            item.innerHTML = `

                <div class="practice-word-number">
                    ${index + 1}.
                </div>

                <div class="practice-word-dutch">
                    ${escapeHtml(
                        vraag
                    )}
                </div>

                <input
                    type="text"
                    class="practice-word-answer"
                    data-word-id="${woord.id}"
                    autocomplete="off"
                    placeholder="${antwoordTaalNaam}">

                <div
                    class="practice-word-feedback">
                </div>

            `;

            lijst.appendChild(item);

        }
    );

}

/* =========================
   ANTWOORDEN CONTROLEREN
   ========================= */

document
    .getElementById("checkAllAnswersButton")
    .addEventListener("click", async function () {

        const items =
            document.querySelectorAll(
                ".practice-word-item"
            );

        let aantalJuist = 0;

        const statistieken = [];

        let itemIndex = -1;

        for (const item of items) {

            itemIndex++;

            const input =
                item.querySelector(
                    ".practice-word-answer"
                );

            const feedback =
                item.querySelector(
                    ".practice-word-feedback"
                );

            const woordId =
                input.dataset.wordId;

            const woord =
                oefenWoorden.find(
                    w => w.id === woordId
                );

            if (!woord) {
                continue;
            }

            const gegevenAntwoord =
                input.value.trim();

            const juistAntwoord =
                vraagEnAntwoord(
                    woord,
                    itemIndex
                ).antwoord.trim();

            const isJuist =
                gegevenAntwoord.toLowerCase() ===
                juistAntwoord.toLowerCase();


            if (isJuist) {

                aantalJuist++;

                feedback.textContent = "✓";

            } else {

                feedback.textContent =
                    `✗ ${juistAntwoord}`;

            }


            input.disabled = true;


            statistieken.push({
                woordId: woord.id,
                juist: isJuist,
                index: itemIndex
            });

        }


        // Alles in één keer verwerken
        await slaAlleWoordStatistiekenOp(
            statistieken
        );


        // Knop uitschakelen
        this.disabled = true;


// Resultatenscherm tonen
toonResultaat(
    aantalJuist,
    items.length,
    statistieken
);


    });
    function toonResultaat(
aantalJuist,
totaal,
statistieken
) {

const percentage =
    Math.round(
        (aantalJuist / totaal) * 100
    );

document
    .getElementById("practiceScreen")
    .classList.add("hidden");

document
    .getElementById("practiceResultScreen")
    .classList.remove("hidden");


document
    .getElementById("resultLanguageLabel")
    .textContent =
        huidigeTaalInfo().naam;


document
    .getElementById("resultScore")
    .textContent =
        `${aantalJuist} van ${totaal} juist`;


document
    .getElementById("resultPercentage")
    .textContent =
        `${percentage}%`;


let boodschap;

if (percentage === 100) {

    boodschap =
        "Perfect! 🎉";

} else if (percentage >= 80) {

    boodschap =
        "Heel goed! 👍";

} else if (percentage >= 60) {

    boodschap =
        "Goed bezig!";

} else {

    boodschap =
        "Nog even oefenen. 💪";

}


document
    .getElementById("resultMessage")
    .textContent =
        boodschap;


const foutenContainer =
    document.getElementById(
        "resultMistakes"
    );

foutenContainer.innerHTML = "";


// Alleen foute woorden tonen
const fouten =
    statistieken.filter(
        stat => !stat.juist
    );


if (fouten.length === 0) {

    return;

}


const titel =
    document.createElement("h3");

titel.textContent =
    "Deze woorden waren fout:";

foutenContainer.appendChild(
    titel
);


fouten.forEach(stat => {

    const woord =
        oefenWoorden.find(
            w => w.id === stat.woordId
        );

    if (!woord) {
        return;
    }


    const item =
        document.createElement("div");

    item.className =
        "result-mistake";

    item.innerHTML = `

        <div class="result-mistake-word">
            ${escapeHtml(
                woord.nederlands
            )}
        </div>

        <div class="result-mistake-answer">
            Juiste antwoord:
            ${escapeHtml(
                woord.vertaling
            )}
        </div>

    `;

    foutenContainer.appendChild(
        item
    );

});

}


document
    .getElementById("retryPracticeButton")
    .addEventListener("click", async function () {

        oefenWoorden =
            await selecteerOefenWoorden();

        if (
            !oefenWoorden ||
            oefenWoorden.length === 0
        ) {

            alert(
                "Er zijn geen woorden om te oefenen."
            );

            return;
        }

        document
            .getElementById("checkAllAnswersButton")
            .disabled = false;

        document
            .getElementById("practiceResult")
            .textContent = "";

        startOefening();

    });

document
    .getElementById("resultBackButton")
    .addEventListener("click", function () {

        document
            .getElementById("practiceResultScreen")
            .classList.add("hidden");

        document
            .getElementById("practiceSetupScreen")
            .classList.remove("hidden");

    });

/* =========================
   STATISTIEK OPSLAAN
   ========================= */

async function slaAlleWoordStatistiekenOp(
    statistieken
) {

    if (
        !statistieken ||
        statistieken.length === 0
    ) {
        return;
    }

    const gebruikerId =
        await huidigeGebruikerId();

    if (!gebruikerId) {

        console.error(
            "Geen ingelogde gebruiker."
        );

        return;
    }

    const woordIds =
        statistieken.map(
            stat => stat.woordId
        );

    // Alleen statistieken van deze gebruiker ophalen
    const {
        data: bestaandeStatistieken,
        error: selectError
    } = await supabaseClient
        .from("woord_statistieken")
        .select("*")
        .in(
            "woord_id",
            woordIds
        )
        .eq(
            "gebruiker_id",
            gebruikerId
        );

    if (selectError) {

        console.error(
            "Fout bij ophalen statistieken:",
            selectError
        );

        return;
    }

    const bestaandeMap = {};

    (bestaandeStatistieken || []).forEach(
        stat => {

            bestaandeMap[
                stat.woord_id
            ] = stat;

        }
    );

    const nieuweStatistieken = [];
    const updates = [];

    statistieken.forEach(stat => {

        const bestaande =
            bestaandeMap[
                stat.woordId
            ];

        if (!bestaande) {

            nieuweStatistieken.push({

                gebruiker_id:
                    gebruikerId,

                woord_id:
                    stat.woordId,

                juiste_antwoorden:
                    stat.juist ? 1 : 0,

                foute_antwoorden:
                    stat.juist ? 0 : 1,

                laatste_oefening:
                    new Date().toISOString()

            });

        } else {

            updates.push({

                woordId:
                    stat.woordId,

                juiste:
                    bestaande.juiste_antwoorden +
                    (stat.juist ? 1 : 0),

                foute:
                    bestaande.foute_antwoorden +
                    (stat.juist ? 0 : 1)

            });

        }

    });

    // Nieuwe statistieken toevoegen
    if (
        nieuweStatistieken.length > 0
    ) {

        const {
            error
        } = await supabaseClient
            .from("woord_statistieken")
            .insert(
                nieuweStatistieken
            );

        if (error) {

            console.error(
                "Fout bij toevoegen statistieken:",
                error
            );

        }

    }

    // Bestaande statistieken bijwerken
    for (const update of updates) {

        const {
            error
        } = await supabaseClient
            .from("woord_statistieken")
            .update({

                juiste_antwoorden:
                    update.juiste,

                foute_antwoorden:
                    update.foute,

                laatste_oefening:
                    new Date().toISOString()

            })
            .eq(
                "woord_id",
                update.woordId
            )
            .eq(
                "gebruiker_id",
                gebruikerId
            );

        if (error) {

            console.error(
                "Fout bij bijwerken statistiek:",
                error
            );

        }

    }

}

/* =========================
   OEFENING STOPPEN
   ========================= */

document
    .getElementById("stopPracticeButton")
    .addEventListener("click", function () {

        stopSpraak();

        document
            .getElementById("practiceScreen")
            .classList.add("hidden");

        document
            .getElementById("practiceSetupScreen")
            .classList.remove("hidden");

    });

document
    .getElementById("practiceBackButton")
    .addEventListener("click", function () {

        document
            .getElementById("practiceSetupScreen")
            .classList.add("hidden");

        document
            .getElementById("languageScreen")
            .classList.remove("hidden");

    });


document
    .getElementById("stopPracticeButton")
    .addEventListener("click", function () {

        stopSpraak();

        document
            .getElementById("practiceScreen")
            .classList.add("hidden");

        document
            .getElementById("practiceSetupScreen")
            .classList.remove("hidden");

    });


document
    .getElementById("resultBackButton")
    .addEventListener("click", function () {

        document
            .getElementById("practiceResultScreen")
            .classList.add("hidden");

        document
            .getElementById("practiceSetupScreen")
            .classList.remove("hidden");

    });
