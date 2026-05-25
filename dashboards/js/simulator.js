// Phone Simulator Controller
let activeScreen = "sim-splash";
let currentSimGPS = { lat: 13.0827, lng: 80.2707 };

function initSimulator() {
  // Splash Screen Timeout
  setTimeout(() => {
    goToSimScreen("sim-onboarding");
  }, 1800);
}

function goToSimScreen(screenId) {
  const screens = document.querySelectorAll(".sim-screen");
  screens.forEach(s => s.classList.remove("active"));
  
  const target = document.getElementById(screenId);
  if (target) {
    target.classList.add("active");
    activeScreen = screenId;
  }

  // If map screen is loaded, initialize Leaflet mini-map viewport
  if (screenId === "sim-maps") {
    setTimeout(initSimulatorMap, 100);
  }
}

function handleSimLogin() {
  goToSimScreen("sim-dashboard");
}

function triggerSimSOS(source = "APP_BUTTON") {
  // Update state
  window.shieldState.activeAlert = {
    id: "alert-" + Math.floor(Math.random() * 90000 + 10000),
    victim: "Priyanka Sen",
    phone: "+91 98765 43210",
    latitude: currentSimGPS.lat,
    longitude: currentSimGPS.lng,
    source: source,
    timestamp: new Date()
  };

  // Sync state to UI header counters
  updateSystemCounters();

  // Jump to emergency view in phone simulator
  document.getElementById("sim-gps-lat").innerText = currentSimGPS.lat.toFixed(4);
  document.getElementById("sim-gps-lng").innerText = currentSimGPS.lng.toFixed(4);
  goToSimScreen("sim-sos-active");

  // Play audio alarm (simulation chime log)
  console.log("📢 [AUDIO ALERT] Playing alarm sirens (95dB local loop)...");

  // Sync to police feed immediately
  renderPoliceFeed();
}

function updateSystemCounters() {
  const badge = document.getElementById("police-alert-badge");
  const count = window.shieldState.activeAlert ? 1 : 0;
  
  document.getElementById("sidebar-sos-count").innerText = count;
  document.getElementById("active-alert-counter").innerText = `${count} Active Alerts`;
  
  if (count > 0) {
    badge.innerText = count;
    badge.style.display = "block";
  } else {
    badge.style.display = "none";
  }
}

function resolveSimSOS() {
  const pin = document.getElementById("sim-abort-pin").value;
  if (pin === "1234") {
    // Clear state
    window.shieldState.activeAlert = null;
    document.getElementById("sim-abort-pin").value = "";
    
    updateSystemCounters();
    goToSimScreen("sim-dashboard");
    renderPoliceFeed();
    alert("SOS de-activated. Informing control room and contacts.");
  } else {
    alert("Incorrect security cancel PIN.");
  }
}

function toggleSilentSOSMode() {
  const activePanel = document.getElementById("sim-sos-active");
  if (activePanel.classList.contains("emergency-bg")) {
    activePanel.classList.remove("emergency-bg");
    activePanel.style.backgroundColor = "#0F0F12";
    alert("Silent mode enabled. App displays fake black screen to deceive attackers, telemetry continues streaming in background.");
  } else {
    activePanel.classList.add("emergency-bg");
    activePanel.style.backgroundColor = "";
  }
}

/* Simulator Maps Module */
function initSimulatorMap() {
  if (window.simMapInstance) {
    window.simMapInstance.invalidateSize();
    return;
  }

  // Create leafelt map inside simulator phone frame
  window.simMapInstance = L.map("sim-mini-map", {
    zoomControl: false,
    attributionControl: false
  }).setView([currentSimGPS.lat, currentSimGPS.lng], 14);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(window.simMapInstance);

  // Mark user location
  const userMarker = L.circleMarker([currentSimGPS.lat, currentSimGPS.lng], {
    color: "#FF3344",
    fillColor: "#FF3344",
    fillOpacity: 0.8,
    radius: 7
  }).addTo(window.simMapInstance);

  // Render pre-seeded danger zones
  window.shieldState.dangerZones.forEach(zone => {
    let color = "#FF3344"; // Red for danger
    if (zone.type === "SAFE_ZONE") color = "#10B981"; // Green for safe
    else if (zone.type === "HARASSMENT_HOTSPOT") color = "#F59E0B"; // Orange

    L.circle([zone.latitude, zone.longitude], {
      color: color,
      fillColor: color,
      fillOpacity: 0.25,
      radius: zone.radius
    }).addTo(window.simMapInstance).bindPopup(`<strong>${zone.name}</strong><br>${zone.description}`);
  });
}

function openSimReportModal() {
  document.getElementById("sim-report-overlay").classList.add("active");
}

function closeSimReportModal() {
  document.getElementById("sim-report-overlay").classList.remove("active");
}

function submitSimReport() {
  const category = document.getElementById("report-category").value;
  const desc = document.getElementById("report-description").value;

  if (!desc) {
    alert("Please write a description.");
    return;
  }

  // Create new danger zone report
  const newZone = {
    id: "zone_" + (window.shieldState.dangerZones.length + 1),
    name: `Reported: ${category.replace("_", " ")}`,
    description: desc,
    latitude: currentSimGPS.lat + (Math.random() - 0.5) * 0.006,
    longitude: currentSimGPS.lng + (Math.random() - 0.5) * 0.006,
    radius: 100,
    riskScore: category === "HARASSMENT_HOTSPOT" ? 7.0 : 5.5,
    type: category,
    isApproved: false
  };

  window.shieldState.dangerZones.push(newZone);
  alert("Hazard report filed! Syncing with Admin dashboard for moderation vetting.");
  
  // Clean inputs
  document.getElementById("report-description").value = "";
  closeSimReportModal();

  // Refresh maps & tables
  initSimulatorMap();
  renderAdminTable();
}

/* Fake Call System */
let fakeCallTimer = null;
function startFakeCallTimer() {
  const delay = parseInt(document.getElementById("fake-call-delay").value);
  const caller = document.getElementById("fake-caller-name").value;

  alert(`Fake Call scheduled in ${delay} seconds. Return to Dashboard/Lockscreen.`);
  goToSimScreen("sim-dashboard");

  if (fakeCallTimer) clearTimeout(fakeCallTimer);

  fakeCallTimer = setTimeout(() => {
    document.getElementById("ringing-caller-name").innerText = caller;
    document.getElementById("sim-ringing-overlay").classList.add("active");
  }, delay * 1000);
}

function declineFakeCall() {
  document.getElementById("sim-ringing-overlay").classList.remove("active");
}

function acceptFakeCall() {
  alert("Call Accepted. Playing simulated conversational safety prompt over device audio channels.");
  declineFakeCall();
}

/* AI Safety Chatbot Assistant */
function handleChatKey(e) {
  if (e.key === "Enter") {
    sendChatMessage();
  }
}

function sendChatMessage() {
  const input = document.getElementById("chat-input-field");
  const msg = input.value.trim();
  if (!msg) return;

  // Render User Bubble
  const history = document.getElementById("chat-history-log");
  const userDiv = document.createElement("div");
  userDiv.className = "chat-bubble user";
  userDiv.innerText = msg;
  history.appendChild(userDiv);
  
  input.value = "";
  history.scrollTop = history.scrollHeight;

  // AI response engine simulation
  setTimeout(() => {
    const botDiv = document.createElement("div");
    botDiv.className = "chat-bubble bot";
    botDiv.innerText = getBotResponse(msg);
    history.appendChild(botDiv);
    history.scrollTop = history.scrollHeight;
  }, 1000);
}

function getBotResponse(input) {
  const query = input.toLowerCase();
  if (query.includes("help") || query.includes("sos") || query.includes("emergency")) {
    return "🚨 Trigger SOS immediately by pressing the red button, shaking the device, or saying 'Help me' twice. Dispatch is routed to Control Room.";
  }
  if (query.includes("self-defense") || query.includes("defense")) {
    return "💡 Self-Defense Tips:\n1. Keep hands free.\n2. Target vulnerabilities (eyes, throat, groin).\n3. Keep voice loud to attract attention.";
  }
  if (query.includes("right") || query.includes("legal") || query.includes("police")) {
    return "⚖️ Legal Rights:\n1. Zero FIR: You can file an FIR at any police station regardless of crime location.\n2. A woman cannot be arrested after sunset or before sunrise without special magistrate permission.";
  }
  return "I am here to guide you. Try asking: 'What are my legal rights?', 'Give self-defense tips', or 'How to trigger SOS?'";
}
