import React, { useState, useEffect } from "react";

const WeatherApp = () => {
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState(null);
  const [hourly, setHourly] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeTab, setActiveTab] = useState("overview");
  const [locationLoading, setLocationLoading] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const weatherDescriptions = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Rime fog",
    51: "Light drizzle",
    61: "Light rain",
    71: "Light snow",
    95: "Thunderstorm",
  };

  const weatherIcons = {
    0: "☀️",
    1: "🌤",
    2: "⛅",
    3: "☁️",
    45: "🌫",
    48: "🌫",
    51: "🌦",
    61: "🌧",
    71: "🌨",
    95: "⛈",
  };

  const fetchWeatherByCoords = async (latitude, longitude) => {
    setLoading(true);
    setError("");
    setWeather(null);
    setHourly(null);

    try {
      const geoRes = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
      );
      const geoData = await geoRes.json();

      const weatherRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&hourly=temperature_2m,weathercode,windspeed_10m,relativehumidity_2m,precipitation&forecast_days=1&timezone=auto`
      );
      const weatherData = await weatherRes.json();

      const { temperature, windspeed, weathercode } =
        weatherData.current_weather;

      setWeather({
        city: geoData.city || geoData.locality,
        area: geoData.localityInfo?.administrative[1]?.name || "",
        state: geoData.principalSubdivision,
        country: geoData.countryName,
        temp: temperature,
        wind: windspeed,
        code: weathercode,
        humidity: weatherData.hourly.relativehumidity_2m[0],
        precipitation: weatherData.hourly.precipitation[0],
        desc:
          weatherDescriptions[weathercode] || `Weather code: ${weathercode}`,
      });

      setHourly(weatherData.hourly);
      setCity(geoData.city || geoData.locality);
    } catch (err) {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
      setLocationLoading(false);
    }
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser");
      return;
    }

    setLocationLoading(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        fetchWeatherByCoords(latitude, longitude);
      },
      (error) => {
        setLocationLoading(false);
        setError(
          "Unable to retrieve your location. Please try again or search for a city."
        );
      }
    );
  };

  const handleSearch = async () => {
    if (!city.trim()) {
      setError("Please enter a city or area name.");
      return;
    }

    setLoading(true);
    setError("");
    setWeather(null);
    setHourly(null);

    try {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          city
        )}`
      );
      const geoData = await geoRes.json();

      if (!geoData.results || geoData.results.length === 0) {
        setError("Location not found. Try again.");
        setLoading(false);
        return;
      }

      const { latitude, longitude, name, country, admin1, admin2 } =
        geoData.results[0];

      const weatherRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&hourly=temperature_2m,weathercode,windspeed_10m,relativehumidity_2m,precipitation&forecast_days=1&timezone=auto`
      );
      const weatherData = await weatherRes.json();

      const { temperature, windspeed, weathercode } =
        weatherData.current_weather;

      setWeather({
        city: name,
        area: admin2 || "",
        state: admin1 || "",
        country,
        temp: temperature,
        wind: windspeed,
        code: weathercode,
        humidity: weatherData.hourly.relativehumidity_2m[0],
        precipitation: weatherData.hourly.precipitation[0],
        desc:
          weatherDescriptions[weathercode] || `Weather code: ${weathercode}`,
      });

      setHourly(weatherData.hourly);
    } catch (err) {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (date) => {
    return date
      .toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      })
      .toUpperCase()
      .replace(" ", "");
  };

  const formatDate = (date) => {
    const options = {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    };
    return date.toLocaleDateString(undefined, options);
  };

  const renderTabContent = () => {
    if (!weather) return null;

    switch (activeTab) {
      case "precipitation":
        return (
          <div className="flex flex-col items-center justify-center h-full">
            <div className="text-5xl font-light mb-2">
              {weather.precipitation} mm
            </div>
            <div className="text-gray-600 mb-6">in last hour</div>
            <div className="flex justify-around items-end w-full h-32 mt-4">
              {hourly &&
                hourly.precipitation.slice(0, 6).map((value, index) => (
                  <div
                    key={index}
                    className="flex flex-col items-center h-full"
                  >
                    <div
                      className="w-5 bg-blue-500 rounded-t"
                      style={{ height: `${Math.min(value * 10, 100)}%` }}
                    ></div>
                    <div className="text-xs mt-2">
                      {new Date(hourly.time[index]).getHours()}:00
                    </div>
                  </div>
                ))}
            </div>
          </div>
        );
      case "wind":
        return (
          <div className="flex flex-col items-center justify-center h-full">
            <div className="text-5xl font-light mb-2">{weather.wind} km/h</div>
            <div className="text-gray-600 mb-6">Wind Speed</div>
            <div className="flex flex-col items-center mt-4">
              <div className="text-4xl mb-2">⬇️</div>
              <div className="text-gray-700">SW</div>
            </div>
          </div>
        );
      case "humidity":
        return (
          <div className="flex flex-col items-center justify-center h-full">
            <div className="text-5xl font-light mb-2">{weather.humidity}%</div>
            <div className="text-gray-600 mb-6">Relative Humidity</div>
            <div className="w-4/5 h-2 bg-gray-200 rounded-full mt-6 overflow-hidden">
              <div
                className="h-full bg-blue-500"
                style={{ width: `${weather.humidity}%` }}
              ></div>
            </div>
          </div>
        );
      default:
        return (
          <div className="flex flex-col items-center">
            <div className="text-6xl mb-4">
              {weatherIcons[weather.code] || "🌤"}
            </div>
            <div className="text-5xl font-light mb-2">
              {Math.round(weather.temp)}°C
            </div>
            <div className="text-gray-600 mb-8">{weather.desc}</div>
            <div className="grid grid-cols-2 gap-4 w-full">
              <div className="bg-white bg-opacity-50 rounded-xl p-4 flex justify-between">
                <span className="text-gray-600">Feels like</span>
                <span className="font-semibold">
                  {Math.round(weather.temp)}°
                </span>
              </div>
              <div className="bg-white bg-opacity-50 rounded-xl p-4 flex justify-between">
                <span className="text-gray-600">Precipitation</span>
                <span className="font-semibold">
                  {weather.precipitation} mm
                </span>
              </div>
              <div className="bg-white bg-opacity-50 rounded-xl p-4 flex justify-between">
                <span className="text-gray-600">Humidity</span>
                <span className="font-semibold">{weather.humidity}%</span>
              </div>
              <div className="bg-white bg-opacity-50 rounded-xl p-4 flex justify-between">
                <span className="text-gray-600">Wind</span>
                <span className="font-semibold">{weather.wind} km/h</span>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-100 to-blue-300 p-4 flex items-center justify-center">
      <div className="w-full max-w-md bg-white bg-opacity-20 backdrop-blur-lg rounded-3xl shadow-xl overflow-hidden border border-white border-opacity-30">
        <div className="bg-gray-800 text-white p-6">
          <div className="text-4xl font-light mb-1">
            {formatTime(currentTime)}
          </div>
          <div className="text-sm text-gray-300">{formatDate(currentTime)}</div>
        </div>

        <div className="p-5 border-b border-gray-200 border-opacity-30">
          <div className="flex flex-col sm:flex-row gap-2 mb-3">
            <input
              type="text"
              placeholder="Enter city or area..."
              value={city}
              onChange={(e) => setCity(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleSearch()}
              className="flex-1 p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleSearch}
              className="p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-md"
            >
              Search
            </button>
          </div>

          <button
            onClick={getCurrentLocation}
            disabled={locationLoading}
            className="w-full p-3 bg-white bg-opacity-80 text-blue-600 font-medium rounded-xl hover:bg-opacity-100 transition-all disabled:opacity-70 shadow-md flex items-center justify-center gap-2"
          >
            {locationLoading ? (
              <>
                <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                Detecting...
              </>
            ) : (
              <>
                <span>📍</span>
                Use My Current Location
              </>
            )}
          </button>

          {error && (
            <div className="mt-3 p-3 bg-red-100 text-red-700 rounded-lg text-center">
              {error}
            </div>
          )}
        </div>

        {loading && (
          <div className="p-8 text-center">
            <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <div className="text-gray-600">Fetching weather data...</div>
          </div>
        )}

        {weather && !loading && (
          <div className="p-5">
            <div className="text-2xl font-semibold text-center mb-6">
              {weather.city}
              {weather.area && weather.area !== weather.city
                ? `, ${weather.area}`
                : ""}
            </div>

            <div className="flex bg-white bg-opacity-30 rounded-xl p-1 mb-6">
              {["overview", "precipitation", "wind", "humidity"].map((tab) => (
                <button
                  key={tab}
                  className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${
                    activeTab === tab
                      ? "bg-white text-blue-600 shadow-sm"
                      : "text-gray-600 hover:text-gray-800"
                  }`}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>

            <div className="min-h-64 mb-8">{renderTabContent()}</div>

            {hourly && (
              <div className="mb-8">
                <h3 className="text-sm font-medium text-gray-500 mb-4 uppercase tracking-wider">
                  Hourly Forecast
                </h3>
                <div className="flex overflow-x-auto pb-2 -mx-2 px-2">
                  {hourly.time.slice(0, 5).map((time, i) => (
                    <div
                      key={time}
                      className="flex-shrink-0 w-1/4 bg-white bg-opacity-50 rounded-xl p-3 text-center mx-1"
                    >
                      <div className="text-xs text-gray-600 mb-2">
                        {new Date(time).getHours()}:00
                      </div>
                      <div className="text-2xl mb-1">
                        {weatherIcons[hourly.weathercode[i]] || "🌤"}
                      </div>
                      <div className="text-sm font-semibold">
                        {Math.round(hourly.temperature_2m[i])}°
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {!weather && !loading && (
          <div className="p-8 text-center">
            <div className="text-6xl mb-4">🌤️</div>
            <h2 className="text-2xl font-semibold mb-2">Weather Dashboard</h2>
            <p className="text-gray-600">
              Search for a city or use your current location to see weather
              information
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default WeatherApp;
