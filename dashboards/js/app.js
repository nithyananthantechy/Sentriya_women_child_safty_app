// Global Shared System State for Interactive Simulation
window.shieldState = {
  activeAlert: null, // Holds the active SOS Alert object if triggered
  alertHistory: 142, // Starting count for analytics
  dangerZones: [
    {
      id: "zone_1",
      name: "Dark Stretch (Near Central Subway)",
      description: "Streetlights out. Repeated stalking incidents reported between 9 PM and midnight.",
      latitude: 13.0815,
      longitude: 80.2735,
      radius: 120,
      riskScore: 8.2,
      type: "UNLIT_STREET",
      isApproved: true
    },
    {
      id: "zone_2",
      name: "Crowded Metro Junction Spot",
      description: "Frequent reports of bag picking and physical harassment near exits.",
      latitude: 13.0732,
      longitude: 80.2605,
      radius: 150,
      riskScore: 6.9,
      type: "HARASSMENT_HOTSPOT",
      isApproved: true
    },
    {
      id: "zone_3",
      name: "Mount Road Safe Zone Hub",
      description: "Vetted safe zone. Regular police patrol vehicles parked here. 24/7 CCTV surveillance.",
      latitude: 13.0601,
      longitude: 80.2520,
      radius: 200,
      riskScore: 1.2,
      type: "SAFE_ZONE",
      isApproved: true
    },
    {
      id: "zone_4",
      name: "School Crossing Safety Zone",
      description: "Active speed cameras and school child safety volunteers during 8 AM - 4 PM.",
      latitude: 13.0844,
      longitude: 80.2730,
      radius: 250,
      riskScore: 2.0,
      type: "SCHOOL_ZONE",
      isApproved: true
    }
  ],
  volunteers: [
    { id: 1, name: "Karthik Raja", type: "Chennai Central Volunteer", status: "VERIFIED" },
    { id: 2, name: "Rohan Das", type: "Chennai Central Volunteer", status: "PENDING" }
  ]
};

// Global Leaflet Map instances
window.policeMapInstance = null;
window.simMapInstance = null;

// Tab Routing Controller
document.addEventListener("DOMContentLoaded", () => {
  const tabs = document.querySelectorAll(".menu-btn");
  const panes = document.querySelectorAll(".tab-pane");

  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      // Deactivate all
      tabs.forEach(t => t.classList.remove("active"));
      panes.forEach(p => p.classList.remove("active"));

      // Activate clicked
      tab.classList.add("active");
      const targetPane = document.getElementById(tab.getAttribute("data-tab"));
      if (targetPane) {
        targetPane.classList.add("active");
      }

      // Re-trigger Leaflet map rendering bounds fix when tabs switch
      if (tab.getAttribute("data-tab") === "police-tab") {
        setTimeout(() => {
          if (window.policeMapInstance) {
            window.policeMapInstance.invalidateSize();
            if (window.shieldState.activeAlert) {
              focusOnActiveSOS();
            }
          } else {
            initPoliceMap();
          }
        }, 100);
      }
    });
  });

  // Start initialization procedures
  initSimulator();
  initAdminDashboard();
});

/**
 * Event wrapper for triggering a simulated device shake anomalies.
 */
function triggerShakeSimulation() {
  if (!window.shieldState.activeAlert) {
    alert("Simulating violent shake gesture! Activating SOS emergency...");
    triggerSimSOS("HARDWARE_SHAKE");
  } else {
    alert("SOS alert is already active.");
  }
}

/**
 * Event wrapper for triggering a simulated voice activation.
 */
function triggerVoiceSpeech(phrase) {
  if (!window.shieldState.activeAlert) {
    alert(`Voice Trigger Matched Phrase: "${phrase}"! Initiating SOS sequence...`);
    triggerSimSOS("VOICE_COMMAND");
  } else {
    alert("SOS alert is already active.");
  }
}

/**
 * Event wrapper for triggering a simulated route deviation breach.
 */
function triggerRouteDeviation() {
  alert("SIMULATION: Target traveler has deviated 100m off-route. Sending Push Warnings.");
  
  // Create an alert record instantly in police board
  if (!window.shieldState.activeAlert) {
    triggerSimSOS("ROUTE_DEVIATION");
  }
}
