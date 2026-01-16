/**
 * Load and parse CONVENTIONS.md
 */
import * as fs from 'fs';

export function loadConventions(filePath: string): string {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Conventions file not found: ${filePath}`);
  }
  return fs.readFileSync(filePath, 'utf-8');
}
