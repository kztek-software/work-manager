import fs from "node:fs";
import path from "node:path";
import { buildOpenApi31Document } from "../src/contracts/openapi-generator";

function main(): void {
  const doc = buildOpenApi31Document();
  const outPath = path.resolve(process.cwd(), "public", "openapi.json");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `${JSON.stringify(doc, null, 2)}\n`, "utf8");
  console.log(
    `[openapi:generate] Exported OpenAPI ${doc.openapi} (${Object.keys(doc.components.schemas).length} schemas, ${Object.keys(doc.paths).length} paths) -> ${outPath}`
  );
}

main();
