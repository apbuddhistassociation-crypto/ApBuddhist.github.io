// registration-logic.js

// Import necessary Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, doc, setDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-storage.js";

// --- FIREBASE CONFIGURATION ---
const firebaseConfig = {
    apiKey: "AIzaSy...", 
    authDomain: "andhrabuddhistassociation.firebaseapp.com",
    projectId: "andhrabuddhistassociation", 
    storageBucket: "andhrabuddhistassociation.appspot.com",
    messagingSenderId: "...",
    appId: "1:..."
};

// --- GLOBAL VARIABLES ---
const appId = 'andhra-buddhist-association';
const initialAuthToken = null; // Not required unless you’re using custom authentication

let db, auth, storage, userId;

// --- UTILITY FUNCTIONS ---
function displayMessage(text, type) {
    const messageBox = document.getElementById('message-box');
    messageBox.textContent = text;
    messageBox.className = '';
    messageBox.classList.add(type);
    messageBox.style.display = 'block';
}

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

// --- FIREBASE INITIALIZATION ---
async function initializeFirebase() {
    try {
        const app = initializeApp(firebaseConfig);
        auth = getAuth(app);
        db = getFirestore(app);
        storage = getStorage(app);

        await new Promise(resolve => {
            const unsubscribe = onAuthStateChanged(auth, async (user) => {
                if (!user) {
                    await signInAnonymously(auth).catch(err => console.error("Anonymous Sign-In Failed:", err));
                }
                unsubscribe();
                resolve();
            });
        });

        userId = auth.currentUser?.uid || 'anonymous-' + crypto.randomUUID();
        displayMessage('నమోదు ఫారమ్ సిద్ధంగా ఉంది.', 'success');

    } catch (error) {
        console.error("Firebase Initialization Error:", error);
        displayMessage(`Firebase Initialization Error: ${error.message}`, 'error');
    }
}

// --- FILE UPLOAD ---
async function uploadFile(file, fileName, type) {
    if (!file) return null;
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

// --- FORM SUBMISSION ---
document.getElementById('registration-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    setButtonState(true);

    const form = e.target;
    const data = new FormData(form);

    try {
        if (!userId || !db || !storage) throw new Error("Firebase services are not fully initialized.");

        const photoFile = document.getElementById('photo').files[0] || null;
        const aadharFile = document.getElementById('aadhar_copy').files[0] || null;

        const photoUrl = await uploadFile(photoFile, photoFile?.name || 'photo.jpg', 'photo');
        const aadharUrl = await uploadFile(aadharFile, aadharFile?.name || 'aadhar.pdf', 'aadhar');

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
            photoUrl: photoUrl || 'N/A',
            aadharCopyUrl: aadharUrl || 'N/A',
            membershipFee: 30,
            registrationDate: new Date().toISOString(),
            status: 'Pending',
            userId: userId,
        };

        const docRef = doc(db, `artifacts/${appId}/public/data/member_registrations`, userId);
        await setDoc(docRef, registrationData);

        displayMessage('నమోదు విజయవంతమైంది! ధన్యవాదాలు. మీ User ID: ' + userId, 'success');
        form.reset();
        document.getElementById('terms').checked = false;

    } catch (error) {
        console.error("Registration Error:", error);
        displayMessage(`నమోదు విఫలమైంది: ${error.message}`, 'error');
    } finally {
        setButtonState(false);
    }
});

initializeFirebase();
