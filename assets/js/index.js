
const NASA_API_KEY = "B88DRpknNJHF9pc8MfGHmTzr6Rb8mNQ6bFqcP7cN";
const NASA_APOD_URL = "https://api.nasa.gov/planetary/apod";
const LAUNCHES_URL = "https://lldev.thespacedevs.com/2.3.0/launches/upcoming/?limit=10";
const SOLAR_SYSTEM_URL = "https://solar-system-opendata-proxy.vercel.app/api/planets";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

function showMessage(container, message, isError = false) {
    if (!container) return;

    let messageBox = container.querySelector(".js-api-message");

    if (!messageBox) {
        messageBox = document.createElement("p");
        messageBox.className = "js-api-message text-sm p-4 rounded-xl border border-slate-700 bg-slate-800/50 text-slate-300";
        container.prepend(messageBox);
    }

    messageBox.textContent = message;
    messageBox.classList.toggle("text-red-400", isError);
}

function formatDate(dateString) {
    if (!dateString) return "Date not announced";

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) return "Date not announced";

    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        timeZone: "UTC"
    });
}

function formatNumber(value, maximumFractionDigits = 2) {
    if (value === null || value === undefined || value === "") return "N/A";

    const number = Number(value);

    if (!Number.isFinite(number)) return "N/A";

    return number.toLocaleString("en-US", {
        maximumFractionDigits
    });
}

function setText(selector, value) {
    const element = $(selector);

    if (element) element.textContent = value;
}

async function fetchJSON(url, options = {}) {
    const response = await fetch(url, options);

    if (!response.ok) {
        throw new Error(`Request failed: ${response.status} ${response.statusText}`);
    }

    return response.json();
}


// ===== Navigation =====

function setupNavigation() {
    const navLinks = $$(".nav-link[data-section]");
    const sections = $$(".app-section");
    const sidebar = $("#sidebar");

    navLinks.forEach((link) => {
        link.addEventListener("click", (event) => {
            event.preventDefault();

            const targetId = link.dataset.section;

            sections.forEach((section) => {
                section.classList.toggle("hidden", section.id !== targetId);
            });

            navLinks.forEach((navLink) => {
                navLink.classList.remove("bg-blue-500/10", "text-blue-400");
                navLink.classList.add("text-slate-300");
            });

            link.classList.add("bg-blue-500/10", "text-blue-400");
            link.classList.remove("text-slate-300");

            if (sidebar) sidebar.classList.remove("sidebar-open");

            const overlay = $(".sidebar-overlay");
            if (overlay) overlay.remove();

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });
        });
    });

    const menuButtons = $$("[data-sidebar-toggle], #menu-toggle, #mobile-menu-btn, #sidebar-toggle");

    menuButtons.forEach((button) => {
        button.addEventListener("click", () => {
            if (!sidebar) return;

            sidebar.classList.toggle("sidebar-open");

            let overlay = $(".sidebar-overlay");

            if (sidebar.classList.contains("sidebar-open")) {
                if (!overlay) {
                    overlay = document.createElement("div");
                    overlay.className = "sidebar-overlay";
                    document.body.appendChild(overlay);

                    overlay.addEventListener("click", () => {
                        sidebar.classList.remove("sidebar-open");
                        overlay.remove();
                    });
                }
            } else if (overlay) {
                overlay.remove();
            }
        });
    });

    const firstLink = $('.nav-link[data-section="today-in-space"]');

    if (firstLink) {
        firstLink.click();
    }
}


// ===== NASA APOD =====

function setupApod() {
    const dateInput = $("#apod-date-input");
    const loadButton = $("#load-date-btn");
    const todayButton = $("#today-apod-btn");
    const image = $("#apod-image");
    const imageContainer = $("#apod-image-container");
    const loading = $("#apod-loading");

    if (!dateInput || !image || !imageContainer) return;

    const today = new Date();

    const todayString = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");

    dateInput.max = todayString;
    dateInput.min = "1995-06-16";
    dateInput.value = todayString;

    const dateLabel = dateInput.parentElement;

    async function loadApod(date = todayString) {
        dateInput.disabled = true;

        if (loadButton) loadButton.disabled = true;
        if (todayButton) todayButton.disabled = true;

        if (loading) loading.classList.remove("hidden");

        image.classList.add("hidden");

        const oldFrame = imageContainer.querySelector("iframe");
        if (oldFrame) oldFrame.remove();

        try {
            const url = new URL(NASA_APOD_URL);

            url.searchParams.set("api_key", NASA_API_KEY);
            url.searchParams.set("date", date);

            const data = await fetchJSON(url.toString());

            setText("#apod-title", data.title || "Astronomy Picture of the Day");
            setText("#apod-date", `Astronomy Picture of the Day - ${formatDate(data.date)}`);
            setText("#apod-date-detail", data.date || "N/A");
            setText("#apod-explanation", data.explanation || "No explanation available.");
            setText("#apod-copyright", data.copyright ? `© ${data.copyright}` : "© NASA");
            setText("#apod-date-info", data.date || "N/A");
            setText("#apod-media-type", data.media_type === "video" ? "Video" : "Image");

            dateInput.value = data.date || date;

            if (dateLabel) {
                const visibleDate = dateLabel.querySelector("span");

                if (visibleDate) {
                    visibleDate.textContent = formatDate(data.date || date);
                }
            }

            if (data.media_type === "image") {
                image.src = data.hdurl || data.url;
                image.alt = data.title || "NASA Astronomy Picture";
                image.classList.remove("hidden");
            } else if (data.url) {
                const frame = document.createElement("iframe");

                frame.src = data.url;
                frame.title = data.title || "NASA APOD Video";
                frame.allowFullscreen = true;
                frame.className = "w-full h-full min-h-[300px]";

                imageContainer.appendChild(frame);
            }

            const fullResolutionButton = imageContainer.querySelector("button");

            if (fullResolutionButton) {
                fullResolutionButton.onclick = () => {
                    window.open(data.hdurl || data.url, "_blank", "noopener,noreferrer");
                };
            }

        } catch (error) {
            console.error("NASA APOD Error:", error);

            showMessage(
                imageContainer,
                `Could not load NASA data: ${error.message}`,
                true
            );

        } finally {
            if (loading) loading.classList.add("hidden");

            dateInput.disabled = false;

            if (loadButton) loadButton.disabled = false;
            if (todayButton) todayButton.disabled = false;
        }
    }

    if (loadButton) {
        loadButton.addEventListener("click", () => {
            if (!dateInput.value) {
                showMessage(imageContainer, "Please select a date first.", true);
                return;
            }

            loadApod(dateInput.value);
        });
    }

    if (todayButton) {
        todayButton.addEventListener("click", () => {
            loadApod(todayString);
        });
    }

    dateInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            loadApod(dateInput.value);
        }
    });

    loadApod(todayString);
}


// ===== SpaceDevs Launches =====

function getLaunchStatus(launch) {
    const status = launch.status?.name || "TBD";
    const lowerStatus = status.toLowerCase();

    if (lowerStatus.includes("go")) return "Go";
    if (lowerStatus.includes("success")) return "Success";
    if (lowerStatus.includes("failure")) return "Failure";
    if (lowerStatus.includes("hold")) return "On Hold";

    return status;
}

function getLaunchImage(launch) {
    const image = launch.image;

    if (typeof image === "string") return image;
    if (image?.image_url) return image.image_url;
    if (image?.thumbnail_url) return image.thumbnail_url;

    return launch.rocket?.configuration?.image?.image_url || "";
}

function getLaunchTime(date) {
    if (!date) return "Time not announced";

    return new Date(date).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC"
    }) + " UTC";
}

function createLaunchCard(launch) {
    const card = document.createElement("article");

    const name = launch.name || "Unnamed Mission";
    const provider = launch.launch_service_provider?.name || "Not announced";
    const rocket = launch.rocket?.configuration?.name || "Not announced";
    const location = launch.pad?.location?.name || launch.pad?.name || "Not announced";
    const date = launch.net || launch.window_start;
    const status = getLaunchStatus(launch);
    const imageUrl = getLaunchImage(launch);

    let statusColor = "bg-yellow-500/90";

    if (status === "Go" || status === "Success") {
        statusColor = "bg-green-500/90";
    } else if (status === "Failure" || status === "On Hold") {
        statusColor = "bg-red-500/90";
    }

    card.className = "bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden hover:border-blue-500/50 hover:-translate-y-2 transition-all duration-300 group";

    const imageArea = document.createElement("div");
    imageArea.className = "relative h-48 bg-slate-900/50 flex items-center justify-center overflow-hidden";

    if (imageUrl) {
        const image = document.createElement("img");

        image.src = imageUrl;
        image.alt = name;
        image.loading = "lazy";
        image.className = "w-full h-full object-cover group-hover:scale-110 transition-transform duration-500";

        image.onerror = () => image.remove();

        imageArea.appendChild(image);
    } else {
        const icon = document.createElement("i");

        icon.className = "fas fa-rocket text-5xl text-slate-700";
        imageArea.appendChild(icon);
    }

    const statusBadge = document.createElement("span");
    statusBadge.className = `absolute top-3 right-3 px-3 py-1 ${statusColor} text-white rounded-full text-xs font-semibold`;
    statusBadge.textContent = status;

    imageArea.appendChild(statusBadge);

    const content = document.createElement("div");
    content.className = "p-5";

    const title = document.createElement("h4");
    title.className = "font-bold text-lg mb-2 line-clamp-2 group-hover:text-blue-400 transition-colors";
    title.textContent = name;

    const providerText = document.createElement("p");
    providerText.className = "text-sm text-slate-400 mb-4";
    providerText.textContent = provider;

    const details = document.createElement("div");
    details.className = "space-y-3 mb-4 text-sm text-slate-300";

    const detailsData = [
        ["fa-calendar", formatDate(date)],
        ["fa-clock", getLaunchTime(date)],
        ["fa-rocket", rocket],
        ["fa-map-marker-alt", location]
    ];

    detailsData.forEach(([iconName, value]) => {
        const row = document.createElement("div");
        row.className = "flex items-center gap-2";

        const icon = document.createElement("i");
        icon.className = `fas ${iconName} text-slate-500 w-4`;

        const text = document.createElement("span");
        text.className = "line-clamp-1";
        text.textContent = value;

        row.append(icon, text);
        details.appendChild(row);
    });

    const footer = document.createElement("div");
    footer.className = "pt-4 border-t border-slate-700";

    const link = document.createElement("a");
    link.href = launch.url || "#";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "block w-full text-center px-4 py-2 bg-slate-700 rounded-lg hover:bg-blue-500 transition-colors text-sm font-semibold";
    link.textContent = "View Details";

    footer.appendChild(link);

    content.append(title, providerText, details, footer);
    card.append(imageArea, content);

    return card;
}

function createFeaturedLaunch(launch) {
    const container = $("#featured-launch");

    if (!container || !launch) return;

    const name = launch.name || "Upcoming Space Mission";
    const provider = launch.launch_service_provider?.name || "Not announced";
    const rocket = launch.rocket?.configuration?.name || "Not announced";
    const location = launch.pad?.location?.name || launch.pad?.name || "Not announced";
    const country = launch.pad?.location?.country?.name || "Not announced";
    const date = launch.net || launch.window_start;
    const imageUrl = getLaunchImage(launch);

    const wrapper = document.createElement("div");
    wrapper.className = "bg-slate-800/30 border border-slate-700 rounded-3xl p-5 md:p-8";

    const layout = document.createElement("div");
    layout.className = "grid grid-cols-1 lg:grid-cols-2 gap-6 items-center";

    const content = document.createElement("div");

    const label = document.createElement("p");
    label.className = "text-blue-400 font-semibold text-sm mb-3";
    label.textContent = "FEATURED UPCOMING MISSION";

    const title = document.createElement("h3");
    title.className = "text-2xl md:text-3xl font-space font-bold mb-3";
    title.textContent = name;

    const meta = document.createElement("div");
    meta.className = "space-y-2 text-sm text-slate-300 mb-5";

    [
        `Agency: ${provider}`,
        `Date: ${formatDate(date)}`,
        `Time: ${getLaunchTime(date)}`,
        `Rocket: ${rocket}`,
        `Location: ${location}`,
        `Country: ${country}`
    ].forEach((value) => {
        const line = document.createElement("p");
        line.textContent = value;
        meta.appendChild(line);
    });

    const description = document.createElement("p");
    description.className = "text-slate-300 leading-relaxed mb-5";
    description.textContent = launch.mission?.description || "Mission details are not available yet.";

    const link = document.createElement("a");
    link.href = launch.url || "#";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "inline-flex px-5 py-3 bg-blue-500 rounded-xl hover:bg-blue-600 transition-colors font-semibold";
    link.textContent = "View Full Details";

    content.append(label, title, meta, description, link);

    const visual = document.createElement("div");
    visual.className = "relative min-h-[280px] rounded-2xl overflow-hidden bg-slate-900/50 flex items-center justify-center";

    if (imageUrl) {
        const image = document.createElement("img");

        image.src = imageUrl;
        image.alt = name;
        image.className = "absolute inset-0 w-full h-full object-cover";

        image.onerror = () => image.remove();

        visual.appendChild(image);
    } else {
        const icon = document.createElement("i");

        icon.className = "fas fa-rocket text-8xl text-slate-700";
        visual.appendChild(icon);
    }

    layout.append(content, visual);
    wrapper.appendChild(layout);

    container.replaceChildren(wrapper);
}

async function loadLaunches() {
    const grid = $("#launches-grid");
    const featured = $("#featured-launch");

    if (!grid) return;

    grid.innerHTML = `
        <div class="col-span-full text-center py-12 text-slate-400">
            <i class="fas fa-spinner fa-spin text-3xl text-blue-400 mb-4"></i>
            <p>Loading upcoming launches...</p>
        </div>
    `;

    try {
        const data = await fetchJSON(LAUNCHES_URL);
        const launches = data.results || [];

        setText("#launches-count", `${launches.length} Launches`);
        setText("#launches-count-mobile", String(launches.length));

        if (!launches.length) {
            grid.textContent = "No upcoming launches are currently available.";

            if (featured) {
                featured.textContent = "No featured launch available.";
            }

            return;
        }

        createFeaturedLaunch(launches[0]);

        grid.replaceChildren();

        launches.forEach((launch) => {
            grid.appendChild(createLaunchCard(launch));
        });

    } catch (error) {
        console.error("Launches Error:", error);

        grid.textContent = "Unable to load upcoming launches. Please try again later.";

        if (featured) {
            featured.textContent = "Unable to load featured launch.";
        }
    }
}


// ===== Planets =====

const planetDescriptions = {
    mercury: "Mercury is the smallest planet in our Solar System and the closest planet to the Sun.",
    venus: "Venus is the second planet from the Sun and has an extremely dense atmosphere.",
    earth: "Earth is the third planet from the Sun and the only known world to support life.",
    mars: "Mars is a cold desert world known as the Red Planet.",
    jupiter: "Jupiter is the largest planet in the Solar System and a gas giant.",
    saturn: "Saturn is a gas giant famous for its extensive ring system.",
    uranus: "Uranus is an ice giant that rotates on its side.",
    neptune: "Neptune is a distant ice giant with extremely fast winds."
};

const planetColors = {
    mercury: "#eab308",
    venus: "#f97316",
    earth: "#3b82f6",
    mars: "#ef4444",
    jupiter: "#fb923c",
    saturn: "#facc15",
    uranus: "#06b6d4",
    neptune: "#2563eb"
};

let planetsData = [];

function formatScientific(value, exponent, unit = "") {
    if (value === null || value === undefined || exponent === null || exponent === undefined) {
        return "N/A";
    }

    const superscript = String(exponent).replace(
        /[0-9]/g,
        (digit) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(digit)]
    );

    return `${formatNumber(value, 3)} × 10${superscript} ${unit}`.trim();
}

function findPlanet(name) {
    return planetsData.find(
        (planet) => planet.englishName?.toLowerCase() === name.toLowerCase()
    );
}

function updatePlanetDetails(planet) {
    if (!planet) return;

    const key = planet.englishName.toLowerCase();
    const image = $("#planet-detail-image");

    setText("#planet-detail-name", planet.englishName);

    setText(
        "#planet-detail-description",
        planetDescriptions[key] || `${planet.englishName} is a planet in our Solar System.`
    );

    setText("#planet-distance", `${formatNumber(planet.semimajorAxis / 1000000)}M km`);
    setText("#planet-radius", `${formatNumber(planet.meanRadius)} km`);
    setText("#planet-mass", formatScientific(planet.mass?.massValue, planet.mass?.massExponent, "kg"));
    setText("#planet-density", `${formatNumber(planet.density)} g/cm³`);
    setText("#planet-orbital-period", planet.sideralOrbit ? `${formatNumber(planet.sideralOrbit)} days` : "N/A");
    setText("#planet-rotation", planet.sideralRotation ? `${formatNumber(planet.sideralRotation)} hours` : "N/A");
    setText("#planet-moons", String(planet.moons?.length || 0));
    setText("#planet-gravity", `${formatNumber(planet.gravity)} m/s²`);
    setText("#planet-discoverer", planet.discoveredBy || "Known since antiquity");
    setText("#planet-discovery-date", planet.discoveryDate || "Ancient");
    setText("#planet-body-type", planet.bodyType || "Planet");
    setText("#planet-volume", formatScientific(planet.vol?.volValue, planet.vol?.volExponent, "km³"));
    setText("#planet-perihelion", `${formatNumber(planet.perihelion / 1000000)}M km`);
    setText("#planet-aphelion", `${formatNumber(planet.aphelion / 1000000)}M km`);
    setText("#planet-eccentricity", formatNumber(planet.eccentricity, 5));
    setText("#planet-inclination", `${formatNumber(planet.inclination)}°`);
    setText("#planet-axial-tilt", `${formatNumber(planet.axialTilt)}°`);
    setText("#planet-temp", planet.avgTemp ? `${formatNumber(planet.avgTemp - 273.15)}°C` : "N/A");
    setText("#planet-escape", planet.escape ? `${formatNumber(planet.escape / 1000)} km/s` : "N/A");

    if (image) {
        image.src = `./assets/images/${key}.png`;
        image.alt = `${planet.englishName} planet`;
    }

    const facts = $("#planet-facts");

    if (facts) {
        const factList = [
            `Mean radius: ${formatNumber(planet.meanRadius)} km`,
            `Surface gravity: ${formatNumber(planet.gravity)} m/s²`,
            `Known moons: ${planet.moons?.length || 0}`,
            `Orbital period: ${formatNumber(planet.sideralOrbit)} Earth days`
        ];

        facts.replaceChildren();

        factList.forEach((fact) => {
            const item = document.createElement("li");
            item.className = "flex items-start";

            const icon = document.createElement("i");
            icon.className = "fas fa-check text-green-400 mt-1 mr-2";

            const text = document.createElement("span");
            text.className = "text-slate-300";
            text.textContent = fact;

            item.append(icon, text);
            facts.appendChild(item);
        });
    }

    $$(".planet-card").forEach((card) => {
        card.classList.toggle("border-blue-500", card.dataset.planetId === key);
    });
}

function renderPlanetComparison() {
    const tbody = $("#planet-comparison-tbody");

    if (!tbody) return;

    const earthMass = findPlanet("Earth")?.mass;

    const earthMassKg = earthMass
        ? earthMass.massValue * Math.pow(10, earthMass.massExponent)
        : 0;

    tbody.replaceChildren();

    planetsData.forEach((planet) => {
        const key = planet.englishName.toLowerCase();

        const massKg = planet.mass
            ? planet.mass.massValue * Math.pow(10, planet.mass.massExponent)
            : 0;

        const distanceAu = planet.semimajorAxis / 149597870.7;
        const diameter = planet.meanRadius * 2;
        const relativeMass = earthMassKg && massKg ? massKg / earthMassKg : null;

        const row = document.createElement("tr");
        row.className = "hover:bg-slate-800/30 transition-colors";

        const values = [
            planet.englishName,
            formatNumber(distanceAu, 2),
            formatNumber(diameter, 0),
            formatNumber(relativeMass, 3),
            `${formatNumber(planet.sideralOrbit)} days`,
            String(planet.moons?.length || 0),
            planet.bodyType || "Planet"
        ];

        values.forEach((value, index) => {
            const cell = document.createElement("td");

            cell.className = "px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap";

            if (index === 0) {
                cell.className += " sticky left-0 bg-slate-800 z-10 font-semibold text-white";

                const dot = document.createElement("span");
                dot.style.cssText = `display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:12px;background:${planetColors[key] || "#64748b"}`;

                cell.append(dot, document.createTextNode(value));
            } else {
                cell.textContent = value;
            }

            row.appendChild(cell);
        });

        tbody.appendChild(row);
    });
}

async function loadPlanets() {
    const grid = $("#planets-grid");

    if (!grid) return;

    showMessage(grid, "Loading planet data...");

    try {
        const data = await fetchJSON(SOLAR_SYSTEM_URL);

        const bodies = Array.isArray(data)
            ? data
            : data.bodies || data.planets || data.results || [];

        planetsData = bodies
            .filter((planet) => planet.englishName)
            .filter((planet) => planet.isPlanet === true || planet.bodyType === "Planet")
            .sort((a, b) => a.semimajorAxis - b.semimajorAxis);

        if (!planetsData.length) {
            throw new Error("No planet data was returned.");
        }

        const message = grid.querySelector(".js-api-message");

        if (message) message.remove();

        $$(".planet-card").forEach((card) => {
            card.addEventListener("click", () => {
                const planet = findPlanet(card.dataset.planetId);
                updatePlanetDetails(planet);
            });
        });

        planetsData.forEach((planet) => {
            const key = planet.englishName.toLowerCase();
            const card = $(`[data-planet-id="${key}"]`);

            if (card) {
                const distance = card.querySelector("p");

                if (distance) {
                    distance.textContent = `${formatNumber(planet.semimajorAxis / 149597870.7, 2)} AU`;
                }
            }
        });

        renderPlanetComparison();

        updatePlanetDetails(findPlanet("Earth") || planetsData[0]);

    } catch (error) {
        console.error("Planets Error:", error);

        showMessage(
            grid,
            `Could not load planet data: ${error.message}`,
            true
        );
    }
}


// ===== Start App =====

document.addEventListener("DOMContentLoaded", () => {
    setupNavigation();
    setupApod();
    loadLaunches();
    loadPlanets();
});
