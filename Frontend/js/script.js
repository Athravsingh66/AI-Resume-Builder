// =============================================
// 1. THEME
// =============================================

const themeToggle = document.getElementById("themeToggle");

if (themeToggle) {
    themeToggle.addEventListener("click", () => {
        document.body.classList.toggle("dark");

        const isDark = document.body.classList.contains("dark");

        themeToggle.innerHTML = isDark
            ? '<i class="fa-solid fa-sun"></i>'
            : '<i class="fa-solid fa-moon"></i>';

        localStorage.setItem("theme", isDark ? "dark" : "light");
    });
}

if (localStorage.getItem("theme") === "dark") {
    document.body.classList.add("dark");

    if (themeToggle) {
        themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
    }
}


// =============================================
// 2. MODALS
// =============================================

function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.add("active");
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.remove("active");
}

function switchModal(from, to) {
    closeModal(from);
    openModal(to);
}

document.querySelectorAll(".modal-overlay").forEach(modal => {
    modal.addEventListener("click", event => {
        if (event.target === modal) {
            modal.classList.remove("active");
        }
    });
});


// =============================================
// 3. TOAST
// =============================================

function showToast(message) {
    const toast = document.getElementById("toast");
    const toastMessage = document.getElementById("toastMessage");

    if (!toast || !toastMessage) {
        console.log(message);
        return;
    }

    toastMessage.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}

// =============================================
// 4. UPDATE NAVBAR
// =============================================

let isUserLoggedIn = false;
let pendingBuilderStart = false;

function updateNavbar(user) {
    const loginButton = document.getElementById("loginNavBtn");
    const registerButton = document.getElementById("registerNavBtn");
    const welcomeUser = document.getElementById("welcomeUser");
    const navUserName = document.getElementById("navUserName");
    const logoutButton = document.getElementById("logoutNavBtn");

    isUserLoggedIn = !!user;

    if (user) {
        if (loginButton) loginButton.style.display = "none";
        if (registerButton) registerButton.style.display = "none";
        if (welcomeUser) welcomeUser.style.display = "inline";

        if (navUserName) {
            navUserName.textContent = user.full_name || "User";
        }

        if (logoutButton) logoutButton.style.display = "inline-block";

    } else {
        if (loginButton) loginButton.style.display = "inline-block";
        if (registerButton) registerButton.style.display = "inline-block";
        if (welcomeUser) welcomeUser.style.display = "none";
        if (logoutButton) logoutButton.style.display = "none";
        if (navUserName) navUserName.textContent = "";
    }
}
// =============================================
// 5. CHECK LOGIN STATUS
// =============================================

async function checkLoginStatus() {
    try {
        const response = await fetch("/api/auth/me", {
            method: "GET",
            credentials: "include"
        });

        const result = await response.json();

        if (response.ok && result.status === "success") {
            updateNavbar(result.user);
            await loadResumes();
        } else {
            updateNavbar(null);
        }

    } catch (error) {
        console.error("Session check error:", error);
        updateNavbar(null);
    }
}

// =============================================
// 6. LOGIN
// =============================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async event => {
        event.preventDefault();

        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;

        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({ email, password })
            });

            const result = await response.json();

            if (!response.ok || result.status !== "success") {
                throw new Error(result.message || "Login failed.");
            }

            updateNavbar(result.user);

            closeModal("loginModal");
            loginForm.reset();

            showToast("Welcome, " + result.user.full_name + "!");

            await loadResumes();

            // Continue the user's original Start Building action.
            if (pendingBuilderStart) {
                pendingBuilderStart = false;

                setTimeout(() => {
                    const templatesSection = document.getElementById("templates");

                    if (templatesSection) {
                        templatesSection.scrollIntoView({
                            behavior: "smooth",
                            block: "start"
                        });
                    }
                }, 300);
            }

        } catch (error) {
            console.error("Login error:", error);
            showToast(error.message || "Unable to login.");
        }
    });
}
// =============================================
// 7. LOGOUT
// =============================================

async function logoutUser() {
    try {
        const response = await fetch("/api/auth/logout", {
            method: "POST",
            credentials: "include"
        });

        const result = await response.json();

        if (!response.ok || result.status !== "success") {
            throw new Error(result.message || "Logout failed.");
        }

        updateNavbar(null);
        currentResumeId = null;

        await loadResumes();

        showToast("Logged out successfully!");

    } catch (error) {
        console.error("Logout error:", error);
        showToast(error.message || "Unable to logout.");
    }
}


// =============================================
// 8. REGISTER WITH EMAIL OTP VERIFICATION
// =============================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    const registerName = document.getElementById("registerName");
    const registerEmail = document.getElementById("registerEmail");
    const registerPassword = document.getElementById("registerPassword");

    const registerButton = registerForm.querySelector(
        'button[type="submit"], input[type="submit"]'
    );

    let otpSent = false;
    let resendInterval = null;
    let resendSeconds = 300;
    let registrationEmail = "";

    // Create OTP verification area.
    const otpSection = document.createElement("div");

    otpSection.id = "otpVerificationSection";
    otpSection.style.display = "none";
    otpSection.style.marginTop = "15px";

    otpSection.innerHTML = `
        <label for="registerOTP">Email Verification OTP</label>

        <input
            type="text"
            id="registerOTP"
            placeholder="Enter 6-digit OTP"
            maxlength="6"
            inputmode="numeric"
            autocomplete="one-time-code"
            style="width:100%; margin-top:8px;"
        >

        <p id="otpMessage" style="margin-top:8px;"></p>

        <button
            type="button"
            id="verifyOTPButton"
            class="btn-primary"
            style="width:100%; margin-top:10px;"
        >
            Verify OTP
        </button>

        <button
            type="button"
            id="resendOTPButton"
            class="btn-secondary"
            style="width:100%; margin-top:10px;"
            disabled
        >
            Resend OTP in 05:00
        </button>
    `;

    registerForm.appendChild(otpSection);

    const otpInput = otpSection.querySelector("#registerOTP");
    const otpMessage = otpSection.querySelector("#otpMessage");
    const verifyButton = otpSection.querySelector("#verifyOTPButton");
    const resendButton = otpSection.querySelector("#resendOTPButton");


    // =========================================
    // COUNTDOWN TIMER
    // =========================================

    function startResendTimer(seconds = 300) {

        clearInterval(resendInterval);

        resendSeconds = Math.max(0, Number(seconds) || 300);

        resendButton.disabled = true;

        function updateTimer() {

            const minutes = Math.floor(resendSeconds / 60);
            const remainingSeconds = resendSeconds % 60;

            resendButton.textContent =
                `Resend OTP in ${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;

            if (resendSeconds <= 0) {

                clearInterval(resendInterval);
                resendInterval = null;

                resendButton.disabled = false;
                resendButton.textContent = "Resend OTP";

                otpMessage.textContent =
                    "You can now request a new OTP.";

                otpMessage.style.color = "#2563eb";

                return;
            }

            resendSeconds--;
        }

        updateTimer();

        resendInterval = setInterval(updateTimer, 1000);
    }


    // =========================================
    // SHOW OTP VERIFICATION AREA
    // =========================================

    function showOTPSection() {

        otpSection.style.display = "block";

        registerName.disabled = true;
        registerEmail.disabled = true;
        registerPassword.disabled = true;

        if (registerButton) {
            registerButton.style.display = "none";
        }

        otpInput.focus();
    }


    // =========================================
    // RESET REGISTRATION FORM
    // =========================================

    function resetRegistration() {

        clearInterval(resendInterval);
        resendInterval = null;

        registerForm.reset();

        otpSent = false;
        registrationEmail = "";
        resendSeconds = 300;

        otpSection.style.display = "none";

        registerName.disabled = false;
        registerEmail.disabled = false;
        registerPassword.disabled = false;

        otpInput.value = "";

        otpMessage.textContent = "";

        verifyButton.disabled = false;
        verifyButton.textContent = "Verify OTP";

        resendButton.disabled = true;
        resendButton.textContent = "Resend OTP in 05:00";

        if (registerButton) {
            registerButton.style.display = "";
            registerButton.disabled = false;
            registerButton.textContent = "Send OTP";
        }
    }


    // =========================================
    // STAGE 1: SEND OTP
    // =========================================

    registerForm.addEventListener("submit", async event => {

        event.preventDefault();

        if (otpSent) return;

        const full_name = registerName.value.trim();
        const email = registerEmail.value.trim();
        const password = registerPassword.value;

        if (!full_name || !email || !password) {
            showToast("Please fill in all registration fields.");
            return;
        }

        if (password.length < 8) {
            showToast("Password must contain at least 8 characters.");
            return;
        }

        try {

            if (registerButton) {
                registerButton.disabled = true;
                registerButton.textContent = "Sending OTP...";
            }

            const response = await fetch("/api/auth/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    full_name,
                    email,
                    password
                })
            });

            const result = await response.json();

            if (!response.ok || result.status !== "success") {
                throw new Error(
                    result.message || "Could not send OTP."
                );
            }

            otpSent = true;
            registrationEmail = email;

            showOTPSection();

            otpMessage.textContent =
                "OTP sent successfully! Please check your email. The OTP is valid for 5 minutes.";

            otpMessage.style.color = "green";

            startResendTimer(300);

            showToast("OTP sent successfully!");

        } catch (error) {

            console.error("OTP sending error:", error);

            showToast(error.message || "Unable to send OTP.");

        } finally {

            if (registerButton && !otpSent) {
                registerButton.disabled = false;
                registerButton.textContent = "Send OTP";
            }
        }
    });


    // =========================================
    // STAGE 2: VERIFY OTP
    // =========================================

    verifyButton.addEventListener("click", async () => {

        const otp = otpInput.value.trim();

        if (!/^\d{6}$/.test(otp)) {

            otpMessage.textContent =
                "Please enter a valid 6-digit OTP.";

            otpMessage.style.color = "red";

            return;
        }

        try {

            verifyButton.disabled = true;
            verifyButton.textContent = "Verifying...";

            const response = await fetch("/api/auth/verify-otp", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    email: registrationEmail,
                    otp: otp
                })
            });

            const result = await response.json();

            if (!response.ok || result.status !== "success") {
                throw new Error(
                    result.message || "Invalid or expired OTP."
                );
            }

            // Registration successful.
            clearInterval(resendInterval);
            resendInterval = null;

            showToast("Email verified! Registration successful.");

            resetRegistration();

            closeModal("registerModal");
            openModal("loginModal");

        } catch (error) {

            console.error("OTP verification error:", error);

            otpMessage.textContent =
                error.message || "Incorrect OTP. Please try again.";

            otpMessage.style.color = "red";

            otpInput.value = "";
            otpInput.focus();

        } finally {

            verifyButton.disabled = false;
            verifyButton.textContent = "Verify OTP";
        }
    });


    // =========================================
    // STAGE 3: RESEND OTP
    // =========================================

    resendButton.addEventListener("click", async () => {

        if (resendButton.disabled || !otpSent) return;

        try {

            resendButton.disabled = true;
            resendButton.textContent = "Sending OTP...";

            const response = await fetch("/api/auth/resend-otp", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    email: registrationEmail
                })
            });

            const result = await response.json();

            if (!response.ok || result.status !== "success") {

                // Respect the remaining cooldown returned by backend.
                if (result.retry_after) {
                    startResendTimer(result.retry_after);
                } else {
                    resendButton.disabled = false;
                    resendButton.textContent = "Resend OTP";
                }

                throw new Error(
                    result.message || "Could not resend OTP."
                );
            }

            otpInput.value = "";

            otpMessage.textContent =
                "A new OTP has been sent to your email. Your previous OTP is no longer valid.";

            otpMessage.style.color = "green";

            startResendTimer(300);

            showToast("New OTP sent successfully!");

        } catch (error) {

            console.error("Resend OTP error:", error);

            otpMessage.textContent =
                error.message || "Could not resend OTP.";

            otpMessage.style.color = "red";
        }
    });


    // =========================================
    // ONLY ALLOW NUMBERS IN OTP INPUT
    // =========================================

    otpInput.addEventListener("input", () => {

        otpInput.value = otpInput.value
            .replace(/\D/g, "")
            .slice(0, 6);
    });

}
// =============================================
// FORGOT PASSWORD
// OTP VERIFICATION AND PASSWORD RESET
// =============================================

const forgotPasswordForm = document.getElementById("forgotPasswordForm");
const forgotOtpForm = document.getElementById("forgotOtpForm");
const resetPasswordForm = document.getElementById("resetPasswordForm");

const forgotEmailInput = document.getElementById("forgotEmail");
const forgotOTPInput = document.getElementById("forgotOTP");

const forgotOtpSection = document.getElementById("forgotOtpSection");
const resetPasswordSection = document.getElementById("resetPasswordSection");

const forgotPasswordMessage = document.getElementById("forgotPasswordMessage");

const sendResetOTPButton = document.getElementById("sendResetOTPButton");
const verifyResetOTPButton = document.getElementById("verifyResetOTPButton");
const updatePasswordButton = document.getElementById("updatePasswordButton");

let resetEmail = "";
let resetToken = "";


// =============================================
// HELPER: SHOW PASSWORD RESET MESSAGE
// =============================================

function showResetMessage(message, color = "red") {

    if (!forgotPasswordMessage) return;

    forgotPasswordMessage.textContent = message;
    forgotPasswordMessage.style.color = color;
}


// =============================================
// HELPER: RESET FORGOT PASSWORD FORM
// =============================================

function resetForgotPasswordForm() {

    if (forgotPasswordForm) {
        forgotPasswordForm.reset();
        forgotPasswordForm.style.display = "block";
    }

    if (forgotOtpForm) {
        forgotOtpForm.reset();
    }

    if (resetPasswordForm) {
        resetPasswordForm.reset();
    }

    if (forgotOtpSection) {
        forgotOtpSection.style.display = "none";
    }

    if (resetPasswordSection) {
        resetPasswordSection.style.display = "none";
    }

    if (forgotPasswordMessage) {
        forgotPasswordMessage.textContent = "";
    }

    resetEmail = "";
    resetToken = "";
}


// =============================================
// STEP 1: SEND PASSWORD RESET OTP
// =============================================

if (forgotPasswordForm) {

    forgotPasswordForm.addEventListener("submit", async event => {

        event.preventDefault();

        const email = forgotEmailInput.value.trim();

        if (!email) {
            showResetMessage("Please enter your email address.");
            return;
        }

        try {

            sendResetOTPButton.disabled = true;
            sendResetOTPButton.textContent = "Sending OTP...";

            const response = await fetch("/api/auth/forgot-password", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({ email })
            });

            const result = await response.json();

            if (!response.ok || result.status !== "success") {
                throw new Error(
                    result.message || "Could not send password reset OTP."
                );
            }

            resetEmail = email;
            resetToken = "";

            forgotPasswordForm.style.display = "none";

            forgotOtpSection.style.display = "block";

            showResetMessage(
                "If an account exists for this email, an OTP has been sent. Please check your inbox.",
                "green"
            );

            forgotOTPInput.focus();

            showToast("Password reset OTP requested!");

        } catch (error) {

            console.error("Forgot password error:", error);

            showResetMessage(
                error.message || "Unable to send OTP."
            );

        } finally {

            sendResetOTPButton.disabled = false;

            sendResetOTPButton.innerHTML =
                '<i class="fa-solid fa-envelope"></i> Send OTP';
        }
    });
}


// =============================================
// STEP 2: ALLOW ONLY SIX DIGITS
// =============================================

if (forgotOTPInput) {

    forgotOTPInput.addEventListener("input", () => {

        forgotOTPInput.value = forgotOTPInput.value
            .replace(/\D/g, "")
            .slice(0, 6);
    });
}


// =============================================
// STEP 3: VERIFY PASSWORD RESET OTP
// =============================================

if (forgotOtpForm) {

    forgotOtpForm.addEventListener("submit", async event => {

        event.preventDefault();

        const otp = forgotOTPInput.value.trim();

        if (!/^\d{6}$/.test(otp)) {

            showResetMessage(
                "Please enter a valid 6-digit OTP."
            );

            return;
        }

        if (!resetEmail) {

            showResetMessage(
                "Please request a password reset OTP first."
            );

            return;
        }

        try {

            verifyResetOTPButton.disabled = true;
            verifyResetOTPButton.textContent = "Verifying...";

            const response = await fetch("/api/auth/verify-reset-otp", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    email: resetEmail,
                    otp: otp
                })
            });

            const result = await response.json();

            if (!response.ok || result.status !== "success") {

                throw new Error(
                    result.message || "Invalid or expired OTP."
                );
            }

            if (!result.reset_token) {
                throw new Error("Reset token was not received from the server.");
            }

            // Save the temporary reset token.
            resetToken = result.reset_token;

            // Hide OTP form and show new password form.
            forgotOtpSection.style.display = "none";

            resetPasswordSection.style.display = "block";

            showResetMessage(
                "Email verified successfully! Enter your new password.",
                "green"
            );

            document.getElementById("resetNewPassword").focus();

            showToast("OTP verified successfully!");

        } catch (error) {

            console.error("Reset OTP verification error:", error);

            showResetMessage(
                error.message || "OTP verification failed."
            );

            forgotOTPInput.value = "";
            forgotOTPInput.focus();

        } finally {

            verifyResetOTPButton.disabled = false;
            verifyResetOTPButton.textContent = "Verify OTP";
        }
    });
}


// =============================================
// STEP 4: UPDATE PASSWORD
// =============================================

if (resetPasswordForm) {

    resetPasswordForm.addEventListener("submit", async event => {

        event.preventDefault();

        const newPassword =
            document.getElementById("resetNewPassword").value;

        const confirmPassword =
            document.getElementById("resetConfirmPassword").value;


        // Validate password length.
        if (newPassword.length < 8) {

            showResetMessage(
                "Password must contain at least 8 characters."
            );

            return;
        }


        // Validate password confirmation.
        if (newPassword !== confirmPassword) {

            showResetMessage(
                "Passwords do not match. Please try again."
            );

            return;
        }


        // Check reset token.
        if (!resetToken || !resetEmail) {

            showResetMessage(
                "Your password reset session has expired. Please request a new OTP."
            );

            return;
        }


        try {

            updatePasswordButton.disabled = true;
            updatePasswordButton.textContent = "Updating Password...";

            const response = await fetch("/api/auth/reset-password", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    email: resetEmail,
                    reset_token: resetToken,
                    new_password: newPassword,
                    confirm_password: confirmPassword
                })
            });

            const result = await response.json();

            if (!response.ok || result.status !== "success") {

                throw new Error(
                    result.message || "Could not update password."
                );
            }


            // Password successfully updated.
            const registeredEmail = resetEmail;

            showResetMessage(
                "Password updated successfully!",
                "green"
            );

            showToast("Password changed successfully!");


            // Reset all password reset data.
            resetForgotPasswordForm();


            // Close forgot password modal.
            closeModal("forgotPasswordModal");


            // Open login modal.
            openModal("loginModal");


            // Prefill the email for convenient login.
            const loginEmail = document.getElementById("loginEmail");

            const loginPassword = document.getElementById("loginPassword");

            if (loginEmail) {
                loginEmail.value = registeredEmail;
            }

            if (loginPassword) {
                loginPassword.value = "";
            }

        } catch (error) {

            console.error("Password update error:", error);

            showResetMessage(
                error.message || "Unable to update password."
            );

        } finally {

            if (resetPasswordSection.style.display !== "none") {
                updatePasswordButton.disabled = false;
                updatePasswordButton.textContent = "Update Password";
            }
        }
    });
}


// =============================================
// RESET FORM WHEN FORGOT MODAL IS CLOSED
// =============================================

const forgotPasswordModal = document.getElementById("forgotPasswordModal");

if (forgotPasswordModal) {

    const forgotModalCloseButtons = forgotPasswordModal.querySelectorAll(
        ".modal-close"
    );

    forgotModalCloseButtons.forEach(button => {

        button.addEventListener("click", () => {
            resetForgotPasswordForm();
        });
    });

    forgotPasswordModal.addEventListener("click", event => {

        if (event.target === forgotPasswordModal) {
            resetForgotPasswordForm();
        }
    });
}
// =============================================
// 9. RESUME BUILDER
// =============================================

const builderSection = document.getElementById("builderSection");

let currentResumeId = null;
let selectedTemplate = "modern";
let profilePhotoData = null;


// Scroll to template selection after login.

function startBuilder() {

    if (!isUserLoggedIn) {

        pendingBuilderStart = true;

        openModal("loginModal");

        showToast("Please login first to build your resume.");

        return;
    }

    const templatesSection = document.getElementById("templates");

    if (!templatesSection) {
        showToast("Template section not found.");
        return;
    }

    templatesSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


// Open the actual resume editor.

function openBuilder() {

    if (!isUserLoggedIn) {
        showToast("Please login first.");
        openModal("loginModal");
        return;
    }

    if (!builderSection) {
        showToast("Resume builder section not found.");
        return;
    }

    builderSection.classList.remove("hidden");

    updateProfilePhotoVisibility();
    goToStep(1);

    builderSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


// Show or hide profile photo according to template.

function updateProfilePhotoVisibility() {

    const photoGroup = document.getElementById("profilePhotoGroup");

    if (photoGroup) {
        photoGroup.style.display =
            selectedTemplate === "modern" ? "block" : "none";
    }
}


// Close the resume editor.

function closeBuilder() {

    if (!builderSection) return;

    builderSection.classList.add("hidden");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}
// =============================================
// 10. BUILDER STEPS
// =============================================

function goToStep(step) {

    document.querySelectorAll(".builder-panel").forEach(panel => {
        panel.classList.remove("active");
    });

    const selectedStep = document.getElementById("builderStep" + step);

    if (selectedStep) {
        selectedStep.classList.add("active");
    }

    document.querySelectorAll(".progress-step").forEach(progress => {
        const stepNumber = Number(progress.dataset.step);

        progress.classList.remove("active", "completed");

        if (stepNumber === step) {
            progress.classList.add("active");
        }

        if (stepNumber < step) {
            progress.classList.add("completed");
        }
    });

    if (builderSection && !builderSection.classList.contains("hidden")) {
        builderSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}


// =============================================
// 11. TEMPLATE SELECTION
// =============================================

function selectTemplate(template) {

    const allowedTemplates = ["modern", "classic", "minimal"];
    const selected = String(template).toLowerCase();

    if (!allowedTemplates.includes(selected)) {
        showToast("Invalid resume template.");
        return;
    }

    selectedTemplate = selected;

    const templateLabel = document.getElementById("selectedTemplateLabel");

    if (templateLabel) {
        templateLabel.textContent =
            selectedTemplate.charAt(0).toUpperCase() +
            selectedTemplate.slice(1);
    }

    updateProfilePhotoVisibility();

    openBuilder();

    showToast(selectedTemplate + " template selected!");
}

// =============================================
// 13. PROFILE PHOTO HANDLING
// =============================================

const profilePhotoInput = document.getElementById("profilePhoto");

if (profilePhotoInput) {

    profilePhotoInput.addEventListener("change", function () {

        const file = this.files[0];

        if (!file) {
            profilePhotoData = null;
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            showToast("Please select a JPG, PNG or WebP image.");

            this.value = "";
            profilePhotoData = null;
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            showToast("Image size should be less than 5 MB.");

            this.value = "";
            profilePhotoData = null;
            return;
        }

        const reader = new FileReader();

        reader.onload = function (event) {
            profilePhotoData = event.target.result;
            showToast("Profile photo uploaded successfully!");
        };

        reader.onerror = function () {
            showToast("Could not read the selected image.");
            profilePhotoData = null;
        };

        reader.readAsDataURL(file);
    });
}


// =============================================
// 14. GET RESUME DATA
// =============================================

function getResumeData() {

    return {
        fullName: document.getElementById("fullName")?.value.trim() || "",
        jobTitle: document.getElementById("jobTitle")?.value.trim() || "",
        email: document.getElementById("resumeEmail")?.value.trim() || "",
        phone: document.getElementById("resumePhone")?.value.trim() || "",
        location: document.getElementById("resumeLocation")?.value.trim() || "",
        linkedin: document.getElementById("linkedin")?.value.trim() || "",
        portfolio: document.getElementById("portfolio")?.value.trim() || "",
        targetRole: document.getElementById("targetRole")?.value.trim() || "",
        summary: document.getElementById("summary")?.value.trim() || "",
        education: document.getElementById("education")?.value.trim() || "",
        skills: document.getElementById("skills")?.value.trim() || "",
        experience: document.getElementById("experience")?.value.trim() || "",
        projects: document.getElementById("projects")?.value.trim() || "",
        certifications: document.getElementById("certifications")?.value.trim() || "",
        template: selectedTemplate,
        profilePhoto: selectedTemplate === "modern" ? profilePhotoData : null
    };
}


// =============================================
// 15. PREPARE API DATA
// =============================================

function prepareResumeData(data) {

    return {
        full_name: data.fullName,
        job_title: data.jobTitle,
        email: data.email,
        phone: data.phone,
        location: data.location,
        linkedin: data.linkedin,
        portfolio: data.portfolio,
        target_role: data.targetRole,
        summary: data.summary,
        education: data.education,
        skills: data.skills,
        experience: data.experience,
        projects: data.projects,
        certifications: data.certifications,
        template: data.template
    };
}


// =============================================
// 16. SAVE OR UPDATE RESUME
// =============================================

async function saveResume(data) {

    const method = currentResumeId ? "PUT" : "POST";

    const url = currentResumeId
        ? `/api/resumes/${currentResumeId}`
        : "/api/resumes";

    const response = await fetch(url, {
        method,
        headers: {
            "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify(prepareResumeData(data))
    });

    const result = await response.json();

    if (!response.ok || result.status !== "success") {
        throw new Error(result.message || "Could not save resume.");
    }

    if (method === "POST") {
        currentResumeId =
            result.resume_id ||
            result.resume?.id ||
            result.id ||
            null;
    }

    return result;
}


// =============================================
// 17. PROCESS AND SAVE RESUME
// =============================================


async function processResume() {

    const resumeForm = document.getElementById("resumeForm");

    if (!resumeForm) {
        showToast("Resume form not found.");
        return;
    }

    if (!resumeForm.reportValidity()) return;

    const formData = getResumeData();
    const resumeData = prepareResumeData(formData);

    const generateButton = document.querySelector(
        "#builderStep1 .builder-footer .btn-primary"
    );

    const progressBar = document.getElementById("processingBar");
    const status = document.getElementById("processingStatus");

    if (!generateButton || !progressBar || !status) {
        showToast("Builder elements are missing.");
        return;
    }

    generateButton.disabled = true;
    generateButton.textContent = "Generating Resume...";

    try {

        goToStep(2);

        progressBar.style.width = "10%";
        status.textContent = "Saving your resume...";

        // STEP 1: Save resume in MySQL
        const savedResume = await saveResume(formData);

        console.log("Resume saved:", savedResume);

        progressBar.style.width = "40%";
        status.textContent = "AI is analyzing your resume...";

        // STEP 2: Get real AI ATS analysis
        const response = await fetch("/api/ai/analyze", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",
            body: JSON.stringify(resumeData)
        });

        const result = await response.json();

        if (!response.ok || result.status !== "success") {
            throw new Error(result.message || "AI analysis failed.");
        }

        const analysis = result.data;

        console.log("AI ATS Analysis:", analysis);

        progressBar.style.width = "80%";
        status.textContent = "Preparing your ATS report...";

        // STEP 3: Update ATS scores
        document.getElementById("atsScore").textContent =
            analysis.overall_score;

        document.getElementById("keywordScore").textContent =
            analysis.keyword_match + "%";

        document.getElementById("structureScore").textContent =
            analysis.structure_score + "%";

        document.getElementById("readabilityScore").textContent =
            analysis.readability_score + "%";

        document.getElementById("atsDescription").textContent =
            analysis.description;

        // STEP 4: Display AI suggestions safely
        const suggestionsList = document.getElementById("atsSuggestions");

        suggestionsList.innerHTML = "";

        analysis.suggestions.forEach(function (suggestion) {

            const li = document.createElement("li");

            li.textContent = suggestion;

            suggestionsList.appendChild(li);

        });

        progressBar.style.width = "100%";
        status.textContent = "Your resume analysis is ready!";

        // STEP 5: Show result page
        goToStep(3);

        await loadResumes();

        showToast("AI resume analysis completed!");

    } catch (error) {

        console.error("Resume generation error:", error);

        showToast(error.message || "Failed to generate resume.");

        goToStep(1);

    } finally {

        generateButton.disabled = false;

        generateButton.innerHTML =
            'Generate My Resume <i class="fa-solid fa-wand-magic-sparkles"></i>';

    }
}

// =============================================
// 18. ATS SCORE DEMO
// =============================================

function generateATSScore() {

    const formData = getResumeData();

    let score = 30;

    if (formData.fullName) score += 5;
    if (formData.jobTitle) score += 5;
    if (formData.summary.length > 50) score += 10;
    if (formData.education.length > 20) score += 10;
    if (formData.skills.length > 20) score += 10;
    if (formData.projects.length > 20) score += 10;
    if (formData.experience.length > 20) score += 10;
    if (formData.certifications.length > 10) score += 5;

    score = Math.min(score, 95);

    const atsScore = document.getElementById("atsScore");
    const keywordScore = document.getElementById("keywordScore");
    const structureScore = document.getElementById("structureScore");
    const readabilityScore = document.getElementById("readabilityScore");
    const atsDescription = document.getElementById("atsDescription");

    if (atsScore) atsScore.textContent = score;

    if (keywordScore) {
        keywordScore.textContent = Math.min(score + 2, 100) + "%";
    }

    if (structureScore) {
        structureScore.textContent = Math.min(score + 5, 100) + "%";
    }

    if (readabilityScore) {
        readabilityScore.textContent = Math.max(0, score - 3) + "%";
    }

    let description;

    if (score >= 80) {
        description =
            "Your resume looks strong in this demo. Improve it further by tailoring it to the job description.";
    } else if (score >= 60) {
        description =
            "Your resume has a good foundation. Add more relevant keywords and measurable achievements.";
    } else {
        description =
            "Your resume needs improvement. Add more details, skills, projects, and professional achievements.";
    }

    if (atsDescription) {
        atsDescription.textContent = description;
    }
}


// =============================================
// 19. LOAD EXTERNAL LIBRARIES
// =============================================

const externalLibraryPromises = {};

function loadExternalLibrary(src, libraryName) {

    if (
        libraryName === "jspdf" &&
        window.jspdf?.jsPDF
    ) {
        return Promise.resolve();
    }

    if (
        libraryName === "docx" &&
        window.docx?.Document &&
        window.docx?.Packer
    ) {
        return Promise.resolve();
    }

    if (externalLibraryPromises[libraryName]) {
        return externalLibraryPromises[libraryName];
    }

    externalLibraryPromises[libraryName] = new Promise((resolve, reject) => {

        const script = document.createElement("script");

        script.src = src;
        script.async = true;

        script.onload = () => {

            let libraryLoaded = false;

            if (libraryName === "jspdf") {
                libraryLoaded = !!window.jspdf?.jsPDF;
            }

            if (libraryName === "docx") {
                libraryLoaded = !!(
                    window.docx?.Document &&
                    window.docx?.Packer
                );
            }

            if (!libraryLoaded) {

                delete externalLibraryPromises[libraryName];

                reject(
                    new Error(
                        libraryName.toUpperCase() +
                        " library loaded but did not initialize."
                    )
                );

                return;
            }

            resolve();
        };

        script.onerror = () => {

            delete externalLibraryPromises[libraryName];

            script.remove();

            reject(
                new Error(
                    "Could not load " +
                    libraryName.toUpperCase() +
                    " library. Check your internet connection or CDN access."
                )
            );
        };

        document.head.appendChild(script);
    });

    return externalLibraryPromises[libraryName];
}


// =============================================
// 20. IMAGE HELPERS FOR DOWNLOADS
// =============================================

function loadImageFromData(dataUrl) {

    return new Promise((resolve, reject) => {

        const image = new Image();

        image.onload = () => resolve(image);

        image.onerror = () => {
            reject(new Error("Could not load profile photo."));
        };

        image.src = dataUrl;
    });
}


// Prepare circular profile photo.

async function preparePhotoForDownload(dataUrl) {

    if (!dataUrl) return null;

    const image = await loadImageFromData(dataUrl);

    const size = 600;

    const canvas = document.createElement("canvas");

    canvas.width = size;
    canvas.height = size;

    const context = canvas.getContext("2d");

    if (!context) {
        throw new Error("Could not prepare profile photo.");
    }

    context.beginPath();
    context.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    context.closePath();
    context.clip();

    const imageRatio = image.naturalWidth / image.naturalHeight;

    let sourceWidth;
    let sourceHeight;
    let sourceX;
    let sourceY;

    if (imageRatio > 1) {

        sourceHeight = image.naturalHeight;
        sourceWidth = sourceHeight;

        sourceX = (image.naturalWidth - sourceWidth) / 2;
        sourceY = 0;

    } else {

        sourceWidth = image.naturalWidth;
        sourceHeight = sourceWidth;

        sourceX = 0;
        sourceY = (image.naturalHeight - sourceHeight) / 2;
    }

    context.drawImage(
        image,
        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,
        0,
        0,
        size,
        size
    );

    return {
        data: canvas.toDataURL("image/png"),
        width: size,
        height: size
    };
}


// Calculate image dimensions without stretching.

function fitImage(width, height, maxWidth, maxHeight) {

    const ratio = Math.min(
        maxWidth / width,
        maxHeight / height
    );

    return {
        width: width * ratio,
        height: height * ratio
    };
}


// Convert PNG data URL to bytes for DOCX.

function dataUrlToUint8Array(dataUrl) {

    const base64 = dataUrl.split(",")[1];
    const binary = atob(base64);

    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }

    return bytes;
}


// =============================================
// 21. DOWNLOAD RESUME - PDF + WORD
// THREE TEMPLATES: MODERN, CLASSIC, MINIMAL
// =============================================

async function downloadResume(format) {

    const data = getResumeData();

    const fileBase = (data.fullName || "my-resume")
        .trim()
        .replace(/[^a-z0-9-]+/gi, "-")
        .replace(/-+/g, "-");

    try {

        // =====================================
        // PDF DOWNLOAD
        // =====================================

        if (format === "pdf") {

            await loadExternalLibrary(
                "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
                "jspdf"
            );

            const { jsPDF } = window.jspdf;

            const pdf = new jsPDF({
                orientation: "portrait",
                unit: "mm",
                format: "a4"
            });

            const W = 210;
            const H = 297;
            const margin = 15;

            const navy = [24, 43, 75];
            const purple = [99, 91, 255];
            const green = [48, 112, 96];
            const black = [35, 35, 35];
            const grey = [95, 95, 95];

            let photo = null;

            if (data.template === "modern" && data.profilePhoto) {
                photo = await preparePhotoForDownload(data.profilePhoto);
            }

            // =================================
            // COMMON PDF HELPERS
            // =================================

            function writeText(text, x, y, maxWidth, options = {}) {

                const fontSize = options.fontSize || 9;
                const lineHeight = options.lineHeight || 4.5;

                pdf.setFont(
                    options.font || "helvetica",
                    options.bold ? "bold" : "normal"
                );

                pdf.setFontSize(fontSize);

                pdf.setTextColor(
                    ...(options.color || black)
                );

                const lines = pdf.splitTextToSize(
                    String(text || ""),
                    maxWidth
                );

                pdf.text(lines, x, y);

                return y + lines.length * lineHeight;
            }

            function drawSectionHeading(title, x, y, width, color) {

                pdf.setFont("helvetica", "bold");
                pdf.setFontSize(11);
                pdf.setTextColor(...color);

                pdf.text(title.toUpperCase(), x, y);

                pdf.setDrawColor(...color);
                pdf.setLineWidth(0.35);

                pdf.line(x, y + 2, x + width, y + 2);

                return y + 9;
            }


            // =================================
            // MODERN TEMPLATE
            // =================================

            function createModernPDF() {

                const sidebarWidth = 59;
                const contentX = 72;
                const contentWidth = 123;

                let y = 20;
                let sideY = 0;

                function drawSidebar() {

                    pdf.setFillColor(...navy);
                    pdf.rect(0, 0, sidebarWidth, H, "F");

                    if (photo) {

                        const size = 27;

                        const photoX = (sidebarWidth - size) / 2;
                        const photoY = 13;

                        pdf.setDrawColor(255, 255, 255);
                        pdf.setLineWidth(0.8);

                        pdf.circle(
                            photoX + size / 2,
                            photoY + size / 2,
                            size / 2 + 0.5
                        );

                        pdf.addImage(
                            photo.data,
                            "PNG",
                            photoX,
                            photoY,
                            size,
                            size
                        );

                        sideY = 48;

                    } else {
                        sideY = 22;
                    }

                    pdf.setFont("helvetica", "bold");
                    pdf.setFontSize(9);
                    pdf.setTextColor(255, 255, 255);

                    pdf.text("CONTACT", 9, sideY);

                    sideY += 7;

                    const contactItems = [
                        data.email,
                        data.phone,
                        data.location,
                        data.linkedin,
                        data.portfolio
                    ].filter(Boolean);

                    contactItems.forEach(item => {

                        const lines = pdf.splitTextToSize(item, 41);

                        if (sideY + lines.length * 3.5 > H - 12) {
                            return;
                        }

                        pdf.setFont("helvetica", "normal");
                        pdf.setFontSize(7);
                        pdf.setTextColor(225, 232, 245);

                        pdf.text(lines, 9, sideY);

                        sideY += lines.length * 3.5 + 3;
                    });

                    sideY += 5;

                    pdf.setFont("helvetica", "bold");
                    pdf.setFontSize(9);
                    pdf.setTextColor(255, 255, 255);

                    pdf.text("CORE SKILLS", 9, sideY);

                    sideY += 7;

                    const skillLines = (data.skills || "")
                        .split(/\r?\n|,/)
                        .filter(Boolean);

                    skillLines.forEach(skill => {

                        if (sideY > H - 12) return;

                        sideY = writeText(
                            "• " + skill.trim(),
                            9,
                            sideY,
                            41,
                            {
                                fontSize: 7,
                                lineHeight: 3.5,
                                color: [225, 232, 245]
                            }
                        ) + 2;
                    });

                    if (data.education) {

                        sideY += 5;

                        pdf.setFont("helvetica", "bold");
                        pdf.setFontSize(9);
                        pdf.setTextColor(255, 255, 255);

                        pdf.text("EDUCATION", 9, sideY);

                        sideY += 7;

                        sideY = writeText(
                            data.education,
                            9,
                            sideY,
                            41,
                            {
                                fontSize: 7,
                                lineHeight: 3.5,
                                color: [225, 232, 245]
                            }
                        );
                    }
                }

                function newModernPage() {
                    pdf.addPage();
                    drawSidebar();
                    y = 22;
                }

                drawSidebar();

                pdf.setFont("helvetica", "bold");
                pdf.setFontSize(23);
                pdf.setTextColor(...navy);

                const nameLines = pdf.splitTextToSize(
                    data.fullName || "Your Name",
                    contentWidth
                );

                pdf.text(nameLines, contentX, y);

                y += nameLines.length * 9 + 1;

                if (data.jobTitle) {

                    pdf.setFont("helvetica", "normal");
                    pdf.setFontSize(11);
                    pdf.setTextColor(...purple);

                    pdf.text(data.jobTitle, contentX, y);

                    y += 9;
                }

                const modernSections = [
                    ["PROFILE", data.summary],
                    ["EXPERIENCE", data.experience],
                    ["PROJECTS", data.projects],
                    ["CERTIFICATIONS", data.certifications]
                ];

                modernSections.forEach(([heading, value]) => {

                    if (!value || !value.trim()) return;

                    if (y > H - 35) {
                        newModernPage();
                    }

                    y = drawSectionHeading(
                        heading,
                        contentX,
                        y,
                        contentWidth,
                        purple
                    );

                    const lines = pdf.splitTextToSize(
                        value.trim(),
                        contentWidth
                    );

                    const needed = lines.length * 4.5 + 9;

                    if (y + needed > H - 15) {

                        newModernPage();

                        y = drawSectionHeading(
                            heading,
                            contentX,
                            y,
                            contentWidth,
                            purple
                        );
                    }

                    y = writeText(
                        value.trim(),
                        contentX,
                        y,
                        contentWidth,
                        {
                            fontSize: 9,
                            lineHeight: 4.5,
                            color: black
                        }
                    ) + 9;
                });
            }


            // =================================
            // CLASSIC TEMPLATE
            // =================================

            function createClassicPDF() {

                let y = 20;

                const contentWidth = W - margin * 2;

                // Classic header

                pdf.setFont("times", "bold");
                pdf.setFontSize(23);
                pdf.setTextColor(...black);

                const nameLines = pdf.splitTextToSize(
                    data.fullName || "Your Name",
                    contentWidth
                );

                pdf.text(
                    nameLines,
                    W / 2,
                    y,
                    { align: "center" }
                );

                y += nameLines.length * 9 + 2;

                if (data.jobTitle) {

                    pdf.setFont("times", "normal");
                    pdf.setFontSize(12);
                    pdf.setTextColor(...grey);

                    pdf.text(
                        data.jobTitle,
                        W / 2,
                        y,
                        { align: "center" }
                    );

                    y += 8;
                }

                // Contact details

                const contact = [
                    data.email,
                    data.phone,
                    data.location,
                    data.linkedin,
                    data.portfolio
                ].filter(Boolean).join(" | ");

                if (contact) {

                    pdf.setFont("times", "normal");
                    pdf.setFontSize(8.5);
                    pdf.setTextColor(...grey);

                    const contactLines = pdf.splitTextToSize(
                        contact,
                        contentWidth
                    );

                    pdf.text(
                        contactLines,
                        W / 2,
                        y,
                        { align: "center" }
                    );

                    y += contactLines.length * 4 + 5;
                }

                // Header separator

                pdf.setDrawColor(100, 100, 100);
                pdf.setLineWidth(0.5);

                pdf.line(
                    margin,
                    y,
                    W - margin,
                    y
                );

                y += 10;

                // IMPORTANT: Define Classic sections here.

                const classicSections = [
                    ["PROFESSIONAL SUMMARY", data.summary],
                    ["WORK EXPERIENCE", data.experience],
                    ["EDUCATION", data.education],
                    ["PROJECTS", data.projects],
                    ["SKILLS", data.skills],
                    ["CERTIFICATIONS", data.certifications]
                ];

                // Process Classic sections.

                classicSections.forEach(([heading, value]) => {

                    if (!value || !value.trim()) return;

                    if (y > H - 30) {
                        pdf.addPage();
                        y = 20;
                    }

                    // Section heading

                    pdf.setFont("times", "bold");
                    pdf.setFontSize(11);
                    pdf.setTextColor(...black);

                    pdf.text(heading, margin, y);

                    y += 5;

                    // Section content

                    const contentLines = value
                        .split(/\r?\n/)
                        .map(line => line.trim())
                        .filter(Boolean);

                    contentLines.forEach(line => {

                        const isBullet = /^[-•*]\s*/.test(line);

                        const text = isBullet
                            ? line.replace(/^[-•*]\s*/, "")
                            : line;

                        const indent = isBullet ? 5 : 0;

                        const textX = margin + indent;

                        const textWidth =
                            contentWidth - indent - (isBullet ? 3 : 0);

                        pdf.setFont("times", "normal");
                        pdf.setFontSize(9.5);
                        pdf.setTextColor(...black);

                        const lines = pdf.splitTextToSize(
                            text,
                            textWidth
                        );

                        const requiredHeight = lines.length * 4.2;

                        // Page break

                        if (y + requiredHeight > H - 15) {

                            pdf.addPage();

                            y = 20;
                        }

                        if (isBullet) {
                            pdf.text("•", margin + 1, y);
                        }

                        pdf.text(
                            lines,
                            textX + (isBullet ? 3 : 0),
                            y
                        );

                        y += requiredHeight + 1;
                    });

                    y += 3;

                    // Section separator

                    pdf.setDrawColor(210, 210, 210);
                    pdf.setLineWidth(0.15);

                    pdf.line(
                        margin,
                        y,
                        W - margin,
                        y
                    );

                    y += 5;
                });
            }


            // =================================
            // MINIMAL TEMPLATE
            // =================================

            function createMinimalPDF() {

                let y = 25;

                pdf.setFont("helvetica", "bold");
                pdf.setFontSize(25);
                pdf.setTextColor(...black);

                pdf.text(
                    data.fullName || "Your Name",
                    margin,
                    y
                );

                y += 9;

                if (data.jobTitle) {

                    pdf.setFont("helvetica", "normal");
                    pdf.setFontSize(11);
                    pdf.setTextColor(...green);

                    pdf.text(data.jobTitle, margin, y);

                    y += 8;
                }

                const contact = [
                    data.email,
                    data.phone,
                    data.location,
                    data.linkedin,
                    data.portfolio
                ].filter(Boolean).join(" | ");

                if (contact) {

                    y = writeText(
                        contact,
                        margin,
                        y,
                        W - margin * 2,
                        {
                            fontSize: 8,
                            lineHeight: 4,
                            color: grey
                        }
                    ) + 7;
                }

                pdf.setDrawColor(...green);
                pdf.setLineWidth(0.7);

                pdf.line(
                    margin,
                    y,
                    W - margin,
                    y
                );

                y += 13;

                const minimalSections = [
                    ["ABOUT", data.summary],
                    ["EXPERIENCE", data.experience],
                    ["SELECTED PROJECTS", data.projects],
                    [
                        "SKILLS & EDUCATION",
                        [data.skills, data.education]
                            .filter(Boolean)
                            .join("\n\n")
                    ],
                    ["CERTIFICATIONS", data.certifications]
                ];

                minimalSections.forEach(([heading, value]) => {

                    if (!value || !value.trim()) return;

                    if (y > H - 35) {
                        pdf.addPage();
                        y = 24;
                    }

                    pdf.setFont("helvetica", "bold");
                    pdf.setFontSize(10);
                    pdf.setTextColor(...green);

                    pdf.text(heading, margin, y);

                    y += 7;

                    const lines = pdf.splitTextToSize(
                        value.trim(),
                        W - margin * 2
                    );

                    const needed = lines.length * 5 + 12;

                    if (y + needed > H - 15) {

                        pdf.addPage();
                        y = 24;

                        pdf.setFont("helvetica", "bold");
                        pdf.setFontSize(10);
                        pdf.setTextColor(...green);

                        pdf.text(heading, margin, y);

                        y += 7;
                    }

                    y = writeText(
                        value.trim(),
                        margin,
                        y,
                        W - margin * 2,
                        {
                            fontSize: 9,
                            lineHeight: 5,
                            color: black
                        }
                    ) + 12;
                });
            }


            // =================================
            // SELECT PDF TEMPLATE
            // =================================

            if (data.template === "modern") {

                createModernPDF();

            } else if (data.template === "classic") {

                createClassicPDF();

            } else {

                createMinimalPDF();
            }

            pdf.save(`${fileBase || "my-resume"}.pdf`);

            showToast(
                data.template.charAt(0).toUpperCase() +
                data.template.slice(1) +
                " PDF downloaded!"
            );
        }


        // =====================================
        // WORD DOCX DOWNLOAD
        // =====================================

        else if (format === "docx") {

            await loadExternalLibrary(
                "https://unpkg.com/docx@8.5.0/build/index.umd.js",
                "docx"
            );

            if (
                !window.docx ||
                !window.docx.Document ||
                !window.docx.Packer
            ) {
                throw new Error("Word library did not initialize correctly.");
            }

            const {
                Document,
                Packer,
                Paragraph,
                TextRun,
                ImageRun,
                AlignmentType,
                HeadingLevel
            } = window.docx;


            // Template colors and fonts.

            let headingColor = "635BFF";
            let nameColor = "182B4B";
            let bodyFont = "Arial";
            let headingFont = "Arial";
            let nameAlignment = AlignmentType.LEFT;

            if (data.template === "classic") {

                headingColor = "222222";
                nameColor = "222222";
                bodyFont = "Times New Roman";
                headingFont = "Times New Roman";
                nameAlignment = AlignmentType.CENTER;

            } else if (data.template === "minimal") {

                headingColor = "307060";
                nameColor = "232323";
                bodyFont = "Arial";
                headingFont = "Arial";
            }


            // Prepare profile photo for Word.

            let wordPhoto = null;

            if (data.template === "modern" && data.profilePhoto) {

                const preparedPhoto = await preparePhotoForDownload(
                    data.profilePhoto
                );

                wordPhoto = dataUrlToUint8Array(preparedPhoto.data);
            }


            // Document content.

            const children = [];

            if (wordPhoto) {

                if (!ImageRun) {
                    throw new Error("Word image support is unavailable.");
                }

                children.push(
                    new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: {
                            after: 180
                        },
                        children: [
                            new ImageRun({
                                data: wordPhoto,
                                transformation: {
                                    width: 105,
                                    height: 105
                                }
                            })
                        ]
                    })
                );
            }


            // Name.

            children.push(
                new Paragraph({
                    alignment: nameAlignment,
                    spacing: {
                        after: 100
                    },
                    children: [
                        new TextRun({
                            text: data.fullName || "Your Name",
                            bold: true,
                            size: 34,
                            color: nameColor,
                            font: headingFont
                        })
                    ]
                })
            );


            // Job title.

            if (data.jobTitle) {

                children.push(
                    new Paragraph({
                        alignment: nameAlignment,
                        spacing: {
                            after: 120
                        },
                        children: [
                            new TextRun({
                                text: data.jobTitle,
                                size: 24,
                                color: headingColor,
                                font: bodyFont
                            })
                        ]
                    })
                );
            }


            // Contact details.

            const contact = [
                data.email,
                data.phone,
                data.location,
                data.linkedin,
                data.portfolio
            ].filter(Boolean).join(" | ");

            if (contact) {

                children.push(
                    new Paragraph({
                        alignment: nameAlignment,
                        spacing: {
                            after: 250
                        },
                        children: [
                            new TextRun({
                                text: contact,
                                size: 17,
                                color: "666666",
                                font: bodyFont
                            })
                        ]
                    })
                );
            }


            // =================================
            // WORD SECTION HELPER
            // =================================

            function addDocxSection(title, value) {

                if (!value || !String(value).trim()) {
                    return;
                }

                children.push(
                    new Paragraph({
                        heading: HeadingLevel.HEADING_1,
                        spacing: {
                            before: 160,
                            after: 70
                        },
                        keepNext: true,
                        children: [
                            new TextRun({
                                text: title.toUpperCase(),
                                bold: true,
                                size: data.template === "classic" ? 22 : 23,
                                color: headingColor,
                                font: headingFont
                            })
                        ]
                    })
                );

                const lines = String(value)
                    .split(/\r?\n/)
                    .map(line => line.trim())
                    .filter(Boolean);

                lines.forEach(line => {

                    const isBullet = /^[-•*]\s*/.test(line);

                    const text = isBullet
                        ? line.replace(/^[-•*]\s*/, "")
                        : line;

                    children.push(
                        new Paragraph({

                            bullet: isBullet
                                ? { level: 0 }
                                : undefined,

                            indent: isBullet
                                ? { left: 360, hanging: 180 }
                                : undefined,

                            spacing: {
                                before: 0,
                                after: data.template === "classic" ? 45 : 100,
                                line: 260
                            },

                            children: [
                                new TextRun({
                                    text: text,
                                    size: data.template === "classic" ? 19 : 20,
                                    color: "333333",
                                    font: bodyFont
                                })
                            ]
                        })
                    );
                });
            }


            // =================================
            // MODERN WORD TEMPLATE
            // =================================

            if (data.template === "modern") {

                addDocxSection("Profile", data.summary);
                addDocxSection("Experience", data.experience);
                addDocxSection("Projects", data.projects);
                addDocxSection("Certifications", data.certifications);
                addDocxSection("Core Skills", data.skills);
                addDocxSection("Education", data.education);
            }


            // =================================
            // CLASSIC WORD TEMPLATE
            // =================================

            else if (data.template === "classic") {

                addDocxSection("Professional Summary", data.summary);
                addDocxSection("Work Experience", data.experience);
                addDocxSection("Education", data.education);
                addDocxSection("Projects", data.projects);
                addDocxSection("Skills", data.skills);
                addDocxSection("Certifications", data.certifications);
            }


            // =================================
            // MINIMAL WORD TEMPLATE
            // =================================

            else {

                addDocxSection("About", data.summary);
                addDocxSection("Experience", data.experience);
                addDocxSection("Selected Projects", data.projects);
                addDocxSection("Skills", data.skills);
                addDocxSection("Education", data.education);
                addDocxSection("Certifications", data.certifications);
            }


            // =================================
            // CREATE WORD DOCUMENT
            // =================================

            const doc = new Document({

                creator: "ReadyBuild Resume",

                title: (data.fullName || "My Resume") + " Resume",

                description: "Resume generated using ReadyBuild Resume",

                styles: {

                    default: {

                        document: {

                            run: {
                                font: bodyFont,
                                size: 20,
                                color: "333333"
                            },

                            paragraph: {
                                spacing: {
                                    after: 100
                                }
                            }
                        }
                    }
                },

                sections: [

                    {

                        properties: {

                            page: {

                                margin: {
                                    top: 850,
                                    right: 850,
                                    bottom: 850,
                                    left: 850
                                }
                            }
                        },

                        children: children
                    }
                ]
            });


            // =================================
            // GENERATE AND DOWNLOAD DOCX
            // =================================

            const blob = await Packer.toBlob(doc);

            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");

            link.href = url;
            link.download = `${fileBase || "my-resume"}.docx`;

            document.body.appendChild(link);

            link.click();

            document.body.removeChild(link);

            setTimeout(() => {
                URL.revokeObjectURL(url);
            }, 1000);

            showToast(
                data.template.charAt(0).toUpperCase() +
                data.template.slice(1) +
                " Word resume downloaded!"
            );
        }


        // =====================================
        // INVALID FORMAT
        // =====================================

        else {

            showToast("Please choose PDF or Word format.");
        }

    } catch (error) {

        console.error("Resume download error:", error);

        showToast(
            (format === "docx" ? "Word" : "PDF") +
            " download failed: " +
            (error.message || "Unknown error.")
        );
    }
}

// =============================================
// 22. EDIT SAVED RESUME
// =============================================

async function editResume(id) {

    try {

        const response = await fetch(`/api/resumes/${id}`, {
            method: "GET",
            credentials: "include"
        });

        const result = await response.json();

        if (!response.ok || result.status !== "success") {
            throw new Error(result.message || "Could not open resume.");
        }

        const resume = result.resume;

        if (!resume) {
            throw new Error("Resume data not found.");
        }

        const fields = {

            fullName: resume.full_name,
            jobTitle: resume.job_title,
            resumeEmail: resume.email,
            resumePhone: resume.phone,
            resumeLocation: resume.location,
            linkedin: resume.linkedin,
            portfolio: resume.portfolio,
            targetRole: resume.target_role,
            summary: resume.summary,
            education: resume.education,
            skills: resume.skills,
            experience: resume.experience,
            projects: resume.projects,
            certifications: resume.certifications
        };

        Object.entries(fields).forEach(([fieldId, value]) => {

            const element = document.getElementById(fieldId);

            if (element) {
                element.value = value || "";
            }
        });


        // Backend does not currently store profile photos.

        profilePhotoData = null;

        if (profilePhotoInput) {
            profilePhotoInput.value = "";
        }


        // Restore selected template.

        const allowedTemplates = ["modern", "classic", "minimal"];

        selectedTemplate = allowedTemplates.includes(resume.template)
            ? resume.template
            : "modern";

        const templateLabel = document.getElementById("selectedTemplateLabel");

        if (templateLabel) {
            templateLabel.textContent =
                selectedTemplate.charAt(0).toUpperCase() +
                selectedTemplate.slice(1);
        }

        updateProfilePhotoVisibility();

        openBuilder();

        // Keep the existing resume ID for updating.

        currentResumeId = resume.id;

        showToast("Resume loaded. You can now edit it.");

    } catch (error) {

        console.error("Edit resume error:", error);

        showToast(error.message || "Could not load resume.");
    }
}


// =============================================
// 23. DELETE SAVED RESUME
// =============================================

async function deleteResume(id) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this resume? This action cannot be undone."
    );

    if (!confirmDelete) return;

    try {

        const response = await fetch(`/api/resumes/${id}`, {
            method: "DELETE",
            credentials: "include"
        });

        const result = await response.json();

        if (!response.ok || result.status !== "success") {
            throw new Error(result.message || "Could not delete resume.");
        }

        if (String(currentResumeId) === String(id)) {
            currentResumeId = null;
        }

        await loadResumes();

        showToast("Resume deleted successfully!");

    } catch (error) {

        console.error("Delete resume error:", error);

        showToast(error.message || "Unable to delete resume.");
    }
}


// =============================================
// 24. LOAD SAVED RESUMES
// =============================================

async function loadResumes() {

    const resumeList = document.getElementById("resumeList");

    if (!resumeList) return;

    if (!isUserLoggedIn) {

        resumeList.innerHTML = `
            <p class="resume-login-message">
                Please login first to check your saved resumes.
            </p>
        `;

        return;
    }

    try {

        const response = await fetch("/api/resumes", {
            method: "GET",
            credentials: "include"
        });

        const result = await response.json();

        if (!response.ok || result.status !== "success") {
            throw new Error(result.message || "Could not load resumes.");
        }

        const resumes = result.resumes || [];

        resumeList.innerHTML = "";

        if (resumes.length === 0) {

            const emptyMessage = document.createElement("p");

            emptyMessage.id = "noResumes";

            emptyMessage.textContent =
                "You have not saved any resumes yet.";

            resumeList.appendChild(emptyMessage);

            return;
        }

        resumes.forEach(resume => {

            const card = document.createElement("div");
            card.className = "resume-card";

            const info = document.createElement("div");
            info.className = "resume-card-info";

            const name = document.createElement("h3");
            name.textContent = resume.full_name || "Untitled Resume";

            const role = document.createElement("p");

            role.textContent =
                resume.job_title || resume.target_role || "No job title";

            const template = document.createElement("small");

            template.textContent =
                "Template: " + (resume.template || "modern");

            info.appendChild(name);
            info.appendChild(role);
            info.appendChild(template);

            const actions = document.createElement("div");
            actions.className = "resume-card-actions";

            const editButton = document.createElement("button");

            editButton.type = "button";
            editButton.className = "btn-secondary";

            editButton.innerHTML =
                '<i class="fa-solid fa-pen-to-square"></i> Edit Resume';

            editButton.addEventListener("click", () => {
                editResume(resume.id);
            });

            const deleteButton = document.createElement("button");

            deleteButton.type = "button";
            deleteButton.className = "btn-delete";
            deleteButton.title = "Delete Resume";
            deleteButton.setAttribute("aria-label", "Delete Resume");

            deleteButton.innerHTML =
                '<i class="fa-solid fa-trash"></i>';

            deleteButton.addEventListener("click", () => {
                deleteResume(resume.id);
            });

            actions.appendChild(editButton);
            actions.appendChild(deleteButton);

            card.appendChild(info);
            card.appendChild(actions);

            resumeList.appendChild(card);
        });

        console.log("Fetched resumes:", resumes);

    } catch (error) {

        console.error("Error loading resumes:", error);

        resumeList.innerHTML = "";

        const errorMessage = document.createElement("p");

        errorMessage.textContent =
            "Unable to load resumes. Please try again.";

        resumeList.appendChild(errorMessage);
    }
}


// =============================================
// 25. RESET BUILDER
// =============================================

function restartBuilder() {

    const resumeForm = document.getElementById("resumeForm");

    if (resumeForm) {
        resumeForm.reset();
    }

    currentResumeId = null;
    selectedTemplate = "modern";
    profilePhotoData = null;

    if (profilePhotoInput) {
        profilePhotoInput.value = "";
    }

    const templateLabel = document.getElementById("selectedTemplateLabel");

    if (templateLabel) {
        templateLabel.textContent = "Modern";
    }

    updateProfilePhotoVisibility();

    goToStep(1);
}

// =============================================
// 26. AI CHATBOT
// =============================================

const chatWindow = document.getElementById("chatWindow");
const chatLauncher = document.getElementById("chatLauncher");
const closeChatButton = document.getElementById("closeChat");

// Open login-choice popup when chatbot launcher is clicked
// Check login status before opening chatbot
if (chatLauncher) {
    chatLauncher.addEventListener("click", async () => {

        try {
            const response = await fetch("/api/auth/me", {
                credentials: "include"
            });

            if (response.ok) {
                // Already logged in
                chatWindow.classList.add("active");
            } else {
                // Not logged in
                openModal("chatLoginModal");
            }

        } catch (error) {
            console.error("Login status check failed:", error);
            openModal("chatLoginModal");
        }

    });
}

// Close chatbot
if (closeChatButton && chatWindow) {
    closeChatButton.addEventListener("click", () => {
        chatWindow.classList.remove("active");
    });
}

// Continue as Guest
function continueAsGuest() {
    closeModal("chatLoginModal");
    chatWindow.classList.add("active");
}

// Login / Register
function openChatLogin() {
    closeModal("chatLoginModal");
    openModal("loginModal");
}

// Store conversation history while the page remains open
let chatHistory = [];
let currentConversationId = crypto.randomUUID();

function addMessage(message, type) {
    const chatMessages = document.getElementById("chatMessages");

    if (!chatMessages) return;

    const messageDiv = document.createElement("div");
    messageDiv.className = "chat-message " + type;

    const content = document.createElement("div");
    content.className = "message-content";

    if (type === "bot") {
        // Convert Markdown into formatted HTML safely
        const rawHTML = marked.parse(message);

        const cleanHTML = DOMPurify.sanitize(rawHTML);

        content.innerHTML = cleanHTML;
    } else {
        // User messages remain plain text
        content.textContent = message;
    }

    messageDiv.appendChild(content);
    chatMessages.appendChild(messageDiv);

    chatMessages.scrollTop = chatMessages.scrollHeight;
}
// =============================================
// 27. GEMINI AI CHATBOT RESPONSE
// =============================================

const chatForm = document.getElementById("chatForm");


if (chatForm) {
    chatForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const input = document.getElementById("chatInput");
        const submitButton = chatForm.querySelector('button[type="submit"]');
        const chatMessages = document.getElementById("chatMessages");

        if (!input || !chatMessages) return;

        const message = input.value.trim();

        if (message === "") return;

        // Display user's message
        addMessage(message, "user");

        // Store previous conversation history
        const previousHistory = [...chatHistory];

        // Add current user message to history
        chatHistory.push({
            role: "user",
            content: message
        });

        // Clear input and disable controls
        input.value = "";
        input.disabled = true;

        if (submitButton) {
            submitButton.disabled = true;
        }

        // Create temporary loading message
        const loadingMessage = document.createElement("div");
        loadingMessage.className = "chat-message bot";

        const loadingContent = document.createElement("div");
        loadingContent.className = "message-content";
        loadingContent.textContent = "Thinking...";

        loadingMessage.appendChild(loadingContent);
        chatMessages.appendChild(loadingMessage);

        chatMessages.scrollTop = chatMessages.scrollHeight;

        try {
            const response = await fetch("/api/ai/chat", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    message: message,
                    history: previousHistory,
                    conversation_id: currentConversationId
                })
            });

            const data = await response.json();

            // Remove only the loading message
            loadingMessage.remove();

            if (!response.ok) {
                throw new Error(
                    data.message || "Server error: " + response.status
                );
            }

            if (data.status !== "success" || !data.response) {
                throw new Error(
                    data.message || "Invalid response from AI."
                );
            }

            // Display Gemini response
            addMessage(data.response, "bot");

            // Save AI response in conversation history
            chatHistory.push({
                role: "assistant",
                content: data.response
            });

        } catch (error) {
            console.error("Chatbot Error:", error);

            // Remove loading message if it still exists
            loadingMessage.remove();

            // Restore previous history if request failed
            chatHistory = previousHistory;

            addMessage(
                "Sorry, I couldn't generate a response. Please try again.",
                "bot"
            );

        } finally {
            // Enable input again
            input.disabled = false;

            if (submitButton) {
                submitButton.disabled = false;
            }

            input.focus();
        }
    });
}

// =============================================
// CHATBOT SUGGESTIONS
// =============================================

function sendSuggestion(message) {
    const input = document.getElementById("chatInput");
    const form = document.getElementById("chatForm");

    if (!input || !form) return;

    input.value = message;
    form.requestSubmit();
}

// =============================================
// 28. MY RESUMES NAVIGATION
// =============================================

const myResumesLink = document.querySelector(
    'a[href="#my-resumes"]'
);

if (myResumesLink) {

    myResumesLink.addEventListener("click", () => {
        loadResumes();
    });
}


// =============================================
// 29. INITIAL STATE
// =============================================

updateProfilePhotoVisibility();

goToStep(1);

checkLoginStatus();


// =============================================
// 30. RESUME PREVIEW
// MODERN, CLASSIC AND MINIMAL
// =============================================

function escapePreviewHTML(value) {

    return String(value || "").replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}


function previewText(value) {
    return escapePreviewHTML(value).replace(/\r?\n/g, "<br>");
}


function previewSection(title, value, className = "") {

    if (!value || !value.trim()) return "";

    const lines = value
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(Boolean);

    let contentHTML = "";

    lines.forEach(line => {

        const isBullet = /^[-•*]\s*/.test(line);

        if (isBullet) {

            const bulletText = line.replace(/^[-•*]\s*/, "");

            contentHTML += `
                <div class="rp-bullet">
                    <span class="rp-bullet-dot">•</span>
                    <span>${escapePreviewHTML(bulletText)}</span>
                </div>
            `;

        } else {

            contentHTML += `
                <p class="rp-paragraph">
                    ${escapePreviewHTML(line)}
                </p>
            `;
        }
    });

    return `
        <section class="rp-section ${className}">
            <h3>${escapePreviewHTML(title)}</h3>

            <div class="rp-section-content">
                ${contentHTML}
            </div>
        </section>
    `;
}

function previewSkills(value) {

    if (!value) return "";

    const skills = value
        .split(/[,\n]+/)
        .map(skill => skill.trim())
        .filter(Boolean);

    return skills.map(skill => `
        <span>${escapePreviewHTML(skill)}</span>
    `).join("");
}


// =============================================
// MAIN PREVIEW FUNCTION
// =============================================

function previewResume() {

    const data = getResumeData();

    const previewContainer = document.getElementById(
        "resumePreviewContent"
    );

    if (!previewContainer) {
        showToast("Resume preview container not found.");
        return;
    }

    if (!data.fullName) {
        showToast("Please enter your resume details first.");
        return;
    }

    const contact = [
        data.email,
        data.phone,
        data.location,
        data.linkedin,
        data.portfolio
    ].filter(Boolean);

    const contactHTML = contact.map(item => `
        <div>${escapePreviewHTML(item)}</div>
    `).join("");

    let resumeHTML = "";


    // =========================================
    // MODERN TEMPLATE
    // =========================================

    if (data.template === "modern") {

        const photoHTML = data.profilePhoto

            ? `<img class="rp-profile-photo"
                    src="${data.profilePhoto}"
                    alt="Profile Photo">`

            : `<div class="rp-photo-placeholder">
                    ${escapePreviewHTML(
                data.fullName.charAt(0).toUpperCase()
            )}
               </div>`;

        resumeHTML = `

            <div class="resume-preview-page rp-modern">

                <aside class="rp-sidebar">

                    <div class="rp-photo-container">
                        ${photoHTML}
                    </div>

                    <div class="rp-side-section">
                        <h3>CONTACT</h3>
                        ${contactHTML}
                    </div>

                    ${data.skills ? `
                        <div class="rp-side-section">
                            <h3>CORE SKILLS</h3>

                            <div class="rp-skills-list">
                                ${previewSkills(data.skills)}
                            </div>
                        </div>
                    ` : ""}

                    ${data.education ? `
                        <div class="rp-side-section">
                            <h3>EDUCATION</h3>

                            <div class="rp-side-text">
                                ${previewText(data.education)}
                            </div>
                        </div>
                    ` : ""}

                </aside>

                <main class="rp-main">

                    <header class="rp-header">
                        <h1>${escapePreviewHTML(data.fullName)}</h1>
                        <h2>${escapePreviewHTML(data.jobTitle)}</h2>
                    </header>

                    ${previewSection("PROFILE", data.summary)}
                    ${previewSection("EXPERIENCE", data.experience)}
                    ${previewSection("PROJECTS", data.projects)}
                    ${previewSection("CERTIFICATIONS", data.certifications)}

                </main>

            </div>
        `;
    }


    // =========================================
    // CLASSIC TEMPLATE
    // =========================================

    else if (data.template === "classic") {

        resumeHTML = `

            <div class="resume-preview-page rp-classic">

                <header class="rp-classic-header">

                    <h1>${escapePreviewHTML(data.fullName)}</h1>

                    <h2>${escapePreviewHTML(data.jobTitle)}</h2>

                    <div class="rp-classic-contact">
                        ${contact.map(item =>
            `<span>${escapePreviewHTML(item)}</span>`
        ).join(" | ")}
                    </div>

                </header>

                ${previewSection(
            "PROFESSIONAL SUMMARY",
            data.summary
        )}

                ${previewSection(
            "WORK EXPERIENCE",
            data.experience
        )}

                ${previewSection(
            "EDUCATION",
            data.education
        )}

                ${previewSection(
            "PROJECTS",
            data.projects
        )}

                ${previewSection(
            "SKILLS",
            data.skills
        )}

                ${previewSection(
            "CERTIFICATIONS",
            data.certifications
        )}

            </div>
        `;
    }


    // =========================================
    // MINIMAL TEMPLATE
    // =========================================

    else {

        resumeHTML = `

            <div class="resume-preview-page rp-minimal">

                <header class="rp-minimal-header">

                    <h1>${escapePreviewHTML(data.fullName)}</h1>

                    <h2>${escapePreviewHTML(data.jobTitle)}</h2>

                    <div class="rp-minimal-contact">
                        ${contact.map(item =>
            `<span>${escapePreviewHTML(item)}</span>`
        ).join(" | ")}
                    </div>

                </header>

                ${previewSection("ABOUT", data.summary)}

                ${previewSection(
            "EXPERIENCE",
            data.experience
        )}

                ${previewSection(
            "SELECTED PROJECTS",
            data.projects
        )}

                ${previewSection(
            "SKILLS",
            data.skills
        )}

                ${previewSection(
            "EDUCATION",
            data.education
        )}

                ${previewSection(
            "CERTIFICATIONS",
            data.certifications
        )}

            </div>
        `;
    }


    // =========================================
    // PREVIEW STYLES
    // =========================================

    const previewStyles = `

        <style>

            #resumePreviewContent {
                width: 100%;
                max-height: 70vh;
                overflow: auto;
                background: #e5e7eb;
                padding: 20px;
                box-sizing: border-box;
            }

            #resumePreviewContent * {
                box-sizing: border-box;
            }

            .resume-preview-page {
                width: 794px;
                min-height: 1123px;
                margin: 0 auto;
                background: white;
                color: #252525;
                font-family: Arial, sans-serif;
                box-shadow: 0 3px 15px rgba(0,0,0,0.12);
                overflow-wrap: anywhere;
            }

            .resume-preview-page h1,
            .resume-preview-page h2,
            .resume-preview-page h3 {
                margin-top: 0;
            }

            .rp-section {
                margin-bottom: 30px;
                line-height: 1.65;
                font-size: 13px;
            }

            .rp-section h3 {
                font-size: 16px;
                margin-bottom: 12px;
            }

            .rp-section-content {
                white-space: normal;
                overflow-wrap: anywhere;
            }


            /* MODERN TEMPLATE */

            .rp-modern {
                display: flex;
                font-family: Inter, Arial, sans-serif;
            }

            .rp-sidebar {
                width: 31%;
                flex-shrink: 0;
                background: #172b4d;
                color: white;
                padding: 35px 24px;
            }

            .rp-photo-container {
                display: flex;
                justify-content: center;
                margin-bottom: 35px;
            }

            .rp-profile-photo,
            .rp-photo-placeholder {
                width: 125px;
                height: 125px;
                border-radius: 50%;
                object-fit: cover;
                object-position: center;
                border: 4px solid white;
                display: block;
                flex-shrink: 0;
            }

            .rp-photo-placeholder {
                background: #93c5fd;
                color: #17345c;
                display: flex;
                justify-content: center;
                align-items: center;
                font-size: 45px;
                font-weight: 800;
            }

            .rp-side-section {
                margin-bottom: 30px;
                font-size: 11px;
                line-height: 1.7;
                overflow-wrap: anywhere;
            }

            .rp-side-section h3 {
                font-size: 14px;
                letter-spacing: 1px;
                padding-bottom: 8px;
                border-bottom: 2px solid #93c5fd;
                margin-bottom: 12px;
            }

            .rp-side-section > div {
                margin-bottom: 8px;
            }

            .rp-skills-list {
                display: flex;
                flex-direction: column;
                gap: 8px;
            }

            .rp-main {
                flex: 1;
                min-width: 0;
                padding: 55px 35px;
            }

            .rp-header {
                border-bottom: 2px solid #dbeafe;
                padding-bottom: 20px;
                margin-bottom: 35px;
            }

            .rp-header h1 {
                font-size: 31px;
                color: #172b4d;
                overflow-wrap: anywhere;
                margin-bottom: 12px;
            }

            .rp-header h2 {
                font-size: 16px;
                color: #2563eb;
                font-weight: 600;
            }

            .rp-modern .rp-section h3 {
                color: #172b4d;
                border-bottom: 2px solid #dbeafe;
                padding-bottom: 7px;
            }


            /* CLASSIC TEMPLATE */

            .rp-classic {
                padding: 55px 65px;
                font-family: Georgia, "Times New Roman", serif;
            }

            .rp-classic-header {
                text-align: center;
                border-bottom: 2px solid #475569;
                padding-bottom: 25px;
                margin-bottom: 35px;
            }

            .rp-classic-header h1 {
                font-size: 32px;
                color: #202a36;
                margin-bottom: 12px;
            }

            .rp-classic-header h2 {
                font-size: 17px;
                font-weight: normal;
                color: #475569;
            }

            .rp-classic-contact {
                font-size: 11px;
                line-height: 2;
                color: #475569;
                overflow-wrap: anywhere;
            }

            .rp-classic .rp-section h3 {
                font-size: 16px;
                color: #202a36;
                border-bottom: 1px solid #64748b;
                padding-bottom: 7px;
            }

            .rp-classic .rp-section-content {
                color: #222;
            }


            /* MINIMAL TEMPLATE */

            .rp-minimal {
                padding: 55px 65px;
                font-family: Inter, Arial, sans-serif;
            }

            .rp-minimal-header {
                border-left: 6px solid #0f766e;
                padding-left: 22px;
                border-bottom: 1px solid #d1d5db;
                padding-bottom: 25px;
                margin-bottom: 35px;
            }

            .rp-minimal-header h1 {
                font-size: 32px;
                color: #17212b;
                margin-bottom: 10px;
            }

            .rp-minimal-header h2 {
                color: #0f766e;
                font-size: 16px;
            }

            .rp-minimal-contact {
                color: #475569;
                font-size: 11px;
                line-height: 2;
                overflow-wrap: anywhere;
            }

            .rp-minimal .rp-section h3 {
                color: #0f766e;
                font-size: 15px;
                letter-spacing: 1px;
                border-bottom: 1px solid #d1d5db;
                padding-bottom: 7px;
            }

            .rp-minimal .rp-section-content {
                color: #252525;
            }


            /* RESPONSIVE PREVIEW */

            @media (max-width: 850px) {

                #resumePreviewContent {
                    padding: 8px;
                }

                .resume-preview-page {
                    transform-origin: top left;
                }
            }

        </style>
    `;

    previewContainer.innerHTML = previewStyles + resumeHTML;

    openModal("previewModal");

    showToast("Resume preview opened successfully!");
}


// =============================================
// 31. HERO HEADING TYPEWRITER ANIMATION
// =============================================

const heroTitle = document.getElementById("heroTitle");

if (heroTitle) {

    const headingText = "Your next job starts with a better resume.";

    const highlightStart = headingText.indexOf("better");

    let charIndex = 0;

    function typeHeading() {

        if (charIndex <= headingText.length) {

            heroTitle.innerHTML = "";

            const normalText = headingText.substring(
                0,
                Math.min(charIndex, highlightStart)
            );

            const highlightedText = headingText.substring(
                highlightStart,
                charIndex
            );

            heroTitle.appendChild(
                document.createTextNode(normalText)
            );

            if (highlightedText.length > 0) {

                const highlight = document.createElement("span");

                highlight.className = "highlight";
                highlight.textContent = highlightedText;

                heroTitle.appendChild(highlight);
            }

            charIndex++;

            setTimeout(typeHeading, 65);
        }
    }

    typeHeading();
}


// =============================================
// SCROLL REVEAL ANIMATION
// =============================================

const revealElements = document.querySelectorAll(
    ".reveal, .reveal-left, .reveal-right"
);

const revealObserver = new IntersectionObserver(
    (entries) => {

        entries.forEach((entry) => {

            if (entry.isIntersecting) {

                entry.target.classList.add("active");

                // Animation will happen only once.
                revealObserver.unobserve(entry.target);
            }
        });
    },
    {
        threshold: 0.15
    }
);

revealElements.forEach((element) => {
    revealObserver.observe(element);
});


// =============================================
// AI SUMMARY IMPROVEMENT
// =============================================

async function generateSummary() {

    const summaryInput = document.getElementById("summary");
    const button = document.querySelector(".ai-suggest-btn");

    const fullName = document.getElementById("fullName").value.trim();
    const jobTitle = document.getElementById("jobTitle").value.trim();
    const targetRole = document.getElementById("targetRole").value.trim();
    const skills = document.getElementById("skills").value.trim();
    const education = document.getElementById("education").value.trim();
    const summary = summaryInput.value.trim();

    if (!fullName || !targetRole) {
        showToast("Please enter your name and target job role first.");
        return;
    }

    const originalText = button.innerHTML;

    button.disabled = true;
    button.innerHTML =
        '<i class="fa-solid fa-spinner fa-spin"></i> Improving...';

    try {

        const response = await fetch("/api/ai/improve", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",
            body: JSON.stringify({
                full_name: fullName,
                job_title: jobTitle,
                target_role: targetRole,
                skills: skills,
                education: education,
                summary: summary
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Unable to improve summary."
            );
        }

        if (result.status === "success" && result.data?.summary) {

            summaryInput.value = result.data.summary;

            showToast("Summary improved successfully!");

        } else {

            throw new Error(
                result.message || "AI could not improve the summary."
            );

        }

    } catch (error) {

        console.error("Summary Improvement Error:", error);

        showToast(error.message || "Something went wrong.");

    } finally {

        button.disabled = false;
        button.innerHTML = originalText;

    }
}