// registration-logic.js

// Import necessary Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, doc, setDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-storage.js";
// import { setLogLevel } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"; // Optional: Uncomment to enable logging

// --- GLOBAL VARIABLES (Provided by Canvas Environment) ---
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : null;
const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;

let db, auth, storage, userId;

// --- UTILITY FUNCTIONS ---
/**
 * Displays a message to the user in the designated message box.
 * @param {string} text - The message content.
 * @param {'loading'|'success'|'error'} type - The type of message for styling.
 */
function displayMessage(text, type) {
    const messageBox = document.getElementById('message-box');
    messageBox.textContent = text;
    messageBox.className = ''; // Reset classes
    messageBox.classList.add(type);
    messageBox.style.display = 'block';
}

/**
 * Sets the visual state of the submission button (loading or ready).
 * @param {boolean} isLoading - True to show loading state, false otherwise.
 */
function setButtonState(isLoading) {
    const button = document.getElementById('submit-button');
    if (isLoading) {
        button.disabled = true;
        button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> నమోదు అవుతోంది...';
        displayMessage('నమోదు ప్రక్రియ మొదలయింది. దయచేసి వేచి ఉండండి...', 'loading');
    } else {
        button.disabled = false;
        button.innerHTML = '<i class="fas fa-check-circle"></i> సభ్యులుగా నమోదు చేయండి';
    }
}

// --- FIREBASE INITIALIZATION AND AUTHENTICATION ---
async function initializeFirebase() {
    if (!firebaseConfig) {
        displayMessage('Error: Firebase configuration not found. Cannot proceed with registration.', 'error');
        return;
    }

    try {
        const app = initializeApp(firebaseConfig);
        auth = getAuth(app);
        db = getFirestore(app);
        storage = getStorage(app);

        // Authenticate user using custom token or anonymously
        await new Promise(resolve => {
            const unsubscribe = onAuthStateChanged(auth, async (user) => {
                if (!user) {
                    if (initialAuthToken) {
                        await signInWithCustomToken(auth, initialAuthToken).catch(err => console.error("Custom Token Sign-In Failed:", err));
                    } else {
                        await signInAnonymously(auth).catch(err => console.error("Anonymous Sign-In Failed:", err));
                    }
                }
                // Once the initial auth state is processed, resolve the promise
                unsubscribe();
                resolve();
            });
        });

        // Ensure we have a valid userId
        userId = auth.currentUser?.uid || 'anonymous-' + crypto.randomUUID();
        displayMessage('నమోదు ఫారమ్ సిద్ధంగా ఉంది.', 'success');

    } catch (error) {
        console.error("Firebase Initialization Error:", error);
        displayMessage(`Firebase Initialization Error: ${error.message}`, 'error');
    }
}

// --- STORAGE UPLOAD FUNCTION ---
/**
 * Uploads a file to Firebase Storage.
 * @param {File | null} file - The file object to upload.
 * @param {string} fileName - The desired file name.
 * @param {string} type - The folder type (e.g., 'photo', 'aadhar').
 * @returns {Promise<string | null>} - The download URL or null if no file provided.
 */
async function uploadFile(file, fileName, type) {
    if (!file) return null;

    // Storage path: /artifacts/{appId}/public/registration/{userId}/{type}/{fileName}
    const storageRef = ref(storage, `artifacts/${appId}/public/registration/${userId}/${type}/${fileName}`);

    try {
        await uploadBytes(storageRef, file);
        const url = await getDownloadURL(storageRef);
        return url;
    } catch (error) {
        console.error(`Error uploading ${type}:`, error);
        throw new Error(`ఫైల్ అప్‌లోడ్ విఫలమైంది: ${type} - ${error.message}`);
    }
}

// --- FORM SUBMISSION HANDLER ---
document.getElementById('registration-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    setButtonState(true);

    const form = e.target;
    const data = new FormData(form);

    try {
        if (!userId || !db || !storage) {
             throw new Error("Firebase services are not fully initialized.");
        }

        // 1. Upload files first
        // Check if file inputs contain actual files
        const photoInput = document.getElementById('photo');
        const aadharInput = document.getElementById('aadhar_copy');

        const photoFile = photoInput.files.length > 0 ? photoInput.files[0] : null;
        const aadharCopyFile = aadharInput.files.length > 0 ? aadharInput.files[0] : null;

        const photoUrl = await uploadFile(photoFile, photoFile?.name || 'photo.jpg', 'photo');
        const aadharCopyUrl = await uploadFile(aadharCopyFile, aadharCopyFile?.name || 'aadhar_copy.pdf', 'aadhar');

        // 2. Prepare data for Firestore
        const registrationData = {
            fullName: data.get('fullName') || 'N/A',
            birthDate: data.get('birthDate') || 'N/A',
            gender: data.get('gender') || 'N/A',
            phone: data.get('phone') || 'N/A',
            email: data.get('email') || 'N/A',
            aadhar: data.get('aadhar') || 'N/A',
            profession: data.get('profession') || 'N/A',
            state: data.get('state') || 'Andhra Pradesh',
            pincode: data.get('pincode') || 'N/A',
            address: data.get('address') || 'N/A',
            photoUrl: photoUrl || 'N/A', // Store the download URL
            aadharCopyUrl: aadharCopyUrl || 'N/A', // Store the download URL
            membershipFee: 30,
            registrationDate: new Date().toISOString(),
            status: 'Pending',
            userId: userId, // Document ID will be based on this userId
        };

        // 3. Save data to Firestore (using userId as the Document ID for uniqueness)
        // Collection Path: /artifacts/{appId}/public/data/member_registrations
        const docRef = doc(db, `artifacts/${appId}/public/data/member_registrations`, userId);
        await setDoc(docRef, registrationData);

        displayMessage('నమోదు విజయవంతమైంది! ధన్యవాదాలు. మీ User ID: ' + userId, 'success');
        form.reset();
        // Manually reset the required checkbox
        document.getElementById('terms').checked = false;

    } catch (error) {
        console.error("Registration Error:", error);
        // Display user-friendly error message
        displayMessage(`నమోదు విఫలమైంది: ${error.message.includes("విఫలమైంది") ? error.message : "ఒక సాంకేతిక లోపం సంభవించింది."}`, 'error');
    } finally {
        setButtonState(false);
    }
});

// --- Run Initialization ---
initializeFirebase();
