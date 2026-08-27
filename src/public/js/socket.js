/**
 * WebSocket Real-Time Client Handler
 */

const socket = io();

// WhatsApp Connection Status Listener
socket.on('wa:status', (data) => {
  console.log('📡 WhatsApp Status Update:', data);
  window.updateWhatsAppUI(data);
});

// Broadcast Queue State Listener
socket.on('wa:broadcast_state', (data) => {
  console.log('⚡ Broadcast State Update:', data);
  window.updateBroadcastUI(data);
});

// Broadcast Live Log Feed Listener
socket.on('wa:broadcast_log', (logEntry) => {
  window.appendActivityLog(logEntry);
});

// Broadcast Anti-Bot Delay Countdown Listener
socket.on('wa:broadcast_countdown', (countdown) => {
  window.updateDelayCountdown(countdown);
});

socket.on('connect', () => {
  console.log('✅ Connected to WebSocket server');
});

socket.on('disconnect', () => {
  console.warn('⚠️ Disconnected from WebSocket server');
});
