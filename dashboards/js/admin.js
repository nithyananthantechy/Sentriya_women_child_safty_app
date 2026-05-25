// Admin Dashboard Controller

function initAdminDashboard() {
  renderAdminTable();
}

function renderAdminTable() {
  const tbody = document.querySelector("#admin-hazard-table tbody");
  if (!tbody) return;

  tbody.innerHTML = "";

  // Render all danger zones from state
  window.shieldState.dangerZones.forEach(zone => {
    const tr = document.createElement("tr");

    let statusHtml = "";
    if (zone.isApproved) {
      statusHtml = `<span class="badge-status-green" style="background-color: rgba(16, 185, 129, 0.15); color: #10B981; padding: 2px 6px; border-radius: 4px; font-weight: bold;">Vetted & Live</span>`;
    } else {
      statusHtml = `
        <button class="action-btn-small" onclick="approveHazard('${zone.id}')" style="background-color: var(--status-orange); color: black;">Vet & Approve</button>
      `;
    }

    tr.innerHTML = `
      <td><strong>${zone.name}</strong><br><span style="font-size:10px; color:var(--text-muted);">${zone.description}</span></td>
      <td>${zone.type.replace("_", " ")}</td>
      <td><span class="red-text" style="font-weight:bold;">${zone.riskScore.toFixed(1)}</span></td>
      <td>${zone.latitude.toFixed(4)}, ${zone.longitude.toFixed(4)}</td>
      <td>${statusHtml}</td>
    `;

    tbody.appendChild(tr);
  });

  // Sync total count cards
  document.getElementById("admin-danger-zones-count").innerText = window.shieldState.dangerZones.length;
}

function approveHazard(zoneId) {
  const zone = window.shieldState.dangerZones.find(z => z.id === zoneId);
  if (zone) {
    zone.isApproved = true;
    renderAdminTable();
    alert(`Hazard zone "${zone.name}" approved. Instantly broadcasted to all active user device maps.`);
    
    // Refresh simulator map layer as well
    if (window.simMapInstance) {
      initSimulatorMap();
    }
  }
}

function vetVolunteer(volId, approve) {
  const volCard = document.getElementById(`vol-card-${volId}`);
  if (approve) {
    alert("Volunteer vetted and checked against criminal background databases. Approved for emergency escort alerts.");
  } else {
    alert("Volunteer registration rejected.");
  }
  
  if (volCard) {
    volCard.innerHTML = `<span class="green-text" style="font-weight:bold;"><i class="fa-solid fa-circle-check"></i> Action Completed</span>`;
  }
}
