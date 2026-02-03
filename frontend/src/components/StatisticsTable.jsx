import './StatisticsTable.css';

function StatisticsTable({ statistics }) {
    if (!statistics) return null;

    const stats = [
        {
            label: 'Total Equipment',
            value: statistics.total_count,
            icon: '🔧',
            unit: 'items'
        },
        {
            label: 'Avg. Flowrate',
            value: statistics.avg_flowrate?.toFixed(2) || '0.00',
            icon: '💧',
            unit: 'm³/h'
        },
        {
            label: 'Avg. Pressure',
            value: statistics.avg_pressure?.toFixed(2) || '0.00',
            icon: '📊',
            unit: 'bar'
        },
        {
            label: 'Avg. Temperature',
            value: statistics.avg_temperature?.toFixed(2) || '0.00',
            icon: '🌡️',
            unit: '°C'
        }
    ];

    return (
        <div className="statistics-table">
            <h2>📈 Summary Statistics</h2>

            <div className="stats-grid">
                {stats.map((stat, index) => (
                    <div key={index} className="stat-card">
                        <span className="stat-icon">{stat.icon}</span>
                        <div className="stat-details">
                            <span className="stat-value">{stat.value}</span>
                            <span className="stat-unit">{stat.unit}</span>
                        </div>
                        <span className="stat-label">{stat.label}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default StatisticsTable;
