// Animate skill bars on scroll
document.addEventListener('DOMContentLoaded', function () {
    // Animate skill bars
    const skillBars = document.querySelectorAll('.skill-progress');

    // Scroll animation for elements
    const fadeElements = document.querySelectorAll('.fade-in');

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');

                // If it's a skill bar, animate the width
                if (entry.target.classList.contains('skill-progress')) {
                    const width = entry.target.getAttribute('data-width');
                    entry.target.style.width = width;
                }
            }
        });
    }, { threshold: 0.2 });

    // Observe all fade-in elements and skill bars
    fadeElements.forEach(element => observer.observe(element));
    skillBars.forEach(bar => observer.observe(bar));

    // Floating icons animation
    const floatingIcons = document.querySelectorAll('.floating-icon');
    floatingIcons.forEach(icon => {
        icon.style.animationDelay = `${Math.random() * 2}s`;
    });

    // === Contact form submission to Google Sheets ===
    const form = document.querySelector("form");
    if (form) {
        form.addEventListener("submit", function (e) {
            e.preventDefault();

            const email = document.getElementById("email").value;
            const message = document.getElementById("message").value;

            // Build form data (URL-encoded)
            const formData = new URLSearchParams();
            formData.append("email", email);
            formData.append("message", message);

            fetch("https://script.google.com/macros/s/AKfycbwKG3u_03FXsIz01gzSze0zPuL3DVW5b55750ogtc_MzOSkzQUyQ9wH5_0cQsi6TwRdrw/exec", {
                method: "POST",
                mode: "no-cors", // required for frontend-only submissions
                body: formData
            })
            .then(() => {
                alert("✅ Message sent successfully!");
                form.reset();
            })
            .catch(err => {
                console.error("Error:", err);
                alert("❌ Error sending message. Please try again.");
            });
        });
    }
});

// === Mobile menu toggle ===
const toggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");

if (toggle && navLinks) {
    toggle.addEventListener("click", () => {
        navLinks.classList.toggle("active");
    });
}
