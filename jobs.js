
document.addEventListener("DOMContentLoaded", async () => {

    const API = "https://kaamnearby.onrender.com/api";

    const jobsContainer = document.getElementById("jobsContainer");
    const searchInput = document.getElementById("searchInput");
    const searchBtn = document.getElementById("searchBtn");
    const locationInput = document.getElementById("locationInput");
    const clearBtn = document.getElementById("clearBtn");

    // LOGIN DETAILS
    const applicantEmail = localStorage.getItem("userEmail");
    const applicantName = localStorage.getItem("userName");
    const userRole = localStorage.getItem("userRole");

    let jobs = [];
    let appliedJobIds = [];
    let profileComplete = false;
    let profileState = "";

    // ======================================
    // LOGIN CHECK
    // ======================================

    if (!applicantEmail) {
        jobsContainer.innerHTML = "<p>Please login first.</p>";
        return;
    }

    // ======================================
    // HELPER FUNCTIONS
    // ======================================

    function hasValue(value) {
        if (Array.isArray(value)) {
            return value.length > 0;
        }

        return value !== undefined &&
               value !== null &&
               String(value).trim() !== "";
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return entities[char];
        });
    }

    // Extract state from location
    // Example: Gurugram, Haryana -> Haryana

    function getState(location) {

        if (!location) return "";

        const parts = String(location)
            .split(",")
            .map(part => part.trim())
            .filter(Boolean);

        return (parts[parts.length - 1] || "")
            .toLowerCase()
            .replace(/\s+/g, " ");
    }

    // ======================================
    // CHECK JOB SEEKER PROFILE
    // ======================================

    async function checkJobSeekerProfile() {

        if (userRole !== "jobseeker") {
            profileComplete = true;
            return true;
        }

        const progressBar =
            document.getElementById("profileProgressBar");

        const progressText =
            document.getElementById("profileProgressText");

        const statusText =
            document.getElementById("profileStatusText");

        const button =
            document.getElementById("profileButton");

        const card =
            document.querySelector(".profile-status-card");

        try {

            const response = await fetch(
                API + "/profile?email=" +
                encodeURIComponent(applicantEmail)
            );

            if (!response.ok) {

                profileComplete = false;
                profileState = "";

                if (progressBar) {
                    progressBar.style.width = "0%";
                }

                if (progressText) {
                    progressText.innerText = "0/7 Details Completed";
                }

                if (statusText) {
                    statusText.innerText =
                        "Please complete your profile before applying.";
                }

                if (button) {
                    button.innerText = "Complete Profile →";
                }

                if (card) {
                    card.classList.remove("profile-complete");
                }

                return false;
            }

            const profile = await response.json();

            // Get saved profile location/state
            profileState = getState(
                profile.state || profile.location
            );

            // CHECK PROFILE DETAILS

            let completed = 0;

            if (hasValue(profile.name)) completed++;
            if (hasValue(profile.email)) completed++;
            if (hasValue(profile.phone)) completed++;
            if (hasValue(profile.skills)) completed++;
            if (hasValue(profile.experience)) completed++;
            if (hasValue(profile.location) || hasValue(profile.state)) completed++;
            if (hasValue(profile.photo)) completed++;

            // UPDATE PROGRESS

            const percentage = (completed / 7) * 100;

            if (progressBar) {
                progressBar.style.width = percentage + "%";
            }

            if (progressText) {
                progressText.innerText =
                    completed + "/7 Details Completed";
            }

            // PROFILE COMPLETE

            profileComplete = completed === 7;

            if (profileComplete) {

                if (card) {
                    card.classList.add("profile-complete");
                }

                if (statusText) {
                    statusText.innerText =
                        "Your profile is complete. You can now apply for jobs.";
                }

                if (button) {
                    button.innerText = "View Profile →";
                }

            } else {

                if (card) {
                    card.classList.remove("profile-complete");
                }

                if (statusText) {
                    statusText.innerText =
                        "Complete all required details before applying for jobs.";
                }

                if (button) {
                    button.innerText = "Complete Profile →";
                }
            }

            return true;

        } catch (error) {

            console.error("PROFILE ERROR:", error);

            profileComplete = false;
            profileState = "";

            return false;
        }
    }

    // ======================================
    // LOAD JOBS
    // ======================================

    async function loadJobs() {

        try {

            // GET ALL JOBS

            const response = await fetch(API + "/jobs");

            if (!response.ok) {
                throw new Error("Unable to load jobs");
            }

            jobs = await response.json();

            if (!Array.isArray(jobs)) {
                jobs = [];
            }

            // GET APPLIED JOBS

            const applicationResponse = await fetch(
                API + "/applications?email=" +
                encodeURIComponent(applicantEmail)
            );

            if (applicationResponse.ok) {

                const applications =
                    await applicationResponse.json();

                appliedJobIds = applications
                    .map(application => {

                        const jobId = application.jobId;

                        if (typeof jobId === "object" && jobId !== null) {
                            return String(jobId._id || "");
                        }

                        return String(jobId || "");
                    })
                    .filter(Boolean);
            }

            // SHOW JOBS ACCORDING TO PROFILE STATE

            filterJobsByState();

        } catch (error) {

            console.error("LOAD JOBS ERROR:", error);

            jobsContainer.innerHTML =
                "<p>Cannot connect to server. Please try again.</p>";
        }
    }

    // ======================================
    // FILTER JOBS BY PROFILE STATE
    // ======================================

    function filterJobsByState() {

        if (userRole !== "jobseeker") {
            displayJobs(jobs);
            return;
        }

        if (!profileState) {

            jobsContainer.innerHTML = `
                <div class="no-jobs">
                    <h3>Location Required</h3>
                    <p>
                        Please add your State/Location
                        in your profile to see nearby jobs.
                    </p>
                    <button onclick="window.location.href='profile.html'">
                        Complete Profile
                    </button>
                </div>
            `;

            return;
        }

        const stateJobs = jobs.filter(job => {

            const jobState = getState(
                job.state || job.location
            );

            return jobState === profileState;
        });

        if (stateJobs.length === 0) {

            jobsContainer.innerHTML = `
                <div class="no-jobs">
                    <h3>No Jobs Available</h3>
                    <p>
                        Currently, there are no jobs available
                        in your state.
                    </p>
                    <p>
                        Your State: ${escapeHTML(profileState)}
                    </p>
                </div>
            `;

            return;
        }

        displayJobs(stateJobs);
    }

    // ======================================
    // DISPLAY JOBS
    // ======================================

    function displayJobs(jobList) {

        jobsContainer.innerHTML = "";

        if (jobList.length === 0) {

            jobsContainer.innerHTML =
                "<p>No matching jobs found.</p>";

            return;
        }

        jobList.forEach(job => {

            const jobCard = document.createElement("div");

            jobCard.className = "job-card";

            const alreadyApplied =
                appliedJobIds.includes(String(job._id));

            let applyButton = "";

            if (alreadyApplied) {

                applyButton = `
                    <button class="apply-btn" disabled>
                        Already Applied ✓
                    </button>
                `;

            } else {

                applyButton = `
                    <button
                        class="apply-btn"
                        data-job-id="${escapeHTML(job._id)}">
                        Apply Now
                    </button>
                `;
            }

            jobCard.innerHTML = `

                <h2>${escapeHTML(job.jobTitle || "Job")}</h2>

                <p>
                    <strong>Shop:</strong>
                    ${escapeHTML(job.shopName || "Not provided")}
                </p>

                <p>
                    <strong>Location:</strong>
                    ${escapeHTML(job.location || "Not provided")}
                </p>

                <p>
                    <strong>Salary:</strong>
                    ${escapeHTML(job.salary || "Not provided")}
                </p>

                <p>
                    <strong>Working Hours:</strong>
                    ${escapeHTML(job.workingHours || "Not provided")}
                </p>

                <p>
                    <strong>Description:</strong>
                    ${escapeHTML(job.description || "No description")}
                </p>

                ${applyButton}

            `;

            jobsContainer.appendChild(jobCard);

        });
    }

    // ======================================
    // APPLY FOR JOB
    // ======================================

    jobsContainer.addEventListener("click", async event => {

        const button = event.target.closest(".apply-btn");

        if (!button || button.disabled) return;

        const jobId = button.getAttribute("data-job-id");

        if (!applicantName || !applicantEmail) {

            alert("Please login first.");
            return;
        }

        // PROFILE CHECK

        if (userRole === "jobseeker" && !profileComplete) {

            const goToProfile = confirm(
                "Please complete your profile before applying for jobs.\n\n" +
                "Required details:\n" +
                "Name\nEmail\nPhone\nSkills\nExperience\nLocation\nProfile Photo\n\n" +
                "Do you want to complete your profile now?"
            );

            if (goToProfile) {
                window.location.href = "profile.html";
            }

            return;
        }

        // PREVENT DUPLICATE APPLICATION

        if (appliedJobIds.includes(String(jobId))) {
            alert("You have already applied for this job.");
            return;
        }

        button.disabled = true;
        button.innerText = "Applying...";

        try {

            const response = await fetch(API + "/apply", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    jobId: jobId,

                    applicantName: applicantName,

                    applicantEmail: applicantEmail

                })
            });

            const data = await response.json();

            if (response.ok) {

                alert("Application submitted successfully!");

                appliedJobIds.push(String(jobId));

                filterJobsByState();

            } else {

                alert(data.message || "Application failed");

                button.disabled = false;
                button.innerText = "Apply Now";
            }

        } catch (error) {

            console.error("APPLY ERROR:", error);

            alert("Cannot connect to server.");

            button.disabled = false;
            button.innerText = "Apply Now";
        }
    });

    // ======================================
    // SEARCH JOBS
    // ======================================

    function searchJobs() {

        let availableJobs = jobs;

        // FIRST FILTER BY PROFILE STATE

        if (userRole === "jobseeker") {

            if (!profileState) {
                return;
            }

            availableJobs = jobs.filter(job => {

                const jobState = getState(
                    job.state || job.location
                );

                return jobState === profileState;
            });
        }

        const searchText = searchInput
            ? searchInput.value.toLowerCase().trim()
            : "";

        const locationText = locationInput
            ? locationInput.value.toLowerCase().trim()
            : "";

        const filteredJobs = availableJobs.filter(job => {

            const jobTitle =
                (job.jobTitle || "").toLowerCase();

            const shopName =
                (job.shopName || "").toLowerCase();

            const location =
                (job.location || "").toLowerCase();

            const jobMatches =
                !searchText ||
                jobTitle.includes(searchText) ||
                shopName.includes(searchText);

            const locationMatches =
                !locationText ||
                location.includes(locationText);

            return jobMatches && locationMatches;
        });

        displayJobs(filteredJobs);
    }

    // ======================================
    // SEARCH BUTTON
    // ======================================

    if (searchBtn) {

        searchBtn.addEventListener("click", searchJobs);
    }

    // ======================================
    // CLEAR BUTTON
    // ======================================

    if (clearBtn) {

        clearBtn.addEventListener("click", () => {

            if (searchInput) {
                searchInput.value = "";
            }

            if (locationInput) {
                locationInput.value = "";
            }

            filterJobsByState();

        });
    }

    // ======================================
    // ENTER KEY SEARCH
    // ======================================

    if (searchInput) {

        searchInput.addEventListener("keydown", event => {

            if (event.key === "Enter") {
                searchJobs();
            }
        });
    }

    if (locationInput) {

        locationInput.addEventListener("keydown", event => {

            if (event.key === "Enter") {
                searchJobs();
            }
        });
    }

    // ======================================
    // START
    // ======================================

    await checkJobSeekerProfile();

    await loadJobs();

});
