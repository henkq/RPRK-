import { loadSeedRprkFromCsv } from '@/lib/rprk-server';
import RprkApp from '@/components/RprkApp';

export default function HomePage() {
  const initialRecords = loadSeedRprkFromCsv();
  return <RprkApp initialRecords={initialRecords} />;
}
