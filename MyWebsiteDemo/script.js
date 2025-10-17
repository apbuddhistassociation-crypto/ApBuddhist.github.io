/**
 * ==========================================
 * 1. Bilingual Functionality (Telugu/English)
 * ==========================================
 * This section handles language switching across the site.
 */

document.addEventListener('DOMContentLoaded', () => {
    const langSwitches = document.querySelectorAll('.lang-switch');
    const defaultLang = 'te'; // Default to Telugu

    /**
     * Toggles the visibility of elements based on the selected language.
     * It shows elements with the class .lang-<lang> and hides others.
     * @param {string} lang - 'te' or 'en'
     */
    function setLanguage(lang) {
        // Set document language attribute
        document.documentElement.lang = lang;

        // 1. Hide all bilingual text spans
        document.querySelectorAll('.lang-te, .lang-en').forEach(el => {
            el.classList.add('hidden');
        });

        // 2. Show spans for the selected language
        document.querySelectorAll(`.lang-${lang}`).forEach(el => {
            el.classList.remove('hidden');
        });

        // 3. Update active class on switch buttons
        langSwitches.forEach(btn => {
            if (btn.dataset.lang === lang) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }

    // Event listener for language switch buttons
    langSwitches.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const newLang = btn.dataset.lang;
            if (newLang) {
                setLanguage(newLang);
            }
        });
    });

    // Initialize with the default language when the page loads
    setLanguage(defaultLang);
});


/**
 * ==========================================
 * 2. Hero Image Slider Functionality
 * ==========================================
 * This section handles the automatic sliding background in the hero section.
 */

document.addEventListener('DOMContentLoaded', () => {
    // Select all slide elements
    const slides = document.querySelectorAll('.hero-slide');
    if (slides.length === 0) return; // Exit if no slides are found

    let currentSlide = 0;
    const slideInterval = 5000; // Time in milliseconds (5 seconds)

    /**
     * Function to change the visible slide by toggling the 'active' class.
     */
    function nextSlide() {
        // 1. Remove 'active' class (opacity: 1) from the current slide
        slides[currentSlide].classList.remove('active');

        // 2. Calculate the index of the next slide (loops back to 0 when max reached)
        currentSlide = (currentSlide + 1) % slides.length;

        // 3. Add 'active' class (opacity: 1) to the new current slide
        slides[currentSlide].classList.add('active');
    }

    // Start the automatic slideshow using a timer
    setInterval(nextSlide, slideInterval);

    // Optional: Preload/Error check images (improves robustness)
    slides.forEach(slide => {
        const urlMatch = slide.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/);
        if (urlMatch && urlMatch[1]) {
            const url = urlMatch[1];
            const img = new Image();
            img.onerror = function() {
                // If an image fails to load, log an error. The CSS fallback (dark overlay) will handle the background visually.
                console.error(`Error loading slider image: ${url}. Please check the file path.`);
            };
            img.src = url;
        }
    });
});
