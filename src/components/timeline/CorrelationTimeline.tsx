'use client';

import React, { useEffect, useState, useRef } from 'react';
import {
    ComposedChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts';
import { supabase } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

interface TimelineData {
    severityData: any[];
    ganttItems: any[];
    lanes: string[];
    domain: [number, number];
}

interface GanttItem {
    laneIdx: number;
    laneName: string;
    start: number;
    end: number;
    type: 'medication' | 'diet';
    details: string;
}

export function CorrelationTimeline() {
    const [data, setData] = useState<TimelineData | null>(null);
    const [loading, setLoading] = useState(true);
    const [isMounted, setIsMounted] = useState(false);

    // SVG Rendering State
    const containerRef = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(0);

    useEffect(() => {
        setIsMounted(true);
        fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!loading && containerRef.current) {
            setWidth(containerRef.current.clientWidth);
            const observer = new ResizeObserver((entries) => {
                for (const entry of entries) {
                    setWidth(entry.contentRect.width);
                }
            });
            observer.observe(containerRef.current);
            return () => observer.disconnect();
        }
    }, [loading]);

    const fetchData = async () => {
        setLoading(true);

        const { data: regimens, error: rError } = await supabase
            .from('regimens')
            .select('*, medication:medications(name)')
            .order('start_date', { ascending: true });

        if (rError) console.error('Regimens Error:', rError);

        const { data: events, error: eError } = await supabase
            .from('events')
            .select('*')
            .not('severity', 'is', null)
            .order('date', { ascending: true });

        if (eError) console.error('Events Error:', eError);

        const { data: diet, error: dError } = await supabase
            .from('diet')
            .select('*')
            .order('start_date', { ascending: true });

        if (dError) console.error('Diet Error:', dError);
        else console.log('Fetched Diet:', diet?.length, diet);

        processData(regimens || [], events || [], diet || []);
        setLoading(false);
    };

    const processData = (regimens: any[], events: any[], diet: any[]) => {
        const validDates: number[] = [];
        const pushDates = (start: string | null, end: string | null) => {
            if (start) validDates.push(new Date(start).getTime());
            if (end) validDates.push(new Date(end).getTime());
            else if (start) validDates.push(new Date().getTime());
        };

        regimens.forEach(r => pushDates(r.start_date, r.end_date));
        diet.forEach(d => pushDates(d.start_date, d.end_date));
        events.forEach(e => pushDates(e.date, null));

        if (validDates.length === 0) {
            const now = new Date().getTime();
            validDates.push(now - 30 * 24 * 60 * 60 * 1000);
            validDates.push(now);
        }

        const minTime = Math.min(...validDates);
        const maxTime = Math.max(...validDates);
        const buffer = (maxTime - minTime) * 0.05;

        const medNames = Array.from(new Set(regimens.map(r => r.medication?.name))).sort();
        const dietBrands = Array.from(new Set(diet.map(d => d.food_brand))).sort();
        const lanes = [...dietBrands.map(b => `Diet: ${b}`), ...medNames];

        const ganttItems: any[] = [];
        const getLaneIndex = (name: string) => lanes.indexOf(name);

        diet.forEach(d => {
            const laneName = `Diet: ${d.food_brand}`;
            const idx = getLaneIndex(laneName);
            if (idx === -1) return;
            ganttItems.push({
                laneIdx: idx,
                laneName,
                start: new Date(d.start_date).getTime(),
                end: d.end_date ? new Date(d.end_date).getTime() : new Date().getTime(),
                type: 'diet',
                details: d.food_brand
            });
        });

        regimens.forEach(r => {
            const laneName = r.medication?.name;
            const idx = getLaneIndex(laneName);
            if (idx === -1) return;
            ganttItems.push({
                laneIdx: idx,
                laneName,
                start: new Date(r.start_date).getTime(),
                end: r.end_date ? new Date(r.end_date).getTime() : new Date().getTime(),
                type: 'med',
                details: `${r.dosage || ''} ${r.frequency || ''}`
            });
        });

        const severityData = events.map(e => ({
            date: new Date(e.date).getTime(),
            severity: e.severity,
            details: e.details
        }));

        const domain: [number, number] = [minTime - buffer, maxTime + buffer];
        console.log('Calculated Domain:', domain.map(d => new Date(d).toISOString()));
        console.log('Sample Gantt Item:', ganttItems[0]);

        setData({
            severityData,
            ganttItems,
            lanes,
            domain
        });
    };

    // Helper for SVG X position
    const getX = (dateStr: number | string) => {
        if (!width || !data?.domain) return 0;
        const t = new Date(dateStr).getTime();
        const min = data.domain[0];
        const max = data.domain[1];
        return ((t - min) / (max - min)) * width;
    };

    if (!isMounted) return null; // Hydration fix

    if (loading || !data) {
        return (
            <Card className="col-span-2">
                <CardHeader><CardTitle>Health Correlation Timeline</CardTitle></CardHeader>
                <CardContent className="h-[400px] flex items-center justify-center text-muted-foreground">
                    Loading Application Data...
                </CardContent>
            </Card>
        );
    }

    const { lanes, ganttItems, severityData, domain } = data;
    const laneHeight = 35;
    const headerHeight = 30; // Axis height
    const ganttHeight = Math.max(lanes.length * laneHeight + headerHeight, 200);

    return (
        <Card className="col-span-2">
            <CardHeader>
                <CardTitle>Health Correlation Timeline</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="flex flex-col space-y-4">
                    {/* TOP: GANTT CHART */}
                    {/* CUSTOM SVG GANTT CHART */}
                    <div
                        ref={containerRef}
                        style={{ height: ganttHeight }}
                        className="w-full relative border-b border-border/50"
                    >
                        {width > 0 && (
                            <svg width={width} height={ganttHeight} className="overflow-visible">
                                {/* Grid Lines & Lane Labels */}
                                {lanes.map((lane, i) => (
                                    <g key={i} transform={`translate(0, ${i * laneHeight + headerHeight})`}>
                                        {/* Lane Background */}
                                        <rect x="0" y="0" width={width} height={laneHeight} fill={i % 2 === 0 ? 'rgba(0,0,0,0.02)' : 'transparent'} />
                                        {/* Lane Label */}
                                        <text
                                            x="10"
                                            y={laneHeight / 2}
                                            dy="4"
                                            fontSize="11"
                                            fill="#6b7280"
                                            className="font-medium"
                                        >
                                            {lane.length > 40 ? lane.substring(0, 40) + '...' : lane}
                                        </text>
                                        <line x1="0" y1={laneHeight} x2={width} y2={laneHeight} stroke="rgba(0,0,0,0.05)" />
                                    </g>
                                ))}

                                {/* Gantt Bars */}
                                {ganttItems.map((item, i) => {
                                    const x = getX(item.start);
                                    const endX = getX(item.end);
                                    const barWidth = Math.max(endX - x, 4);
                                    const y = item.laneIdx * laneHeight + headerHeight + (laneHeight * 0.2);
                                    const h = laneHeight * 0.6;

                                    return (
                                        <g key={i}>
                                            <rect
                                                x={x}
                                                y={y}
                                                width={barWidth}
                                                height={h}
                                                fill={item.type === 'diet' ? '#14b8a6' : '#8b5cf6'}
                                                opacity={0.8}
                                                rx={4}
                                            />
                                            <title>{`${item.laneName}\n${new Date(item.start).toLocaleDateString()} - ${new Date(item.end).toLocaleDateString()}\n${item.details}`}</title>
                                        </g>
                                    );
                                })}
                            </svg>
                        )}
                    </div>

                    {/* BOTTOM: SEVERITY LINE */}
                    <div className="h-[250px] w-full" style={{ minHeight: '250px' }}>
                        <ResponsiveContainer width="100%" height={250} debounce={50}>
                            <ComposedChart
                                data={severityData}
                                margin={{ top: 0, right: 30, left: 120, bottom: 20 }}
                                syncId="joeyTimeline"
                            >
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis
                                    dataKey="date"
                                    type="number"
                                    domain={domain}
                                    scale="time"
                                    tickFormatter={(unix) => new Date(unix).toLocaleDateString()}
                                    minTickGap={50}
                                />
                                <YAxis
                                    domain={[0, 5]}
                                    ticks={[0, 1, 2, 3, 4, 5]}
                                    label={{ value: 'Severity', angle: -90, position: 'insideLeft', offset: -10 }}
                                />
                                <Tooltip
                                    labelFormatter={(v) => new Date(v).toLocaleDateString()}
                                    contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="severity"
                                    stroke="#ef4444"
                                    strokeWidth={2}
                                    dot={{ r: 4, fill: '#ef4444' }}
                                    activeDot={{ r: 6 }}
                                    connectNulls
                                    animationDuration={500}
                                />
                            </ComposedChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
