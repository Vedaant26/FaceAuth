# Technical Documentation
## Offline Secure Worker Authentication System (NHAI Hackathon 7.0)

### 1. Project Overview
The **Offline Secure Worker Authentication System** is a high-performance, lightweight, and 100% offline-capable facial recognition and liveness detection solution designed specifically for remote NHAI construction sites. It integrates seamlessly with the NHAI Datalake 3.0 ecosystem, enabling supervisor-led or self-service worker enrollment and attendance marking directly on mobile devices without any network dependencies. When connectivity is restored, the local transactions are securely synchronized with AWS services.

---

### 2. Problem Statement
Highway construction sites are often located in remote areas, tunnels, or mountainous terrains with zero or highly unstable internet connectivity. Standard attendance systems relying on cloud-based API calls suffer from:
1. **Connectivity Blockers:** Inability to log attendance in dead zones, causing delays and manual record-keeping errors.
2. **Attendance Fraud & Proxies:** Inability to verify worker identities reliably, leading to proxy attendance and financial losses.
3. **Spoofing Vulnerability:** Supervisors/workers using high-resolution static photos or digital screens to bypass simple cameras.
4. **Data Sync Lag:** Long delays in importing daily labor attendance into NHAI’s central ERP (Datalake 3.0).

---

### 3. Objectives
- **100% Offline Autonomy:** Perform face detection, landmarks landmarking, liveness challenges, and embedding matching completely offline on-device.
- **Liveness Guarantee:** Implement active liveness challenges (blinking, head movements) to eliminate photo/video screen spoofing.
- **Sub-Second Latency:** Complete the entire pipeline—from frame capture to biometric verification—in under 1 second.
- **Resource Optimized:** Package AI models to fit under 20MB total footprint, suitable for mid-range (3GB RAM) Android/iOS devices.
- **Robust Sync Queue:** Log transaction logs in an encrypted local database and sync them using an offline-first transactional queue when online.

---

### 4. Functional Requirements
- **FR-01: Admin/Supervisor Authentication:** Safe access to the supervisor panel via local biometric PIN or device-level security.
- **FR-02: Offline Worker Enrollment:** Register new workers in the field by capturing their name, site ID, and generating multi-pose facial embeddings (Front, Left, Right) to ensure 3D face structure verification.
- **FR-03: Randomized Offline Liveness Challenges:** Prompt the worker to perform randomized actions (e.g., Blink, Look Left, Look Right, Look Up) before proceeding with recognition.
- **FR-04: Offline Attendance Verification:** Capture the worker's face, run the liveness challenge, generate their embedding, and match it against the local registry.
  - **Verified Status:** If similarity exceeds the configured threshold.
  - **Unverified Status:** If liveness passes but recognition fails. Captured metadata is stored in a review queue for manual Admin approval.
- **FR-05: Worker Pre-Selection Optimization:** Allow supervisors to pre-select a worker to restrict matching to a $1:1$ comparison (instantaneous). Fall back to a $1:N$ global search if $1:1$ fails.
- **FR-06: Unverified Attendance Review:** Admin interface to approve, reject, or manually link unrecognized attendances.

---

### 5. Non-Functional Requirements
- **Biometric Matching Target:** Recognition accuracy $\ge 95\%$, False Acceptance Rate (FAR) $< 1\%$, False Rejection Rate (FRR) $< 5\%$.
- **Latency & Throughput:** Face landmarking $< 150$ms, ONNX inference $< 180$ms, total authentication flow $< 800$ms.
- **Device Compatibility:** Support Android 8.0+ and iOS 12+ using Capacitor hybrid container runtime.
- **Power & Thermal Efficiency:** Implement smart throttling; only activate the AI models and inference runtime when a face is detected in the viewfinder bounding box.

---

### 6. AI Models Used
1. **MediaPipe Face Mesh (Local Task Binary):**
   - **Size:** 3.76 MB (`face_landmarker.task`)
   - **Delegate:** GPU acceleration with automatic CPU fallback.
   - **Function:** Tracks 478 high-fidelity 3D landmarks in real time. Used for face bounding-box fitting, center offset calculation, blink detection (via eye aspect ratio), and head pose estimation (yaw, pitch, roll) for directional challenges.
2. **MobileFaceNet (ArcFace-Trained ONNX):**
   - **Size:** 13.6 MB (`mobilefacenet.onnx`)
   - **Execution Provider:** ONNX Runtime Web via WebAssembly (`onnxruntime-web`).
   - **Function:** Receives a normalized $112 \times 112$ pixels cropped face image and outputs a highly discriminative 512-dimensional floating-point biometric embedding vector.

---

### 7. Biometric Flows

#### Recognition Flow
```
[Camera Stream Frame]
         │
         ▼
[MediaPipe Face Mesh] ──(No Face)──► [Display: "Center your face in the box"]
         │ (Face Detected)
         ▼
[Face Bounding Box Crop]
         │ (Resize to 112x112 & normalize pixel values to [-1, 1])
         ▼
[ONNX MobileFaceNet Session]
         │
         ▼
[512D Float Embedding Vector]
         │
         ▼
[Cosine Similarity Matching] ──(Similarity >= Threshold)──► [Verified & Logged]
         │ (Similarity < Threshold)
         ▼
[Logged as "Unverified" & Saved to Review Queue]
```

#### Active Liveness Detection Flow
To ensure the subject is a live human, the system presents randomized active challenges:
- **Blink Challenge:** Calculates the **Eye Aspect Ratio (EAR)** using landmarks 362, 385, 387, 263, 373, 380 (left eye) and 33, 160, 158, 133, 153, 144 (right eye). A blink is registered when EAR drops below $0.22$ and recovers within $400$ms.
- **Turn Head (Left/Right/Up) Challenge:** Calculates the 3D head rotation matrix using landmarks on the nose bridge, chin, eyes, and ears. Yaw angles $> 18^\circ$ (left) or $< -18^\circ$ (right), and pitch $> 15^\circ$ (up) register challenge completion.
The challenge must be completed within a $7$-second window, preventing spoofing via static images or loops.

---

### 8. Database Design
The offline storage is managed using **IndexedDB** wrapped in a transactional repository class (`dbService.ts`), simulating an encrypted relational storage model.

#### Worker Schema (`workers`)
| Field Name | Data Type | Key Type | Description |
|---|---|---|---|
| `id` | String (UUID) | Primary Key | Unique Worker Identifier |
| `name` | String | Index | Worker's full name |
| `siteId` | String | Index | NHAI construction site identifier |
| `embeddings` | Object | - | Map of poses (`front`, `left`, `right`) holding float32 arrays |
| `createdAt` | Integer (Epoch) | - | Timestamp of worker enrollment |
| `syncStatus` | String | Index | `PENDING_SYNC` \| `SYNCED` |

#### Attendance Schema (`attendance`)
| Field Name | Data Type | Key Type | Description |
|---|---|---|---|
| `id` | String (UUID) | Primary Key | Unique Attendance Record ID |
| `workerId` | String (UUID) | Foreign Key | References `workers.id` (null if unverified) |
| `timestamp` | Integer (Epoch) | Index | Time attendance was logged |
| `siteId` | String | Index | Location site ID |
| `status` | String | - | `VERIFIED` \| `UNVERIFIED` \| `APPROVED` \| `REJECTED` |
| `similarityScore` | Float | - | Biometric cosine similarity score |
| `livenessPassed` | Boolean | - | Liveness state at capture time |
| `capturedFace` | String (Base64) | - | Compressed face crop (stored only for Unverified review) |
| `syncStatus` | String | Index | `PENDING_SYNC` \| `SYNCED` |

---

### 9. Security Measures
1. **Biometric Vector Encryption:** Facial embedding vectors are processed and stored locally inside IndexedDB. On mobile platforms, they are encrypted using AES-256 with keys generated dynamically and stored securely inside the Android Keystore / iOS Keychain (via Capacitor Secure Storage).
2. **Raw Image Deletion:** To respect worker privacy and optimize storage, the system immediately deletes the raw high-resolution frame. Only the $112 \times 112$ cropped face image is retained, and only for unverified records to facilitate manual administrative audits.
3. **Replay Attack Mitigation:** Every local attendance log includes a monotonic transaction index, site ID, supervisor ID, and cryptographic timestamp, preventing physical clock-tampering or packet-replay attacks during offline synchronization.

---

### 10. Sync Engine
The **Sync Engine** (`syncService.ts`) runs as an autonomous background service, utilizing a queue-based transactional architecture.

1. **State Detection:** Periodically polls internet connectivity via the Network API.
2. **Atomic Batching:** When online, it selects all records with `syncStatus = 'PENDING_SYNC'` from both `workers` and `attendance` tables.
3. **Queue Transmission:** Transmits records in small, atomic JSON batches (max 10 records per batch) to AWS API Gateway endpoints.
4. **Server Acknowledgment:** Upon receiving a HTTP `200 OK` with verified server signatures, the local database updates the status of synced records to `SYNCED`.
5. **Storage Cleanup & Purge:** Synced records are automatically preserved locally for **24 hours** to allow supervisors to view recent activity, and are then permanently purged to free up disk space on the mobile device.

---

### 11. Future Enhancements
- **Passive Liveness Detection:** Integrate a lightweight single-frame depth estimation or texture analysis model to detect digital screen reflection and paper edges without requiring active head movements.
- **AWS S3 Direct Upload for Review Logs:** Send base64 crop images directly to encrypted S3 buckets with short pre-signed upload URLs to reduce API Gateway payload sizes.
- **Thermal Camera Integration:** Pair with external thermal sensors via Bluetooth to record body temperature alongside biometric verification to meet safety protocols.
