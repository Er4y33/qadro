/**
 * prisma/schema.prisma'dan Mermaid ER diyagramı üretir: `npm run er` → docs/er-diyagrami.md
 * Diyagram elle çizilmez; şema değişince komut yeniden çalıştırılır, böylece belge ile şema hep aynı kalır.
 * Tablo ve sütunlar veritabanındaki gerçek adlarıyla (@@map / @map) gösterilir.
 */
import { readFileSync, writeFileSync } from "node:fs";

interface Field {
  name: string;
  column: string;
  type: string;
  optional: boolean;
  list: boolean;
  pk: boolean;
  unique: boolean;
  relationFields?: string[];
}
interface Model {
  name: string;
  table: string;
  fields: Field[];
  compositeId: string[];
}

export function parseSchema(src: string): Model[] {
  const models: Model[] = [];
  for (const [, name, body] of src.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)) {
    const lines = body.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("//"));
    const fields: Field[] = [];
    let table = name;
    let compositeId: string[] = [];
    for (const line of lines) {
      if (line.startsWith("@@map")) table = line.match(/"(.+)"/)![1];
      else if (line.startsWith("@@id")) compositeId = line.match(/\[(.+?)\]/)![1].split(",").map((s) => s.trim());
      else if (!line.startsWith("@@")) {
        const m = line.match(/^(\w+)\s+(\w+)(\[\])?(\?)?(.*)$/);
        if (!m) continue;
        const [, fname, type, list, optional, rest] = m;
        fields.push({
          name: fname,
          column: rest.match(/@map\("(.+?)"\)/)?.[1] ?? fname,
          type,
          optional: Boolean(optional),
          list: Boolean(list),
          pk: rest.includes("@id"),
          unique: rest.includes("@unique"),
          relationFields: rest.match(/fields: \[(.+?)\]/)?.[1].split(",").map((s) => s.trim()),
        });
      }
    }
    models.push({ name, table, fields, compositeId });
  }
  return models;
}

export function toMermaid(models: Model[]): string {
  const byName = new Map(models.map((m) => [m.name, m]));
  const out = ["erDiagram"];
  for (const m of models) {
    const fks = new Set(m.fields.flatMap((f) => f.relationFields ?? []));
    out.push(`  ${m.table} {`);
    for (const f of m.fields) {
      if (byName.has(f.type)) continue; // ilişki alanı (sütun değil)
      const keys = [f.pk || m.compositeId.includes(f.name) ? "PK" : "", fks.has(f.name) ? "FK" : "", f.unique ? "UK" : ""].filter(Boolean);
      const type = /^[A-Z]/.test(f.type) && !["String", "Int", "Float", "Boolean", "DateTime", "Json", "BigInt"].includes(f.type) ? "enum" : f.type;
      out.push(`    ${type} ${f.column}${keys.length ? " " + keys.join(", ") : ""}${f.optional ? ' "boş olabilir"' : ""}`);
    }
    out.push("  }");
  }
  // İlişkiler: yabancı anahtarı tutan taraf "çok", diğer taraf "bir"
  for (const m of models) {
    for (const f of m.fields) {
      if (!f.relationFields || !byName.has(f.type)) continue;
      const target = byName.get(f.type)!;
      const optional = f.optional ? "o|" : "||";
      const label = f.relationFields.map((rf) => m.fields.find((x) => x.name === rf)?.column ?? rf).join(", ");
      out.push(`  ${target.table} ${optional}--o{ ${m.table} : "${label}"`);
    }
  }
  return out.join("\n");
}

if (process.argv[1]?.endsWith("er-diagram.ts")) {
  const models = parseSchema(readFileSync("prisma/schema.prisma", "utf8"));
  const doc = `# Qadro ER Diyagramı

> Bu dosya \`npm run er\` ile prisma/schema.prisma'dan otomatik üretilir; elle düzenlemeyin.
> PK: birincil anahtar, FK: yabancı anahtar, UK: tekil. \`||--o{\` = bire-çok ilişki, \`o|--o{\` = isteğe bağlı bire-çok.
> Maçlardaki \`venue_id\` bir tabloya değil kodda tutulan saha kataloğuna (src/lib/venues.ts) bağlıdır.

${models.length} tablo.

\`\`\`mermaid
${toMermaid(models)}
\`\`\`
`;
  writeFileSync("docs/er-diyagrami.md", doc);
  console.log(`docs/er-diyagrami.md yazıldı (${models.length} tablo).`);
}
