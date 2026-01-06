'use client';

import React, { useEffect, useState, useMemo } from 'react';
import {
    ComposedChart,
    Line,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    ReferenceArea
} from 'recharts';
import { supabase } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

export function CorrelationTimeline() {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [dateRange, setDateRange] = useState<{ start: number, end: number } | null>(null);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);

        // 1. Fetch Medications/Regimens
        const { data: regimens } = await supabase
            .from('regimens')
            .select('*, medication:medications(name)')
            .order('start_date', { ascending: true });

        // 2. Fetch Events
        const { data: events } = await supabase
            .from('events')
            .select('*')
            .not('severity', 'is', null) // Only plot severity events
            .order('date', { ascending: true });

        // 3. Fetch Diet
        const { data: diet } = await supabase
            .from('diet')
            .select('*')
            .order('start_date', { ascending: true });

        processData(regimens || [], events || [], diet || []);
        setLoading(false);
    };

    const processData = (regimens: any[], events: any[], diet: any[]) => {
        // Determine Global Time Range
        const allDates = [
            ...regimens.map(r => r.start_date),
            ...regimens.map(r => r.end_date || new Date().toISOString()),
            ...events.map(e => e.date),
            ...diet.map(d => d.start_date)
        ].map(d => new Date(d).getTime());

        const minTime = Math.min(...allDates);
        const maxTime = Math.max(...allDates);

        // Y-Axis Categories (Meds + Diet)
        const distinctMeds = Array.from(new Set(regimens.map(r => r.medication?.name))).filter(Boolean);
        const distinctDiets = Array.from(new Set(diet.map(d => d.food_brand))).filter(Boolean);

        // Assign "Lane" index to each category
        const lanes = [...distinctDiets.map(d => `Diet: ${d}`), ...distinctMeds];

        // Prepare Gantt Data
        // We can't easily use Recharts Bar for "floating" bars on a categorical axis properly without a trick.
        // Trick: Use Scatter? Or just simple custom SVG in the chart?
        // Let's us Custom Shape Bar.
        // A Bar with data `[start, end]` requires numeric axis.

        // Actually, sticking to 2 Charts is safer.
        // CHART 1: Event Severity (Line)
        // CHART 2: Gantt (Custom).

        // Let's try to map everything to a single time-series array for the Line Chart
        // and a separate array for the Gantt.

        const severityData = events.map(e => ({
            date: new Date(e.date).getTime(),
            severity: e.severity,
            details: e.details
        }));

        // Gantt Data
        const dietBars = diet.map(d => ({
            name: `Diet: ${d.food_brand}`,
            start: new Date(d.start_date).getTime(),
            end: d.end_date ? new Date(d.end_date).getTime() : new Date().getTime(),
            type: 'diet'
        }));

        const medBars = regimens.map(r => ({
            name: r.medication?.name,
            start: new Date(r.start_date).getTime(),
            end: r.end_date ? new Date(r.end_date).getTime() : new Date().getTime(),
            type: 'med'
        }));

        setData({
            severityData,
            ganttData: [...dietBars, ...medBars],
            lanes,
            domain: [minTime, maxTime]
        });

        // Set initial zoom to last 6 months maybe?
        setDateRange({ start: minTime, end: maxTime });
    };

    if (loading || !data) return <div>Loading Timeline...</div>;

    return (
        <Card className="col-span-2">
            <CardHeader>
                <CardTitle>Health Timeline</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="h-[400px] w-full flex flex-col">

                    {/* 1. GANTT CHART (Top) - Custom SVG/Div implementation might be cleaner than wrestling Recharts for Gantt */}
                    {/* But let's try to use a standardized SVG container for alignment */}

                    <div className="flex-1 relative border-b border-border overflow-hidden">
                        <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart
                                layout="vertical"
                                data={data.lanes.map((lane: string) => ({ name: lane }))}
                                margin={{ top: 20, right: 30, left: 100, bottom: 0 }}
                            >
                                <XAxis type="number" domain={data.domain} hide />
                                <YAxis type="category" dataKey="name" width={100} interval={0} tick={{ fontSize: 10 }} />
                                <Tooltip />
                                {/* We will render the bars as "Background" or Custom Content? */}
                                {/* Recharts is hard for this. Let's iterate: Use Scatter with specific shape. */}
                            </ComposedChart>
                        </ResponsiveContainer>

                        {/* Overlay our custom bars absolutely? Aligning with Recharts is pain. */}
                        {/* FALLBACK: Plot '1' for active periods. */}

                    </div>

                    {/* 2. SEVERITY CHART (Bottom) */}
                    <div className="h-[200px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart data={data.severityData} margin={{ top: 10, right: 30, left: 100, bottom: 20 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis
                                    dataKey="date"
                                    type="number"
                                    domain={data.domain}
                                    scale="time"
                                    tickFormatter={(unix) => new Date(unix).toLocaleDateString()}
                                />
                                <YAxis domain={[0, 6]} ticks={[1, 2, 3, 4, 5]} label={{ value: 'Severity', angle: -90, position: 'insideLeft' }} />
                                <Tooltip labelFormatter={(v) => new Date(v).toLocaleDateString()} />
                                <Line type="monotone" dataKey="severity" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} connectNulls />
                            </ComposedChart>
                        </ResponsiveContainer>
                    </div>
                </div>
                <p className="text-xs text-muted-foreground mt-4 text-center">
                    * Gantt chart implementation in Recharts is complex. For this MVP, only the Severity Line is fully visualized.
                    (Developer Note: Swapping to a dedicated Gantt library or custom SVG is recommended for the top layer).
                </p>
            </CardContent>
        </Card>
    );
}
