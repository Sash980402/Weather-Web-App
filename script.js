document.addEventListener('DOMContentLoaded', function () {
    const APIKEY = "XXXXXXXXX";
    const BASE_URL = "https://api.weatherapi.com/v1";

    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');
    const locationBtn = document.getElementById('location-btn');
    const refreshBtn = document.getElementById('refresh-btn');
    const settingsBtn = document.getElementById('settings-btn');
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    const favoritesBtn = document.getElementById('favorites-btn');
    const currentFavoriteBtn = document.getElementById('current-favorite-btn');
    const addFavoriteBtn = document.getElementById('add-favorite-btn');
    const favoritesDropdown = document.getElementById('favorites-dropdown');
    const favoritesList = document.getElementById('favorites-list');
    const locationAutocomplete = document.getElementById('location-autocomplete');
    const weatherDisplay = document.getElementById('weather-display');
    const loading = document.getElementById('loading');
    const errorMessage = document.getElementById('error-message');
    const celsiusBtn = document.getElementById('celsius-btn');
    const fahrenheitBtn = document.getElementById('fahrenheit-btn');
    const weatherAlerts = document.getElementById('weather-alerts');

    const locationEl = document.getElementById('location').querySelector('span');
    const dateTimeEl = document.getElementById('date-time');
    const weatherIcon = document.getElementById('weather-icon');
    const weatherAnimation = document.getElementById('weather-animation');
    const temperatureEl = document.getElementById('temperature').querySelector('.temp-value');
    const weatherDesc = document.getElementById('weather-description');
    const feelsLikeEl = document.getElementById('feels-like');
    const humidityEl = document.getElementById('humidity');
    const windSpeedEl = document.getElementById('wind-speed');
    const uvIndexEl = document.getElementById('uv-index');
    const visibilityEl = document.getElementById('visibility');
    const precipitationEl = document.getElementById('precipitation');
    const forecastItems = document.getElementById('forecast-items');
    const hourlyForecastItems = document.getElementById('hourly-forecast-items');
    const lastUpdatedEl = document.getElementById('last-updated');

    const aqiValue = document.getElementById('aqi-value');
    const aqiLabel = document.getElementById('aqi-label');
    const aqiProgress = document.getElementById('aqi-progress');
    const pm25El = document.getElementById('pm25');
    const pm10El = document.getElementById('pm10');
    const o3El = document.getElementById('o3');

    const highTempEl = document.getElementById('high-temp');
    const lowTempEl = document.getElementById('low-temp');
    const rainChanceEl = document.getElementById('rain-chance');
    const windGustEl = document.getElementById('wind-gust');

    const sunriseTimeEl = document.getElementById('sunrise-time');
    const sunsetTimeEl = document.getElementById('sunset-time');
    const windDirectionEl = document.getElementById('wind-direction');
    const pressureEl = document.getElementById('pressure');
    const moonPhaseEl = document.getElementById('moon-phase');
    const moonriseTimeEl = document.getElementById('moonrise-time');
    const moonIcon = document.getElementById('moon-icon');

    const settingsModal = document.getElementById('settings-modal');
    const modalClose = document.getElementById('modal-close');
    const themeSelect = document.getElementById('theme-select');
    const unitsSelect = document.getElementById('units-select');
    const alertsToggle = document.getElementById('alerts-toggle');
    const refreshInterval = document.getElementById('refresh-interval');

    const weatherMap = document.getElementById('weather-map');
    const satelliteBtn = document.getElementById('satellite-btn');
    const osmBtn = document.getElementById('osm-btn');
    const mapLatEl = document.getElementById('map-lat');
    const mapLonEl = document.getElementById('map-lon');
    const mapZoomEl = document.getElementById('map-zoom');

    let currentUnit = 'celsius';
    let lastSearchedCity = '';
    let currentWeatherData = null;
    let autoRefreshInterval;
    let timeUpdateInterval;
    let favorites = JSON.parse(localStorage.getItem('weatherFavorites')) || [];
    let settings = JSON.parse(localStorage.getItem('weatherSettings')) || {
        theme: 'auto',
        units: 'metric',
        alerts: true,
        refreshInterval: 15
    };

    let weatherMapInstance = null;
    let currentMapLayer = 'osm';
    let mapLayers = {};
    let currentMarker = null;

    initApp();

    searchBtn.addEventListener('click', searchWeather);
    searchInput.addEventListener('keypress', function (e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            searchWeather();
        }
    });

    let autocompleteTimeout;
    searchInput.addEventListener('input', function () {
        const query = this.value.trim();

        if (autocompleteTimeout) {
            clearTimeout(autocompleteTimeout);
        }

        if (!query) {
            hideLocationAutocomplete();
            return;
        }

        autocompleteTimeout = setTimeout(() => {
            searchLocationSuggestions(query);
        }, 300);
    });

    document.addEventListener('click', function (e) {
        if (!searchInput.contains(e.target) && !locationAutocomplete.contains(e.target)) {
            hideLocationAutocomplete();
        }
    });

    searchInput.addEventListener('keydown', function (e) {
        const suggestions = locationAutocomplete.querySelectorAll('.location-suggestion');
        const currentSelected = locationAutocomplete.querySelector('.location-suggestion.selected');

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (!currentSelected) {
                suggestions[0]?.classList.add('selected');
            } else {
                currentSelected.classList.remove('selected');
                const next = currentSelected.nextElementSibling || suggestions[0];
                next?.classList.add('selected');
            }
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (!currentSelected) {
                suggestions[suggestions.length - 1]?.classList.add('selected');
            } else {
                currentSelected.classList.remove('selected');
                const prev = currentSelected.previousElementSibling || suggestions[suggestions.length - 1];
                prev?.classList.add('selected');
            }
        } else if (e.key === 'Enter' && currentSelected) {
            e.preventDefault();
            const name = currentSelected.querySelector('.location-suggestion-name').textContent;
            const country = currentSelected.querySelector('.location-suggestion-country').textContent;
            searchInput.value = `${name}, ${country}`;
            hideLocationAutocomplete();
            searchWeather();
        } else if (e.key === 'Escape') {
            hideLocationAutocomplete();
        }
    });

    satelliteBtn.addEventListener('click', () => switchMapLayer('satellite'));
    osmBtn.addEventListener('click', () => switchMapLayer('osm'));

    if (locationBtn) {
        locationBtn.addEventListener('click', getLocationWeather);
    }
    refreshBtn.addEventListener('click', refreshWeather);
    settingsBtn.addEventListener('click', showSettings);
    modalClose.addEventListener('click', hideSettings);
    themeToggleBtn.addEventListener('click', toggleTheme);
    favoritesBtn.addEventListener('click', toggleFavoritesDropdown);
    addFavoriteBtn.addEventListener('click', addCurrentToFavorites);
    currentFavoriteBtn.addEventListener('click', toggleCurrentFavorite);
    celsiusBtn.addEventListener('click', () => toggleUnits('celsius'));
    fahrenheitBtn.addEventListener('click', () => toggleUnits('fahrenheit'));

    themeSelect.addEventListener('change', updateSettings);
    unitsSelect.addEventListener('change', updateSettings);
    alertsToggle.addEventListener('change', updateSettings);
    refreshInterval.addEventListener('change', updateSettings);

    function initApp() {
        applySettings();

        updateTime();
        timeUpdateInterval = setInterval(updateTime, 1000);

        initWeatherMaps();

        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                position => {
                    getWeatherByCoords(position.coords.latitude, position.coords.longitude);
                },
                error => {
                    getWeatherByCity('Matara, LK');
                }
            );
        } else {
            getWeatherByCity('Matara, LK');
        }
    }

    function initWeatherMaps() {
        try {
            weatherMapInstance = L.map('weather-map', {
                center: [5.9485, 80.5353],
                zoom: 8,
                zoomControl: true,
                attributionControl: false,
                preferCanvas: true,
                zoomSnap: 0.5,
                zoomDelta: 0.5,
                wheelPxPerZoomLevel: 60,
                updateWhenIdle: true,
                updateWhenZooming: false
            });

            createMapLayers();

            switchMapLayer('osm');

            weatherMapInstance.on('moveend', updateMapInfo);
            weatherMapInstance.on('zoomend', updateMapInfo);

            updateMapInfo();


        } catch (error) {
            const mapContainer = document.getElementById('weather-map');
            if (mapContainer) {
                mapContainer.innerHTML = `
                    <div style="display: flex; align-items: center; justify-content: center; height: 100%; background: var(--light); color: var(--text-secondary); text-align: center; padding: 20px;">
                        <div>
                            <i class='bx bx-map-alt' style="font-size: 3rem; margin-bottom: 16px; display: block;"></i>
                            <h3>Weather Maps</h3>
                            <p>Interactive weather maps are currently unavailable.</p>
                            <p>Please try refreshing the page or check your internet connection.</p>
                        </div>
                    </div>
                `;
            }
        }
    }

    function createMapLayers() {
        const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 19,
            subdomains: 'abc'
        });

        const satelliteLayer = L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
            attribution: '© Google Satellite',
            maxZoom: 20
        });

        mapLayers = {
            satellite: satelliteLayer,
            osm: osmLayer
        };
    }

    function switchMapLayer(layerType) {
        showMapLoading();

        const activeBtn = document.querySelector(`[data-map="${layerType}"]`);
        if (activeBtn) {
            activeBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i> Loading...';
            activeBtn.disabled = true;
        }

        if (weatherMapInstance) {
            weatherMapInstance.eachLayer((layer) => {
                weatherMapInstance.removeLayer(layer);
            });
        }

        let layerToAdd;
        switch (layerType) {
            case 'satellite':
                layerToAdd = mapLayers.satellite;
                break;
            default:
                layerToAdd = mapLayers.osm;
        }

        if (layerToAdd) {
            loadLayerDirectly(layerToAdd, layerType);
        }

        currentMapLayer = layerType;
    }

    function loadLayerDirectly(layerToAdd, layerType) {
        try {
            layerToAdd.addTo(weatherMapInstance);
            hideMapLoading();
            updateMapButtonState(layerType);
        } catch (error) {
            mapLayers.osm.addTo(weatherMapInstance);
            hideMapLoading();
            updateMapButtonState('osm');
            showMapError(layerType);
        }
    }

    function updateMapButtonState(activeLayerType) {
        document.querySelectorAll('.map-btn').forEach(btn => {
            btn.classList.remove('active');
            btn.disabled = false;

            const mapType = btn.getAttribute('data-map');
            switch (mapType) {
                case 'osm':
                    btn.innerHTML = '<i class="bx bx-map"></i> Map';
                    break;
                case 'satellite':
                    btn.innerHTML = '<i class="bx bx-satellite"></i> Satellite';
                    break;
            }
        });

        const activeBtn = document.querySelector(`[data-map="${activeLayerType}"]`);
        if (activeBtn) {
            activeBtn.classList.add('active');
        }
    }

    function updateMapInfo() {
        if (weatherMapInstance && mapLatEl && mapLonEl && mapZoomEl) {
            try {
                const center = weatherMapInstance.getCenter();
                const zoom = weatherMapInstance.getZoom();

                mapLatEl.textContent = center.lat.toFixed(4);
                mapLonEl.textContent = center.lng.toFixed(4);
                mapZoomEl.textContent = zoom;
            } catch (error) {
            }
        }
    }

    function addMapMarker(lat, lng, title) {
        if (!weatherMapInstance) return;

        try {
            if (currentMarker) {
                weatherMapInstance.removeLayer(currentMarker);
            }

            const customIcon = L.divIcon({
                className: 'custom-marker',
                html: '<div style="background: var(--primary); color: white; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; font-size: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"><i class="bx bx-map-pin"></i></div>',
                iconSize: [20, 20],
                iconAnchor: [10, 20]
            });

            currentMarker = L.marker([lat, lng], { icon: customIcon })
                .addTo(weatherMapInstance)
                .bindPopup(title);

            weatherMapInstance.setView([lat, lng], 10);
        } catch (error) {
        }
    }

    function applySettings() {
        const theme = settings.theme;
        if (theme === 'auto') {
            const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
        } else {
            document.documentElement.setAttribute('data-theme', theme);
        }

        currentUnit = settings.units === 'metric' ? 'celsius' : 'fahrenheit';
        updateUnitButtons();

        themeSelect.value = settings.theme;
        unitsSelect.value = settings.units;
        alertsToggle.checked = settings.alerts;
        refreshInterval.value = settings.refreshInterval;
    }

    function updateSettings() {
        settings.theme = themeSelect.value;
        settings.units = unitsSelect.value;
        settings.alerts = alertsToggle.checked;
        settings.refreshInterval = parseInt(refreshInterval.value);

        localStorage.setItem('weatherSettings', JSON.stringify(settings));
        applySettings();

        if (autoRefreshInterval) {
            clearInterval(autoRefreshInterval);
            startAutoRefresh();
        }
    }

    function toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

        document.documentElement.setAttribute('data-theme', newTheme);

        const icon = themeToggleBtn.querySelector('i');
        icon.className = newTheme === 'dark' ? 'bx bx-sun' : 'bx bx-moon';

        settings.theme = newTheme;
        localStorage.setItem('weatherSettings', JSON.stringify(settings));
    }

    function updateTime() {
        const now = new Date();
        dateTimeEl.textContent = now.toLocaleString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }

    function searchWeather() {
        const city = searchInput.value.trim();
        if (!city) {
            showError("Please enter a city name");
            return;
        }

        hideLocationAutocomplete();

        hideError();

        getWeatherByCity(city);
    }

    function getLocationWeather() {
        if (navigator.geolocation) {
            showLoading();
            const loadingText = document.querySelector('.loading-text');
            if (loadingText) {
                loadingText.textContent = 'Getting your location...';
            }

            const highAccuracyOptions = {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 300000
            };

            const lowAccuracyOptions = {
                enableHighAccuracy: false,
                timeout: 20000,
                maximumAge: 600000
            };

            function tryGetLocation(options, isRetry = false) {
                navigator.geolocation.getCurrentPosition(
                    position => {
                        hideLoading();
                        getWeatherByCoords(position.coords.latitude, position.coords.longitude);
                    },
                    error => {
                        if (error.code === error.TIMEOUT && !isRetry) {
                            tryGetLocation(lowAccuracyOptions, true);
                            return;
                        }

                        hideLoading();
                        let errorMessage = "Please enable location access to use this feature";

                        switch (error.code) {
                            case error.PERMISSION_DENIED:
                                errorMessage = "Location access denied. Please enable location permissions in your browser settings.";
                                break;
                            case error.POSITION_UNAVAILABLE:
                                errorMessage = "Location information is unavailable. Please check your GPS/network connection and try again.";
                                break;
                            case error.TIMEOUT:
                                errorMessage = "Location request timed out. Please check your internet connection and try again.";
                                break;
                            default:
                                errorMessage = "An unknown error occurred while getting your location. Please try again.";
                        }

                        showError(errorMessage);
                    },
                    options
                );
            }

            tryGetLocation(highAccuracyOptions);

        } else {
            showError("Geolocation is not supported by your browser");
        }
    }

    function refreshWeather() {
        if (lastSearchedCity) {
            getWeatherByCity(lastSearchedCity);
        } else if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                position => {
                    getWeatherByCoords(position.coords.latitude, position.coords.longitude);
                },
                error => {
                    showError("Could not refresh weather data");
                }
            );
        }
    }

    function showSettings() {
        settingsModal.classList.add('show');
    }

    function hideSettings() {
        settingsModal.classList.remove('show');
    }

    async function searchLocationSuggestions(query) {
        if (!query || !query.trim()) {
            hideLocationAutocomplete();
            return;
        }

        try {
            const response = await fetch(
                `${BASE_URL}/search.json?key=${APIKEY}&q=${encodeURIComponent(query.trim())}`
            );

            if (response.ok) {
                const suggestions = await response.json();
                showLocationAutocomplete(suggestions);
            } else {
                hideLocationAutocomplete();
            }
        } catch (error) {
            hideLocationAutocomplete();
        }
    }

    function showLocationAutocomplete(suggestions) {
        if (!locationAutocomplete) {
            return;
        }

        locationAutocomplete.innerHTML = '';

        if (!suggestions || suggestions.length === 0) {
            locationAutocomplete.innerHTML = '<div class="location-suggestion"><div class="location-suggestion-info"><div class="location-suggestion-name">No locations found</div></div></div>';
        } else {
            suggestions.slice(0, 8).forEach(suggestion => {
                if (!suggestion || !suggestion.name) return;

                const suggestionElement = document.createElement('div');
                suggestionElement.className = 'location-suggestion';
                suggestionElement.innerHTML = `
                    <i class='bx bx-map'></i>
                    <div class="location-suggestion-info">
                        <div class="location-suggestion-name">${suggestion.name}</div>
                        <div class="location-suggestion-country">${suggestion.country || ''}</div>
                    </div>
                `;

                suggestionElement.addEventListener('click', () => {
                    const name = suggestion.name;
                    const country = suggestion.country || '';
                    searchInput.value = country ? `${name}, ${country}` : name;
                    hideLocationAutocomplete();
                    searchWeather();
                });

                locationAutocomplete.appendChild(suggestionElement);
            });
        }

        locationAutocomplete.classList.add('show');
    }

    function hideLocationAutocomplete() {
        if (locationAutocomplete) {
            locationAutocomplete.classList.remove('show');
            const selectedItems = locationAutocomplete.querySelectorAll('.location-suggestion.selected');
            selectedItems.forEach(item => item.classList.remove('selected'));
        }
    }

    async function getWeatherByCity(city) {
        if (!city || !city.trim()) {
            showError("Please enter a valid city name");
            return;
        }

        showLoading();
        lastSearchedCity = city.trim();

        try {
            let finalCity = city.trim();

            try {
                const suggestionsResponse = await fetch(
                    `${BASE_URL}/search.json?key=${APIKEY}&q=${encodeURIComponent(city.trim())}`
                );

                if (suggestionsResponse.ok) {
                    const suggestions = await suggestionsResponse.json();

                    if (suggestions.length > 0) {
                        const exactMatch = suggestions.find(location =>
                            location.name.toLowerCase() === city.toLowerCase() ||
                            location.name.toLowerCase().includes(city.toLowerCase()) ||
                            city.toLowerCase().includes(location.name.toLowerCase())
                        );

                        if (exactMatch) {
                            finalCity = `${exactMatch.name}, ${exactMatch.country}`;
                        } else {
                            const firstSuggestion = suggestions[0];
                            finalCity = `${firstSuggestion.name}, ${firstSuggestion.country}`;
                        }
                    }
                }
            } catch (suggestionError) {
            }

            const response = await fetch(
                `${BASE_URL}/forecast.json?key=${APIKEY}&q=${encodeURIComponent(finalCity)}&days=7&aqi=yes`
            );

            if (!response.ok) {
                if (response.status === 400) {
                    throw new Error('Invalid city name. Please check your spelling and try again.');
                } else if (response.status === 401) {
                    throw new Error('API key error. Please check your configuration.');
                } else if (response.status === 429) {
                    throw new Error('Too many requests. Please wait a moment and try again.');
                } else {
                    throw new Error(`City not found: ${finalCity}`);
                }
            }

            const data = await response.json();

            if (!data || !data.location) {
                throw new Error('Invalid response from weather service');
            }

            currentWeatherData = data;

            updateWeatherDisplay(currentWeatherData);
            hideError();

            if (data.location) {
                addMapMarker(data.location.lat, data.location.lon, data.location.name);
            }

            const now = new Date();
            lastUpdatedEl.textContent = `Last updated: ${now.toLocaleTimeString()}`;

            startAutoRefresh();

        } catch (error) {
            showError(error.message || "Failed to fetch weather data. Please try again.");
        } finally {
            hideLoading();
        }
    }

    async function getWeatherByCoords(lat, lon) {
        showLoading();

        try {
            const response = await fetch(
                `${BASE_URL}/forecast.json?key=${APIKEY}&q=${lat},${lon}&days=7&aqi=yes`
            );

            const data = await response.json();

            currentWeatherData = data;

            lastSearchedCity = data.location.name;
            updateWeatherDisplay(currentWeatherData);
            hideError();

            if (data.location) {
                addMapMarker(data.location.lat, data.location.lon, data.location.name);
            }

            const now = new Date();
            lastUpdatedEl.textContent = `Last updated: ${now.toLocaleTimeString()}`;

            startAutoRefresh();
        } catch (error) {
            showError("Failed to fetch weather data");
        } finally {
            hideLoading();
        }
    }

    function updateWeatherDisplay(data) {
        if (!data || !data.current || !data.location || !data.forecast) {
            showError('Invalid weather data received');
            return;
        }

        const current = data.current;
        const location = data.location;
        const forecast = data.forecast;

        if (locationEl) {
            locationEl.textContent = `${location.name}, ${location.country}`;
        }

        if (weatherIcon && current.condition) {
            weatherIcon.src = current.condition.icon;
            weatherIcon.alt = current.condition.text;
        }

        if (current.temp_c !== undefined) {
            updateTemperature(current.temp_c);
        }

        if (weatherDesc && current.condition) {
            weatherDesc.textContent = current.condition.text;
        }

        if (feelsLikeEl) {
            if (currentUnit === 'celsius') {
                feelsLikeEl.textContent = `${Math.round(current.feelslike_c || 0)}°C`;
            } else {
                feelsLikeEl.textContent = `${Math.round(current.feelslike_f || 0)}°F`;
            }
        }

        if (humidityEl) {
            humidityEl.textContent = `${current.humidity || 0}%`;
        }

        if (windSpeedEl) {
            windSpeedEl.textContent = `${Math.round(current.wind_kph || 0)} km/h`;
        }

        if (uvIndexEl) {
            uvIndexEl.textContent = current.uv || 0;
        }

        if (visibilityEl) {
            visibilityEl.textContent = `${current.vis_km || 0} km`;
        }

        if (precipitationEl) {
            precipitationEl.textContent = `${current.precip_mm || 0} mm`;
        }

        updateAirQuality(data);

        updateStatistics(forecast);

        updateAdditionalInfo(data);

        updateHourlyForecast(forecast);
        updateForecast(forecast);

        if (current.condition) {
            updateWeatherAnimations(current.condition.text);
        }

        updateFavoriteButton();

        if (weatherDisplay) {
            weatherDisplay.style.display = 'flex';
        }
    }

    function updateTemperature(tempC) {
        if (tempC === undefined || tempC === null) {
            if (temperatureEl) temperatureEl.textContent = '--';
            const tempUnit = document.querySelector('.temp-unit');
            if (tempUnit) tempUnit.textContent = currentUnit === 'celsius' ? 'C' : 'F';
            return;
        }

        if (temperatureEl) {
            if (currentUnit === 'celsius') {
                temperatureEl.textContent = Math.round(tempC);
            } else {
                const tempF = (tempC * 9 / 5) + 32;
                temperatureEl.textContent = Math.round(tempF);
            }
        }

        const tempUnit = document.querySelector('.temp-unit');
        if (tempUnit) {
            tempUnit.textContent = currentUnit === 'celsius' ? 'C' : 'F';
        }
    }

    function updateAirQuality(data) {
        if (!data || !data.current || !data.current.air_quality) {
            if (aqiValue) aqiValue.textContent = '--';
            if (aqiLabel) aqiLabel.textContent = 'No data';
            if (aqiProgress) aqiProgress.className = 'aqi-progress';
            if (pm25El) pm25El.textContent = '--';
            if (pm10El) pm10El.textContent = '--';
            if (o3El) o3El.textContent = '--';
            return;
        }

        const aqi = data.current.air_quality['us-epa-index'];
        if (aqiValue) aqiValue.textContent = aqi || '--';

        let aqiLabelText = '';
        let aqiClass = '';

        switch (aqi) {
            case 1:
                aqiLabelText = 'Good';
                aqiClass = 'good';
                break;
            case 2:
                aqiLabelText = 'Moderate';
                aqiClass = 'moderate';
                break;
            case 3:
                aqiLabelText = 'Unhealthy for Sensitive Groups';
                aqiClass = 'unhealthy-sensitive';
                break;
            case 4:
                aqiLabelText = 'Unhealthy';
                aqiClass = 'unhealthy';
                break;
            case 5:
                aqiLabelText = 'Very Unhealthy';
                aqiClass = 'very-unhealthy';
                break;
            case 6:
                aqiLabelText = 'Hazardous';
                aqiClass = 'hazardous';
                break;
            default:
                aqiLabelText = 'Unknown';
                aqiClass = 'good';
        }

        if (aqiLabel) aqiLabel.textContent = aqiLabelText;
        if (aqiProgress) aqiProgress.className = `aqi-progress ${aqiClass}`;

        if (pm25El) pm25El.textContent = (data.current.air_quality.pm2_5 || 0).toFixed(1);
        if (pm10El) pm10El.textContent = (data.current.air_quality.pm10 || 0).toFixed(1);
        if (o3El) o3El.textContent = (data.current.air_quality.o3 || 0).toFixed(1);
    }

    function updateStatistics(forecast) {
        if (!forecast || !forecast.forecastday || !forecast.forecastday[0]) {
            if (highTempEl) highTempEl.textContent = '--';
            if (lowTempEl) lowTempEl.textContent = '--';
            if (rainChanceEl) rainChanceEl.textContent = '--';
            if (windGustEl) windGustEl.textContent = '--';
            return;
        }

        const today = forecast.forecastday[0];

        if (highTempEl) {
            if (currentUnit === 'celsius') {
                highTempEl.textContent = `${Math.round(today.day.maxtemp_c || 0)}°C`;
            } else {
                highTempEl.textContent = `${Math.round(today.day.maxtemp_f || 0)}°F`;
            }
        }

        if (lowTempEl) {
            if (currentUnit === 'celsius') {
                lowTempEl.textContent = `${Math.round(today.day.mintemp_c || 0)}°C`;
            } else {
                lowTempEl.textContent = `${Math.round(today.day.mintemp_f || 0)}°F`;
            }
        }

        if (rainChanceEl) {
            rainChanceEl.textContent = `${Math.round(today.day.daily_chance_of_rain || 0)}%`;
        }

        if (windGustEl) {
            windGustEl.textContent = `${Math.round(today.day.maxwind_kph || 0)} km/h`;
        }
    }

    function updateAdditionalInfo(data) {
        if (!data || !data.forecast || !data.current) {
            return;
        }

        const forecast = data.forecast;
        const current = data.current;

        if (forecast.forecastday && forecast.forecastday[0]) {
            const today = forecast.forecastday[0];

            if (sunriseTimeEl && today.astro) {
                sunriseTimeEl.textContent = today.astro.sunrise || '--';
            }

            if (sunsetTimeEl && today.astro) {
                sunsetTimeEl.textContent = today.astro.sunset || '--';
            }

            if (moonriseTimeEl && today.astro) {
                moonriseTimeEl.textContent = today.astro.moonrise || '--';
            }

            if (moonPhaseEl && today.astro) {
                moonPhaseEl.textContent = today.astro.moon_phase || '--';
            }

            if (today.astro && today.astro.moon_phase) {
                updateMoonIcon(today.astro.moon_phase);
            }
        }

        if (windDirectionEl) {
            windDirectionEl.textContent = current.wind_dir || '--';
        }

        if (pressureEl) {
            pressureEl.textContent = `${current.pressure_mb || 0} mb`;
        }
    }

    function updateMoonIcon(moonPhase) {
        if (!moonPhase || !moonIcon) return;

        const phase = moonPhase.toLowerCase();
        let iconClass = 'bx bx-moon';

        if (phase.includes('new')) iconClass = 'bx bx-moon';
        else if (phase.includes('waxing crescent')) iconClass = 'bx bx-moon';
        else if (phase.includes('first quarter')) iconClass = 'bx bx-moon';
        else if (phase.includes('waxing gibbous')) iconClass = 'bx bx-moon';
        else if (phase.includes('full')) iconClass = 'bx bxs-moon';
        else if (phase.includes('waning gibbous')) iconClass = 'bx bx-moon';
        else if (phase.includes('last quarter')) iconClass = 'bx bx-moon';
        else if (phase.includes('waning crescent')) iconClass = 'bx bx-moon';

        moonIcon.className = iconClass;
    }

    function updateWeatherAnimations(weatherCondition) {
        if (!weatherCondition || !weatherAnimation) return;

        weatherAnimation.innerHTML = '';
        const condition = weatherCondition.toLowerCase();

        if (condition.includes('rain') || condition.includes('drizzle')) {
            createRainAnimation();
        } else if (condition.includes('snow')) {
            createSnowAnimation();
        } else if (condition.includes('cloud') || condition.includes('overcast')) {
            createCloudAnimation();
        }
    }

    function createRainAnimation() {
        if (!weatherAnimation) return;

        for (let i = 0; i < 20; i++) {
            const drop = document.createElement('div');
            drop.className = 'rain-drop';
            drop.style.left = `${Math.random() * 100}%`;
            drop.style.animationDelay = `${Math.random() * 2}s`;
            weatherAnimation.appendChild(drop);
        }
    }

    function createSnowAnimation() {
        if (!weatherAnimation) return;

        for (let i = 0; i < 15; i++) {
            const flake = document.createElement('div');
            flake.className = 'snow-flake';
            flake.style.left = `${Math.random() * 100}%`;
            flake.style.animationDelay = `${Math.random() * 3}s`;
            weatherAnimation.appendChild(flake);
        }
    }

    function createCloudAnimation() {
        if (!weatherAnimation) return;

        for (let i = 0; i < 8; i++) {
            const particle = document.createElement('div');
            particle.className = 'cloud-particle';
            particle.style.top = `${Math.random() * 100}%`;
            particle.style.animationDelay = `${Math.random() * 4}s`;
            weatherAnimation.appendChild(particle);
        }
    }

    function updateHourlyForecast(forecast) {
        if (!hourlyForecastItems || !forecast || !forecast.forecastday || !forecast.forecastday[0]) {
            return;
        }

        hourlyForecastItems.innerHTML = '';

        const hours = forecast.forecastday[0].hour;
        if (!hours) return;

        const currentHour = new Date().getHours();

        for (let i = 0; i < 24; i++) {
            const hourIndex = (currentHour + i) % 24;
            const hourData = hours[hourIndex];

            if (hourData) {
                const hourItem = document.createElement('div');
                hourItem.className = 'hourly-item';

                const time = new Date();
                time.setHours(hourIndex, 0, 0, 0);
                const timeString = time.toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    hour12: true
                });

                const temp = currentUnit === 'celsius' ?
                    Math.round(hourData.temp_c || 0) :
                    Math.round(hourData.temp_f || 0);

                hourItem.innerHTML = `
                    <div class="hourly-time">${timeString}</div>
                    <img class="hourly-icon" src="${hourData.condition?.icon || ''}" alt="${hourData.condition?.text || ''}">
                    <div class="hourly-temp">${temp}°</div>
                `;

                hourlyForecastItems.appendChild(hourItem);
            }
        }
    }

    function updateForecast(forecast) {
        if (!forecastItems || !forecast || !forecast.forecastday) {
            return;
        }

        forecastItems.innerHTML = '';

        const availableDays = forecast.forecastday.length;
        const sectionTitle = document.getElementById('forecast-title');

        if (sectionTitle) {
            if (availableDays >= 7) {
                sectionTitle.textContent = '7-Day Forecast';
            } else {
                sectionTitle.textContent = `${availableDays}-Day Forecast`;
            }
        }

        forecast.forecastday.forEach((day, index) => {
            if (!day) return;

            const forecastItem = document.createElement('div');
            forecastItem.className = 'forecast-item';

            const date = new Date(day.date);
            const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
            const dateString = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

            const maxTemp = currentUnit === 'celsius' ?
                Math.round(day.day?.maxtemp_c || 0) :
                Math.round(day.day?.maxtemp_f || 0);
            const minTemp = currentUnit === 'celsius' ?
                Math.round(day.day?.mintemp_c || 0) :
                Math.round(day.day?.mintemp_f || 0);

            forecastItem.innerHTML = `
                <div class="forecast-day">${dayName}</div>
                <div class="forecast-date">${dateString}</div>
                <img class="forecast-icon" src="${day.day?.condition?.icon || ''}" alt="${day.day?.condition?.text || ''}">
                <div class="forecast-temp">${maxTemp}° / ${minTemp}°</div>
                <div class="forecast-desc">${day.day?.condition?.text || ''}</div>
            `;

            forecastItems.appendChild(forecastItem);
        });

        if (availableDays < 7) {
            const remainingDays = 7 - availableDays;
            for (let i = 0; i < remainingDays; i++) {
                const placeholderItem = document.createElement('div');
                placeholderItem.className = 'forecast-item forecast-item-placeholder';

                const futureDate = new Date();
                futureDate.setDate(futureDate.getDate() + availableDays + i);
                const dayName = futureDate.toLocaleDateString('en-US', { weekday: 'short' });
                const dateString = futureDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

                placeholderItem.innerHTML = `
                    <div class="forecast-day">${dayName}</div>
                    <div class="forecast-date">${dateString}</div>
                    <div class="forecast-icon-placeholder">
                        <i class='bx bx-question-mark' style="color: #94a3b8; font-size: 1.5rem;"></i>
                    </div>
                    <div class="forecast-temp" style="color: #94a3b8;">--° / --°</div>
                    <div class="forecast-desc" style="color: #94a3b8;">Upgrade for data</div>
                `;

                forecastItems.appendChild(placeholderItem);
            }
        }
    }

    function updateFavoriteButton() {
        if (!currentWeatherData || !currentWeatherData.location || !currentFavoriteBtn) {
            return;
        }

        const locationName = `${currentWeatherData.location.name}, ${currentWeatherData.location.country}`;
        const isFavorite = favorites.some(fav => fav.name === locationName);

        if (isFavorite) {
            currentFavoriteBtn.classList.add('active');
            currentFavoriteBtn.title = 'Remove from favorites';
        } else {
            currentFavoriteBtn.classList.remove('active');
            currentFavoriteBtn.title = 'Add to favorites';
        }
    }

    function toggleFavoritesDropdown() {
        if (!favoritesDropdown) return;

        favoritesDropdown.classList.toggle('show');
        updateFavoritesList();
    }

    function updateFavoritesList() {
        if (!favoritesList) return;

        favoritesList.innerHTML = '';

        if (!favorites || favorites.length === 0) {
            favoritesList.innerHTML = '<div style="padding: 20px; text-align: center; color: var(--text-secondary);">No favorite locations yet</div>';
            return;
        }

        favorites.forEach((favorite, index) => {
            if (!favorite) return;

            const favoriteItem = document.createElement('div');
            favoriteItem.className = 'favorite-item';
            favoriteItem.innerHTML = `
                <div class="favorite-info">
                    <div class="favorite-name">${favorite.name || 'Unknown'}</div>
                    <div class="favorite-temp">${favorite.temp || '--'}</div>
                </div>
                <button class="remove-favorite" data-index="${index}">
                    <i class='bx bx-trash'></i>
                </button>
            `;

            favoriteItem.addEventListener('click', (e) => {
                if (!e.target.closest('.remove-favorite')) {
                    if (searchInput) {
                        searchInput.value = favorite.name || '';
                    }
                    hideLocationAutocomplete();
                    searchWeather();
                    if (favoritesDropdown) {
                        favoritesDropdown.classList.remove('show');
                    }
                }
            });

            const removeBtn = favoriteItem.querySelector('.remove-favorite');
            if (removeBtn) {
                removeBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    removeFavorite(index);
                });
            }

            favoritesList.appendChild(favoriteItem);
        });
    }

    function toggleCurrentFavorite() {
        if (!currentWeatherData || !currentWeatherData.location) {
            return;
        }

        const locationName = `${currentWeatherData.location.name}, ${currentWeatherData.location.country}`;
        const isFavorite = favorites.some(fav => fav.name === locationName);

        if (isFavorite) {
            removeFavoriteByName(locationName);
        } else {
            addCurrentToFavorites();
        }
    }

    function addCurrentToFavorites() {
        if (!currentWeatherData || !currentWeatherData.location) {
            return;
        }

        const locationName = `${currentWeatherData.location.name}, ${currentWeatherData.location.country}`;
        const temp = currentUnit === 'celsius' ?
            `${Math.round(currentWeatherData.current.temp_c || 0)}°C` :
            `${Math.round(currentWeatherData.current.temp_f || 0)}°F`;

        const newFavorite = {
            name: locationName,
            temp: temp,
            lat: currentWeatherData.location.lat,
            lon: currentWeatherData.location.lon
        };

        favorites.push(newFavorite);
        localStorage.setItem('weatherFavorites', JSON.stringify(favorites));
        updateFavoriteButton();
        updateFavoritesList();
    }

    function removeFavorite(index) {
        if (!favorites || index < 0 || index >= favorites.length) {
            return;
        }

        favorites.splice(index, 1);
        localStorage.setItem('weatherFavorites', JSON.stringify(favorites));
        updateFavoriteButton();
        updateFavoritesList();
    }

    function removeFavoriteByName(name) {
        if (!favorites || !name) {
            return;
        }

        favorites = favorites.filter(fav => fav.name !== name);
        localStorage.setItem('weatherFavorites', JSON.stringify(favorites));
        updateFavoriteButton();
        updateFavoritesList();
    }

    function toggleUnits(unit) {
        currentUnit = unit;
        updateUnitButtons();

        if (currentWeatherData) {
            updateWeatherDisplay(currentWeatherData);
        }
    }

    function updateUnitButtons() {
        if (!celsiusBtn || !fahrenheitBtn) return;

        if (currentUnit === 'celsius') {
            celsiusBtn.classList.add('active');
            fahrenheitBtn.classList.remove('active');
        } else {
            celsiusBtn.classList.remove('active');
            fahrenheitBtn.classList.add('active');
        }
    }

    function startAutoRefresh() {
        if (autoRefreshInterval) {
            clearInterval(autoRefreshInterval);
        }

        const interval = (settings.refreshInterval || 15) * 60 * 1000;
        autoRefreshInterval = setInterval(() => {
            refreshWeather();
        }, interval);
    }

    function showLoading() {
        if (loading) {
            loading.style.display = 'flex';
        }
        if (weatherDisplay) {
            weatherDisplay.style.display = 'none';
        }
        hideError();

        if (searchInput) {
            searchInput.disabled = true;
        }
        if (searchBtn) {
            searchBtn.disabled = true;
        }
    }

    function hideLoading() {
        if (loading) {
            loading.style.display = 'none';
        }

        const loadingText = document.querySelector('.loading-text');
        if (loadingText) {
            loadingText.textContent = 'Loading weather data...';
        }

        if (searchInput) {
            searchInput.disabled = false;
        }
        if (searchBtn) {
            searchBtn.disabled = false;
        }
    }

    function showError(message) {
        if (errorMessage) {
            errorMessage.textContent = message || 'An error occurred. Please try again.';
            errorMessage.style.display = 'block';
        }
        if (weatherDisplay) {
            weatherDisplay.style.display = 'none';
        }
        hideLoading();
    }

    function hideError() {
        if (errorMessage) {
            errorMessage.style.display = 'none';
        }
    }

    function showMapLoading() {
        const mapContainer = document.getElementById('weather-map');
        if (mapContainer) {
            const existingOverlay = document.getElementById('map-loading-overlay');
            if (existingOverlay) {
                existingOverlay.remove();
            }

            const loadingOverlay = document.createElement('div');
            loadingOverlay.id = 'map-loading-overlay';
            loadingOverlay.innerHTML = `
                <div style="display: flex; align-items: center; justify-content: center; height: 100%; background: rgba(255,255,255,0.9); color: var(--text-secondary);">
                    <div style="text-align: center;">
                        <div class="loading-spinner" style="width: 32px; height: 32px; margin: 0 auto 12px;"></div>
                        <div>Loading map...</div>
                    </div>
                </div>
            `;
            loadingOverlay.style.cssText = `
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                z-index: 1000;
                border-radius: 12px;
            `;
            mapContainer.appendChild(loadingOverlay);
        }
    }

    function hideMapLoading() {
        const loadingOverlay = document.getElementById('map-loading-overlay');
        if (loadingOverlay) {
            loadingOverlay.remove();
        }
    }

    function showMapError(layerType) {
        const mapContainer = document.getElementById('weather-map');
        if (mapContainer) {
            const existingError = document.getElementById('map-error-msg');
            if (existingError) {
                existingError.remove();
            }

            const errorMsg = document.createElement('div');
            errorMsg.id = 'map-error-msg';

            let layerDisplayName = layerType;
            switch (layerType) {
                case 'satellite':
                    layerDisplayName = 'Satellite';
                    break;
                default:
                    layerDisplayName = layerType;
            }

            errorMsg.innerHTML = `
                <div style="position: absolute; top: 8px; left: 8px; background: rgba(239, 68, 68, 0.9); color: white; padding: 8px 12px; border-radius: 6px; font-size: 0.75rem; z-index: 1001; max-width: 250px;">
                    <i class="bx bx-error-circle"></i> ${layerDisplayName} layer no longer available. Showing base map.
                </div>
            `;
            mapContainer.appendChild(errorMsg);

            setTimeout(() => {
                const errorMsg = document.getElementById('map-error-msg');
                if (errorMsg) {
                    errorMsg.remove();
                }
            }, 5000);
        }
    }
});