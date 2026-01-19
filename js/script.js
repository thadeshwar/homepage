// DOM Elements
const hoursEl = document.getElementById("hours");
const minutesEl = document.getElementById("minutes");
const periodEl = document.getElementById("period");
const dateEl = document.getElementById("date");
const weatherLoading = document.getElementById("weatherLoading");
const weatherForecast = document.getElementById("weatherForecast");
const settingsToggle = document.getElementById("settingsToggle");
const settingsPanel = document.getElementById("settingsPanel");
const locationInput = document.getElementById("location");
const detectLocationBtn = document.getElementById("detectLocation");
const saveSettingsBtn = document.getElementById("saveSettings");

// Weather icon classes using Weather Icons font (https://erikflowers.github.io/weather-icons/)
const weatherIcons = {
  clear: "wi-day-sunny",
  clearNight: "wi-night-clear",
  partlyCloudy: "wi-day-cloudy",
  partlyCloudyNight: "wi-night-alt-cloudy",
  clouds: "wi-cloudy",
  rain: "wi-rain",
  drizzle: "wi-showers",
  thunderstorm: "wi-thunderstorm",
  snow: "wi-snow",
  mist: "wi-fog",
  wind: "wi-strong-wind",
  default: "wi-cloud",
};

// WMO Weather Codes to condition mapping (used by Open-Meteo)
const wmoCodeToCondition = {
  0: "Clear",
  1: "Clear",
  2: "Partly Cloudy",
  3: "Cloudy",
  45: "Fog",
  48: "Fog",
  51: "Drizzle",
  53: "Drizzle",
  55: "Drizzle",
  56: "Drizzle",
  57: "Drizzle",
  61: "Rain",
  63: "Rain",
  65: "Rain",
  66: "Rain",
  67: "Rain",
  71: "Snow",
  73: "Snow",
  75: "Snow",
  77: "Snow",
  80: "Rain",
  81: "Rain",
  82: "Rain",
  85: "Snow",
  86: "Snow",
  95: "Thunderstorm",
  96: "Thunderstorm",
  99: "Thunderstorm",
};

// Day names
const dayNames = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const shortDayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// Update clock
function updateClock() {
  const now = new Date();
  let hours = now.getHours();
  const minutes = now.getMinutes();
  const period = hours >= 12 ? "PM" : "AM";

  // Convert to 12-hour format
  hours = hours % 12;
  hours = hours ? hours : 12;

  hoursEl.textContent = hours.toString().padStart(2, "0");
  minutesEl.textContent = minutes.toString().padStart(2, "0");
  periodEl.textContent = period;

  // Update date
  dateEl.textContent = `${dayNames[now.getDay()]}, ${monthNames[now.getMonth()]} ${now.getDate()}`;
}

// Get weather icon based on condition
function getWeatherIcon(condition) {
  const conditionLower = condition.toLowerCase();
  if (conditionLower.includes("clear") || conditionLower.includes("sun"))
    return weatherIcons.clear;
  if (conditionLower.includes("partly")) return weatherIcons.partlyCloudy;
  if (conditionLower.includes("cloud")) return weatherIcons.clouds;
  if (conditionLower.includes("rain")) return weatherIcons.rain;
  if (conditionLower.includes("drizzle")) return weatherIcons.drizzle;
  if (conditionLower.includes("thunder")) return weatherIcons.thunderstorm;
  if (conditionLower.includes("snow")) return weatherIcons.snow;
  if (conditionLower.includes("wind")) return weatherIcons.wind;
  if (
    conditionLower.includes("mist") ||
    conditionLower.includes("fog") ||
    conditionLower.includes("haze")
  )
    return weatherIcons.mist;
  return weatherIcons.default;
}

// Fetch weather data using Open-Meteo API (free, no API key required!)
async function fetchWeather() {
  const settings = getSettings();

  try {
    let lat, lon;
    let cityName = "";

    if (settings.lat && settings.lon) {
      lat = settings.lat;
      lon = settings.lon;
      
      // Get city name using helper function
      cityName = await getCityFromCoords(lat, lon);
      
    } else if (settings.location) {
      // Get coordinates from city name using Open-Meteo Geocoding API
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(settings.location)}&count=1&language=en&format=json`;
      const geoRes = await fetch(geoUrl);
      const geoData = await geoRes.json();

      if (!geoData.results || !geoData.results.length) {
        weatherLoading.textContent = "Location not found";
        return;
      }

      lat = geoData.results[0].latitude;
      lon = geoData.results[0].longitude;
      // Store the city name for display
      cityName = geoData.results[0].name;
    } else {
      weatherLoading.textContent = "Set location in settings (☰)";
      return;
    }

    // Get city name from settings or use detected location
    const displayCity = cityName || settings.location || "";

    // Determine temperature unit for Open-Meteo
    const tempUnit = settings.unit === "metric" ? "celsius" : "fahrenheit";

    // Fetch 7-day forecast from Open-Meteo
    const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=weather_code,temperature_2m_max,temperature_2m_min&temperature_unit=${tempUnit}&timezone=auto&forecast_days=5`;
    const forecastRes = await fetch(forecastUrl);
    const forecastData = await forecastRes.json();

    if (!forecastData.daily) {
      weatherLoading.textContent = "Weather unavailable";
      return;
    }

    // Process forecast data
    const forecasts = forecastData.daily.time.map((dateStr, index) => {
      // Parse date string directly to avoid timezone issues (YYYY-MM-DD format)
      const [year, month, day] = dateStr.split('-').map(Number);
      const date = new Date(year, month - 1, day);
      const weatherCode = forecastData.daily.weather_code[index];
      const condition = wmoCodeToCondition[weatherCode] || "Cloudy";

      return {
        day: shortDayNames[date.getDay()],
        high: Math.round(forecastData.daily.temperature_2m_max[index]),
        low: Math.round(forecastData.daily.temperature_2m_min[index]),
        condition: condition,
      };
    });

    renderWeather(forecasts, displayCity);
  } catch (error) {
    console.error("Weather fetch error:", error);
    weatherLoading.textContent = "Weather unavailable";
  }
}

// Render weather forecast
function renderWeather(forecasts, cityName) {
  weatherLoading.style.display = "none";
  
  // Set city name
  const weatherCity = document.getElementById('weatherCity');
  if (weatherCity) {
    weatherCity.textContent = cityName || "";
  }
  
  weatherForecast.innerHTML = forecasts
    .map(
      (day) => `
    <div class="weather-day">
      <i class="wi ${getWeatherIcon(day.condition)}"></i>
      <div class="weather-temps">
        <span class="temp-high">${day.high}°</span>
        <span class="temp-low">${day.low}°</span>
      </div>
      <div class="weather-day-name">${day.day}</div>
    </div>
  `,
    )
    .join("");
}

// Settings management
function getSettings() {
  try {
    return JSON.parse(localStorage.getItem("minimalNewTabSettings")) || {};
  } catch {
    return {};
  }
}

function saveSettings(settings) {
  localStorage.setItem("minimalNewTabSettings", JSON.stringify(settings));
}

// Settings panel toggle
settingsToggle.addEventListener("click", () => {
  settingsPanel.classList.toggle("open");

  // Load current settings into form
  const settings = getSettings();
  locationInput.value = settings.location || "";

  const unitRadios = document.querySelectorAll('input[name="unit"]');
  unitRadios.forEach((radio) => {
    radio.checked = radio.value === (settings.unit || "imperial");
  });
});

// Close settings when clicking outside
document.addEventListener("click", (e) => {
  if (!settingsPanel.contains(e.target) && !settingsToggle.contains(e.target)) {
    settingsPanel.classList.remove("open");
  }
});

// Detect location
detectLocationBtn.addEventListener("click", () => {
  if (navigator.geolocation) {
    detectLocationBtn.textContent = "Detecting...";
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        
        // Get city name for display in input
        const cityName = await getCityFromCoords(lat, lon);
        
        const settings = getSettings();
        settings.lat = lat;
        settings.lon = lon;
        settings.location = cityName; // Store city name if found
        saveSettings(settings);
        
        locationInput.value = cityName || `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
        detectLocationBtn.textContent = "Location detected!";
        setTimeout(() => {
          detectLocationBtn.textContent = "Use my location";
        }, 2000);
      },
      (error) => {
        console.error("Geolocation error:", error);
        detectLocationBtn.textContent = "Detection failed";
        setTimeout(() => {
          detectLocationBtn.textContent = "Use my location";
        }, 2000);
      },
    );
  }
});

// Save settings
saveSettingsBtn.addEventListener("click", () => {
  const settings = getSettings();

  // If location text changed, clear lat/lon
  if (locationInput.value && !locationInput.value.includes(",")) {
    settings.location = locationInput.value.trim();
    delete settings.lat;
    delete settings.lon;
  }

  const selectedUnit = document.querySelector('input[name="unit"]:checked');
  settings.unit = selectedUnit ? selectedUnit.value : "imperial";

  saveSettings(settings);
  settingsPanel.classList.remove("open");

  // Refresh weather
  weatherLoading.style.display = "block";
  weatherLoading.textContent = "Loading weather...";
  weatherForecast.innerHTML = "";
  fetchWeather();
});

// Initialize
updateClock();
setInterval(updateClock, 1000);
fetchWeather();

// Refresh weather every 30 minutes
setInterval(fetchWeather, 30 * 60 * 1000);

// Helper: Get city name from coordinates
async function getCityFromCoords(lat, lon) {
  let cityName = "";
  
  // 1. Try local cities database (US cities)
  try {
    const citiesRes = await fetch('cities.json');
    const cities = await citiesRes.json();
    
    let nearestCity = null;
    let minDistance = Infinity;
    
    for (const city of cities) {
      const distance = Math.sqrt(
        Math.pow(city.lat - lat, 2) + Math.pow(city.lng - lon, 2)
      );
      if (distance < minDistance) {
        minDistance = distance;
        nearestCity = city;
      }
    }
    
    // Only use if within ~2 degrees (approx 200km)
    if (nearestCity && minDistance < 2.0) {
      cityName = nearestCity.name;
    }
  } catch (e) {
    console.log("Could not load cities data:", e);
  }
  
  // 2. Fallback: Use timezone from Open-Meteo API
  if (!cityName) {
    try {
      const nearbyUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m&timezone=auto`;
      const nearbyRes = await fetch(nearbyUrl);
      const nearbyData = await nearbyRes.json();
      if (nearbyData.timezone) {
        cityName = nearbyData.timezone.split('/').pop().replace(/_/g, ' ');
      }
    } catch (e) {
      console.log("Timezone fallback failed:", e);
    }
  }
  
  return cityName;
}
