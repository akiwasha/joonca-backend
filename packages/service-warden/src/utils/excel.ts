import * as fs from 'fs';
import * as xlsx from 'xlsx';

export const parseExcelFile = (
  filePath: string,
  options: {header: number | string[]; range: number; sheetName: string}
) => {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Could not find file at ${filePath}`);
  }

  const workbook = xlsx.readFile(filePath, {cellDates: false, cellText: true});
  const sheet = workbook.Sheets[options.sheetName];

  return xlsx.utils.sheet_to_json<string[]>(sheet, {header: options.header, range: options.range, raw: false});
};
