// ===================================
// Unified script.js for Passport OCR
// Image upload via multipart/form-data
// ===================================

// ------------------------------
// Detect page elements
// ------------------------------
const video = document.getElementById("camera-preview") || document.getElementById("camera");
const captureBtn = document.getElementById("captureBtn");
const nextBtn = document.getElementById("nextBtn");
const container = document.querySelector(".container");
const retakeBtn = document.getElementById("retakeBtn");
const continueCameraBtn = document.getElementById("continueCameraBtn");

// State
let photoTaken = false;
let capturedData = "";

// ------------------------------
// Start camera preview
// ------------------------------
async function startCamera() {
  if (!video) return;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
    });
    video.srcObject = stream;
  } catch (err) {
    alert("Camera access denied or unavailable.");
    console.error(err);
  }
}

// Start camera automatically if video element exists
if (video) startCamera();

// ------------------------------
// Capture photo
// ------------------------------
if (captureBtn) {
  captureBtn.addEventListener("click", () => {
    if (!video) return;

    // Create canvas to capture frame
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);

    // Convert to base64
    capturedData = canvas.toDataURL("image/jpeg");

    // Show preview
    let img = document.getElementById("captured-img");
    if (!img && container) {
      img = document.createElement("img");
      img.id = "captured-img";
      img.style.display = "block";
      img.style.margin = "12px auto";
      img.style.maxWidth = "320px";
      img.style.border = "2px solid #004aad";
      img.style.borderRadius = "8px";
      container.appendChild(img);
    }
    if (img) img.src = capturedData;

    // Update state
    photoTaken = true;
    if (nextBtn) nextBtn.disabled = false;
  });
}

// ------------------------------
// Convert base64 → Blob
// ------------------------------
function dataURLtoBlob(dataURL) {
  const parts = dataURL.split(",");
  const mime = parts[0].match(/:(.*?);/)[1];
  const binary = atob(parts[1]);
  const array = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    array[i] = binary.charCodeAt(i);
  }
  return new Blob([array], { type: mime });
}

// ------------------------------
// Backend integration (IMAGE ONLY)
// ------------------------------
const BACKEND_URL = "password-autofill-backend-production.up.railway.app";

async function sendImageToBackend() {
  if (!photoTaken) {
    alert("Please capture the passport image first.");
    return;
  }

  const imageBlob = dataURLtoBlob(capturedData);
  const imageFile = new File([imageBlob], "passport.jpg", { type: "image/jpeg" });
  const formData = new FormData();
  formData.append("image", imageFile); // must match backend

  try {
    const response = await fetch(BACKEND_URL, {
      method: "POST",
      body: formData, // ❗ NO headers
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(text);
    }

    const ocrResult = await response.json();

    // Save OCR result
    sessionStorage.setItem("ocrData", JSON.stringify(ocrResult));
    sessionStorage.setItem("passportImage", capturedData);

    // Go to verification page
    window.location.href = "verify.html";
  } catch (err) {
    console.error(err);
    alert("Failed to connect to backend OCR service.");
  }
}

// ------------------------------
// Next button
// ------------------------------
if (nextBtn) {
  nextBtn.disabled = true;
  nextBtn.addEventListener("click", sendImageToBackend);
}

// ------------------------------
// Retake photo
// ------------------------------
if (retakeBtn) {
  retakeBtn.addEventListener("click", () => {
    photoTaken = false;
    capturedData = "";
    if (nextBtn) nextBtn.disabled = true;
    startCamera();
  });
}

// ------------------------------
// Verify page: Prefill OCR fields
// ------------------------------
function prefillVerifyPage() {
  const raw = sessionStorage.getItem("ocrData");
  if (!raw) return;

  const ocrData = JSON.parse(raw);
  const fields = [
    "firstName",
    "lastName",
    "passportNumber",
    "nationality",
    "dateOfBirth",
    "gender",
    "expiryDate",
  ];

  fields.forEach((id) => {
    const el = document.getElementById(id);
    if (el && ocrData[id]) el.value = ocrData[id];
  });
}

// Execute prefill on page load
prefillVerifyPage();
