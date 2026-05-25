# SENTRIYA - Women & Child Safety Platform

SENTRIYA is a production-ready safety ecosystem designed under **NSK Groups**. It focuses on real-time emergency response, active geofencing, safety planning, and community-driven protection networks.

## Repository Overview

```
Women_Safety_Mobile_App/
├── backend/                  # Production-ready Node.js/TypeScript Express APIs
├── mobile/                   # React Native (Expo + TypeScript) Mobile codebase
├── dashboards/               # Unified Portals & Interactive Web Simulator
├── docs/                     # API Docs, Deployment, and Privacy Compliance Guides
└── README.md                 # Launcher entrypoint
```

---

## Key Features

1. **SOS Emergency Button:** Triggered by tap, shake, 5-press power button, or voice activation keywords. Sends live GPS tracking data, notifies emergency contacts, and alerts local authorities.
2. **Real-time Live Location Tracking:** Leverages WebSockets for real-time tracking, ETA sharing, geofencing, route deviation alarms, and parental dashboards.
3. **Tamper-Proof Audio/Video Recording:** Background media recording with hardware keystore encryption and digital signature hashes to maintain legal chains of custody.
4. **Interactive Danger Zone Map:** Community hazard reporting, crime indices heatmaps, police station lookups, and safe shelter indicators.
5. **Portals Integration:** Multi-role platform including Normal Users, Parents, Volunteers, Police Authorities, NGO Support Agents, and Super Admins.

---

## Getting Started

### 1. Unified Portals & Interactive Simulator
We have built a unified web portal that acts as both an interactive smartphone simulator running the mobile app and the actual management interfaces (Police, NGO, and Admin consoles).

* **How to run:** 
  Simply open `dashboards/index.html` in your web browser.
* **Flow to test:**
  1. Click the **SOS button** inside the phone frame.
  2. Toggle the **Police Portal** tab; you will see the emergency dispatch card pop up instantly, showing victim coordinates, contact details, and evidence links.
  3. Toggle the **Admin Panel** to see safety heatmaps update and watch how the active alert counter increments.
  4. Test **Fake Call** timing to simulate a quick phone escape route.
  5. Go to the **Child Safety** page inside the app to check geofence rules.

### 2. Node.js Backend API
The backend code structure in the `backend/` folder is pre-configured with TypeScript, Prisma, and Express.

* **Install Dependencies:**
  ```bash
  cd backend
  npm install
  ```
* **Run Database Migrations:**
  ```bash
  npx prisma migrate dev --name init
  ```
* **Run Developer Mode:**
  ```bash
  npm run dev
  ```

### 3. Mobile React Native App
The frontend codebase in the `mobile/` folder provides the architecture, UI layout, custom sensor triggers, and offline storage models.

* **Navigate & Build:**
  ```bash
  cd mobile
  npm install
  npx expo start
  ```

---

## Compliance & Documentation

* Detailed REST API specs: [API_DOCUMENTATION.md](file:///c:/Users/Nithyananthan/Desktop/Women_Safety_Mobile_App/docs/API_DOCUMENTATION.md)
* Server Setup & Cluster Deployment: [DEPLOYMENT_GUIDE.md](file:///c:/Users/Nithyananthan/Desktop/Women_Safety_Mobile_App/docs/DEPLOYMENT_GUIDE.md)
* Security & Privacy Compliance: [COMPLIANCE_GUIDE.md](file:///c:/Users/Nithyananthan/Desktop/Women_Safety_Mobile_App/docs/COMPLIANCE_GUIDE.md)

