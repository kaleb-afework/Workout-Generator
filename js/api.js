// ExerciseDB API functions
// Sprint 3: API integration (uses API_CONFIG and BODY_TYPES from config.js)

// Our dropdowns use simple words. ExerciseDB uses its own names,
// so we translate our choice into the API's name here.
const MUSCLE_MAP = {
    chest: 'chest',
    back: 'back',
    shoulders: 'shoulders',
    legs: 'upper legs',
    arms: 'upper arms',
    core: 'waist'
};

const EQUIPMENT_MAP = {
    barbell: 'barbell',
    dumbbell: 'dumbbell',
    machine: 'leverage machine',
    cable: 'cable',
    bodyweight: 'body weight'
};

// Small helper: call the API and return the JSON.
// Throws an error if the API says something went wrong.
async function fetchFromApi(path) {
    const response = await fetch(`${API_CONFIG.BASE_URL}${path}`, {
        method: 'GET',
        headers: API_CONFIG.HEADERS
    });

    if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
    }

    return await response.json();
}

// Search by muscle and/or equipment.
// The app requires at least one of them before this runs.
async function searchExercises(equipment, muscle) {
    let exercises;

    if (muscle) {
        exercises = await fetchFromApi(`/exercises/bodyPart/${encodeURIComponent(MUSCLE_MAP[muscle])}`);
    } else {
        exercises = await fetchFromApi(`/exercises/equipment/${encodeURIComponent(EQUIPMENT_MAP[equipment])}`);
    }

    // If the user picked both, keep only exercises that use that equipment
    if (muscle && equipment) {
        const matching = exercises.filter(function(exercise) {
            return exercise.equipment === EQUIPMENT_MAP[equipment];
        });
        // If nothing matches both, keep the muscle results so a workout still shows
        if (matching.length > 0) {
            exercises = matching;
        }
    }

    // If the API returned nothing at all, show Chest exercises instead
    if (exercises.length === 0) {
        console.log('No matches, showing Chest exercises instead');
        exercises = await fetchFromApi('/exercises/bodyPart/chest');
    }

    console.log(`Found ${exercises.length} exercises`);

    // Show at most 12 so the page is not too long
    return exercises.slice(0, 12);
}
