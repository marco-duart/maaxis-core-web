// Gera o texto de src/api/schema.d.ts a partir do OpenAPI público do Core (fonte da verdade dos formatos).
// Usado por `npm run api:types` (grava o arquivo) e por `npm run api:check` (só compara).
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import openapiTS, { astToString } from 'openapi-typescript';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SCHEMA_OUT = resolve(root, 'src/api/schema.d.ts');
export const OPENAPI_SOURCE = process.env['CORE_OPENAPI'] ?? resolve(root, '../maaxis-core-server/docs/openapi-public.yaml');

const HEADER = `/**
 * GERADO por \`npm run api:types\` a partir de ../maaxis-core-server/docs/openapi-public.yaml. Não edite à mão.
 */

`;

/**
 * CORREÇÃO PROVISÓRIA (defeito no OpenAPI do Core, encontrado em 07/12/2026): o schema \`AppActivation\` traz um bloco
 * \`$defs\` próprio, mas suas referências saíram como \`#/$defs/<nome>\` (raiz do documento), que não existe. O destino certo é
 * \`#/components/schemas/AppActivation/$defs/<nome>\`. Quando o Core corrigir o gerador, este bloco vira um no-op (não acha
 * mais nada para reescrever) e pode ser apagado. Qualquer OUTRA referência quebrada continua derrubando a geração.
 */
function repairKnownDanglingRefs(yaml) {
  const dangling = yaml.match(/\$ref:\s*"#\/\$defs\/[A-Za-z0-9_-]+"/g) ?? [];
  if (dangling.length === 0) return { yaml, repaired: 0 };
  const owners = [...yaml.matchAll(/^ {4}([A-Za-z0-9_]+):\n(?:(?! {4}\S).*\n)*? {6}\$defs:/gm)].map((m) => m[1]);
  if (owners.length !== 1 || owners[0] !== 'AppActivation') {
    throw new Error(`Referências "#/$defs/..." fora do caso conhecido (AppActivation); donos de $defs: ${owners.join(', ') || 'nenhum'}. Avise o dono do Core.`);
  }
  return { yaml: yaml.replace(/(\$ref:\s*)"#\/\$defs\//g, '$1"#/components/schemas/AppActivation/$defs/'), repaired: dangling.length };
}

export async function generateSchemaText() {
  if (!existsSync(OPENAPI_SOURCE)) throw new Error(`OpenAPI do Core não encontrado em ${OPENAPI_SOURCE}. Clone o maaxis-core-server ao lado deste repositório.`);
  const { yaml, repaired } = repairKnownDanglingRefs(readFileSync(OPENAPI_SOURCE, 'utf8'));
  const ast = await openapiTS(yaml);
  return { text: HEADER + astToString(ast), repaired };
}
