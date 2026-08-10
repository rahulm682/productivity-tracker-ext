import React, { useState, useMemo } from 'react';
import { groupSessionsByIntent } from '../utils';

const TimelineView = ({ sessions }) => {
    const [expandedBlocks, setExpandedBlocks] = useState(new Set());

    const groupedTimeline = useMemo(() => groupSessionsByIntent(sessions), [sessions]);

    const toggleBlock = (index) => {
        setExpandedBlocks((prev) => {
            const next = new Set(prev);
            if (next.has(index)) {
                next.delete(index);
            } else {
                next.add(index);
            }
            return next;
        });
    };

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        return mins > 0 ? `${mins}m ${seconds % 60}s` : `${seconds}s`;
    };

    const getTheme = (intent) => {
        switch (intent) {
            case 'Focused Work':
                return {
                    node: 'bg-blue-500 ring-blue-100',
                    badge: 'bg-blue-50 text-blue-700 border-blue-200',
                };
            case 'Learning':
                return {
                    node: 'bg-green-500 ring-green-100',
                    badge: 'bg-green-50 text-green-700 border-green-200',
                };
            case 'Unstructured Browsing':
                return {
                    node: 'bg-red-500 ring-red-100',
                    badge: 'bg-red-50 text-red-700 border-red-200',
                };
            case 'Entertainment':
                return {
                    node: 'bg-amber-500 ring-amber-100',
                    badge: 'bg-amber-50 text-amber-700 border-amber-200',
                };
            default:
                return {
                    node: 'bg-gray-400 ring-gray-100',
                    badge: 'bg-gray-100 text-gray-700 border-gray-200',
                };
        }
    };

    if (groupedTimeline.length === 0) {
        return (
            <div className="text-center py-8 bg-white rounded-xl border border-gray-100">
                <p className="text-sm font-semibold text-gray-500">No workflow recorded yet</p>
                <p className="text-xs text-gray-400 mt-1">Browse the web and check back shortly.</p>
            </div>
        );
    }

    return (
        <div className="font-sans">
            <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-4">
                Workflow Timeline
            </h2>

            <div className="relative pl-5 space-y-4">
                {groupedTimeline.map((group, index) => {
                    const theme = getTheme(group.intent);
                    const isExpanded = expandedBlocks.has(index);

                    return (
                        <div key={index} className="relative">
                            {index !== groupedTimeline.length - 1 && (
                                <div className="absolute -left-[13px] top-4 bottom-[-24px] w-[2px] bg-gray-200" />
                            )}

                            <div
                                className={`absolute -left-[17px] top-3.5 w-2.5 h-2.5 rounded-full ring-4 ${theme.node}`}
                            />

                            <div
                                onClick={() => toggleBlock(index)}
                                className="cursor-pointer bg-white border border-gray-200/80 rounded-lg p-3 shadow-xs hover:border-gray-300 transition-all"
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={`text-xs font-bold px-2 py-0.5 rounded border ${theme.badge}`}
                                        >
                                            {group.intent || 'Processing...'}
                                        </span>
                                        <span className="text-xs text-gray-400">
                                            ({group.sessions.length} items)
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <span className="font-mono text-xs font-semibold text-gray-700">
                                            {formatTime(group.totalDuration)}
                                        </span>
                                        <span className="text-gray-400 text-xs select-none">
                                            {isExpanded ? '▲' : '▼'}
                                        </span>
                                    </div>
                                </div>

                                {isExpanded && (
                                    <div className="mt-3 pt-3 border-t border-gray-100 space-y-2">
                                        {group.sessions.map((session) => (
                                            <div
                                                key={session.id}
                                                className="flex items-center justify-between text-xs gap-2 py-1 px-1.5 rounded hover:bg-gray-50"
                                            >
                                                <div className="flex flex-col truncate w-[72%] min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <img
                                                            src={`https://www.google.com/s2/favicons?domain=${session.domain}&sz=32`}
                                                            className="w-3.5 h-3.5 rounded-xs shrink-0"
                                                            alt="favicon"
                                                        />
                                                        <span className="font-medium text-gray-800 truncate">
                                                            {session.domain}
                                                        </span>
                                                    </div>
                                                    {session.metadata?.title && (
                                                        <span
                                                            className="text-[10.5px] text-gray-400 truncate ml-[22px] mt-0.5"
                                                            title={session.metadata.title}
                                                        >
                                                            {session.metadata.title}
                                                        </span>
                                                    )}
                                                </div>

                                                <span className="font-mono text-gray-500 shrink-0">
                                                    {formatTime(session.active_duration_seconds)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default TimelineView;
