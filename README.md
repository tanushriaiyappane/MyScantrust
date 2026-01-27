# 🛡️ ScanTrust Pro: AI Counterfeit Detection

> **Enterprise-grade protection against book piracy using Computer Vision and Cloud AI.**

ScanTrust helps field agents and consumers instantly verify the authenticity of books by analyzing ISBNs, cover textures, and print anomalies using a serverless Google Cloud pipeline.

---

## 🏗️ System Architecture

```mermaid
graph TD
    User([📱 Mobile User]) -->|Uploads Image| UI[Frontend PWA]
    subgraph "Google Cloud Platform"
        UI -->|HTTPS Request| CF[Cloud Function V2]
        CF -->|Text Detection| Vision[Vision API]
        CF -->|Fraud Scoring| Vertex[Vertex AI]
        Vision -->|ISBN Data| CF
        Vertex -->|Confidence Score| CF
    end
    CF -->|JSON Result| UI
    UI -->|Show Alert| User
