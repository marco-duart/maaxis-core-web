// npm run api:types: regrava src/api/schema.d.ts.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { SCHEMA_OUT, generateSchemaText } from './generate-api-types.mjs';

const { text, repaired } = await generateSchemaText();
mkdirSync(dirname(SCHEMA_OUT), { recursive: true });
writeFileSync(SCHEMA_OUT, text);
process.stdout.write(`gerado ${SCHEMA_OUT}${repaired ? ` (corrigidas ${repaired} referências quebradas do Core: AppActivation)` : ''}\n`);
