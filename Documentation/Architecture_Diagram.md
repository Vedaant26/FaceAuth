# Architecture & Flow Diagrams
This document contains detailed system diagrams and flowcharts describing the Offline Secure Worker Authentication System. All diagrams are rendered using standard Mermaid.js syntax.

---

## 1. System Architecture Diagram
The high-level block diagram illustrates how the Capacitor Mobile App functions as a fully detached client containing local databases and AI engines, and how it interacts with AWS when online.

```mermaid
graph TB
    subgraph MobileDevice [Mobile Android/iOS Device (Capacitor Container)]
        direction TB
        UI[React & Tailwind Frontend]
        
        subgraph AIEngine [Local AI Engine]
            MP[MediaPipe Face Mesh WASM]
            ONNX[ONNX Runtime Web WASM]
            BF[Fallback Landmark Projection]
        end
        
        subgraph LocalStorage [Encrypted Local Storage]
            IDB[(IndexedDB Schema)]
            SEC[Capacitor Secure Storage Keychain]
        end
        
        SE[Offline Sync Engine]
    end

    subgraph AWSCloud [AWS Cloud Infrastructure]
        AGW[AWS API Gateway]
        L_Sync[Lambda: Sync & Process]
        L_Auth[Lambda: Admin Auth]
        DDB[(Amazon DynamoDB)]
        S3[(AWS S3 Bucket: Review Crops)]
    end

    %% Connections within Mobile
    UI <--> AIEngine
    UI <--> IDB
    SE <--> IDB
    IDB -.-> |Encryption Key| SEC
    
    %% Connections Mobile to Cloud
    SE ====> |HTTPS REST Batches| AGW
    AGW <--> L_Sync
    AGW <--> L_Auth
    L_Sync <--> DDB
    L_Sync <--> S3
```

---

## 2. Component Diagram
Shows the relationships and data boundaries between the key functional classes inside the React application codebase.

```mermaid
classDiagram
    class App {
        +State currentScreen
        +State activeUser
        +navigate()
    }
    class CameraViewfinder {
        +HTMLVideoElement videoRef
        +Boolean hasDetectedFace
        +startCamera()
        +captureFrame()
    }
    class BiometricService {
        -FaceLandmarker faceLandmarker
        -InferenceSession ortSession
        +loadFaceMesh()
        +loadMobileFaceNet()
        +detectFace(video)
        +validateFaceQuality(video, results) QualityReport
        +checkLiveness(landmarks, challenge) LivenessReport
        +generateEmbedding(crop) Float32Array
    }
    class DbService {
        -IDBDatabase db
        +saveWorker(worker)
        +getWorker(id)
        +getAllWorkers()
        +saveAttendance(record)
        +getPendingSync()
        +markAsSynced(entity, id)
        +purgeSyncedOldRecords()
    }
    class SyncService {
        -Boolean isOnline
        -Boolean isSyncing
        +pollNetworkState()
        +triggerSync()
        -uploadToAWS(batch)
    }

    App --> CameraViewfinder
    App --> DbService
    App --> SyncService
    CameraViewfinder --> BiometricService
    SyncService --> DbService
```

---

## 3. Enrollment Flow Diagram
Step-by-step logic for enrolling a new worker offline. Requires verification of three unique angles (Front, Left, Right) to build a robust biometric profile.

```mermaid
sequenceDiagram
    autonumber
    actor Admin
    participant UI as Enrollment UI
    participant Camera as Camera Viewfinder
    participant AI as Biometric Service
    participant DB as IndexedDB Local

    Admin->>UI: Enter Worker Details (Name, Site ID)
    UI->>Camera: Activate Bounding Box
    Camera->>UI: Stream Frames
    
    rect rgb(200, 220, 240)
        note right of UI: Phase 1: Liveness Challenge
        UI->>UI: Select Random Active Challenge (e.g., Blink)
        loop Until blink detected or timeout (7s)
            Camera->>AI: Send Frame
            AI->>UI: Calculate Eye Aspect Ratio (EAR)
            Note over AI: If EAR < 0.22, blink recorded
        end
        UI->>Admin: Liveness Confirmed
    end

    rect rgb(220, 240, 220)
        note right of UI: Phase 2: Multi-Pose Capture
        loop Pose in [Front, Left, Right]
            UI->>Admin: Prompt: "Turn face to [Pose]"
            loop Until face angle matches and quality is high
                Camera->>AI: Send Frame
                AI->>AI: Calculate head Yaw/Pitch/Roll & Blur
            end
            AI->>AI: Crop Face (112x112)
            AI->>AI: Run MobileFaceNet Inference
            AI->>UI: Return 512D Embedding
        end
    end

    UI->>DB: Save Worker (Name, Site, Poses Embeddings, PENDING_SYNC)
    DB-->>UI: Confirm Write Success
    UI-->>Admin: Display: "Worker Registered Successfully!"
```

---

## 4. Attendance Flow Diagram
Logic path executed when marking attendance offline, featuring $1:1$ matching optimization and local review routing.

```mermaid
flowchart TD
    A[Start Attendance Capture] --> B[Supervisor Selects Worker from List?]
    B -- Yes (1:1 Optimized Match) --> C[Load Selected Worker Embeddings]
    B -- No (1:N Global Search) --> D[Load All Registered Workers Embeddings]
    
    C & D --> E[Activate Camera Viewfinder]
    E --> F[Run Randomized Active Liveness Challenge]
    
    F --> G{Liveness Passed?}
    G -- No --> H[Reject Attempt & Notify Supervisor]
    
    G -- Yes --> I[Capture Best Video Frame]
    I --> J[Run Quality Assessment: Brightness, Sharpness, Alignment]
    
    J --> K{Quality Acceptable?}
    K -- No --> L[Enable Torch / Prompt Supervisor to adjust angle & Retry]
    
    K -- Yes --> M[Crop Face & Generate 512D Embedding Vector]
    M --> N{Supervisor Selected Worker?}
    
    N -- Yes --> O[Compare Cosine Distance against Selected Worker]
    O --> P{Score >= 0.85 Threshold?}
    
    P -- Yes --> Q[Log Attendance: STATUS = VERIFIED, syncStatus = PENDING_SYNC]
    P -- No --> R[Fallback: Compare Cosine Distance against All Workers]
    
    N -- No --> R
    R --> S{Best Similarity Match >= 0.85?}
    
    S -- Yes --> Q
    S -- No --> T[Log Attendance: STATUS = UNVERIFIED, Save base64 image, syncStatus = PENDING_SYNC]
    
    Q & T --> U[Close Camera & Show Status Screen]
```

---

## 5. Sync & Purge Flow Diagram
Describes the scheduled queue worker that periodically flushes offline transactions to AWS and cleans up local tables.

```mermaid
stateDiagram-v2
    [*] --> Idle
    
    state Idle {
        [*] --> CheckConnectivity
        CheckConnectivity --> Offline: Internet Down
        CheckConnectivity --> Online: Internet Restored
        Offline --> CheckConnectivity: Wait 15s
    }

    Idle --> SyncInProgress: Online & Pending Records Found
    
    state SyncInProgress {
        [*] --> FetchPendingRecords
        FetchPendingRecords --> BatchPrepare: Group up to 10 records
        BatchPrepare --> PostToAWS: POST /workers & /attendance
        
        state PostToAWS {
            [*] --> AWS_API_Gateway
            AWS_API_Gateway --> AWS_Lambda
            AWS_Lambda --> SaveToDynamoDB
        }
        
        PostToAWS --> SuccessAck: HTTP 200 Received
        PostToAWS --> ErrorRetry: Connection Drop / HTTP 5xx
        
        SuccessAck --> MarkDB: Update local syncStatus = 'SYNCED'
        ErrorRetry --> FailRetryQueue: Mark for retry, wait 30s
    }
    
    SyncInProgress --> PurgePhase: All pending batches complete
    
    state PurgePhase {
        [*] --> QuerySyncedRecords
        QuerySyncedRecords --> CheckTimestamp: Age > 24 Hours?
        CheckTimestamp --> DeleteRecord: Yes
        CheckTimestamp --> RetainRecord: No (Keep for dashboard view)
        DeleteRecord --> PermanentPurge
    }

    PurgePhase --> Idle: Done
```

---

## 6. Database Structure Diagram
Relational schema showing indexes and foreign keys managed programmatically inside IndexedDB.

```mermaid
erDiagram
    workers ||--o{ attendance : "has logged"
    workers {
        string id PK "UUID"
        string name INDEX "Full Name"
        string siteId INDEX "Site Code"
        object embeddings "Map: front, left, right embeddings"
        int createdAt "Epoch Timestamp"
        string syncStatus INDEX "PENDING_SYNC | SYNCED"
    }

    attendance {
        string id PK "UUID"
        string workerId FK "References workers.id"
        int timestamp INDEX "Epoch time captured"
        string siteId INDEX "Location code"
        string status "VERIFIED | UNVERIFIED | APPROVED | REJECTED"
        float similarityScore "ArcFace similarity score"
        boolean livenessPassed "Challenge success status"
        string capturedFace "Base64 string (Unverified only)"
        string syncStatus INDEX "PENDING_SYNC | SYNCED"
    }
```
