'use client';

import React, { useState } from 'react';
import Papa from 'papaparse';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { supabase } from '@/lib/supabase/client';

export default function ImportPage() {
    const [loading, setLoading] = useState(false);
    const [logs, setLogs] = useState<string[]>([]);

    const addLog = (msg: string) => setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${msg}`]);

    const handleMedicationsUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setLoading(true);
        addLog(`Parsing Medications file: ${file.name}...`);

        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                addLog(`Parsed ${results.data.length} rows.`);
                await processMedications(results.data);
                setLoading(false);
            },
            error: (err) => {
                addLog(`Error: ${err.message}`);
                setLoading(false);
            }
        });
    };

    const processMedications = async (data: any[]) => {
        // 1. Extract Unique Medications
        const uniqueMeds = new Map();
        data.forEach(row => {
            const name = row['Drug']?.trim();
            if (name) {
                if (!uniqueMeds.has(name)) {
                    uniqueMeds.set(name, {
                        name,
                        form: row['Form'],
                        default_strength: row['Strength mg'] || row['Type'] // Fallback if needed, though Type is likely 'meds'
                    });
                }
            }
        });

        addLog(`Found ${uniqueMeds.size} unique medications.`);

        for (const [name, medData] of uniqueMeds.entries()) {
            // Upsert Medication
            const { data: medDb, error } = await supabase
                .from('medications')
                .select('id')
                .eq('name', name)
                .single();

            let medId = medDb?.id;

            if (!medId) {
                const { data: newMed, error: insertError } = await supabase
                    .from('medications')
                    .insert({ name, form: medData.form, default_strength: medData.default_strength })
                    .select()
                    .single();

                if (insertError) {
                    addLog(`Error inserting ${name}: ${insertError.message}`);
                    continue;
                }
                medId = newMed.id;
                addLog(`Created Medication: ${name}`);
            }

            // 2. Process Regimens for this med
            const regimens = data.filter(r => r['Drug']?.trim() === name);
            for (const reg of regimens) {
                // Parse Dates (DD/MM/YYYY)
                const startDate = parseDate(reg['Start date']);
                const endDate = parseDate(reg['Stop date']); // Can be null

                if (!startDate) {
                    addLog(`Skipping regimen for ${name} due to invalid start date: ${reg['Start date']}`);
                    continue;
                }

                const { error: regError } = await supabase
                    .from('regimens')
                    .insert({
                        medication_id: medId,
                        start_date: startDate,
                        end_date: endDate,
                        dosage: reg['Dose per admin mg'] || reg['Strength mg'], // Heuristic
                        frequency: reg['Frequency'],
                        reason: reg['Reason']
                    });

                if (regError) addLog(`Error inserting regimen: ${regError.message}`);
            }
        }
        addLog('Medication import complete.');
    };

    const handleEventsUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setLoading(true);
        addLog(`Parsing Events file: ${file.name}...`);

        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                addLog(`Parsed ${results.data.length} rows.`);
                await processEvents(results.data);
                setLoading(false);
            },
            error: (err) => {
                addLog(`Error: ${err.message}`);
                setLoading(false);
            }
        });
    };

    const processEvents = async (data: any[]) => {
        let eventsCount = 0;
        let dietCount = 0;

        // Sort by date to correctly infer Diet end dates if needed
        // However, CSV seems chronological? Let's assume it is or sorting might be expensive on client if huge. 
        // Given the file size, it's small (1000 rows), so sorting is fine.

        const sortedData = data.slice().sort((a, b) => {
            const da = parseDate(a['Start Date']);
            const db = parseDate(b['Start Date']);
            if (!da) return 1;
            if (!db) return -1;
            return new Date(da).getTime() - new Date(db).getTime();
        });

        let currentDiet: { id?: string, start_date?: string } | null = null;
        // We actually need to look ahead for diet end dates or just process sequentially.
        // Simpler approach: Process diet entries, and for each generic diet entry, update the PREVIOUS diet entry's end_date if it was null?
        // Or just insert them and let a SQL query handle the "intervals" later? 
        // The requirement says: "inferred from next diet change".
        // Let's try to set `end_date` on the previous diet record if we can.

        // We'll iterate and maintain "last diet id" to update it.

        for (const row of sortedData) {
            const dateStr = parseDate(row['Start Date']);
            if (!dateStr) continue;

            const category = row['Category']?.trim();

            if (category === 'Diet') {
                // 1. Close previous diet if exists
                // Actually, we can't easily update the "previous" one unless we track IDs created in this session. 
                // A better approach for the Schema: Diet table has (start_date, end_date). 
                // If we see a new Diet, we assuming it starts 'dateStr'.
                // We will just Insert for now. A separate "Cleanup" button could link them, or we do it strictly chronologically here.

                // Let's try strictly chronological
                if (currentDiet && currentDiet.id) {
                    // Update previous diet's end date to this new start date
                    await supabase.from('diet').update({ end_date: dateStr }).eq('id', currentDiet.id);
                }

                const foodBrand = row['Detail'] || 'Unknown Food';
                const { data: newDiet, error } = await supabase
                    .from('diet')
                    .insert({
                        food_brand: foodBrand,
                        start_date: dateStr
                    })
                    .select()
                    .single();

                if (!error && newDiet) {
                    currentDiet = newDiet;
                    dietCount++;
                } else {
                    addLog(`Error inserting diet: ${error?.message}`);
                }

            } else {
                // Normal Event
                // Map CSV fields to DB
                // 'Start Date' -> date
                // 'Category' -> category
                // 'Severity 0-5' -> severity
                // 'Detail' -> details
                // 'Notes' -> notes
                // 'Trigger' -> trigger
                // 'Action/Drug' -> action
                // 'Outcome' -> outcome

                const severity = parseInt(row['Severity 0-5']) || null;

                const { error } = await supabase.from('events').insert({
                    date: dateStr,
                    category: category,
                    severity: severity,
                    details: row['Detail'],
                    notes: row['Notes'],
                    trigger: row['Trigger'],
                    action: row['Action/Drug'],
                    outcome: row['Outcome']
                });

                if (error) {
                    addLog(`Error inserting event (${dateStr}): ${error.message}`);
                } else {
                    eventsCount++;
                }
            }
        }

        addLog(`Events processing complete. Added ${eventsCount} events and ${dietCount} diet changes.`);
    };

    const parseDate = (dateStr: string): string | null => {
        if (!dateStr || !dateStr.trim()) return null;
        const [day, month, year] = dateStr.trim().split('/');
        if (!day || !month || !year) return null;
        // Basic validation
        if (year.length === 2) return `20${year}-${month}-${day}`; // Handle 2-digit years if present
        return `${year}-${month}-${day}`;
    }

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold">Import Data</h1>

            <div className="grid gap-6 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Medications Import</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <p className="text-sm text-muted-foreground">Upload the medications CSV (Start date, Stop date, Drug...)</p>
                            <input
                                type="file"
                                accept=".csv"
                                onChange={handleMedicationsUpload}
                                disabled={loading}
                                className="block w-full text-sm text-slate-500
                    file:mr-4 file:py-2 file:px-4
                    file:rounded-full file:border-0
                    file:text-sm file:font-semibold
                    file:bg-violet-50 file:text-violet-700
                    hover:file:bg-violet-100"
                            />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Events Import</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <p className="text-sm text-muted-foreground">Upload the events CSV (Start Date, Category, Detail...)</p>
                            <input
                                type="file"
                                accept=".csv"
                                onChange={handleEventsUpload}
                                disabled={loading}
                                className="block w-full text-sm text-slate-500
                    file:mr-4 file:py-2 file:px-4
                    file:rounded-full file:border-0
                    file:text-sm file:font-semibold
                    file:bg-violet-50 file:text-violet-700
                    hover:file:bg-violet-100"
                            />
                        </div>
                    </CardContent>
                </Card>

                <Card className="md:col-span-2">
                    <CardHeader>
                        <CardTitle>Import Logs</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="h-64 overflow-y-auto bg-muted p-4 rounded text-xs font-mono">
                            {logs.length === 0 ? <span className="text-muted-foreground">No logs yet...</span> :
                                logs.map((L, i) => <div key={i}>{L}</div>)
                            }
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
