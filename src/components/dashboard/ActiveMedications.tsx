'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Pill, AlertCircle } from 'lucide-react';
import { Medication, Regimen } from '@/types/database';

// Composite type for display
interface ActiveRegimen extends Regimen {
    medication: Medication;
}

export function ActiveMedications() {
    const [activeMeds, setActiveMeds] = useState<ActiveRegimen[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchActive() {
            const today = new Date().toISOString().split('T')[0];

            // Fetch regimens where start <= today AND (end >= today OR end is null)
            // Supabase filter limitations might require client-side filtering for complex ORs depending on version
            // Let's fetch "all active or recently active" and filter client side to be safe and easy

            const { data, error } = await supabase
                .from('regimens')
                .select(`
          *,
          medication:medications(*)
        `)
                .lte('start_date', today)
                .order('start_date', { ascending: false });

            if (error) {
                console.error('Error fetching regimens:', error);
                setLoading(false);
                return;
            }

            // Client side filter for end_date
            const active = (data as any[]).filter((r: any) => {
                if (!r.end_date) return true;
                return r.end_date >= today;
            });

            setActiveMeds(active);
            setLoading(false);
        }
        fetchActive();
    }, []);

    if (loading) return <div className="text-sm text-muted-foreground animate-pulse">Loading active medications...</div>;

    return (
        <Card className="w-full">
            <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                    <Pill className="h-5 w-5 text-primary" />
                    <span>Active Medications</span>
                </CardTitle>
            </CardHeader>
            <CardContent>
                {activeMeds.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-6 text-muted-foreground space-y-2">
                        <AlertCircle className="h-8 w-8 opacity-20" />
                        <span className="text-sm">No active medications today.</span>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {activeMeds.map((med) => (
                            <div key={med.id} className="flex items-start justify-between border-b last:border-0 pb-3 last:pb-0">
                                <div>
                                    <h4 className="font-semibold text-foreground">{med.medication?.name}</h4>
                                    <p className="text-xs text-muted-foreground">
                                        {med.dosage} • {med.frequency}
                                    </p>
                                    {med.reason && <p className="text-xs text-accent-foreground mt-1 px-1.5 py-0.5 bg-accent/10 rounded-full inline-block">{med.reason}</p>}
                                </div>
                                {/* Visual indicator of "Since when" could go here */}
                                <div className="text-xs text-muted-foreground text-right">
                                    Since<br />{new Date(med.start_date).toLocaleDateString()}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
