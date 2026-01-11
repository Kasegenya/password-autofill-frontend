// ===================================
// Unified script.js for NMB Passport Flow
// ===================================

// ------------------------------
// Detect page elements
// ------------------------------
const video = document.getElementById('camera-preview') || document.getElementById('camera');
const captureBtn = document.getElementById('captureBtn');
const nextBtn = document.getElementById('nextBtn');
const phone = document.getElementById('phone');
const email = document.getElementById('email');
const container = document.querySelector('.container');
const retakeBtn = document.getElementById('retakeBtn');
const continueCameraBtn = document.getElementById('continueCameraBtn');

// Flags
let photoTaken = false;
let capturedData = "";

// ------------------------------
// Start camera preview
// ------------------------------
async function startCamera() {
  if (!video) return;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } }
    });
    video.srcObject = stream;
  } catch (err) {
    alert("Camera access denied or unavailable.");
    console.error(err);
  }
}

// Start camera if video exists
if (video) startCamera();

// ------------------------------
// Take photo (Landing page)
// ------------------------------
if (captureBtn) {
  captureBtn.addEventListener('click', () => {
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    capturedData = canvas.toDataURL('image/png');

    // Show preview
    let img = document.getElementById('captured-img');
    if (!img && container) {
      img = document.createElement('img');
      img.id = 'captured-img';
      img.style.display = "block";
      img.style.margin = "10px auto";
      img.style.maxWidth = "320px";
      img.style.border = "2px solid #004aad";
      img.style.borderRadius = "8px";
      container.appendChild(img);
    }
    if (img) img.src = capturedData;

    photoTaken = true;
    validateForm();
  });
}

// ------------------------------
// Validation (Landing page)
// ------------------------------
function isValidPhone(value) { return /^0\d{9}$/.test(value.trim()); }
function isValidEmail(value) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()); }

function validateForm() {
  if (!nextBtn) return;
  const phoneOk = phone ? isValidPhone(phone.value) : true;
  const emailOk = email ? isValidEmail(email.value) : true;
  nextBtn.disabled = !(photoTaken && phoneOk && emailOk);
}

if (phone) phone.addEventListener('input', validateForm);
if (email) email.addEventListener('input', validateForm);

// ------------------------------
// Backend integration (Landing page)
// ------------------------------
const BACKEND_URL = "http://10.117.17.61:8082/api/ocr/passport";

async function sendDataToBackend() {
  if (!photoTaken || !phone.value || !email.value) {
    alert("Please capture a photo and enter phone/email before continuing");
    return;
  }

  const payload = {
    photo: capturedData,        // base64 image
    phone: phone.value.trim(),
    email: email.value.trim()
  };

  try {
    const response = await fetch(BACKEND_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (result.success) {
      // Save OCR result to sessionStorage
      sessionStorage.setItem("ocrData", JSON.stringify(result.data || {}));
      sessionStorage.setItem("passportImage", capturedData);

      // Go to verify page
      window.location.href = "verify.html";
    } else {
      alert("Failed to send data: " + result.message);
    }
  } catch (err) {
    console.error(err);
    alert("Error connecting to backend");
  }
}

// ------------------------------
// Next button (Landing page)
// ------------------------------
if (nextBtn) {
  nextBtn.addEventListener('click', () => {
    if (!photoTaken) { alert("Please capture your passport photo first!"); return; }
    if (nextBtn.disabled) { alert("Please enter valid phone and email!"); return; }
    sendDataToBackend();
  });
}

// ------------------------------
// Camera page: Continue after retake
// ------------------------------
if (continueCameraBtn) {
  continueCameraBtn.addEventListener('click', () => {
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const imageData = canvas.toDataURL("image/png");

    // Simulate OCR call or backend request here
    // You can replace with fetch to backend
    const ocrData = {
      firstName: "John",
      lastName: "Doe",
      passportNumber: "A1234567",
      nationality: "Tanzania",
      dateOfBirth: "1990-01-01",
      gender: "Male",
      expiryDate: "2030-01-01"
    };

    sessionStorage.setItem("ocrData", JSON.stringify(ocrData));
    sessionStorage.setItem("passportImage", imageData);

    // Go back to verify page
    window.location.href = "verify.html";
  });
}

// ------------------------------
// Camera page: Retake button
// ------------------------------
if (retakeBtn) {
  retakeBtn.addEventListener('click', () => {
    photoTaken = false;
    capturedData = "";
    startCamera();
  });
}

// ------------------------------
// Verify page: Prefill fields
// ------------------------------
function prefillVerifyPage() {
  const ocrData = JSON.parse(sessionStorage.getItem("ocrData") || "{}");
  if (!ocrData) return;

  const fields = ["firstName","lastName","passportNumber","nationality","dateOfBirth","gender","expiryDate"];
  fields.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = ocrData[id] || "";
  });
}

// Run on verify page
prefillVerifyPage();
