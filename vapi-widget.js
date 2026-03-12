/**
 * Fraser Valley Trades - VAPI Voice Agent Widget
 * Floating "Talk to an Expert" button with full call UI.
 * Usage: <script src="vapi-widget.js" data-vapi-public-key="YOUR_KEY"></script>
 */
(function () {
  "use strict";

  const SCRIPT_TAG = document.currentScript;
  const VAPI_PUBLIC_KEY = SCRIPT_TAG?.getAttribute("data-vapi-public-key") || "";
  const VAPI_ASSISTANT_ID = SCRIPT_TAG?.getAttribute("data-vapi-assistant-id") || "";

  const ASSISTANT_CONFIG = {
    name: "Sarah - Fraser Valley Trades",
    firstMessage: "Hi! I'm Sarah from Fraser Valley Trades. I can help connect you with a great local contractor. What kind of work do you need done?",
    model: {
      provider: "openai", model: "gpt-4o", temperature: 0.7,
      systemPrompt: "You are Sarah, a friendly lead qualification agent for Fraser Valley Trades. Guide the conversation through: 1) Trade/service needed, 2) City/location in Fraser Valley, 3) Project description, 4) Timeline, 5) Budget range, 6) Contact info (name, phone, email). Be warm, professional, concise. Once you have all info, summarize, confirm, and let them know a contractor will reach out within 24 hours."
    },
    voice: { provider: "11labs", voiceId: "21m00Tcm4TlvDq8ikWAM", stability: 0.6, similarityBoost: 0.75 },
    silenceTimeoutSeconds: 30, maxDurationSeconds: 600,
    endCallMessage: "Thanks for calling Fraser Valley Trades! A contractor will reach out soon. Have a wonderful day!",
    transcriber: { provider: "deepgram", model: "nova-2", language: "en" }
  };

  const STYLES = `
    /* Font is loaded via link tag in injectStyles() instead of @import for performance */
    #fvt-vapi-widget { position: fixed; bottom: 24px; left: 24px; z-index: 99999; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
    #fvt-vapi-fab { display: flex; align-items: center; gap: 10px; padding: 14px 22px; background: linear-gradient(135deg, #f59e0b, #d97706); color: #fff; border: none; border-radius: 60px; cursor: pointer; font-family: inherit; font-size: 15px; font-weight: 600; box-shadow: 0 4px 24px rgba(245,158,11,0.35), 0 1px 3px rgba(0,0,0,0.12); transition: all 0.25s cubic-bezier(0.4,0,0.2,1); white-space: nowrap; }
    #fvt-vapi-fab:hover { transform: translateY(-2px) scale(1.03); box-shadow: 0 8px 32px rgba(245,158,11,0.45); background: linear-gradient(135deg, #fbbf24, #f59e0b); }
    #fvt-vapi-fab svg { width: 20px; height: 20px; flex-shrink: 0; }
    #fvt-vapi-fab.fvt-hidden { transform: scale(0); opacity: 0; pointer-events: none; }
    #fvt-vapi-panel { position: absolute; bottom: 0; left: 0; width: 320px; background: linear-gradient(165deg, #1e293b, #0f172a); border-radius: 20px; box-shadow: 0 20px 60px rgba(0,0,0,0.35), 0 0 0 1px rgba(255,255,255,0.06); overflow: hidden; transform: scale(0.9) translateY(20px); opacity: 0; pointer-events: none; transition: all 0.35s cubic-bezier(0.4,0,0.2,1); }
    #fvt-vapi-panel.fvt-active { transform: scale(1) translateY(0); opacity: 1; pointer-events: all; }
    .fvt-panel-header { display: flex; align-items: center; justify-content: space-between; padding: 18px 20px 14px; border-bottom: 1px solid rgba(255,255,255,0.06); }
    .fvt-panel-brand { display: flex; align-items: center; gap: 10px; }
    .fvt-panel-brand-icon { width: 36px; height: 36px; background: linear-gradient(135deg, #f59e0b, #d97706); border-radius: 10px; display: flex; align-items: center; justify-content: center; }
    .fvt-panel-brand-icon svg { width: 18px; height: 18px; color: #fff; }
    .fvt-panel-brand-text { font-size: 14px; font-weight: 700; color: #f1f5f9; }
    .fvt-panel-brand-sub { font-size: 11px; font-weight: 500; color: #94a3b8; margin-top: 1px; }
    .fvt-panel-close { width: 32px; height: 32px; background: rgba(255,255,255,0.06); border: none; border-radius: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #94a3b8; transition: all 0.2s; }
    .fvt-panel-close:hover { background: rgba(255,255,255,0.1); color: #f1f5f9; }
    .fvt-panel-close svg { width: 16px; height: 16px; }
    .fvt-panel-body { padding: 28px 20px 24px; text-align: center; }
    .fvt-avatar { width: 72px; height: 72px; background: linear-gradient(135deg, #f59e0b, #b45309); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px; position: relative; }
    .fvt-avatar::before { content: ''; position: absolute; inset: -4px; border-radius: 50%; border: 2px solid rgba(245,158,11,0.3); }
    .fvt-avatar-letter { font-size: 28px; font-weight: 700; color: #fff; }
    .fvt-agent-name { font-size: 18px; font-weight: 700; color: #f1f5f9; margin-bottom: 4px; }
    .fvt-agent-role { font-size: 13px; color: #94a3b8; font-weight: 500; margin-bottom: 20px; }
    .fvt-status { display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px; border-radius: 20px; font-size: 13px; font-weight: 600; margin-bottom: 24px; }
    .fvt-status-connecting { background: rgba(245,158,11,0.12); color: #fbbf24; }
    .fvt-status-live { background: rgba(34,197,94,0.12); color: #4ade80; }
    .fvt-status-dot { width: 8px; height: 8px; border-radius: 50%; background: currentColor; }
    .fvt-status-live .fvt-status-dot { animation: fvt-blink 1.2s ease-in-out infinite; }
    .fvt-status-connecting .fvt-status-dot { animation: fvt-blink 0.8s ease-in-out infinite; }
    .fvt-sound-wave { display: none; align-items: center; justify-content: center; gap: 3px; height: 32px; margin-bottom: 24px; }
    .fvt-state-active .fvt-sound-wave { display: flex; }
    .fvt-sound-bar { width: 4px; border-radius: 4px; background: linear-gradient(to top, #f59e0b, #fbbf24); animation: fvt-wave 1.2s ease-in-out infinite; }
    .fvt-sound-bar:nth-child(1) { height: 8px; animation-delay: 0s; }
    .fvt-sound-bar:nth-child(2) { height: 16px; animation-delay: 0.1s; }
    .fvt-sound-bar:nth-child(3) { height: 24px; animation-delay: 0.2s; }
    .fvt-sound-bar:nth-child(4) { height: 32px; animation-delay: 0.3s; }
    .fvt-sound-bar:nth-child(5) { height: 24px; animation-delay: 0.4s; }
    .fvt-sound-bar:nth-child(6) { height: 16px; animation-delay: 0.5s; }
    .fvt-sound-bar:nth-child(7) { height: 8px; animation-delay: 0.6s; }
    .fvt-timer { font-size: 24px; font-weight: 700; color: #f1f5f9; font-variant-numeric: tabular-nums; margin-bottom: 4px; }
    .fvt-timer-label { font-size: 12px; color: #64748b; font-weight: 500; margin-bottom: 24px; }
    .fvt-end-call { display: inline-flex; align-items: center; gap: 8px; padding: 12px 28px; background: linear-gradient(135deg, #ef4444, #dc2626); color: #fff; border: none; border-radius: 50px; cursor: pointer; font-family: inherit; font-size: 14px; font-weight: 600; box-shadow: 0 4px 16px rgba(239,68,68,0.3); transition: all 0.2s; }
    .fvt-end-call:hover { transform: translateY(-1px); box-shadow: 0 6px 24px rgba(239,68,68,0.4); }
    .fvt-end-call svg { width: 16px; height: 16px; }
    .fvt-thankyou { text-align: center; }
    .fvt-thankyou-icon { width: 56px; height: 56px; background: rgba(34,197,94,0.12); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px; }
    .fvt-thankyou-icon svg { width: 28px; height: 28px; color: #4ade80; }
    .fvt-thankyou h3 { font-size: 18px; font-weight: 700; color: #f1f5f9; margin: 0 0 8px; }
    .fvt-thankyou p { font-size: 14px; color: #94a3b8; margin: 0 0 20px; line-height: 1.5; }
    .fvt-new-call { display: inline-flex; align-items: center; gap: 6px; padding: 10px 22px; background: rgba(255,255,255,0.06); color: #f1f5f9; border: 1px solid rgba(255,255,255,0.08); border-radius: 50px; cursor: pointer; font-family: inherit; font-size: 13px; font-weight: 600; transition: all 0.2s; }
    .fvt-new-call:hover { background: rgba(255,255,255,0.1); }
    .fvt-error-msg { font-size: 13px; color: #f87171; margin: 0 0 16px; line-height: 1.5; }
    .fvt-retry { display: inline-flex; align-items: center; gap: 6px; padding: 10px 22px; background: linear-gradient(135deg, #f59e0b, #d97706); color: #fff; border: none; border-radius: 50px; cursor: pointer; font-family: inherit; font-size: 13px; font-weight: 600; transition: all 0.2s; }
    .fvt-retry:hover { transform: translateY(-1px); }
    .fvt-state-connecting .fvt-avatar { animation: fvt-pulse-ring 1.5s ease-in-out infinite; }
    @keyframes fvt-pulse-ring { 0%,100%{transform:scale(1);opacity:1} 50%{transform:scale(1.08);opacity:0.85} }
    @keyframes fvt-blink { 0%,100%{opacity:1} 50%{opacity:0.3} }
    @keyframes fvt-wave { 0%,100%{transform:scaleY(0.4)} 50%{transform:scaleY(1)} }
    @media(max-width:420px) { #fvt-vapi-widget{bottom:16px;left:16px;right:16px} #fvt-vapi-panel{width:calc(100vw - 32px)} #fvt-vapi-fab span{display:none} #fvt-vapi-fab{padding:16px;border-radius:50%} }
  `;

  const ICONS = {
    headphones: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/></svg>',
    phone: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    phoneOff: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 2 20 20"/><path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-4.35-3.71"/></svg>',
    x: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    check: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>'
  };

  let vapiInstance = null, callState = "idle", timerInterval = null, callSeconds = 0;

  function injectStyles() {
    // Load font via link tag (faster than @import in injected styles)
    if (!document.querySelector('link[href*="Plus+Jakarta+Sans"]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";
      document.head.appendChild(link);
    }
    const s = document.createElement("style");
    s.id = "fvt-vapi-styles";
    s.textContent = STYLES;
    document.head.appendChild(s);
  }

  function createWidget() {
    const c = document.createElement("div"); c.id = "fvt-vapi-widget";
    c.innerHTML = `
      <button id="fvt-vapi-fab" aria-label="Talk to an Expert">${ICONS.headphones}<span>Talk to an Expert</span></button>
      <div id="fvt-vapi-panel" role="dialog" aria-label="Voice call with Sarah">
        <div class="fvt-panel-header">
          <div class="fvt-panel-brand"><div class="fvt-panel-brand-icon">${ICONS.phone}</div><div><div class="fvt-panel-brand-text">Fraser Valley Trades</div><div class="fvt-panel-brand-sub">AI Voice Assistant</div></div></div>
          <button class="fvt-panel-close" id="fvt-panel-close" aria-label="Close">${ICONS.x}</button>
        </div>
        <div class="fvt-panel-body" id="fvt-panel-body"></div>
      </div>`;
    document.body.appendChild(c);
  }

  function renderBody() {
    const body = document.getElementById("fvt-panel-body"); if (!body) return;
    const states = {
      connecting: `<div class="fvt-state-connecting"><div class="fvt-avatar"><span class="fvt-avatar-letter">S</span></div><div class="fvt-agent-name">Sarah</div><div class="fvt-agent-role">Lead Qualification Specialist</div><div class="fvt-status fvt-status-connecting"><span class="fvt-status-dot"></span>Connecting...</div></div>`,
      active: `<div class="fvt-state-active"><div class="fvt-avatar"><span class="fvt-avatar-letter">S</span></div><div class="fvt-agent-name">Sarah</div><div class="fvt-agent-role">Lead Qualification Specialist</div><div class="fvt-status fvt-status-live"><span class="fvt-status-dot"></span>Live</div><div class="fvt-sound-wave"><div class="fvt-sound-bar"></div><div class="fvt-sound-bar"></div><div class="fvt-sound-bar"></div><div class="fvt-sound-bar"></div><div class="fvt-sound-bar"></div><div class="fvt-sound-bar"></div><div class="fvt-sound-bar"></div></div><div class="fvt-timer" id="fvt-timer">0:00</div><div class="fvt-timer-label">Call duration</div><button class="fvt-end-call" id="fvt-end-call">${ICONS.phoneOff} End Call</button></div>`,
      ended: `<div class="fvt-thankyou"><div class="fvt-thankyou-icon">${ICONS.check}</div><h3>Thanks!</h3><p>A contractor will reach out soon.<br/>We appreciate you choosing Fraser Valley Trades.</p><button class="fvt-new-call" id="fvt-new-call">${ICONS.phone} Start New Call</button></div>`,
      error: `<div class="fvt-thankyou"><div class="fvt-avatar" style="background:linear-gradient(135deg,#ef4444,#b91c1c)"><span class="fvt-avatar-letter">!</span></div><div class="fvt-agent-name">Connection Issue</div><p class="fvt-error-msg">Could not start the call. Check your microphone permissions and try again.</p><button class="fvt-retry" id="fvt-retry">${ICONS.phone} Try Again</button></div>`
    };
    body.innerHTML = states[callState] || "";
    if (callState === "active") { document.getElementById("fvt-end-call")?.addEventListener("click", endCall); startTimer(); }
    if (callState === "ended") { document.getElementById("fvt-new-call")?.addEventListener("click", () => { callState = "idle"; hidePanel(); }); }
    if (callState === "error") { document.getElementById("fvt-retry")?.addEventListener("click", startCall); }
  }

  function showPanel() { document.getElementById("fvt-vapi-fab")?.classList.add("fvt-hidden"); document.getElementById("fvt-vapi-panel")?.classList.add("fvt-active"); }
  function hidePanel() { document.getElementById("fvt-vapi-panel")?.classList.remove("fvt-active"); setTimeout(() => document.getElementById("fvt-vapi-fab")?.classList.remove("fvt-hidden"), 350); }

  function startTimer() { callSeconds = 0; clearInterval(timerInterval); timerInterval = setInterval(() => { callSeconds++; const el = document.getElementById("fvt-timer"); if (el) el.textContent = Math.floor(callSeconds/60) + ":" + (callSeconds%60 < 10 ? "0" : "") + callSeconds%60; }, 1000); }
  function stopTimer() { clearInterval(timerInterval); timerInterval = null; }

  function getVapi() {
    if (vapiInstance) return vapiInstance;
    if (typeof window.Vapi === "undefined") { console.error("[FVT] VAPI SDK not loaded"); return null; }
    if (!VAPI_PUBLIC_KEY) { console.error("[FVT] No VAPI public key"); return null; }
    vapiInstance = new window.Vapi(VAPI_PUBLIC_KEY);
    vapiInstance.on("call-start", () => { callState = "active"; renderBody(); });
    vapiInstance.on("call-end", () => { callState = "ended"; stopTimer(); renderBody(); });
    vapiInstance.on("error", (err) => { console.error("[FVT] VAPI error:", err); callState = "error"; stopTimer(); renderBody(); });
    return vapiInstance;
  }

  function startCall() {
    callState = "connecting"; showPanel(); renderBody();
    const vapi = getVapi();
    if (!vapi) { callState = "error"; renderBody(); return; }
    try { vapi.start(VAPI_ASSISTANT_ID || ASSISTANT_CONFIG); } catch (err) { console.error("[FVT] Start failed:", err); callState = "error"; renderBody(); }
  }

  function endCall() {
    if (vapiInstance) try { vapiInstance.stop(); } catch (e) {}
    callState = "ended"; stopTimer(); renderBody();
  }

  function init() {
    if (document.getElementById("fvt-vapi-widget")) return;
    injectStyles(); createWidget();
    document.getElementById("fvt-vapi-fab")?.addEventListener("click", startCall);
    document.getElementById("fvt-panel-close")?.addEventListener("click", () => { if (callState === "active" || callState === "connecting") endCall(); hidePanel(); setTimeout(() => { if (callState !== "active") callState = "idle"; }, 400); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
