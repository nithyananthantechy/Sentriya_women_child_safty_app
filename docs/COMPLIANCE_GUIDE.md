# SENTRIYA - Compliance & Security Guide

This document describes the regulatory compliance and security patterns implemented in **SENTRIYA** (Women & Child Safety Platform) under NSK Groups.

---

## 1. Data Privacy Framework

SENTRIYA conforms to general data protection regulations (including India's Digital Personal Data Protection (DPDP) Act, GDPR, and COPPA).

### Consent Management
* **Explicit Opt-in:** Real-time tracking and background recording are never active by default. They require explicit, permission-based opt-in.
* **Child Profiles:** Creating a Child Profile is only accessible via a Parent/Guardian account. The parent must verify identity via SMS OTP / email PIN verification, ensuring parental consent under COPPA/DPDP.
* **Right to Erasure (De-registration):** Users can permanently delete their location history and profiles at any time.

---

## 2. Secure Evidence Handling

To ensure recorded video, audio, and images can be used as admissible legal evidence in court proceedings, they must remain tamper-proof.

### Chain of Custody Protocol
1. **Device-Level Encryption:** When an SOS is triggered, the mobile application starts background recording (audio/video). Raw data is written to secure local storage sandboxes and immediately encrypted using **AES-256-GCM** using keys stored securely in the device's hardware Keystore (Keychain).
2. **Cryptographic Hashing:** The app generates a SHA-256 hash of the encrypted evidence file *before* sending it over the network.
3. **Secure Transfer:** Upload occurs via TLS 1.3 to S3 Private buckets.
4. **Metadata Signatures:** The server records the hash, timestamp, device identifier, GPS tags, and IP address in the auditable `Evidence` table. The raw files are never exposed publicly; they can only be decrypted by authorised Police Portals using their public-private keypairs.
5. **Chain of Custody Log:** Any viewing, downloading, or status change of evidence creates a immutable log entry under the `AuditLog` table.

---

## 3. Emergency Data Retention Policy

To manage user privacy while retaining critical safety logs, SENTRIYA operates under strict retention intervals:

| Data Type | Retention Period | Action Post-Expiry |
| :--- | :--- | :--- |
| **Normal Location Coordinates** | 24 Hours | Permanently Deleted (Purged) |
| **SOS Location Coordinates** | 30 Days | Archived (Anonymized for risk mapping) |
| **SOS Voice/Video Evidence** | 90 Days (Unless marked active in investigation) | Securely deleted from S3 |
| **Incident Reports (Anonymous)** | Indefinite | Retained for Heatmap/Danger-Zone calculation |
| **Audit Logs** | 1 Year | Compressed and backed up to cold storage |

---

## 4. Platform Security Controls

### Root & Emulator Detection
* **Root Checks:** The Android app checks for the existence of `su` binaries, test-keys, and Superuser apps.
* **Emulator Checks:** Inspects build models, board variables, and sensor counts to verify execution on a physical hardware device.
* **Action:** When root or emulation is detected, the app restricts access to advanced security keys, defaulting to secure server-side verification templates.

### Anti-Tampering
* **Certificate Pinning:** The mobile client enforces certificate pinning to prevent Man-in-the-Middle (MITM) proxy attacks.
* **Session Expiry:** Police and NGO portal sessions expire automatically after 30 minutes of inactivity.

