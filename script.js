// getting the response 1
const innerStockList = [];
const stockInformation = [];
const stockList = document.querySelector(".stock-list");
const badge = document.querySelector(".badge");
let stockbtns = [];

const detailsPill = document.querySelector(".pill");
const bookVal = document.querySelector(".bookVal");

const profitVal = document.querySelector(".profitVal");

const summary = document.querySelector(".summary");

// Chart panel variables
let chartsData = [];
let currentStockChart = null;
let currentRange = "1D";
const chartCard = document.querySelector(".chart-card");
const rangeControls = document.querySelectorAll(".range-controls button");
let chartInstance = null;

let xhr = new XMLHttpRequest();
xhr.open(
	"GET",
	"https://stock-market-api-k9vl.onrender.com/api/stocksstatsdata",
);

xhr.addEventListener("load", () => {
	const payload = JSON.parse(xhr.response).stocksStatsData[0];
	// console.log(payload);
	const entries = Object.entries(payload);
	entries.forEach(([stockKey, stockValue]) => {
		innerStockList.push({
			name: stockKey,
			...stockValue,
		});
	});

	displayHoldings();
	getAllStockInformation();
	getChartsData();
	stockbtns = document.querySelectorAll(".stockBtn");
	displayDetails();
	initRangeControls();
});
xhr.send();

function displayDetails() {
	stockbtns.forEach((btn) => {
		btn.addEventListener("click", () => {
			//fetch from innerStockList
			const foundInInner = innerStockList.find((item) => item.name === btn.id);

			//fetch from stockInformation
			const foundInStockInfo = stockInformation.find(
				(item) => item.name === btn.id,
			);

			detailsPill.innerText = foundInInner.name;
			bookVal.innerText = foundInInner.bookValue;

			// Color profit based on value
			const profitPercentage = foundInInner.profit * 100;
			profitVal.innerText = `${profitPercentage.toFixed(2)}%`;
			profitVal.style.color = profitPercentage > 0 ? "green" : "red";

			summary.innerText = foundInStockInfo.summary;

			// Update chart for selected stock
			updateChartForStock(btn.id);
		});
	});
}

function displayHoldings() {
	innerStockList.slice(0, 4).forEach((stocks) => {
		const liEl = document.createElement("li");
		const btnEL = document.createElement("button");
		btnEL.setAttribute("type", "button");
		btnEL.setAttribute("id", stocks.name);
		btnEL.classList.add("stockBtn");
		liEl.append(btnEL);

		const divEl1 = document.createElement("div");
		const pEl1 = document.createElement("p");
		pEl1.classList.add("stock-name");
		pEl1.innerText = stocks.name;
		divEl1.append(pEl1);

		const pEl2 = document.createElement("p");
		pEl2.classList.add("stock-symbol");
		pEl2.innerText = stocks.name;
		divEl1.append(pEl2);

		btnEL.append(divEl1);

		const divEl2 = document.createElement("div");
		divEl2.classList.add("stock-data");
		const spanEl = document.createElement("span");
		spanEl.innerText = "Book value";
		divEl2.append(spanEl);
		const storngEl = document.createElement("strong");
		storngEl.innerText = stocks.bookValue;
		divEl2.append(storngEl);

		btnEL.append(divEl2);

		const spanEl2 = document.createElement("span");
		spanEl2.innerText = `${stocks.profit}*100 %`;
		btnEL.append(spanEl2);
		stockList.append(btnEL);
	});
}

async function getAllStockInformation() {
	const request = await fetch(
		"https://stock-market-api-k9vl.onrender.com/api/profiledata",
	);
	const response = await request.json();
	const data = Object.entries(response.stocksProfileData[0]);

	data.forEach(([stock, stockInfo]) => {
		stockInformation.push({
			name: stock,
			...stockInfo,
		});
	});
}

// Fetch chart data from API
async function getChartsData() {
	try {
		const request = await fetch(
			"https://stock-market-api-k9vl.onrender.com/api/stocksdata",
		);
		const response = await request.json();
		chartsData = response.stocksData || [];
		console.log("Chart data fetched:", chartsData);

		// Display chart for first stock by default
		if (chartsData.length > 0 && innerStockList.length > 0) {
			// Make sure the first stock data exists
			const firstStockName = innerStockList[0].name;
			if (chartsData[0][firstStockName]) {
				updateChartForStock(firstStockName);
			}
		}
	} catch (error) {
		console.error("Error fetching chart data:", error);
	}
}

// Update chart when stock is selected
function updateChartForStock(stockName) {
	if (!chartsData || chartsData.length === 0) {
		console.error("Chart data not available");
		return;
	}

	const stockData = chartsData[0][stockName];
	if (stockData) {
		currentStockChart = { name: stockName, data: stockData };
		renderChart(currentRange);
	} else {
		console.error(`Stock ${stockName} not found in chart data`);
	}
}

// Render chart with Chart.js
function renderChart(range) {
	if (!currentStockChart || !currentStockChart.data) return;

	// Map range to correct data key
	const rangeMap = {
		"1D": "1mo",
		"1W": "3mo",
		"1M": "1mo",
		"1Y": "1y",
	};

	const dataKey = rangeMap[range];
	const data = currentStockChart.data[dataKey];

	if (!data || !data.value || !data.timeStamp) {
		console.error(
			`No data found for range ${range}`,
			dataKey,
			currentStockChart.data,
		);
		return;
	}

	// Use value array as prices
	const prices = data.value;
	const peakValue = Math.max(...prices);
	const lowValue = Math.min(...prices);

	// Prepare labels (dates) - convert timestamps
	const labels = data.timeStamp.map((timestamp) => {
		const date = new Date(timestamp * 1000);
		return date.toLocaleDateString();
	});

	// Prepare chart data
	const chartData = {
		labels: labels,
		datasets: [
			{
				label: currentStockChart.name,
				data: prices,
				borderColor: "#70c1b3",
				backgroundColor: "rgba(112, 193, 179, 0.15)",
				fill: true,
				tension: 0.4,
				pointRadius: 5,
				pointBackgroundColor: "#d9b382",
				pointBorderColor: "#70c1b3",
				pointBorderWidth: 2,
				pointHoverRadius: 7,
				pointHoverBackgroundColor: "#ffb347",
				borderWidth: 3,
			},
		],
	};

	// Chart options
	const chartOptions = {
		responsive: true,
		maintainAspectRatio: false,
		interaction: {
			intersect: false,
			mode: "index",
		},
		plugins: {
			legend: {
				display: true,
				labels: {
					color: "#fff",
					font: {
						size: 14,
						weight: "bold",
					},
					padding: 15,
				},
			},
			tooltip: {
				enabled: true,
				backgroundColor: "rgba(0, 0, 0, 0.9)",
				titleColor: "#fff",
				bodyColor: "#70c1b3",
				titleFont: {
					size: 13,
				},
				bodyFont: {
					size: 15,
					weight: "bold",
				},
				padding: 12,
				displayColors: false,
				borderColor: "#70c1b3",
				borderWidth: 1,
				callbacks: {
					title: function (context) {
						return "Date: " + context[0].label;
					},
					label: function (context) {
						return currentStockChart.name + ": $" + context.parsed.y.toFixed(2);
					},
				},
			},
		},
		scales: {
			y: {
				beginAtZero: false,
				ticks: {
					color: "#aaa",
					font: {
						size: 11,
					},
					callback: function (value) {
						return "$" + value.toFixed(0);
					},
				},
				grid: {
					color: "rgba(255, 255, 255, 0.08)",
					drawBorder: false,
				},
			},
			x: {
				ticks: {
					color: "#aaa",
					font: {
						size: 10,
					},
					maxTicksLimit: 8,
				},
				grid: {
					display: false,
					drawBorder: false,
				},
			},
		},
	};

	// Get or create canvas
	let canvas = document.getElementById("stockChart");
	if (!canvas) {
		canvas = document.createElement("canvas");
		canvas.id = "stockChart";
		canvas.className = "chart-graphic";
		const container = document.querySelector(".chart-container");
		if (container) {
			container.innerHTML = "";
			container.appendChild(canvas);
		} else {
			chartCard.innerHTML = "";
			chartCard.appendChild(canvas);
		}
	}

	// Destroy old chart if exists
	if (chartInstance) {
		chartInstance.destroy();
	}

	// Create new chart
	const ctx = canvas.getContext("2d");
	chartInstance = new Chart(ctx, {
		type: "line",
		data: chartData,
		options: chartOptions,
	});

	// Update stats display
	const statsDiv = document.querySelector(".chart-stats");
	if (statsDiv) {
		statsDiv.innerHTML = `
			<div class="stat" style="display: flex; flex-direction: column; align-items: center;">
				<span class="label" style="color: #aaa; font-size: 12px;">Peak</span>
				<span class="value" style="color: #2ecc71; font-size: 18px; font-weight: bold;">$${peakValue.toFixed(2)}</span>
			</div>
			<div class="stat" style="display: flex; flex-direction: column; align-items: center;">
				<span class="label" style="color: #aaa; font-size: 12px;">Low</span>
				<span class="value" style="color: #e74c3c; font-size: 18px; font-weight: bold;">$${lowValue.toFixed(2)}</span>
			</div>
			<div class="stat" style="display: flex; flex-direction: column; align-items: center;">
				<span class="label" style="color: #aaa; font-size: 12px;">Stock</span>
				<span class="value" style="color: #70c1b3; font-size: 18px; font-weight: bold;">${currentStockChart.name}</span>
			</div>
			<div class="stat" style="display: flex; flex-direction: column; align-items: center;">
				<span class="label" style="color: #aaa; font-size: 12px;">Range</span>
				<span class="value" style="color: #d9b382; font-size: 18px; font-weight: bold;">${range}</span>
			</div>
		`;
	}

	console.log(
		`Rendering chart for ${currentStockChart.name} (${range}):`,
		prices.length,
		"data points",
	);
}

// Initialize range control buttons
function initRangeControls() {
	rangeControls.forEach((btn) => {
		btn.addEventListener("click", () => {
			// Remove active state from all buttons
			rangeControls.forEach((b) => b.setAttribute("aria-pressed", "false"));
			// Set active state on clicked button
			btn.setAttribute("aria-pressed", "true");

			const buttonText = btn.innerText.trim();
			renderChart(buttonText);
		});
	});
}
