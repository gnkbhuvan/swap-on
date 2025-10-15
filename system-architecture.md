# System Architecture Diagram

## High-Level Architecture

```mermaid
graph TB
    subgraph "Browser Environment"
        subgraph "Chrome Extension"
            A[Popup UI] --> B[Background Service Worker]
            C[Content Script] --> B
            D[Options Page] --> B
        end
        
        subgraph "Storage"
            E[Chrome Local Storage]
            B --> E
            C --> E
        end
    end
    
    subgraph "External Services"
        F[Google Gemini API<br/>gemini-2.5-flash-image]
        B --> F
    end
    
    subgraph "Target Websites"
        G[Shopify-based Stores]
        C --> G
    end
```

## Data Flow Architecture

```mermaid
sequenceDiagram
    participant U as User
    participant P as Popup UI
    participant CS as Content Script
    participant BW as Background Worker
    participant API as Gemini API
    participant S as Local Storage
    
    Note over U,S: Initial Setup
    U->>P: Upload persona image
    P->>S: Store persona data
    
    Note over U,S: Active Browsing
    U->>CS: Visits e-commerce site
    CS->>CS: Detect clothing images
    CS->>BW: Request image generation
    BW->>S: Check cache
    alt Cache miss
        BW->>API: Send persona + clothing images
        API->>BW: Return generated image
        BW->>S: Cache result
    end
    BW->>CS: Return generated image
    CS->>CS: Replace original image
    CS->>U: Display virtual try-on
```

## Component Architecture

```mermaid
graph LR
    subgraph "React Components"
        A1[Popup] --> A2[PersonaSetup]
        A1 --> A3[Settings]
        A1 --> A4[UsageStats]
    end
    
    subgraph "Content Scripts"
        B1[ImageDetector] --> B2[DOMManipulator]
        B1 --> B3[ImageClassifier]
        B2 --> B4[LoadingIndicator]
    end
    
    subgraph "Background Services"
        C1[APIManager] --> C2[CacheManager]
        C1 --> C3[RateLimiter]
        C1 --> C4[ErrorHandler]
    end
    
    A1 --> C1
    B1 --> C1
```

## Image Processing Pipeline

```mermaid
flowchart TD
    A[Page Load] --> B[DOM Scan]
    B --> C[Image Detection]
    C --> D{Is Clothing?}
    D -->|No| E[Skip Image]
    D -->|Yes| F[Extract Image URL]
    F --> G[Generate Image Hash]
    G --> H{Cache Hit?}
    H -->|Yes| I[Use Cached Image]
    H -->|No| J[Call Gemini API]
    J --> K[Process Response]
    K --> L[Cache Result]
    L --> M[Replace Original Image]
    I --> M
    M --> N[Display Loading Indicator]
    N --> O[Show Generated Image]
```

## Storage Architecture

```mermaid
erDiagram
    USER_PERSONA {
        string imageBase64
        timestamp uploadDate
        string imageHash
        boolean isActive
    }
    
    SETTINGS {
        boolean enabled
        boolean autoGenerate
        array supportedSites
        object apiUsage
    }
    
    IMAGE_CACHE {
        string imageHash
        string generatedImage
        timestamp createdAt
        string originalUrl
        integer accessCount
    }
    
    USER_PERSONA ||--o{ SETTINGS : has
    SETTINGS ||--o{ IMAGE_CACHE : manages
```

## Security Architecture

```mermaid
graph TB
    subgraph "Security Layers"
        A[Content Security Policy]
        B[Permission Model]
        C[API Key Management]
        D[Data Encryption]
    end
    
    subgraph "Data Protection"
        E[Local Storage Only]
        F[No Third-party Sharing]
        G[Secure API Communication]
        H[Input Validation]
    end
    
    A --> E
    B --> F
    C --> G
    D --> H
```

## Performance Architecture

```mermaid
graph LR
    subgraph "Optimization Strategies"
        A[Lazy Loading]
        B[Image Caching]
        C[Request Batching]
        D[Rate Limiting]
    end
    
    subgraph "Monitoring"
        E[Performance Metrics]
        F[Error Tracking]
        G[Usage Analytics]
    end
    
    A --> E
    B --> F
    C --> G
    D --> E