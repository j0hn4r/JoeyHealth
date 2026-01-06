import Link from 'next/link';
import { PawPrint } from 'lucide-react';

export function Navbar() {
    return (
        <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
            <div className="container flex h-14 max-w-screen-2xl items-center px-4">
                <Link href="/" className="mr-6 flex items-center space-x-2">
                    <PawPrint className="h-6 w-6 text-primary" />
                    <span className="hidden font-bold sm:inline-block">
                        JoeyHealth
                    </span>
                </Link>
                <div className="flex flex-1 items-center justify-between space-x-2 md:justify-end">
                    <nav className="flex items-center space-x-4 text-sm font-medium text-muted-foreground">
                        <Link href="/dashboard" className="transition-colors hover:text-foreground/80">
                            Dashboard
                        </Link>
                        <Link href="/import" className="transition-colors hover:text-foreground/80">
                            Import Data
                        </Link>
                    </nav>
                </div>
            </div>
        </nav>
    );
}
