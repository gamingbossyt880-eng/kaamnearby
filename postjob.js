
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

let searchTimer;

async function findLocation() {

    const address = locationInput.value.trim();

    if (address.length < 3) return;

    mapMessage.innerText = "Searching location...";

    try {

        const response = await fetch(
            "https://photon.komoot.io/api/?q=" +
            encodeURIComponent(address + ", India") +
            "&limit=5&lang=en"
        );

        if (!response.ok) {
            throw new Error("Location search failed");
        }

        const data = await response.json();

        if (!data.features || data.features.length === 0) {
            mapMessage.innerText = "Location not found. Enter a more detailed address.";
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

        map.setView([latitude, longitude], 16);

        mapMessage.innerText = "Location found! Pin moved automatically.";

    } catch (error) {

        console.error("LOCATION SEARCH ERROR:", error);

        mapMessage.innerText = "Search failed. Please try again.";

    }
}

// Search automatically while typing
locationInput.addEventListener("input", () => {

    clearTimeout(searchTimer);

    searchTimer = setTimeout(findLocation, 1000);

});
