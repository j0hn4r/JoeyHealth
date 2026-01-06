'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PlusCircle, Stethoscope } from 'lucide-react';

export function QuickLog() {
    const [loading, setLoading] = useState(false);

    const logCough = async () => {
        setLoading(true);
        const { error } = await supabase.from('events').insert({
            category: 'Clinical Sign',
            details: 'Cough',
            severity: 3, // Default severity for quick log
            date: new Date().toISOString()
        });

        if (error) {
            alert(`Error logging cough: ${error.message}`);
        } else {
            alert('Cough logged successfully.');
        }
        setLoading(false);
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                    <PlusCircle className="h-5 w-5 text-primary" />
                    <span>Quick Log</span>
                </CardTitle>
            </CardHeader>
            <CardContent className="flex space-x-4">
                <Button
                    variant="destructive"
                    onClick={logCough}
                    disabled={loading}
                    className="flex-1"
                >
                    <Stethoscope className="mr-2 h-4 w-4" />
                    Log Cough
                </Button>
                <Button
                    variant="outline"
                    disabled={loading}
                    className="flex-1"
                    onClick={() => alert('Medication administration logging coming soon!')}
                >
                    Log Meds
                </Button>
            </CardContent>
        </Card>
    );
}
