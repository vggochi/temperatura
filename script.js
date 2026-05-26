const API_KEY = "442ba70ef78c030a032a5c41ccea42f6"; // substitua pela sua chave da OpenWeather
let chart;
let map;

function initMap() {
  map = L.map('map').setView([20, 0], 2);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);

  // Camadas de vento e precipitação
  L.tileLayer(`https://tile.openweathermap.org/map/wind_new/{z}/{x}/{y}.png?appid=${API_KEY}`).addTo(map);
  L.tileLayer(`https://tile.openweathermap.org/map/precipitation_new/{z}/{x}/{y}.png?appid=${API_KEY}`).addTo(map);

  // Clique no mapa → popup com clima
  map.on('click', async e => {
    const { lat, lng } = e.latlng;
    const res = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lng}&appid=${API_KEY}&units=metric&lang=pt_br`
    );
    const data = await res.json();
    L.popup().setLatLng([lat, lng]).setContent(`
      <b>${data.name || 'Local'}</b><br>
      🌡️ ${data.main.temp} °C<br>
      ☁️ ${data.weather[0].description}
    `).openOn(map);
  });
}
initMap();

// Busca clima por cidade digitada
async function getWeather(city=null) {
  if (!city) city = document.getElementById("city").value;
  if (!city) return;

  const res = await fetch(
    `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric&lang=pt_br`
  );
  const data = await res.json();

  document.getElementById("current").innerHTML = `
    <h2>${data.name}</h2>
    <p>🌡️ ${data.main.temp} °C (sensação ${data.main.feels_like} °C)</p>
    <p>💧 Umidade: ${data.main.humidity}%</p>
    <p>🌬️ Vento: ${data.wind.speed} m/s</p>
    <p>📏 Pressão: ${data.main.pressure} hPa</p>
    <p>☁️ ${data.weather[0].description}</p>
  `;

  const forecastRes = await fetch(
    `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${API_KEY}&units=metric&lang=pt_br`
  );
  const forecastData = await forecastRes.json();
  renderChart(forecastData);
  renderTimeline(forecastData);
}

// Renderiza gráfico de previsão horária
function renderChart(forecastData) {
  const labels = forecastData.list.slice(0,8).map(item =>
    new Date(item.dt_txt).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})
  );
  const temps = forecastData.list.slice(0,8).map(item => item.main.temp);

  const ctx = document.getElementById("tempChart").getContext("2d");
  if (chart) chart.destroy();
  chart = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [{
        label: "Temperatura (°C)",
        data: temps,
        borderColor: "#ffeb3b",
        backgroundColor: "rgba(255,255,255,0.2)",
        fill: true,
        tension: 0.4
      }]
    },
    options: {
      plugins:{legend:{labels:{color:"#fff"}}},
      scales:{x:{ticks:{color:"#fff"}},y:{ticks:{color:"#fff"}}}
    }
  });
}

// Renderiza linha de precipitação minuto a minuto
function renderTimeline(forecastData) {
  const timeline = document.getElementById("timeline");
  timeline.innerHTML = "";
  forecastData.list.slice(0,5).forEach(item => {
    const rain = item.rain ? item.rain["3h"] || 0 : 0;
    let cls = "light";
    if (rain > 2.5) cls = "heavy";
    else if (rain > 0.5) cls = "medium";
    const bar = document.createElement("div");
    bar.className = `bar ${cls}`;
    timeline.appendChild(bar);
  });
}

async function searchSuggestions(query) {
  const list = document.getElementById("suggestions");
  list.innerHTML = "";
  if (query.length < 3) return; // só busca se tiver 3+ letras

  const res = await fetch(
    `https://api.openweathermap.org/geo/1.0/direct?q=${query}&limit=5&appid=${API_KEY}`
  );
  const data = await res.json();

  data.forEach(city => {
    const li = document.createElement("li");
    li.textContent = `${city.name}, ${city.state || ""} ${city.country}`;
    li.onclick = () => {
      document.getElementById("city").value = city.name;
      list.innerHTML = "";
      getWeather(city.name);
    };
    list.appendChild(li);
  });
}


// Carrega clima inicial (exemplo: São Paulo)
getWeather("São Paulo");
