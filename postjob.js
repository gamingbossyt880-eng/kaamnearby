
document.addEventListener("DOMContentLoaded", () => {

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

    const form = document.getElementById("jobForm");
    const message = document.getElementById("message");
    const locationInput = document.getElementById("location");
    const mapMessage = document.getElementById("mapMessage");

    // MAP SETUP
    const map = L.map("employerMap").setView([28.6139, 77.2090], 11);

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19
    }).addTo(map);

    setTimeout(() => {
        map.invalidateSize();
    }, 500);

    let marker = null;
    let searchTimer;
    let searchController = null;
    let lastSearch = "";

    // COMMON MARKER FUNCTION
    function updateMarker(latitude, longitude) {

        document.getElementById("latitude").value = latitude;
        document.getElementById("longitude").value = longitude;

        if (marker) {
            map.removeLayer(marker);
        }

        marker = L.marker([latitude, longitude]).addTo(map);

        map.setView([latitude, longitude], 16);
    }

    // AUTOMATIC LOCATION SEARCH
    async function findLocation() {

        const address = locationInput.value.trim();

        if (address.length < 3 || address === lastSearch) return;

        lastSearch = address;

        if (searchController) {
            searchController.abort();
        }

        searchController = new AbortController();

        mapMessage.innerText = "Searching location...";

        try {

            const response = await fetch(
                "https://photon.komoot.io/api/?q=" +
                encodeURIComponent(address + ", India") +
                "&limit=1&lang=en",
                {
                    signal: searchController.signal
                }
            );

            if (!response.ok) {
                throw new Error("Search failed");
            }

            const data = await response.json();

            if (!data.features || data.features.length === 0) {
                mapMessage.innerText = "Location not found.";
                lastSearch = "";
                return;
            }

            // Ignore an outdated search result
            if (locationInput.value.trim() !== address) return;

            const coordinates = data.features[0].geometry.coordinates;

            const longitude = coordinates[0];
            const latitude = coordinates[1];

            updateMarker(latitude, longitude);

            mapMessage.innerText = "Location found!";

        } catch (error) {

            if (error.name !== "AbortError") {
                console.error("LOCATION SEARCH ERROR:", error);
                mapMessage.innerText = "Search failed. Try again.";
                lastSearch = "";
            }

        }
    }

    // SEARCH WHILE TYPING
    locationInput.addEventListener("input", () => {

        clearTimeout(searchTimer);

        lastSearch = "";

        if (searchController) {
            searchController.abort();
        }

        searchTimer = setTimeout(findLocation, 700);

    });

    // MANUAL MAP CLICK
    map.on("click", (event) => {

        updateMarker(
            event.latlng.lat,
            event.latlng.lng
        );

        mapMessage.innerText = "Location selected on map!";

    });

    // POST JOB
    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        const latitude = document.getElementById("latitude").value;
        const longitude = document.getElementById("longitude").value;

        if (!latitude || !longitude) {
            message.innerText = "Please select a location on the map.";
            return;
        }

        const jobData = {

            jobTitle: document.getElementById("jobTitle").value.trim(),
            shopName: document.getElementById("shopName").value.trim(),
            location: locationInput.value.trim(),
            latitude: Number(latitude),
            longitude: Number(longitude),
            salary: document.getElementById("salary").value.trim(),
            workingHours: document.getElementById("workingHours").value.trim(),
            description: document.getElementById("description").value.trim(),
            employerEmail: userEmail

        };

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

                message.innerText = "Job posted successfully!";

                form.reset();

                if (marker) {
                    map.removeLayer(marker);
                    marker = null;
                }

                document.getElementById("latitude").value = "";
                document.getElementById("longitude").value = "";

                map.setView([28.6139, 77.2090], 11);

                mapMessage.innerText = "Click on the map or enter a location.";

            } else {

                message.innerText = data.message || "Failed to post job";

            }

        } catch (error) {

            console.error("POST JOB ERROR:", error);

            message.innerText = "Cannot connect to server.";

        }

    });

});
