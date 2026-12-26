'use client';

import {
  CheckCircle2,
  Clock,
  AlertCircle,
  MessageSquare,
} from 'lucide-react';
import { DerivedRprkStatus } from '@/lib/types';
import { getStatusLabel, getStatusStyle } from '@/lib/rprk-utils';

interface StatusTextProps {
  status: DerivedRprkStatus;
  compact?: boolean;
}

export default function StatusText({ status, compact = false }: StatusTextProps) {
  const style = getStatusStyle(status);
  const label = getStatusLabel(status);

  const Icon =
    status === 'Done'
      ? CheckCircle2
      : status === 'On Going'
      ? Clock
      : status === 'Pending'
      ? AlertCircle
      : MessageSquare;

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap ${
        compact ? 'text-xs' : 'text-[12.5px]'
      } ${style.text}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
      <span>{label}</span>
    </span>
  );
}
