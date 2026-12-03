import { Info } from 'lucide-react';

export function DemoBadge({ label }: { label: string }) {
  return (
    <span className="ks-badge-demo">
      <Info className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}
