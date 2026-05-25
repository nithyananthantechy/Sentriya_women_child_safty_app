// NGO Helpdesk Support Controller

function handleNgoChatKey(e) {
  if (e.key === "Enter") {
    sendNgoChatMessage();
  }
}

function sendNgoChatMessage() {
  const input = document.getElementById("ngo-input-field");
  const msg = input.value.trim();
  if (!msg) return;

  // Render Advisor Bubble in NGO interface
  const history = document.getElementById("ngo-counsel-chat-messages");
  const advDiv = document.createElement("div");
  advDiv.className = "counsel-message advisor";
  advDiv.innerHTML = `<strong>Snehidhi Advisor:</strong> ${msg}`;
  history.appendChild(advDiv);

  input.value = "";
  history.scrollTop = history.scrollHeight;

  // Simulate client responder typing loop in phone app mockup (chatbot synchronisation)
  setTimeout(() => {
    // If the mobile simulator has its chatbot screen open, display message there too
    const phoneHistory = document.getElementById("chat-history-log");
    const botDiv = document.createElement("div");
    botDiv.className = "chat-bubble bot";
    botDiv.innerText = `[NGO Advisor] ${msg}`;
    phoneHistory.appendChild(botDiv);
    phoneHistory.scrollTop = phoneHistory.scrollHeight;
  }, 1000);
}
