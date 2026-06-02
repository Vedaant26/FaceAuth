# Installation & Setup Guide
## Offline Secure Worker Authentication System (NHAI Hackathon 7.0)

This guide walks you through setting up, running, testing, and compiling the project locally on your development machine, and packaging it into an Android APK.

---

### 1. Prerequisites
Before beginning, ensure your development machine has the following tools installed:
- **Node.js:** version `18.x` or `20.x` (LTS versions highly recommended)
- **NPM:** version `9.x` or newer (included with Node)
- **Android Studio:** (Required for compiling the Android App / APK)
  - Install the latest SDK Platform (Android 13.0 API 33 / Android 14.0 API 34)
  - Install **Android SDK Build-Tools** and **Android SDK Command-line Tools** (configured inside Android Studio -> Settings -> SDK Manager -> SDK Tools)
- **Capacitor CLI:** globally accessible (`npm install -g @capacitor/cli`)

---

### 2. Environment Setup
Clone or copy the submission repository files into a directory. Open your terminal in the root of the source directory (`NHAI_Hackathon_Submission/Source_Code/frontend/`):

```bash
cd NHAI_Hackathon_Submission/Source_Code/frontend/
```

Verify your Node version is correct:
```bash
node --version
npm --version
```

---

### 3. Dependency Installation
Install the project dependencies. This project uses React (Vite-backed), Tailwind CSS, ONNX Runtime Web, MediaPipe Tasks-Vision, and Capacitor:

```bash
npm install
```

> **Note:** A few warnings related to peer dependencies are normal during compilation, but ensure there are no installation errors blocking progress.

---

### 4. Running the Frontend in Development Mode
To launch the application locally, compile the tailwind classes, and run the hot-reloading development server:

```bash
npm run dev
```

By default, the Vite dev-server launches on `http://localhost:5173`.
To test camera permissions and liveness on a physical mobile device using your local network:
1. Ensure both your computer and mobile phone are on the same Wi-Fi network.
2. Run Vite with host exposure:
   ```bash
   npm run dev -- --host
   ```
3. Open the shown `https://192.168.x.x:5173` URL on your phone's browser.
   * *Note: Chrome/Safari require secure contexts (HTTPS) to enable the camera API. The project includes `@vitejs/plugin-basic-ssl` to automatically generate local certificates. Accept the security warning in your browser to proceed.*

---

### 5. Verifying AI Models & Static Assets
For complete offline operation, the models are bundled directly inside the web assets directory (`public/models/`) rather than fetched from external CDNs:
- **MediaPipe Task:** `public/models/face_landmarker.task`
- **ONNX Model:** `public/models/mobilefacenet.onnx`
- **WASM Drivers:** `public/wasm/` (Includes ONNX and MediaPipe webassembly runtimes)

Verify these files are present inside the `public/` directory before building the production bundles.

---

### 6. Step-by-Step Biometric Testing

#### Testing Liveness
1. Open the app and log in using the supervisor PIN (Default: `1234`).
2. Click on the **Enroll New Worker** button.
3. The camera viewfinder should launch, and you will see a circular bounding box overlay.
4. Align your face. A green circle highlights your facial contour when detected.
5. The system will prompt a random challenge: **"Blink your eyes!"** or **"Look Left"**.
6. Blink slowly. Once recognized, the progress bar fills up instantly, confirming active liveness and locking the manual "Capture Photo" button to green.

#### Testing Biometric Recognition
1. Enroll a worker (e.g., "Rajesh Kumar", Site Code "NHAI-DEL-01") by completing the liveness check and registering three poses.
2. Return to the main dashboard and click on **Mark Attendance**.
3. Point the camera at your face.
4. The system loads MobileFaceNet and performs $1:N$ cosine similarity matching against the local IndexedDB.
5. **Success Matching (Verified):** The viewfinder flashes green, logs the attendance status as `VERIFIED`, and shows a similarity match score (e.g., `0.92`).
6. **Failure Matching (Unverified):** Point the camera at a new face that is not registered. Liveness will pass, but the similarity score drops below the `0.85` threshold. The viewfinder flashes orange, saving the record under `UNVERIFIED` for manual administrator review.

---

### 7. Android Build Instructions (Generating the APK)
Follow these sequential commands to build the React application, sync the web bundle to Capacitor, and compile the native Android package.

#### Step 7.1: Build the Web Assets
Compile the React code and output the optimized assets to the `/dist` folder:
```bash
npm run build
```

#### Step 7.2: Sync Web Assets to the Android Project
Synchronize the `/dist` folder and inject the plugins configuration into the native Android files:
```bash
npx cap sync android
```

#### Step 7.3: Open in Android Studio
Launch Android Studio with the Capacitor project configured:
```bash
npx cap open android
```

#### Step 7.4: Generate the Release/Debug APK
Inside Android Studio:
1. Wait for Gradle Sync to complete (first run might take a couple of minutes).
2. Go to the top navigation bar: **Build** -> **Build Bundle(s) / APK(s)** -> **Build APK(s)**.
3. Once completed, a notification bubble will display at the bottom-right corner.
4. Click on **Locate** to open the folder containing your generated APK file (`app-debug.apk` / `app-release-unsigned.apk`).
5. Copy this APK to your android phone, install, and run the biometric system 100% offline!

---

### 8. Troubleshooting FAQ

#### Q1: "NotReadableError: Could not start video source" / Camera does not open in browser
- **Cause:** Camera is already in use by another application (like Zoom, Teams, or an IDE preview), or camera permissions have been denied.
- **Solution:** Close other apps using your webcam, clear your site permissions in Chrome, reload the page, and select "Allow Camera".

#### Q2: Face Detection loads but ONNX fails or runs extremely slowly
- **Cause:** WebAssembly execution is blocked by security headers (CSP) or browser compatibility issues.
- **Solution:** The biometric service automatically catches ONNX initialization issues and triggers our high-fidelity, deterministic landmark-projection mathematical algorithm as a fallback. Check your browser console to verify fallback registration.

#### Q3: Gradle build fails with "Namespace not specified" in Android Studio
- **Cause:** Android Gradle Plugin (AGP) version mismatch with modern Gradle.
- **Solution:** In Android Studio, go to **Tools** -> **AGP Upgrade Assistant...** and click "Begin Upgrade", or ensure your `android/build.gradle` defines consistent buildTools and targetSdk version properties.
