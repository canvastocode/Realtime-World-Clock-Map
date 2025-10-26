const cities = [
  { name: "New York 🇺🇸", lat: 40.7128, lon: -74.006, tz: "America/New_York" },
  {
    name: "Los Angeles 🇺🇸",
    lat: 34.0522,
    lon: -118.2437,
    tz: "America/Los_Angeles",
  },
  { name: "London 🇬🇧", lat: 51.5074, lon: -0.1278, tz: "Europe/London" },
  { name: "Paris 🇫🇷", lat: 48.8566, lon: 2.3522, tz: "Europe/Paris" },
  { name: "Berlin 🇩🇪", lat: 52.52, lon: 13.405, tz: "Europe/Berlin" },
  { name: "Moscow 🇷🇺", lat: 55.7558, lon: 37.6173, tz: "Europe/Moscow" },
  { name: "Cairo 🇪🇬", lat: 30.0444, lon: 31.2357, tz: "Africa/Cairo" },
  { name: "Dubai 🇦🇪", lat: 25.2048, lon: 55.2708, tz: "Asia/Dubai" },
  { name: "Delhi 🇮🇳", lat: 28.6139, lon: 77.209, tz: "Asia/Kolkata" },
  { name: "Bangkok 🇹🇭", lat: 13.7563, lon: 100.5018, tz: "Asia/Bangkok" },
  { name: "Tokyo 🇯🇵", lat: 35.6895, lon: 139.6917, tz: "Asia/Tokyo" },
  { name: "Seoul 🇰🇷", lat: 37.5665, lon: 126.978, tz: "Asia/Seoul" },
  { name: "Beijing 🇨🇳", lat: 39.9042, lon: 116.4074, tz: "Asia/Shanghai" },
  { name: "Sydney 🇦🇺", lat: -33.8688, lon: 151.2093, tz: "Australia/Sydney" },
  {
    name: "Sao Paulo 🇧🇷",
    lat: -23.5505,
    lon: -46.6333,
    tz: "America/Sao_Paulo",
  },
  {
    name: "Cape Town 🇿🇦",
    lat: -33.9249,
    lon: 18.4241,
    tz: "Africa/Johannesburg",
  },
];

const mapWrap = document.getElementById("mapWrap");
const mapContainer = document.getElementById("mapContainer");

function latLonToPercent(lat, lon) {
  const x = ((lon + 180) / 360) * 100;
  const y = ((90 - lat) / 180) * 100;
  return { x, y };
}

cities.forEach((c) => {
  const { x, y } = latLonToPercent(c.lat, c.lon);
  const el = document.createElement("div");
  el.className = "marker";
  el.style.left = x + "%";
  el.style.top = y + "%";

  const tip = document.createElement("div");
  tip.className = "tooltip";
  tip.innerHTML = `<div class='city'>${c.name}</div><div class='time'>--:--:--</div>`;
  document.body.appendChild(tip);

  let interval;

  const showTooltip = () => {
    tip.classList.add("visible");
    updateTime();
    interval = setInterval(updateTime, 1000);
    const rect = el.getBoundingClientRect();
    tip.style.left = rect.left + rect.width / 2 + "px";
    tip.style.top = rect.top + window.scrollY + "px";
  };

  const hideTooltip = () => {
    tip.classList.remove("visible");
    clearInterval(interval);
  };

  function updateTime() {
    const now = new Date();
    const opts = {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
      timeZone: c.tz,
    };
    const timeStr = new Intl.DateTimeFormat([], opts).format(now);
    tip.querySelector(".time").textContent = timeStr;
  }

  el.addEventListener("mouseenter", showTooltip);
  el.addEventListener("mouseleave", hideTooltip);

  mapWrap.appendChild(el);
});


let zoom = 1,
  posX = 0,
  posY = 0,
  startX = 0,
  startY = 0,
  isDragging = false;

function updateCursorState() {
  if (zoom > 1) {
    mapContainer.classList.remove("inactive-drag");
    mapContainer.style.cursor = "grab";
  } else {
    mapContainer.classList.add("inactive-drag");
    mapContainer.style.cursor = "default";
  }
}

updateCursorState();

mapContainer.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();

    const rect = mapContainer.getBoundingClientRect();
    const offsetX = (e.clientX - rect.left - rect.width / 2) / rect.width;
    const offsetY = (e.clientY - rect.top - rect.height / 2) / rect.height;

    const prevZoom = zoom;
    zoom += e.deltaY * -0.0015;
    zoom = Math.min(Math.max(zoom, 1), 3);

    posX -= offsetX * rect.width * (zoom - prevZoom);
    posY -= offsetY * rect.height * (zoom - prevZoom);

    clampPosition();
    updateTransform();
    updateCursorState();
  },
  { passive: false }
);


mapContainer.addEventListener("mousedown", (e) => {
  if (zoom <= 1) return; 
  isDragging = true;
  startX = e.clientX - posX;
  startY = e.clientY - posY;
  mapContainer.style.cursor = "grabbing";
  e.preventDefault();
});

window.addEventListener("mouseup", () => {
  isDragging = false;
  mapContainer.style.cursor = zoom > 1 ? "grab" : "default";
});

mapContainer.addEventListener("mousemove", (e) => {
  if (!isDragging) return;
  posX = e.clientX - startX;
  posY = e.clientY - startY;
  clampPosition();
  updateTransform();
});


let touchStartDist = 0,
  isTouchDragging = false,
  lastTouchX = 0,
  lastTouchY = 0;

mapContainer.addEventListener(
  "touchstart",
  (e) => {
    if (e.touches.length === 1) {
      if (zoom <= 1) return; 
      isTouchDragging = true;
      lastTouchX = e.touches[0].clientX;
      lastTouchY = e.touches[0].clientY;
    } else if (e.touches.length === 2) {

      touchStartDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
    }
  },
  { passive: true }
);

mapContainer.addEventListener(
  "touchmove",
  (e) => {
    if (e.touches.length === 1 && isTouchDragging) {
      const dx = e.touches[0].clientX - lastTouchX;
      const dy = e.touches[0].clientY - lastTouchY;
      lastTouchX = e.touches[0].clientX;
      lastTouchY = e.touches[0].clientY;
      posX += dx;
      posY += dy;
      clampPosition();
      updateTransform();
    } else if (e.touches.length === 2) {
  
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const delta = (dist - touchStartDist) * 0.005;
      touchStartDist = dist;
      const prevZoom = zoom;
      zoom = Math.min(Math.max(zoom + delta, 1), 3);
      clampPosition();
      updateTransform();
      updateCursorState();
    }
    e.preventDefault();
  },
  { passive: false }
);

window.addEventListener("touchend", (e) => {
  if (e.touches.length === 0) {
    isTouchDragging = false;
  }
});

function updateTransform() {
  mapWrap.style.transform = `translate(${posX}px, ${posY}px) scale(${zoom})`;
}

function clampPosition() {
 
  const rect = mapContainer.getBoundingClientRect();
  const maxX = (rect.width * (zoom - 1)) / 2 + rect.width * 0.6;
  const maxY = (rect.height * (zoom - 1)) / 2 + rect.height * 0.6;
  posX = Math.max(Math.min(posX, maxX), -maxX);
  posY = Math.max(Math.min(posY, maxY), -maxY);
}


const utcEl = document.getElementById("utcNow");
const updateUtc = () => {
  const now = new Date();
  utcEl.textContent = now.toUTCString().split(" ")[4];
};
setInterval(updateUtc, 1000);
updateUtc();


updateTransform();
