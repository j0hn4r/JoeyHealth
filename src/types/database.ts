export interface Medication {
    id: string;
    name: string;
    form: string | null;
    default_strength: string | null;
    created_at: string;
}

export interface Regimen {
    id: string;
    medication_id: string;
    start_date: string;
    end_date: string | null;
    dosage: string | null;
    frequency: string | null;
    reason: string | null;
    created_at: string;
    // Joins
    medication?: Medication;
}

export interface Event {
    id: string;
    date: string;
    category: 'Vet Visit' | 'Clinical Sign' | 'Procedure' | 'Diet Change' | string;
    severity: number | null;
    details: string | null;
    notes: string | null;
    trigger: string | null;
    action: string | null;
    outcome: string | null;
    created_at: string;
}

export interface Diet {
    id: string;
    food_brand: string;
    start_date: string;
    end_date: string | null;
    created_at: string;
}
