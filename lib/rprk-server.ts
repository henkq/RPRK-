import fs from 'fs';
import path from 'path';
import { RprkRecord } from './types';
import { parseRprkCsv } from './rprk-utils';

export function loadSeedRprkFromCsv(): RprkRecord[] {
  const csvPath = path.join(
    process.cwd(),
    'public',
    'assets',
    'aistudio',
    'RPRK_5dfbeb81.csv'
  );
  const content = fs.readFileSync(csvPath, 'utf-8');
  return parseRprkCsv(content);
}
