import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
    children: React.ReactNode;
    className?: string; // Allow overriding/extending classes
}

export function Card({ children, className = '', ...props }: CardProps) {
    return (
        <div
            className={`bg-card text-card-foreground rounded-lg border border-border shadow-sm ${className}`}
            {...props}
        >
            {children}
        </div>
    );
}

export function CardHeader({ children, className = '', ...props }: CardProps) {
    return (
        <div className={`p-6 flex flex-col space-y-1.5 ${className}`} {...props}>
            {children}
        </div>
    );
}

export function CardTitle({ children, className = '', ...props }: CardProps) {
    return (
        <h3 className={`font-semibold leading-none tracking-tight ${className}`} {...props}>
            {children}
        </h3>
    );
}

export function CardContent({ children, className = '', ...props }: CardProps) {
    return (
        <div className={`p-6 pt-0 ${className}`} {...props}>
            {children}
        </div>
    );
}
