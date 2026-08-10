import React, { useState, useEffect } from 'react';
import TimelineView from './TimelineView';
import AnalyticsDashboard from './AnalyticsDashboard';

const Dashboard = () => {
    const [sessions, setSessions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [deviceId, setDeviceId] = useState('dev-browser');
    const [timeFilter, setTimeFilter] = useState(24);
    const [customInput, setCustomInput] = useState('');

    const handleCustomSubmit = (e) => {
        e.preventDefault();
        let hours = parseInt(customInput, 10);

        if (isNaN(hours) || hours <= 0) return;
        if (hours > 72) hours = 72;

        setTimeFilter(hours);
    };

    useEffect(() => {
        const fetchExtensionData = async () => {
            try {
                let currentDeviceId = 'dev-browser';

                if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                    const result = await new Promise(resolve => {
                        chrome.storage.local.get(['deviceId'], resolve);
                    });
                    if (result.deviceId) {
                        currentDeviceId = result.deviceId;
                    }
                }
                setDeviceId(currentDeviceId);

                const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:9001/api/v1';
                const response = await fetch(
                    `${API_BASE_URL}/sessions/timeline/?device_id=${currentDeviceId}&hours=${timeFilter}`
                );

                if (!response.ok) throw new Error(`Server returned ${response.status}`);

                const data = await response.json();
                setSessions(data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        setLoading(true);
        fetchExtensionData();

        const interval = setInterval(fetchExtensionData, 60000);
        return () => clearInterval(interval);
    }, [timeFilter]);

    if (error) {
        return (
            <div className="p-6 text-center bg-gray-50 min-h-[400px] flex items-center justify-center">
                <p className="text-sm font-semibold text-red-500">Backend Error: {error}</p>
            </div>
        );
    }

    return (
        <div className="p-4 bg-gray-50 font-sans min-h-[500px] max-w-full">
            <header className="mb-6 space-y-4">
                <div className="flex justify-between items-end px-1">
                    <div>
                        <h1 className="text-xl font-bold text-gray-900">Productivity Tracker</h1>
                        <p className="text-xs text-gray-400 font-mono mt-0.5" title={deviceId}>
                            ID: {deviceId}
                        </p>
                    </div>
                </div>

                <div className="bg-gray-200/70 p-1 rounded-lg flex items-center shadow-inner w-full">

                    <div className="flex flex-1 gap-1">
                        {[
                            { label: '1H', value: 1 },
                            { label: '24H', value: 24 },
                            { label: '72H', value: 72 }
                        ].map(filter => (
                            <button
                                key={filter.value}
                                onClick={() => {
                                    setTimeFilter(filter.value);
                                    setCustomInput('');
                                }}
                                className={`flex-1 px-2 py-1.5 text-xs font-bold rounded-md transition-all ${timeFilter === filter.value
                                    ? "bg-white text-blue-600 shadow-sm"
                                    : "text-gray-500 hover:text-gray-800"
                                    }`}
                            >
                                {filter.label}
                            </button>
                        ))}
                    </div>

                    <div className="w-px h-5 bg-gray-300 mx-2"></div>

                    <form onSubmit={handleCustomSubmit} className="flex flex-1 items-center gap-1">
                        <input
                            type="number"
                            min="1"
                            max="72"
                            placeholder="Custom (hr)"
                            value={customInput}
                            onChange={(e) => setCustomInput(e.target.value)}
                            className="w-full min-w-[70px] px-2 py-1.5 text-xs text-center bg-transparent border border-gray-300 rounded-md outline-none focus:bg-white focus:border-blue-400 transition-all placeholder:text-gray-400"
                        />
                        <button
                            type="submit"
                            disabled={!customInput}
                            className="px-2 py-1.5 text-xs font-bold text-blue-600 disabled:opacity-40 hover:text-blue-800 transition-colors"
                        >
                            Set
                        </button>
                    </form>
                </div>
            </header>

            {loading ? (
                <div className="py-20 text-center">
                    <p className="text-sm font-medium text-gray-500 animate-pulse">
                        Analyzing workflow for the last {timeFilter}h...
                    </p>
                </div>
            ) : (
                <div className="flex flex-col gap-6">
                    <AnalyticsDashboard sessions={sessions} />

                    <TimelineView sessions={sessions} />
                </div>
            )}
        </div>
    );
};

export default Dashboard;
