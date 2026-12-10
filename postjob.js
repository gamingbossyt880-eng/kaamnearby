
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
    
// AUTOMATIC LOCATION SEARCH
const locationInput = document.getElementById("location");
const mapMessage = document.getElementById("mapMessage");

async function findLocation() {

    const address = locationInput.value.trim();

    if (!address) return;

    mapMessage.innerText = "Searching location...";

    try {

        const response = await fetch(
            "https://photon.komoot.io/api/?q=" +
            encodeURIComponent(address + ", India") +
            "&limit=1"
        );

        const data = await response.json();

        if (!data.features || data.features.length === 0) {
            mapMessage.innerText = "Location not found. Try a more detailed address.";
            return;
        }

        const coordinates = data.features[0].geometry.coordinates;

        const longitude = coordinates[0];
        const latitude = coordinates[1];

        document.getElementById("latitude").value = latitude;
        document.getElementById("longitude").value = longitude;

        if (marker) {
            map.removeLayer(marker);
        }

        marker = L.marker([latitude, longitude]).addTo(map);

        map.setView([latitude, longitude], 15);

        mapMessage.innerText = "Location found! Pin updated automatically.";

    } catch (error) {

        console.error("LOCATION SEARCH ERROR:", error);

        mapMessage.innerText = "Unable to find location. Please try again.";

    }
}

// Search when employer finishes typing
locationInput.addEventListener("change", findLocation);

// Also search when employer presses Enter
locationInput.addEventListener("keydown", (event) => {

    if (event.key === "Enter") {
        event.preventDefault();
        findLocation();
    }

});


    map.on("click", (event) => {

        const latitude = event.latlng.lat;
        const longitude = event.latlng.lng;

        document.getElementById("latitude").value = latitude;
        document.getElementById("longitude").value = longitude;

        if (marker) {
            map.removeLayer(marker);
        }

        marker = L.marker([latitude, longitude]).addTo(map);

        document.getElementById("mapMessage").innerText =
            "Location selected successfully!";

    });


    // JOB FORM
    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        const latitude = document.getElementById("latitude").value;
        const longitude = document.getElementById("longitude").value;

        if (!latitude || !longitude) {
            message.innerText = "Please select job location on the map.";
            return;
        }

        const jobData = {

            jobTitle: document.getElementById("jobTitle").value.trim(),

            shopName: document.getElementById("shopName").value.trim(),

            location: document.getElementById("location").value.trim(),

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

                document.getElementById("mapMessage").innerText =
                    "Click on the map to select job location.";

            } else {

                message.innerText = data.message || "Failed to post job";

            }

        } catch (error) {

            console.error("POST JOB ERROR:", error);

            message.innerText = "Cannot connect to server.";

        }

    });

});
