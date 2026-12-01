
// 1. THEME
const themeToggle = document.getElementById("themeToggle");

themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark");
    const isDark = document.body.classList.contains("dark");

    themeToggle.innerHTML = isDark
        ? '<i class="fa-solid fa-sun"></i>'
        : '<i class="fa-solid fa-moon"></i>';

    localStorage.setItem("theme", isDark ? "dark" : "light");
});

if (localStorage.getItem("theme") === "dark") {
    document.body.classList.add("dark");
    themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
}

// 2. MODALS
function openModal(id) {
    document.getElementById(id).classList.add("active");
}

function closeModal(id) {
    document.getElementById(id).classList.remove("active");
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

// 3. TOAST
function showToast(message) {
    const toast = document.getElementById("toast");
    document.getElementById("toastMessage").textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}

// 4. LOGIN DEMO
document.getElementById("loginForm").addEventListener("submit", event => {
    event.preventDefault();
    const email = document.getElementById("loginEmail").value;
    closeModal("loginModal");
    showToast("Login frontend demo for " + email);
});

// 5. REGISTER AND OTP DEMO
let demoOTP = "123456";

document.getElementById("registerForm").addEventListener("submit", event => {
    event.preventDefault();
    closeModal("registerModal");
    openModal("otpModal");
    showToast("Demo OTP: 123456");
});

document.getElementById("otpForm").addEventListener("submit", event => {
    event.preventDefault();
    const enteredOTP = document.getElementById("otpInput").value;

    if (enteredOTP === demoOTP) {
        closeModal("otpModal");
        showToast("Demo registration successful!");
    } else {
        showToast("Invalid OTP. Try 123456.");
    }
});

document.getElementById("resendOtp").addEventListener("click", () => {
    showToast("Demo OTP resent: 123456");
});

// 6. RESUME BUILDER
const builderSection = document.getElementById("builderSection");
let currentResumeId = null;

function startBuilder() {
    builderSection.classList.remove("hidden");
    goToStep(1);
    builderSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function closeBuilder() {
    builderSection.classList.add("hidden");
    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

// 7. BUILDER STEPS
function goToStep(step) {
    document.querySelectorAll(".builder-panel").forEach(panel => {
        panel.classList.remove("active");
    });

    document.getElementById("builderStep" + step).classList.add("active");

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

    window.scrollTo({
        top: builderSection.offsetTop,
        behavior: "smooth"
    });
}

// 8. TEMPLATE SELECTION
let selectedTemplate = "modern";

document.querySelectorAll(".builder-template").forEach(template => {
    template.addEventListener("click", () => {
        document.querySelectorAll(".builder-template").forEach(item => {
            item.classList.remove("selected");
        });

        template.classList.add("selected");
        selectedTemplate = template.dataset.template;
    });
});

function selectTemplate(template) {
    selectedTemplate = template;
    startBuilder();

    const templateLabel = document.getElementById("selectedTemplateLabel");

    if (templateLabel) {
        templateLabel.textContent = template.charAt(0).toUpperCase() + template.slice(1);
    }

    showToast(template.charAt(0).toUpperCase() + template.slice(1) + " template selected!");
}

// 9. AI SUMMARY DEMO
function generateSummary() {
    const summary = document.getElementById("summary");
    const jobTitle = document.getElementById("jobTitle").value;
    const skills = document.getElementById("skills").value;

    if (!jobTitle && !skills) {
        showToast("Enter your role and skills first.");
        return;
    }

    summary.value = `Motivated ${jobTitle || "professional"} with a strong foundation in ${skills || "relevant skills"}. Passionate about learning, solving problems, and contributing to impactful projects. Seeking opportunities to apply technical knowledge and grow professionally.`;

    showToast("Demo summary generated!");
}

// 10. GET RESUME DATA
function getResumeData() {
    return {
        fullName: document.getElementById("fullName").value.trim(),
        jobTitle: document.getElementById("jobTitle").value.trim(),
        email: document.getElementById("resumeEmail").value.trim(),
        phone: document.getElementById("resumePhone").value.trim(),
        location: document.getElementById("resumeLocation").value.trim(),
        linkedin: document.getElementById("linkedin").value.trim(),
        portfolio: document.getElementById("portfolio").value.trim(),
        targetRole: document.getElementById("targetRole").value.trim(),
        summary: document.getElementById("summary").value.trim(),
        education: document.getElementById("education").value.trim(),
        skills: document.getElementById("skills").value.trim(),
        experience: document.getElementById("experience").value.trim(),
        projects: document.getElementById("projects").value.trim(),
        certifications: document.getElementById("certifications").value.trim(),
        template: selectedTemplate
    };
}

// 11. PREPARE API DATA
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

// 12. SAVE RESUME
async function saveResume(data) {
    const response = await fetch("/api/resumes", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(prepareResumeData(data))
    });

    const result = await response.json();

    if (!response.ok || result.status !== "success") {
        throw new Error(result.message || "Could not save resume.");
    }

    currentResumeId = result.resume_id;
    return result;
}

// 13. PROCESS AND SAVE RESUME
async function processResume() {
    const resumeForm = document.getElementById("resumeForm");

    if (!resumeForm.reportValidity()) {
        return;
    }

    const formData = getResumeData();

    const generateButton = document.querySelector(
        "#builderStep1 .builder-footer .btn-primary"
    );

    const progressBar = document.getElementById("processingBar");
    const status = document.getElementById("processingStatus");

    generateButton.disabled = true;
    generateButton.innerHTML = "Generating Resume...";

    try {
        goToStep(2);

        progressBar.style.width = "0%";

        const messages = [
            "Analyzing your details...",
            "Improving resume content...",
            "Checking ATS compatibility...",
            "Optimizing keywords...",
            "Preparing your resume..."
        ];

        let progress = 0;

        const animation = new Promise(resolve => {
            const interval = setInterval(() => {
                progress += 20;

                progressBar.style.width = progress + "%";

                status.textContent = messages[
                    Math.min((progress / 20) - 1, 4)
                ];

                if (progress >= 100) {
                    clearInterval(interval);
                    resolve();
                }
            }, 700);
        });

        const saveOperation = saveResume(formData);

        const result = await saveOperation;

        console.log("Resume saved successfully:", result);

        await animation;

        generateATSScore();

        goToStep(3);

        showToast("Resume generated successfully!");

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

// 14. ATS SCORE DEMO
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

    document.getElementById("atsScore").textContent = score;
    document.getElementById("keywordScore").textContent = Math.min(score + 2, 100) + "%";
    document.getElementById("structureScore").textContent = Math.min(score + 5, 100) + "%";
    document.getElementById("readabilityScore").textContent = Math.max(0, score - 3) + "%";

    let description;

    if (score >= 80) {
        description = "Your resume looks strong in this demo. Improve it further by tailoring it to the job description.";
    } else if (score >= 60) {
        description = "Your resume has a good foundation. Add more relevant keywords and measurable achievements.";
    } else {
        description = "Your resume needs improvement. Add more details, skills, projects, and professional achievements.";
    }

    document.getElementById("atsDescription").textContent = description;
}

// 15. DOWNLOAD LIBRARY
async function loadExternalLibrary(src) {
    return new Promise((resolve, reject) => {
        const existing = document.querySelector(`script[data-library-src="${src}"]`);

        if (existing) {
            if (existing.dataset.loaded === "true") {
                resolve();
            } else {
                existing.addEventListener("load", resolve, { once: true });
                existing.addEventListener("error", reject, { once: true });
            }
            return;
        }

        const script = document.createElement("script");
        script.src = src;
        script.dataset.librarySrc = src;

        script.onload = () => {
            script.dataset.loaded = "true";
            resolve();
        };

        script.onerror = () => {
            reject(new Error("Could not load download library."));
        };

        document.head.appendChild(script);
    });
}

// 16. RESUME TEXT
function getResumeText(data) {
    return [
        ["PROFESSIONAL SUMMARY", data.summary],
        ["EDUCATION", data.education],
        ["SKILLS", data.skills],
        ["EXPERIENCE", data.experience],
        ["PROJECTS", data.projects],
        ["CERTIFICATIONS & ACHIEVEMENTS", data.certifications]
    ]
        .filter(([heading, value]) => value && value.trim())
        .map(([heading, value]) => `${heading}\n${value.trim()}`)
        .join("\n\n");
}

// 17. DOWNLOAD PDF / DOCX
async function downloadResume(format) {
    const data = getResumeData();

    const fileBase = (data.fullName || "my-resume")
        .trim()
        .replace(/[^a-z0-9-]+/gi, "-")
        .replace(/-+/g, "-");

    const header = [
        data.fullName || "Resume",
        data.jobTitle || "",
        `Email: ${data.email || ""}`,
        `Phone: ${data.phone || ""}`,
        `Location: ${data.location || ""}`,
        data.linkedin ? `LinkedIn: ${data.linkedin}` : "",
        data.portfolio ? `Portfolio: ${data.portfolio}` : ""
    ].filter(Boolean).join("\n");

    try {
        if (format === "pdf") {
            await loadExternalLibrary(
                "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"
            );

            const { jsPDF } = window.jspdf;
            const pdf = new jsPDF({ unit: "mm", format: "a4" });
            const margin = 18;
            const pageWidth = pdf.internal.pageSize.getWidth();
            let y = 20;

            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(18);
            pdf.text(data.fullName || "Resume", margin, y);
            y += 8;

            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(11);

            const headerLines = pdf.splitTextToSize(
                header.split("\n").slice(1).join("\n"),
                pageWidth - margin * 2
            );

            pdf.text(headerLines, margin, y);
            y += headerLines.length * 5 + 6;

            const sections = [
                ["PROFESSIONAL SUMMARY", data.summary],
                ["EDUCATION", data.education],
                ["SKILLS", data.skills],
                ["EXPERIENCE", data.experience],
                ["PROJECTS", data.projects],
                ["CERTIFICATIONS & ACHIEVEMENTS", data.certifications]
            ].filter(([, value]) => value && value.trim());

            sections.forEach(([title, value]) => {
                const lines = pdf.splitTextToSize(
                    value.trim(),
                    pageWidth - margin * 2
                );

                const titleLines = pdf.splitTextToSize(
                    title,
                    pageWidth - margin * 2
                );

                const needed = (titleLines.length + lines.length) * 5 + 8;

                if (y + needed > pdf.internal.pageSize.getHeight() - margin) {
                    pdf.addPage();
                    y = 20;
                }

                pdf.setFont("helvetica", "bold");
                pdf.setFontSize(12);
                pdf.text(titleLines, margin, y);
                y += titleLines.length * 5 + 2;

                pdf.setFont("helvetica", "normal");
                pdf.setFontSize(10.5);
                pdf.text(lines, margin, y);
                y += lines.length * 5 + 7;
            });

            pdf.save(`${fileBase || "my-resume"}.pdf`);
            showToast("PDF resume downloaded!");

        } else if (format === "docx") {
            await loadExternalLibrary(
                "https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js"
            );

            const { Document, Paragraph, HeadingLevel, Packer } = window.docx;

            const sections = [
                ["PROFESSIONAL SUMMARY", data.summary],
                ["EDUCATION", data.education],
                ["SKILLS", data.skills],
                ["EXPERIENCE", data.experience],
                ["PROJECTS", data.projects],
                ["CERTIFICATIONS & ACHIEVEMENTS", data.certifications]
            ].filter(([, value]) => value && value.trim());

            const paragraphs = [
                new Paragraph({
                    text: data.fullName || "Resume",
                    heading: HeadingLevel.TITLE
                }),
                new Paragraph({
                    text: data.jobTitle || "",
                    heading: HeadingLevel.HEADING_2
                }),
                ...header.split("\n").slice(2)
                    .filter(Boolean)
                    .map(line => new Paragraph(line)),
                new Paragraph("")
            ];

            sections.forEach(([heading, value]) => {
                paragraphs.push(new Paragraph({
                    text: heading,
                    heading: HeadingLevel.HEADING_1
                }));

                value.trim().split(/\r?\n/).forEach(line => {
                    paragraphs.push(new Paragraph(line));
                });

                paragraphs.push(new Paragraph(""));
            });

            const doc = new Document({
                sections: [{ children: paragraphs }]
            });

            const blob = await Packer.toBlob(doc);
            const link = document.createElement("a");
            const url = URL.createObjectURL(blob);

            link.href = url;
            link.download = `${fileBase || "my-resume"}.docx`;
            link.click();

            setTimeout(() => URL.revokeObjectURL(url), 1000);
            showToast("Word resume downloaded!");

        } else {
            showToast("Please choose PDF or Word format.");
        }

    } catch (error) {
        console.error("Resume download error:", error);
        showToast("Download failed. Check your internet connection and try again.");
    }
}

// 18. RESET BUILDER
function restartBuilder() {
    document.getElementById("resumeForm").reset();

    currentResumeId = null;
    selectedTemplate = "modern";

    const templateLabel = document.getElementById("selectedTemplateLabel");

    if (templateLabel) {
        templateLabel.textContent = "Modern";
    }

    goToStep(1);
}

// 19. CHATBOT
const chatWindow = document.getElementById("chatWindow");
const chatLauncher = document.getElementById("chatLauncher");

chatLauncher.addEventListener("click", () => {
    chatWindow.classList.toggle("active");
});

document.getElementById("closeChat").addEventListener("click", () => {
    chatWindow.classList.remove("active");
});

function addMessage(message, type) {
    const chatMessages = document.getElementById("chatMessages");
    const messageDiv = document.createElement("div");
    messageDiv.className = "chat-message " + type;

    const content = document.createElement("div");
    content.className = "message-content";
    content.textContent = message;

    messageDiv.appendChild(content);
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// 20. CHATBOT DEMO RESPONSE
function getBotResponse(message) {
    const text = message.toLowerCase();

    if (text.includes("resume")) {
        return "Keep your resume clear and concise. Use relevant keywords, strong action verbs, measurable achievements, and a simple ATS-friendly layout. Tailor it to the specific job description.";
    }

    if (text.includes("skill")) {
        return "Choose skills relevant to your target job. For software roles, examples include Python, SQL, Git, problem-solving, data structures, and project experience. Only list skills you genuinely know.";
    }

    if (text.includes("project")) {
        return "Projects are important, especially for students. Explain the problem, technologies used, your contribution, and the outcome. Include GitHub links where possible.";
    }

    if (text.includes("interview")) {
        return "Prepare your introduction, core technical concepts, projects, problem-solving questions, and behavioral examples. Practice explaining your projects clearly.";
    }

    if (text.includes("ats")) {
        return "ATS compatibility depends on readable formatting, relevant keywords, clear section headings, and matching your resume to the job description. No resume builder can guarantee passing every ATS.";
    }

    return "I can help with resumes, ATS optimization, projects, skills, interviews, career guidance, and professional summaries. Tell me more about your goal.";
}

document.getElementById("chatForm").addEventListener("submit", event => {
    event.preventDefault();

    const input = document.getElementById("chatInput");
    const message = input.value.trim();

    if (!message) return;

    addMessage(message, "user");
    input.value = "";

    setTimeout(() => {
        const response = getBotResponse(message);
        addMessage(response, "bot");
    }, 500);
});

function sendSuggestion(message) {
    document.getElementById("chatInput").value = message;
    document.getElementById("chatForm").requestSubmit();
}


// LOAD SAVED RESUMES
async function loadResumes() {
    const resumeList = document.getElementById("resumeList");

    try {
        const response = await fetch("/api/resumes");
        const result = await response.json();

        if (!response.ok) {
            throw new Error("Could not load resumes.");
        }

        console.log("Fetched resumes:", result);

    } catch (error) {
        console.error("Error loading resumes:", error);
        resumeList.innerHTML = "<p>Unable to load resumes.</p>";
    }
}

loadResumes();

// 21. INITIAL STATE
goToStep(1);
