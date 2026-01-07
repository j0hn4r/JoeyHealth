import { ActiveMedications } from '@/components/dashboard/ActiveMedications';
import { QuickLog } from '@/components/dashboard/QuickLog';
import { CorrelationTimeline } from '@/components/timeline/CorrelationTimeline';

export default function Home() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">JoeyHealth Dashboard</h1>
        <div className="text-sm text-muted-foreground" suppressHydrationWarning>
          {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        {/* Left Column: Active Meds (3 cols) */}
        <div className="col-span-2 lg:col-span-3 space-y-6">
          <ActiveMedications />
          <QuickLog />
        </div>

        {/* Right Column: Timeline? Actually Timeline should be wide. */}
        {/* Let's put Timeline in a full row usage or strictly separate. */}

        {/* Maybe: Top Row = Quick Actions & Summary. Bottom Row = Timeline. */}
      </div>

      {/* Timeline Section */}
      <div className="grid gap-6">
        <CorrelationTimeline />
      </div>
    </div>
  );
}
