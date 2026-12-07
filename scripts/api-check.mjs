// npm run api:check: falha se src/api/schema.d.ts divergir do OpenAPI atual do Core. Sem o repositório irmão, pula com aviso.
import { existsSync, readFileSync } from 'node:fs';
import { OPENAPI_SOURCE, SCHEMA_OUT, generateSchemaText } from './generate-api-types.mjs';

if (!existsSync(OPENAPI_SOURCE)) {
  process.stdout.write(`AVISO: ${OPENAPI_SOURCE} não existe (CI isolada?); conferência de tipos ignorada.\n`);
  process.exit(0);
}
const { text } = await generateSchemaText();
const current = existsSync(SCHEMA_OUT) ? readFileSync(SCHEMA_OUT, 'utf8') : '';
if (text !== current) {
  process.stderr.write('src/api/schema.d.ts está desatualizado em relação ao OpenAPI do Core. Rode: npm run api:types\n');
  process.exit(1);
}
process.stdout.write('src/api/schema.d.ts confere com o OpenAPI do Core.\n');
