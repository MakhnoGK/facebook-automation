import { ShieldAlertIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export function IncidentsPage() {
  return (
    <Card className="border border-dashed bg-background">
      <CardContent className="flex min-h-[320px] flex-col items-center justify-center gap-4 text-center">
        <div className="rounded-full bg-muted p-4 text-muted-foreground">
          <ShieldAlertIcon className="size-6" />
        </div>
        <div>
          <h2 className="text-xl font-semibold">Coming in Phase 3.4</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Incident tracking and publishing failure recovery will land here.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
