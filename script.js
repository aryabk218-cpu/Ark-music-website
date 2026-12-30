const CHANNEL_URL = "https://www.youtube.com/@arkmusic.official";
const loader = document.getElementById("loader");
window.addEventListener("load", () => setTimeout(() => loader.classList.add("done"), 650));

const menuToggle = document.getElementById("menuToggle");
const nav = document.getElementById("mainNav");
menuToggle.addEventListener("click", () => {
  const opened = nav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(opened));
});
nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => nav.classList.remove("open")));

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  });
}, {threshold: 0.12});
document.querySelectorAll(".reveal").forEach(el => observer.observe(el));

function escapeHTML(value="") {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function videoCard(video) {
  const id = encodeURIComponent(video.id);
  const title = escapeHTML(video.title);
  const thumb = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  const views = Number(video.viewCount || 0).toLocaleString();
  const date = video.publishedAt ? new Date(video.publishedAt).toLocaleDateString(undefined,{year:"numeric",month:"short",day:"numeric"}) : "";
  return `<button class="video-card" type="button" data-video-id="${id}" data-video-title="${title}" aria-label="Play ${title}">
    <div class="thumb-wrap"><img loading="lazy" src="${thumb}" alt="${title}"><span class="play-icon">▶</span></div>
    <div class="video-info"><h4>${title}</h4><div class="video-meta">${views} views${date ? " · "+date : ""}</div></div>
  </button>`;
}
function fillGrid(id, videos, emptyText) {
  const el = document.getElementById(id);
  if (!videos || !videos.length) {
    el.innerHTML = `<div class="empty-card">${emptyText}</div>`;
    return;
  }
  el.innerHTML = videos.map(videoCard).join("");
}
async function loadVideos() {
  try {
    const response = await fetch("/api/videos", {headers:{"Accept":"application/json"}});
    if (!response.ok) throw new Error("Video feed is not configured yet.");
    const data = await response.json();
    fillGrid("latestGrid", data.latest || [], "No public uploads were found yet.");
    fillGrid("popularGrid", data.popular || [], "Popular releases will appear here when video statistics are available.");
    if (data.notice) document.getElementById("apiNote").textContent = data.notice;
  } catch (error) {
    const message = "YouTube feed setup is the final connection step. Add your YouTube Data API key in Cloudflare Pages settings to display live videos.";
    fillGrid("latestGrid", [], message);
    fillGrid("popularGrid", [], message);
    document.getElementById("apiNote").textContent = "The website layout is ready. Follow README.md to activate automatic YouTube updates.";
  }
}
loadVideos();

// Official YouTube embedded playback (no audio extraction).
const playerOverlay = document.getElementById("playerOverlay");
const youtubePlayer = document.getElementById("youtubePlayer");
const playerTitle = document.getElementById("playerTitle");
function openPlayer(id, title) {
  playerTitle.textContent = title || "ARK Music";
  youtubePlayer.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
  playerOverlay.classList.add("open");
  playerOverlay.setAttribute("aria-hidden", "false");
}
function closePlayer() {
  youtubePlayer.src = "";
  playerOverlay.classList.remove("open");
  playerOverlay.setAttribute("aria-hidden", "true");
}
document.addEventListener("click", event => {
  const card = event.target.closest(".video-card[data-video-id]");
  if (card) openPlayer(card.dataset.videoId, card.dataset.videoTitle);
});
document.getElementById("closePlayer").addEventListener("click", closePlayer);
playerOverlay.addEventListener("click", event => { if (event.target === playerOverlay) closePlayer(); });
document.addEventListener("keydown", event => { if (event.key === "Escape") closePlayer(); });

// Install prompt for supported Android browsers.
let installPrompt = null;
const installButton = document.getElementById("installButton");
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
  installButton.hidden = false;
});
installButton.addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  installButton.hidden = true;
});
window.addEventListener("appinstalled", () => { installButton.hidden = true; });

// Cache the app shell so the interface can open faster on repeat visits.
// Video feeds and YouTube playback remain online-only.
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
