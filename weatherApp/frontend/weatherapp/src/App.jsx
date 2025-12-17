import { useEffect, useState, useRef } from "react";
import "./App.css";

function App() {
  const [inputCity, setInputCity] = useState(""); // user-typed value
  const [lat, setLat] = useState(null);
  const [lon, setLon] = useState(null);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [isFocused, setIsFocused] = useState(false);
  const [userTyping, setUserTyping] = useState(false); // becomes true only when user types
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1); // highlighted suggestion index
  const [isListening, setIsListening] = useState(false);

  const apiKey = import.meta.env.VITE_OPENWEATHER_API_KEY;

  //converts the unixsecond time received from api to the readable hour and minute format
  const formatTime = (unixSeconds) => {
    if (!unixSeconds) return "-";
    const date = new Date(unixSeconds * 1000);
    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // 1) Get coordinates once on mount
  useEffect(() => {
    if (!navigator.geolocation) {
      console.error("Geolocation not supported");
      setError("Geolocation not supported");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLat(position.coords.latitude);
        setLon(position.coords.longitude);
      },
      (err) => {
        console.error("Error getting location:", err);
        setError("Unable to access your location");
      }
    );
  }, []);

  // 2) Get city from lat/lon (reverse geocode)
  // useEffect(() => {
  //   if (lat == null || lon == null) return;

  //   fetch(
  //     `https://api.openweathermap.org/geo/1.0/reverse?lat=${lat}&lon=${lon}&limit=1&appid=${apiKey}`
  //   )
  //     .then((res) => res.json())
  //     .then((data) => {
  //       console.log("Reverse geocode data:", data);
  //       if (Array.isArray(data) && data.length > 0) {
  //         const detected = data[0].name;
  //         setCity(detected);      // triggers weather fetch
  //         setInputCity(detected); // reflect in input textbox
  //       }
  //     })
  //     .catch((err) => {
  //       console.error("Error fetching city data:", err);
  //       setError("Failed to detect city from location");
  //     });
  // }, [lat, lon]);

  // 2) Get weather whenever city changes
  useEffect(() => {
    if (lat == null || lon == null) return;

    setLoading(true);
    setError("");

    fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}`
    )
      .then((res) => res.json())
      .then((data) => {
        console.log("Weather data:", data);
        if (data.cod && Number(data.cod) !== 200) {
          setError(data.message || "Failed to fetch weather");
          setWeather(null);
        } else {
          setWeather(data);
        }
      })
      .catch((err) => {
        console.error("Error fetching weather data:", err);
        setError("Failed to fetch weather");
        setWeather(null);
      })
      .finally(() => setLoading(false));
  }, [lat, lon]);

  // voice search: set input and trigger city change
  const startVoiceSearch = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition not supported in this browser");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    //Mic started listening
    recognition.onstart = () => {
      setIsListening(true);
    };
    //voice result received
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript.trim();
      setInputCity(transcript);
      //setCity(transcript); // trigger fetch immediately
      resolveCityToCoords(transcript);
    };

    recognition.onerror = (event) => {
      console.error("Speech error:", event.error);
      setIsListening(false);
    };

    //  Mic stopped
    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  //geocoding function convert city to lat/lon
  const resolveCityToCoords = (query) => {
    if (!query) return;

    fetch(
      `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(
        query
      )}&limit=1&appid=${apiKey}`
    )
      .then((res) => res.json())
      .then((data) => {
        if (data?.length) {
          setLat(data[0].lat);
          setLon(data[0].lon);

          const label = `${data[0].name}${
            data[0].state ? ", " + data[0].state : ""
          }, ${data[0].country}`;

          setInputCity(label);
        } else {
          setError("City not found");
        }
      })
      .catch(() => setError("Failed to resolve location"));
  };

  // get suggestions

  const suggestionsTimerRef = useRef(null);
  const hideDropdownTimerRef = useRef(null);
  const itemRefs = useRef([]); // refs for suggestion items to scroll into view

  // ========== Debounced suggestions fetch (only when userTyping && focused) ==========
  useEffect(() => {
    if (suggestionsTimerRef.current) {
      clearTimeout(suggestionsTimerRef.current);
      suggestionsTimerRef.current = null;
    }

    if (
      !userTyping ||
      !isFocused ||
      !inputCity ||
      inputCity.trim().length < 2
    ) {
      setSuggestions([]);
      setActiveIndex(-1);
      return;
    }

    setLoadingSuggestions(true);
    suggestionsTimerRef.current = setTimeout(() => {
      fetch(
        `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(
          inputCity
        )}&limit=6&appid=${apiKey}`
      )
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) {
            setSuggestions(data);
            console.log("city list is:" + data);
            setActiveIndex(-1);
          } else {
            setSuggestions([]);
            setActiveIndex(-1);
          }
        })
        .catch(() => {
          setSuggestions([]);
          setActiveIndex(-1);
        })
        .finally(() => setLoadingSuggestions(false));
    }, 300);

    return () => {
      if (suggestionsTimerRef.current) {
        clearTimeout(suggestionsTimerRef.current);
        suggestionsTimerRef.current = null;
      }
    };
  }, [inputCity, userTyping, isFocused, apiKey]);

  // ========= focus / blur handlers =========
  const handleFocus = () => {
    setIsFocused(true);
    // don't set userTyping true on focus alone
  };

  const handleBlur = () => {
    // Delay hiding so clicks on suggestions register
    hideDropdownTimerRef.current = setTimeout(() => {
      setIsFocused(false);
      setSuggestions([]);
      setActiveIndex(-1);
    }, 150);
  };

  // ========= input change =========
  const handleInputChange = (e) => {
    if (!userTyping) setUserTyping(true);
    setInputCity(e.target.value);
  };

  // ========= select suggestion =========
  const selectSuggestion = (s) => {
    const chosen = s.state ? `${s.name}, ${s.state}` : s.name;
    setInputCity(chosen);
    // setCity(chosen); // triggers weather fetch in your other effect
    setLat(s.lat);
    setLon(s.lon);
    setSuggestions([]);
    setActiveIndex(-1);
    setIsFocused(false);
    setUserTyping(true);
  };

  // ========= keyboard navigation =========
  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      // move down
      e.preventDefault();
      if (!suggestions || suggestions.length === 0) return;
      setActiveIndex((prev) => {
        const next = prev + 1;
        return next >= suggestions.length ? suggestions.length - 1 : next;
      });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!suggestions || suggestions.length === 0) return;
      setActiveIndex((prev) => {
        const next = prev - 1;
        return next < 0 ? 0 : next;
      });
    } else if (e.key === "Enter") {
      // Commit selection if highlighted, otherwise commit typed text
      if (activeIndex >= 0 && suggestions[activeIndex]) {
        e.preventDefault();
        selectSuggestion(suggestions[activeIndex]);
      } else {
        // commit typed value
        if (inputCity.trim()) {
          setCity(inputCity.trim());
          setSuggestions([]);
          setActiveIndex(-1);
          setIsFocused(false);
        }
      }
    } else if (e.key === "Escape") {
      setSuggestions([]);
      setActiveIndex(-1);
      setIsFocused(false);
    }
  };

  // Ensure active item is scrolled into view
  useEffect(() => {
    if (activeIndex >= 0 && itemRefs.current[activeIndex]) {
      const el = itemRefs.current[activeIndex];
      el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [activeIndex]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (suggestionsTimerRef.current)
        clearTimeout(suggestionsTimerRef.current);
      if (hideDropdownTimerRef.current)
        clearTimeout(hideDropdownTimerRef.current);
    };
  }, []);

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-50 flex items-center justify-center px-4 py-6 relative overflow-hidden">
      {/* background blobs */}
      <div className="pointer-events-none absolute -top-32 -left-16 h-64 w-64 rounded-full bg-cyan-500/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-10 h-72 w-72 rounded-full bg-indigo-500/30 blur-3xl" />
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-md" />

      <div className="relative z-10 w-full max-w-2xl rounded-3xl border border-slate-500/40 bg-slate-900/80 shadow-2xl px-5 py-6 md:px-8 md:py-8">
        {/* Header */}
        <header className="flex items-start justify-between gap-3 mb-5">
          <div>
            <h1 className="text-xl md:text-2xl font-semibold tracking-[0.18em] uppercase text-slate-100">
              Mausam
            </h1>
            <p className="text-xs md:text-sm text-slate-400 mt-1">
              Know the weather around you
            </p>
          </div>
          {weather && (
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-500/50 bg-slate-900/80 px-3 py-1 text-xs md:text-sm text-slate-100 shadow-md">
              <span className="text-base">📍</span>
              <span>
                {weather.name}, {weather.sys?.country}
              </span>
            </div>
          )}
        </header>
        {/* input box, voice button and suggestion options */}
        <div className="relative mb-3 max-w-xl">
          <input
            type="text"
            placeholder="Search city"
            value={inputCity}
            onChange={handleInputChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="w-full rounded-full border border-slate-500/70 bg-slate-900/90 px-4 py-2.5 pr-36 text-sm text-slate-50 placeholder:text-slate-500 outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-500/70"
          />

          {/* internal yellow button */}
          {/* <button
        type="button"
        onMouseDown={(ev) => {
          // prevent input blur before click commits
          ev.preventDefault();
        }}
        onClick={() => {
          setCity(inputCity.trim());
          setSuggestions([]);
          setActiveIndex(-1);
          setIsFocused(false);
        }}
        style={{ backgroundColor: "#facc15", color: "#000", zIndex: 9999 }}
        className="absolute right-16 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-full font-semibold shadow-lg hover:brightness-105"
      >
        Change City
      </button> */}

          {/* voice button */}
          <button
            type="button"
            onClick={startVoiceSearch}
            className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10 flex items-center justify-center rounded-full bg-slate-900/90 border border-slate-500/70 text-lg shadow-md hover:bg-indigo-700/80 transition"
            title="Voice search"
          >
            🎤
          </button>
          {/*listenig animation */}
          {isListening && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
              <div className="flex flex-col items-center gap-3">
                <div className="h-16 w-16 rounded-full bg-red-500 animate-ping"></div>
                <p className="text-white text-sm">Listening…</p>
              </div>
            </div>
          )}

          {/* suggestion dropdown */}
          {isFocused && suggestions.length > 0 && (
            <ul className="absolute left-0 right-0 mt-2 z-50 max-h-56 overflow-y-auto rounded-xl border border-slate-600 bg-slate-800 shadow-lg">
              {loadingSuggestions ? (
                <li className="px-4 py-2 text-sm text-slate-400">Loading...</li>
              ) : (
                suggestions.map((s, i) => (
                  <li
                    key={`${s.name}-${s.lat}-${s.lon}-${i}`}
                    ref={(el) => (itemRefs.current[i] = el)}
                    onMouseDown={(ev) => {
                      // prevent input from losing focus before click
                      ev.preventDefault();
                    }}
                    onClick={() => selectSuggestion(s)}
                    onMouseEnter={() => setActiveIndex(i)}
                    className={`px-4 py-2 text-sm cursor-pointer ${
                      i === activeIndex ? "bg-slate-700" : "hover:bg-slate-700"
                    }`}
                  >
                    <span className="font-medium">{s.name}</span>
                    <span className="text-slate-400">
                      {" "}
                      {s.state ? `, ${s.state}` : ""} • {s.country}
                    </span>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>

        {error && (
          <p className="text-xs md:text-sm text-rose-300 mb-2">{error}</p>
        )}

        {/* Content */}
        {loading ? (
          <div className="py-6 text-center text-sm text-slate-200">
            Fetching weather...
          </div>
        ) : weather ? (
          <>
            {/* Main info */}
            <section className="mt-2 mb-4">
              <div className="flex items-center gap-3">
                <span className="text-4xl md:text-5xl font-bold">
                  {Math.round((weather.main?.temp ?? 0) - 273.15)}°C
                </span>
                {weather.weather?.[0]?.icon && (
                  <img
                    className="h-14 w-14 md:h-16 md:w-16"
                    src={`https://openweathermap.org/img/wn/${weather.weather[0].icon}@2x.png`}
                    alt={weather.weather[0].description}
                  />
                )}
              </div>
              <p className="mt-1 text-xs md:text-sm text-slate-300">
                Feels like{" "}
                <span className="font-medium">
                  {Math.round((weather.main?.feels_like ?? 0) - 273.15)}°C
                </span>{" "}
                •{" "}
                <span className="font-medium">
                  {weather.weather?.[0]?.main}
                </span>{" "}
                ({weather.weather?.[0]?.description})
              </p>
            </section>

            {/* Details grid */}
            <section className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-2">
              <div className="rounded-2xl border border-slate-600/60 bg-gradient-to-br from-cyan-500/20 via-slate-900/90 to-slate-900/95 px-3 py-2.5">
                <p className="text-[11px] uppercase tracking-wide text-slate-400">
                  Sunrise
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-50">
                  {formatTime(weather.sys?.sunrise)}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-600/60 bg-gradient-to-br from-amber-500/20 via-slate-900/90 to-slate-900/95 px-3 py-2.5">
                <p className="text-[11px] uppercase tracking-wide text-slate-400">
                  Sunset
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-50">
                  {formatTime(weather.sys?.sunset)}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-600/60 bg-slate-900/95 px-3 py-2.5">
                <p className="text-[11px] uppercase tracking-wide text-slate-400">
                  Wind Speed
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-50">
                  {weather.wind?.speed} m/s
                </p>
              </div>

              <div className="rounded-2xl border border-slate-600/60 bg-slate-900/95 px-3 py-2.5">
                <p className="text-[11px] uppercase tracking-wide text-slate-400">
                  Humidity
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-50">
                  {weather.main?.humidity}%
                </p>
              </div>

              <div className="rounded-2xl border border-slate-600/60 bg-slate-900/95 px-3 py-2.5">
                <p className="text-[11px] uppercase tracking-wide text-slate-400">
                  Pressure
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-50">
                  {weather.main?.pressure} hPa
                </p>
              </div>

              <div className="rounded-2xl border border-slate-600/60 bg-slate-900/95 px-3 py-2.5">
                <p className="text-[11px] uppercase tracking-wide text-slate-400">
                  Clouds
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-50">
                  {weather.clouds?.all}%
                </p>
              </div>
            </section>
          </>
        ) : (
          <div className="mt-6 text-center text-sm text-slate-400">
            Search for a city above or use the{" "}
            <span className="text-base">🎤</span> button to speak.
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
