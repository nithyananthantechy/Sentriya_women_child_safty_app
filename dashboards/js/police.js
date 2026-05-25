// Police Dispatch Dashboard Controller
let activeSOSMarker = null;
let activeSOSCircle = null;

function initPoliceMap() {
  if (window.policeMapInstance) return;

  // Create Leaflet instance inside police pane
  window.policeMapInstance = L.map("police-control-map").setView([13.0827, 80.2707], 13);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(window.policeMapInstance);

  // Render baseline danger zones
  window.shieldState.dangerZones.forEach(zone => {
    let color = "#FF3344";
    if (zone.type === "SAFE_ZONE") color = "#10B981";
    else if (zone.type === "HARASSMENT_HOTSPOT") color = "#F59E0B";

    L.circle([zone.latitude, zone.longitude], {
      color: color,
      fillColor: color,
      fillOpacity: 0.15,
      radius: zone.radius
    }).addTo(window.policeMapInstance);
  });
}

function renderPoliceFeed() {
  const feed = document.getElementById("police-alert-list");
  feed.innerHTML = "";

  if (!window.shieldState.activeAlert) {
    feed.innerHTML = `
      <div class="feed-empty-state">
        <i class="fa-solid fa-circle-check" style="color: #10B981;"></i>
        <p>All clear. No active distress signals reported.</p>
      </div>
    `;
    
    // Clear map markers if SOS is resolved
    if (activeSOSMarker) {
      window.policeMapInstance.removeLayer(activeSOSMarker);
      activeSOSMarker = null;
    }
    if (activeSOSCircle) {
      window.policeMapInstance.removeLayer(activeSOSCircle);
      activeSOSCircle = null;
    }
    
    // Clear details panel
    clearEvidencePanel();
    return;
  }

  const alertItem = window.shieldState.activeAlert;

  // Render Alert Card
  const card = document.createElement("div");
  card.className = "sos-alert-card selected";
  card.onclick = () => selectSOSAlert();
  
  card.innerHTML = `
    <div class="card-top">
      <span class="victim-name">${alertItem.victim}</span>
      <span class="badge-priority">HIGH PRIORITY</span>
    </div>
    <div class="card-details">
      <span><i class="fa-solid fa-phone"></i> Phone: ${alertItem.phone}</span>
      <span><i class="fa-solid fa-clock"></i> Triggered: Just Now</span>
      <span><i class="fa-solid fa-circle-nodes"></i> Source: ${alertItem.source}</span>
    </div>
    <div class="card-bottom">
      <span class="time-ago">GPS Streaming Live...</span>
      <button class="action-btn-small"><i class="fa-solid fa-crosshairs"></i> Locate</button>
    </div>
  `;

  feed.appendChild(card);

  // Focus Map on victim coordinates
  updatePoliceMapMarker(alertItem.latitude, alertItem.longitude);
  selectSOSAlert();
}

function updatePoliceMapMarker(lat, lng) {
  if (!window.policeMapInstance) return;

  if (activeSOSMarker) {
    activeSOSMarker.setLatLng([lat, lng]);
    activeSOSCircle.setLatLng([lat, lng]);
  } else {
    // Add pulsing markers
    activeSOSMarker = L.marker([lat, lng]).addTo(window.policeMapInstance)
      .bindPopup("🚨 प्रियंका सेन (Priyanka Sen) - SOS Live");
    
    activeSOSCircle = L.circle([lat, lng], {
      color: "#FF3344",
      fillColor: "#FF3344",
      fillOpacity: 0.3,
      radius: 80
    }).addTo(window.policeMapInstance);
  }

  window.policeMapInstance.setView([lat, lng], 15);
}

function selectSOSAlert() {
  if (!window.shieldState.activeAlert) return;

  const alertItem = window.shieldState.activeAlert;
  document.getElementById("evidence-alert-id").innerText = alertItem.id;
  document.getElementById("evidence-victim-name").innerText = alertItem.victim;
  document.getElementById("evidence-victim-phone").innerText = alertItem.phone;
  document.getElementById("evidence-victim-gps").innerText = `${alertItem.latitude.toFixed(4)}, ${alertItem.longitude.toFixed(4)}`;
  document.getElementById("evidence-victim-trigger").innerText = alertItem.source;
}

function focusOnActiveSOS() {
  if (window.shieldState.activeAlert && window.policeMapInstance) {
    const { latitude, longitude } = window.shieldState.activeAlert;
    window.policeMapInstance.setView([latitude, longitude], 16);
  }
}

function clearEvidencePanel() {
  document.getElementById("evidence-alert-id").innerText = "-";
  document.getElementById("evidence-victim-name").innerText = "-";
  document.getElementById("evidence-victim-phone").innerText = "-";
  document.getElementById("evidence-victim-gps").innerText = "-";
  document.getElementById("evidence-victim-trigger").innerText = "-";
}

function simulateEvidenceDecrypt() {
  alert("🔑 KEY DECRYPT: Handshake verification success.\nDecrypting local media payload using Private Officer RSA key. Evidence is safe and intact for court validation.");
}
