import Papa from "papaparse";
import * as XLSX from "xlsx";
import { parse } from "csv-parse/sync";
import validator from "validator";

type RecordType = {
  FirstName: string;
  LastName: string;
  Street: string;
  ZipCode: string;
  City: string;
  Country: string;
  Email: string;
  Phone: string;
};

const countryDialCodes: Record<string, string> = {
  France: "+33",
  Germany: "+49",
  Italy: "+39",
  Spain: "+34",
  UK: "+44",
  "United Kingdom": "+44",
};


function properCase(str: string) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}


function normalizePhone(phone: string, country: string): string {
  if (!phone) return "";

  let cleaned = phone.trim();

  if (cleaned.startsWith("00")) {
    cleaned = "+" + cleaned.slice(2);
  }

  if (cleaned.startsWith("+")) {
    return cleaned;
  }

  const code = countryDialCodes[country] || "";
  return code ? code + cleaned.replace(/^0+/, "") : cleaned;
}


function mergeAndDeduplicate(records: RecordType[]): RecordType[] {
  const seen = new Map<string, RecordType>();

  for (const rec of records) {
    const key =
      `${rec.FirstName}${rec.LastName}${rec.Street}${rec.ZipCode}${rec.City}` ||
      rec.Email ||
      rec.Phone;

    if (!seen.has(key)) {
      seen.set(key, rec);
    } else {
      const existing = seen.get(key)!;
      const existingFilled = Object.values(existing).filter((v) => v).length;
      const newFilled = Object.values(rec).filter((v) => v).length;
      if (newFilled > existingFilled) {
        seen.set(key, rec);
      }
    }
  }
  return Array.from(seen.values());
}

export async function POST(req: Request) {
  const formData = await req.formData();
  const country = formData.get("country") as string | null;

  const file1 = formData.get("file1") as File;
  const file2 = formData.get("file2") as File;
  const file3 = formData.get("file3") as File;


  
  const records: RecordType[] = [];


  
  // File 1 (CSV)
  const csvText = await file1.text();
  const file1Rows = Papa.parse(csvText, { header: true }).data as any[];
  file1Rows.slice(0, file1Rows.length - 1).forEach((row) => {
    const [first, last] = (row.FullName || "").split(" ");
    const [street, zipWithCity, ] = (row.FullAddress || "").split(",");
    let [zip ,city] = zipWithCity.trim().split(' ')
    records.push({
      FirstName: properCase(first),
      LastName: properCase(last),
      Street: street?.trim() || "",
      ZipCode: zip?.trim() || "",
      City: properCase(city?.trim() || ""),
      Country: row.Country,
      Email: validator.isEmail(row.Email.trim()) ? row.Email.trim() : "",
      Phone: normalizePhone(row.Phone, row.Country),
    });
  });

  // File 2 (XLSX)
  const buffer2 = Buffer.from(await file2.arrayBuffer());
  const workbook = XLSX.read(buffer2);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const file2Rows = XLSX.utils.sheet_to_json<any>(sheet);
  file2Rows.forEach((row) => {
    records.push({
      FirstName: properCase(row.FirstName),
      LastName: properCase(row.LastName),
      Street: row.Street?.trim() || "",
      ZipCode: row.ZipCode || "",
      City: properCase(row.City),
      Country: row.Country,
      Email: validator.isEmail(row.Email?.trim()) ? row.Email.trim() : "",
      Phone: normalizePhone(row.Phone, row.Country),
    });
  });

  // File 3 (TXT)
  const txtText = await file3.text();
  const file3Rows = parse(txtText, { columns: true, delimiter: "\t" });
  file3Rows.forEach((row: any) => {
    records.push({
      FirstName: properCase(row.FirstName),
      LastName: properCase(row.LastName),
      Street: row.Street?.trim() || "",
      ZipCode: row.ZipCode || "",
      City: properCase(row.City),
      Country: row.Country,
      Email: validator.isEmail(row.Email.trim()) ? row.Email.trim() : "",
      Phone: normalizePhone(row.Phone, row.Country),
    });
  });

  // Deduplicate remove
  const finalRecords = mergeAndDeduplicate(records);


   if (country) {
    const filtered = finalRecords.filter(r => r.Country === country);
    const countryCSV = Papa.unparse(filtered);
    return new Response(countryCSV, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename=${country.toLowerCase()}.csv`,
      },
    });
  }

  // Export to CSV
  const csv = Papa.unparse(finalRecords);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": "attachment; filename=final_cleaned.csv",
    },
  });
}
