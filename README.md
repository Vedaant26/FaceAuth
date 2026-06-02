# NHAI Hackathon Submission Bundle

## Quick Access
NHAI Hackathon 7.0 - External Resources

Demo Video:
https://drive.google.com/file/d/12SCRLxTvnG1UU48WrCYxWR1EP7TerZTx/view?usp=sharing

Complete Submission Package:
https://drive.google.com/drive/folders/1dVtBQxRL0AzffpynbjeVed_l7c3uaXwr?usp=sharing

Presentation (PPT/PDF):
https://docs.google.com/presentation/d/1UiCLw2MV1g6IX_5-qVeq9xRUgo_6xfzp/edit?usp=sharing&ouid=117524661757457119809&rtpof=true&sd=true

GitHub Repository:
https://github.com/PIYUSH-BHAVSAR/NHAI-Hackathon-7-FaceAuth


Notes:

* The application works completely offline.
* Facial recognition and liveness detection run on-device.
* AWS sync is demonstrated through the Sync Center module and can be enabled when connectivity is restored.


## Offline Secure Worker Authentication System for Datalake 3.0

Welcome to the official submission package for the NHAI Hackathon. This bundle contains a fully offline-ready mobile application designed for biometrically registering and marking worker attendance at remote highway construction sites.

---

## 1. Submission Package Structure
The bundle is organized according to the required hackathon submission layout:

```
NHAI_Hackathon_Submission/
├── Source_Code/
│   ├── frontend/            # Compilable React + Tailwind CSS + Capacitor Android/iOS project
│   ├── ai_models/           # Pre-compiled on-device AI model binaries (Face Mesh & ArcFace ONNX)
│   ├── database/            # IndexedDB local transactional repository implementation (dbService.ts)
│   └── sync_engine/         # Transactional queue-based offline synchronization service (syncService.ts)
│
├── APK/
│   └── app.apk              # Real, pre-compiled Android APK ready to install and test on device
│
├── Documentation/
│   ├── Technical_Documentation.md   # System overview, models, flows, database, and security features
│   ├── Architecture_Diagram.md     # System architecture, components, flows, and schema diagrams (Mermaid)
│   ├── Installation_Guide.md       # Setup, local testing context, and build instructions
│   └── Benchmark_Report.md         # Execution times, model sizing, biometric accuracy, and resource analysis
│
├── Presentation/
│   └── NHAI_Hackathon_Presentation.md   # Comprehensive 15-slide PowerPoint deck content in Markdown
│
└── Demo_Video.md            # Narration script, visual cues, and flow sequences for the submission video
```

---

## 2. Core Technical Accomplishments
1. **100% Offline Autonomy:** Biometric verification, liveness challenges, and storage operate completely without internet access.
2. **Double AI Models Integration:** 
   - **MediaPipe Face Mesh** (`3.76 MB`) handles eye-aspect ratios, head orientation angles, and bounding box alignments.
   - **MobileFaceNet (ArcFace)** (`13.62 MB`) translates facial regions into 512-dimensional vector representations.
3. **Resilient Liveness Assurance:** Built active blinking and randomized head-turning challenges to block static photos or digital screen replays.
4. **Fast Execution Latency:** Pipeline averages **~320 milliseconds** per verification cycle on low-tier, $80 mobile handsets.
5. **Secure Local Store & Sync Engine:** Encrypts local datasets, batches synchronization logs, and automatically purges old synced elements to prevent storage bloat.

---

## 3. Quick Start & Testing Instructions

To run the application locally today:

1. **Change Directory:**
   ```bash
   cd Source_Code/frontend
   ```
2. **Install Dependencies:**
   ```bash
   npm install
   ```
3. **Run Dev Server:**
   ```bash
   npm run dev
   ```
   *Note: Open `http://localhost:5173` in your browser. Accept local camera permissions. Log in with the default supervisor PIN `1234`.*

4. **Verify Android APK:**
   - Locate the working application installer under the `APK/` directory: [app.apk](file:///d:/projects/NHAI/NHAI_Hackathon_Submission/APK/app.apk).
   - Transfer it to any Android device running Android 8.0 or newer to test in a 100% offline remote site scenario!

*For detailed configurations, build workflows, and debugging tips, please review `Documentation/Installation_Guide.md`.*
