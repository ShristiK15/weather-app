# 🌤️ Mausam – Weather App

Mausam is a modern, responsive weather application built using **React + Vite** that provides real-time weather information based on the user's **current location**, **searched city**, or **voice input**.

The app uses the **OpenWeather APIs** to fetch accurate weather data using **latitude and longitude**, ensuring precise results even for cities with the same name.

---

## 🚀 Features

- 📍 **Automatic location detection** using browser geolocation
- 🌍 **City search with autocomplete suggestions**
- 🎤 **Voice search** for hands-free city lookup
- 🌡️ **Real-time weather data** (temperature, feels-like, humidity, wind, etc.)
- 🌅 **Sunrise & Sunset timings**
- ⌨️ **Keyboard navigation** for suggestions (↑ ↓ Enter Esc)
- ⚡ **Debounced API calls** for better performance
- 🎨 **Modern UI** with Tailwind CSS
- 🔐 **Environment variable support** for API keys

---

## 🧠 How It Works (Architecture)

User Input (Text / Voice / Location)
↓
Geocoding API (City → Lat/Lon)
↓
Weather API (Lat/Lon based)
↓
UI Rendering


👉 Weather is **always fetched using latitude & longitude** for accuracy.

---

## 🛠️ Tech Stack

- **Frontend:** React (Vite)
- **Styling:** Tailwind CSS
- **APIs:** OpenWeather (Weather + Geocoding)
- **Browser APIs:** Geolocation API, Web Speech API
- **Version Control:** Git & GitHub

---
