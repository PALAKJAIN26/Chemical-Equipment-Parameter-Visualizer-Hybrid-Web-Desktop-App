import { Bar } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
} from 'chart.js';
import './TypeChart.css';

// Register Chart.js components
ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend
);

function TypeChart({ distribution }) {
    if (!distribution || distribution.length === 0) return null;

    // Prepare chart data
    const labels = distribution.map(item => item.type);
    const counts = distribution.map(item => item.count);

    // Generate gradient colors for bars
    const generateColors = (count) => {
        const colors = [
            'rgba(99, 179, 237, 0.8)',   // Blue
            'rgba(104, 211, 145, 0.8)',  // Green
            'rgba(237, 137, 54, 0.8)',   // Orange
            'rgba(159, 122, 234, 0.8)',  // Purple
            'rgba(245, 101, 101, 0.8)',  // Red
            'rgba(72, 187, 120, 0.8)',   // Teal
            'rgba(246, 173, 85, 0.8)',   // Yellow
            'rgba(129, 140, 248, 0.8)',  // Indigo
        ];
        return colors.slice(0, count);
    };

    const borderColors = generateColors(labels.length).map(
        color => color.replace('0.8', '1')
    );

    const data = {
        labels,
        datasets: [
            {
                label: 'Equipment Count',
                data: counts,
                backgroundColor: generateColors(labels.length),
                borderColor: borderColors,
                borderWidth: 2,
                borderRadius: 8,
                borderSkipped: false,
            },
        ],
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: false,
            },
            title: {
                display: false,
            },
            tooltip: {
                backgroundColor: 'rgba(13, 33, 55, 0.95)',
                titleColor: '#fff',
                bodyColor: '#a0aec0',
                borderColor: 'rgba(99, 179, 237, 0.3)',
                borderWidth: 1,
                padding: 12,
                cornerRadius: 8,
                callbacks: {
                    label: (context) => `Count: ${context.raw}`,
                },
            },
        },
        scales: {
            x: {
                grid: {
                    display: false,
                },
                ticks: {
                    color: '#a0aec0',
                    font: {
                        size: 11,
                    },
                },
            },
            y: {
                beginAtZero: true,
                grid: {
                    color: 'rgba(255, 255, 255, 0.05)',
                },
                ticks: {
                    color: '#a0aec0',
                    stepSize: 1,
                },
            },
        },
    };

    return (
        <div className="type-chart">
            <h2>📊 Equipment Type Distribution</h2>
            <div className="chart-container">
                <Bar data={data} options={options} />
            </div>
        </div>
    );
}

export default TypeChart;
