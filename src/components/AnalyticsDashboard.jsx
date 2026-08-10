import React, { useMemo } from 'react';
import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    Legend,
    ResponsiveContainer
} from 'recharts';

const INTENT_COLORS = {
    'Focused Work': '#3b82f6', // blue-500
    'Learning': '#22c55e',     // green-500
    'Unstructured Browsing': '#ef4444', // red-500
    'Entertainment': '#f59e0b', // amber-500
    'Unknown': '#6b7280'        // gray-500
};

export const AnalyticsDashboard = ({ sessions }) => {

    const chartData = useMemo(() => {
        const totals = {};

        sessions.forEach(session => {
            const intent = session.ai_intent || 'Unknown';
            totals[intent] = (totals[intent] || 0) + session.active_duration_seconds;
        });

        return Object.keys(totals).map(key => ({
            name: key,
            value: totals[key]
        })).sort((a, b) => b.value - a.value);
    }, [sessions]);

    const formatTooltip = (value) => {
        const mins = Math.floor(value / 60);
        const secs = value % 60;
        return [`${mins}m ${secs}s`, 'Total Time'];
    };

    // Removed the duplicated wrapper div
    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 font-sans">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Workflow Distribution</h2>

            <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={chartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={80}
                            outerRadius={110}
                            paddingAngle={3}
                            dataKey="value"
                            nameKey="name"
                        >
                            {chartData.map((entry, index) => (
                                <Cell
                                    key={`cell-${index}`}
                                    fill={INTENT_COLORS[entry.name] || INTENT_COLORS['Unknown']}
                                />
                            ))}
                        </Pie>
                        <Tooltip formatter={formatTooltip} />
                        <Legend
                            verticalAlign="bottom"
                            height={36}
                            iconType="circle"
                        />
                    </PieChart>
                </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t">
                {chartData.map(stat => (
                    <div key={stat.name} className="text-center">
                        <p className="text-sm text-gray-500 font-medium">{stat.name}</p>
                        <p className="text-xl font-bold text-gray-800">
                            {Math.floor(stat.value / 60)}m {stat.value % 60}s
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default AnalyticsDashboard;
