# SENTRIYA - API Documentation

This document outlines the REST APIs and WebSocket events for the **SENTRIYA** (Women & Child Safety Platform) backend.

All REST endpoints return JSON responses. Authentication is handled via JWT tokens passed in the `Authorization: Bearer <token>` header.

---

## Authentication APIs

### 1. Register User
* **URL:** `/api/auth/register`
* **Method:** `POST`
* **Request Body:**
  ```json
  {
    "name": "Jane Doe",
    "email": "jane.doe@example.com",
    "phone": "+919876543210",
    "password": "SecurePassword123",
    "role": "NORMAL_USER" 
  }
  ```
* **Response (201 Created):**
  ```json
  {
    "success": true,
    "message": "User registered successfully",
    "userId": "user_12345"
  }
  ```

### 2. Login User
* **URL:** `/api/auth/login`
* **Method:** `POST`
* **Request Body:**
  ```json
  {
    "email": "jane.doe@example.com",
    "password": "SecurePassword123"
  }
  ```
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": {
      "id": "user_12345",
      "name": "Jane Doe",
      "role": "NORMAL_USER"
    }
  }
  ```

### 3. Request Mobile OTP
* **URL:** `/api/auth/otp/request`
* **Method:** `POST`
* **Request Body:**
  ```json
  {
    "phone": "+919876543210"
  }
  ```
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "OTP sent to +919876543210"
  }
  ```

### 4. Verify Mobile OTP
* **URL:** `/api/auth/otp/verify`
* **Method:** `POST`
* **Request Body:**
  ```json
  {
    "phone": "+919876543210",
    "otp": "528913"
  }
  ```
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": {
      "id": "user_12345",
      "name": "Jane Doe",
      "role": "NORMAL_USER"
    }
  }
  ```

---

## SOS & Emergency APIs

### 1. Trigger SOS Alert
* **URL:** `/api/sos/trigger`
* **Method:** `POST`
* **Headers:** `Authorization: Bearer <token>`
* **Request Body:**
  ```json
  {
    "latitude": 13.0827,
    "longitude": 80.2707,
    "silent": false,
    "triggerSource": "SHAKE_PHYSICAL"
  }
  ```
* **Response (201 Created):**
  ```json
  {
    "success": true,
    "alertId": "alert_54321",
    "trackingUrl": "https://shield.nskgroups.com/track/alert_54321",
    "message": "SOS active. Emergency notifications and SMS dispatched."
  }
  ```

### 2. Upload Emergency Evidence (Audio/Video/Photo)
* **URL:** `/api/sos/evidence`
* **Method:** `POST`
* **Headers:** `Authorization: Bearer <token>`, `Content-Type: multipart/form-data`
* **Request Body (Multipart):**
  - `alertId`: "alert_54321"
  - `media`: File binary data (encrypted locally prior to transfer)
  - `timestamp`: "2026-05-25T13:57:32Z"
  - `gpsTag`: "13.0827,80.2707"
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "evidenceId": "ev_887766",
    "hash": "sha256_checksum_value"
  }
  ```

### 3. Deactivate SOS Alert
* **URL:** `/api/sos/deactivate`
* **Method:** `POST`
* **Headers:** `Authorization: Bearer <token>`
* **Request Body:**
  ```json
  {
    "alertId": "alert_54321",
    "pinCode": "1234"
  }
  ```
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "SOS alert resolved and archived successfully."
  }
  ```

---

## Real-Time Location Tracking (WebSocket events)

WebSockets are utilized for bidirectional tracking updates under `/sockets/tracking`.

### Client Events (Sent from Mobile App)
1. **`join_session`**: Authenticate and join tracking channel.
   ```json
   { "token": "JWT_TOKEN", "role": "USER", "alertId": "alert_54321" }
   ```
2. **`location_update`**: Send current location.
   ```json
   { "alertId": "alert_54321", "latitude": 13.0831, "longitude": 80.2712, "speed": 4.2, "bearing": 180.0 }
   ```

### Server Events (Sent to Police Portals & Parents)
1. **`sos_broadcast`**: Broadcasted when a user triggers SOS.
   ```json
   { "alertId": "alert_54321", "victimName": "Jane Doe", "phone": "+919876543210", "latitude": 13.0827, "longitude": 80.2707 }
   ```
2. **`live_track`**: Real-time position tracking packet.
   ```json
   { "alertId": "alert_54321", "latitude": 13.0831, "longitude": 80.2712, "updatedAt": "2026-05-25T13:58:10Z" }
   ```

---

## Child Safety APIs

### 1. Pair Device
* **URL:** `/api/child-safety/pair`
* **Method:** `POST`
* **Headers:** `Authorization: Bearer <parent_token>`
* **Request Body:**
  ```json
  {
    "pairingCode": "KID-992-123",
    "childName": "Baby Doe"
  }
  ```
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "childId": "child_8877",
    "message": "Device paired successfully"
  }
  ```

### 2. Configure Geofence
* **URL:** `/api/child-safety/geofence`
* **Method:** `POST`
* **Headers:** `Authorization: Bearer <parent_token>`
* **Request Body:**
  ```json
  {
    "childId": "child_8877",
    "latitude": 13.0844,
    "longitude": 80.2730,
    "radiusInMeters": 200,
    "name": "School Zone"
  }
  ```
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "geofenceId": "gf_1122"
  }
  ```

---

## Danger Zones & Maps APIs

### 1. Fetch Nearby Risk Areas & Heatmap Zones
* **URL:** `/api/maps/danger-zones`
* **Method:** `GET`
* **Query Params:** `lat=13.0827&lng=80.2707&radius=5000` (radius in meters)
* **Response (200 OK):**
  ```json
  [
    {
      "id": "zone_1",
      "name": "Unlit Lane near Central Station",
      "riskScore": 7.8,
      "latitude": 13.0850,
      "longitude": 80.2720,
      "radius": 150,
      "reportsCount": 12,
      "type": "UNLIT_STREET"
    }
  ]
  ```

### 2. Report Incident / Unsafe Area
* **URL:** `/api/maps/report`
* **Method:** `POST`
* **Headers:** `Authorization: Bearer <token>`
* **Request Body:**
  ```json
  {
    "title": "Stalking Activity near Metro",
    "description": "Suspicious group of people following pedestrians at night.",
    "latitude": 13.0890,
    "longitude": 80.2750,
    "type": "STALKING",
    "anonymous": true
  }
  ```
* **Response (201 Created):**
  ```json
  {
    "success": true,
    "reportId": "rep_998811",
    "message": "Incident report saved. Pending administrator review."
  }
  ```

