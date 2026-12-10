
document.addEventListener("DOMContentLoaded", () => {

    // ======================================
    // LOGIN CHECK
    // ======================================

    const userEmail = localStorage.getItem("userEmail");
    const userRole = localStorage.getItem("userRole");

    if (!userEmail) {
        alert("Please login first.");
        window.location.href = "login.html";
        return;
    }

    if (userRole !== "employer") {
        alert("Only employers can post jobs.");
        window.location.href = "jobseeker.html";
        return;
    }

    // ======================================
    // HTML ELEMENTS
    // ======================================

    const form = document.getElementById("jobForm");
    const message = document.getElementById("message");
    const locationInput = document.getElementById("location");
    const mapMessage = document.getElementById("mapMessage");

    const latitudeInput = document.getElementById("latitude");
    const longitudeInput = document.getElementById("longitude");

    const submitButton = form.querySelector(
        'button[type="submit"]'
    );

    // ======================================
    // CHECK LEAFLET
    // ======================================

    if (typeof L === "undefined") {

        mapMessage.innerText =
            "Map could not load. Please refresh the page.";

        return;
    }

    // ======================================
    // MAP SETUP
    // ======================================

    const defaultLatitude = 28.6139;
    const defaultLongitude = 77.2090;

    const map = L.map("employerMap").setView(
        [defaultLatitude, defaultLongitude],
        11
    );

    L.tileLayer(
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            attribution: "&copy; OpenStreetMap contributors",
            maxZoom: 19
        }
    ).addTo(map);

    setTimeout(() => {
        map.invalidateSize();
    }, 500);

    let marker = null;
    let searchTimer = null;
    let searchController = null;
    let searchNumber = 0;

    // ======================================
    // CLEAR MARKER
    // ======================================

    function clearMarker() {

        latitudeInput.value = "";
        longitudeInput.value = "";

        if (marker) {
            map.removeLayer(marker);
            marker = null;
        }
    }

    // ======================================
    // UPDATE MAP MARKER
    // ======================================

    function updateMarker(latitude, longitude) {

        latitude = Number(latitude);
        longitude = Number(longitude);

        if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            latitude < -90 ||
            latitude > 90 ||
            longitude < -180 ||
            longitude > 180
        ) {
            return;
        }

        latitudeInput.value = latitude;
        longitudeInput.value = longitude;

        if (marker) {
            map.removeLayer(marker);
        }

        marker = L.marker([
            latitude,
            longitude
        ]).addTo(map);

        map.setView([
            latitude,
            longitude
        ], 16);

        marker.bindPopup(
            "Selected Job Location"
        ).openPopup();
    }

    // ======================================
    // SEARCH LOCATION
    // ======================================

    async function findLocation() {

        const address = locationInput.value.trim();

        if (address.length < 3) {

            mapMessage.innerText =
                "Enter at least 3 characters.";

            return;
        }

        const currentSearch = ++searchNumber;

        if (searchController) {
            searchController.abort();
        }

        searchController = new AbortController();

        mapMessage.innerText = "Searching location...";

        try {

            const response = await fetch(
                "https://photon.komoot.io/api/?q=" +
                encodeURIComponent(address + ", India") +
                "&limit=5&lang=en",
                {
                    signal: searchController.signal
                }
            );

            if (!response.ok) {
                throw new Error("Location search failed.");
            }

            const data = await response.json();

            // Ignore old search results

            if (currentSearch !== searchNumber) {
                return;
            }

            if (
                locationInput.value.trim() !== address
            ) {
                return;
            }

            if (
                !data.features ||
                data.features.length === 0
            ) {

                mapMessage.innerText =
                    "Location not found. Try another address.";

                return;
            }

            // GET FIRST LOCATION RESULT

            const coordinates =
                data.features[0].geometry.coordinates;

            const longitude = coordinates[0];
            const latitude = coordinates[1];

            updateMarker(latitude, longitude);

            mapMessage.innerText =
                "Location found! Check the marker.";

        } catch (error) {

            if (error.name !== "AbortError") {

                console.error(
                    "LOCATION SEARCH ERROR:",
                    error
                );

                mapMessage.innerText =
                    "Search failed. Please try again.";
            }
        }
    }

    // ======================================
    // LOCATION INPUT
    // ======================================

    locationInput.addEventListener("input", () => {

        clearTimeout(searchTimer);

        // Remove old coordinates when address changes

        clearMarker();

        searchNumber++;

        if (searchController) {
            searchController.abort();
        }

        const address = locationInput.value.trim();

        if (address.length < 3) {

            mapMessage.innerText =
                "Enter your location to search on the map.";

            return;
        }

        mapMessage.innerText =
            "Searching will start automatically...";

        searchTimer = setTimeout(() => {
            findLocation();
        }, 900);

    });

    // ======================================
    // MANUAL MAP SELECTION
    // ======================================

    map.on("click", (event) => {

        clearTimeout(searchTimer);

        searchNumber++;

        if (searchController) {
            searchController.abort();
        }

        updateMarker(
            event.latlng.lat,
            event.latlng.lng
        );

        mapMessage.innerText =
            "Job location selected successfully!";

    });

    // ======================================
    // POST JOB
    // ======================================

    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        message.innerText = "";

        // CHECK COORDINATES

        const latitude = Number(latitudeInput.value);
        const longitude = Number(longitudeInput.value);

        if (
            latitudeInput.value === "" ||
            longitudeInput.value === "" ||
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude)
        ) {

            message.innerText =
                "Please search and select your job location on the map.";

            mapMessage.innerText =
                "Location selection is required.";

            return;
        }

        // CHECK FORM DATA

        const jobData = {

            jobTitle:
                document.getElementById("jobTitle").value.trim(),

            shopName:
                document.getElementById("shopName").value.trim(),

            location:
                locationInput.value.trim(),

            latitude: latitude,

            longitude: longitude,

            salary:
                document.getElementById("salary").value.trim(),

            workingHours:
                document.getElementById("workingHours").value.trim(),

            description:
                document.getElementById("description").value.trim(),

            employerEmail: userEmail

        };

        if (
            !jobData.jobTitle ||
            !jobData.shopName ||
            !jobData.location ||
            !jobData.salary ||
            !jobData.workingHours ||
            !jobData.description
        ) {

            message.innerText =
                "Please fill all required fields.";

            return;
        }

        // DISABLE BUTTON

        submitButton.disabled = true;
        submitButton.innerText = "Posting Job...";

        try {

            const response = await fetch(
                "https://kaamnearby.onrender.com/api/jobs",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify(jobData)
                }
            );

            const data = await response.json();

            if (response.ok) {

                message.innerText =
                    "Job posted successfully!";

                message.style.color = "green";

                // RESET FORM

                form.reset();

                clearMarker();

                map.setView(
                    [defaultLatitude, defaultLongitude],
                    11
                );

                mapMessage.innerText =
                    "Enter a location or click on the map.";

            } else {

                message.innerText =
                    data.message || "Failed to post job.";

                message.style.color = "red";
            }

        } catch (error) {

            console.error(
                "POST JOB ERROR:",
                error
            );

            message.innerText =
                "Cannot connect to server.";

            message.style.color = "red";

        } finally {

            submitButton.disabled = false;
            submitButton.innerText = "🚀 Post Job";

        }

    });

});
