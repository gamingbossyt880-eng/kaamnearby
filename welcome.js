
document.addEventListener("DOMContentLoaded", function () {

    const userName = localStorage.getItem("userName");

    const welcomeShown = sessionStorage.getItem("welcomeShown");

    if (userName && !welcomeShown) {

        const popup = document.createElement("div");

        popup.className = "welcome-popup";

        const heading = document.createElement("h2");
        heading.textContent = `Hello, ${userName}! 👋`;

        const message = document.createElement("p");
        message.textContent = "Welcome to Kaam Nearby";

        popup.appendChild(heading);
        popup.appendChild(message);

        document.body.appendChild(popup);

        sessionStorage.setItem("welcomeShown", "true");

        setTimeout(() => {
            popup.classList.add("welcome-hide");

            setTimeout(() => {
                popup.remove();
            }, 400);

        }, 2000);
    }

});
