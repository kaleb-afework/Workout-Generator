// Main page logic (Sprint 2 and Sprint 3)
// Load order: config.js, api.js, then app.js (search.html)

// Protects against HTML code inside API text
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text || '';
    return div.innerHTML;
}

// ---------- Contact form ----------
function setupContactForm() {
    const contactForm = document.getElementById('contactForm');
    if (!contactForm) {
        return;
    }

    const successDiv = document.getElementById('successMessage');
    const errorDiv = document.getElementById('errorMessage');

    contactForm.addEventListener('submit', function(event) {
        event.preventDefault();

        const name = document.getElementById('name').value.trim();
        const email = document.getElementById('email').value.trim();
        const message = document.getElementById('message').value.trim();

        // The HTML "required" check stops empty fields.
        // This also stops fields that only contain spaces.
        if (name === '' || email === '' || message === '') {
            errorDiv.textContent = 'Please fill in your name, email, and message.';
            errorDiv.style.display = 'block';
            successDiv.style.display = 'none';
            return;
        }

        console.log('Form submitted:', { name: name, email: email, message: message });

        errorDiv.style.display = 'none';
        successDiv.style.display = 'block';
        contactForm.reset();

        setTimeout(function() {
            successDiv.style.display = 'none';
        }, 5000);
    });
}

// ---------- Search page ----------
async function runSearch() {
    const bodyType = document.getElementById('bodyType').value;
    const equipment = document.getElementById('equipment').value;
    const muscle = document.getElementById('muscleGroup').value;
    const resultsDiv = document.getElementById('results');

    if (equipment === '' && muscle === '') {
        resultsDiv.innerHTML = '<h5>Search Results</h5><p class="text-danger">Pick a target muscle or equipment first.</p>';
        return;
    }

    resultsDiv.innerHTML = '<h5>Search Results</h5><p class="text-muted">Loading exercises...</p>';

    try {
        const exercises = await searchExercises(equipment, muscle);
        displayExercises(exercises, bodyType);
    } catch (error) {
        console.error('Search failed:', error);
        resultsDiv.innerHTML = '<h5>Search Results</h5><p class="text-danger">Could not load exercises. Check your API key and try again.</p>';
    }
}

function displayExercises(exercises, bodyType) {
    const resultsDiv = document.getElementById('results');
    let html = '<h5 class="mb-3">Search Results</h5>';

    // Show the body type tip above the cards
    if (bodyType && BODY_TYPES[bodyType]) {
        const type = BODY_TYPES[bodyType];
        html += `<p class="small"><strong>${type.name} tip:</strong> ${type.recommendations.reps} reps. Focus: ${type.recommendations.focus}.</p>`;
    }

    if (exercises.length === 0) {
        html += '<p class="text-muted">No exercises found. Try different filters.</p>';
        resultsDiv.innerHTML = html;
        return;
    }

    html += '<div class="row">';

    exercises.forEach(function(exercise) {
        html += `
            <div class="col-md-6 mb-3">
                <div class="card h-100">
                    <img src="${escapeHtml(exercise.gifUrl)}" class="card-img-top" alt="Animation showing ${escapeHtml(exercise.name)}" loading="lazy">
                    <div class="card-body">
                        <h6 class="fw-bold text-capitalize">${escapeHtml(exercise.name)}</h6>
                        <p class="small text-muted mb-0">
                            <strong>Target:</strong> ${escapeHtml(exercise.target)}<br>
                            <strong>Equipment:</strong> ${escapeHtml(exercise.equipment)}
                        </p>
                    </div>
                </div>
            </div>`;
    });

    html += '</div>';
    resultsDiv.innerHTML = html;
}

// ---------- Only show muscles that have workouts for the picked equipment ----------
const equipmentMuscleCache = {};

async function updateMuscleOptions() {
    const equipment = document.getElementById('equipment').value;
    const muscleSelect = document.getElementById('muscleGroup');

    // No equipment picked: every muscle is allowed
    if (equipment === '') {
        Array.from(muscleSelect.options).forEach(function(option) {
            option.disabled = false;
        });
        return;
    }

    try {
        // Ask the API once for this equipment, then remember the answer
        if (!equipmentMuscleCache[equipment]) {
            const exercises = await fetchFromApi(`/exercises/equipment/${encodeURIComponent(EQUIPMENT_MAP[equipment])}`);
            equipmentMuscleCache[equipment] = new Set(exercises.map(function(exercise) {
                return exercise.bodyPart;
            }));
        }

        // If the user changed equipment while we were waiting, stop here
        if (document.getElementById('equipment').value !== equipment) {
            return;
        }

        const available = equipmentMuscleCache[equipment];

        Array.from(muscleSelect.options).forEach(function(option) {
            if (option.value === '') {
                return;
            }
            option.disabled = !available.has(MUSCLE_MAP[option.value]);
        });

        // If the picked muscle is now greyed out, clear it
        if (muscleSelect.selectedIndex > 0 && muscleSelect.options[muscleSelect.selectedIndex].disabled) {
            muscleSelect.value = '';
        }
    } catch (error) {
        console.error('Could not check muscles for this equipment:', error);
        Array.from(muscleSelect.options).forEach(function(option) {
            option.disabled = false;
        });
    }
}

// ---------- Start up ----------
document.addEventListener('DOMContentLoaded', function() {
    setupContactForm();

    const searchBtn = document.getElementById('searchBtn');
    if (searchBtn) {
        searchBtn.addEventListener('click', runSearch);
    }

    const equipmentSelect = document.getElementById('equipment');
    if (equipmentSelect) {
        equipmentSelect.addEventListener('change', updateMuscleOptions);
    }

       updateMuscleOptions();
});
