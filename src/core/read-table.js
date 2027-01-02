/* Reading a data file into a table: rows of cells, the first row with the names. No access to the page, so the
   background worker can do it, too. */
(function (self) {
  "use strict";

  /* a text file without a declared encoding: Unicode first, then the older Chinese and Vietnamese ones */
  function encodingOf(bytes, language) {
    if (bytes[0] === 255 && bytes[1] === 254) return "utf-16le";
    if (bytes[0] === 254 && bytes[1] === 255) return "utf-16be";
    try {
      new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      return "utf-8";
    } catch (error) {}
    let high = 0;
    let paired = 0;
    for (let index = 0; index < bytes.length; index++) {
      if (bytes[index] < 129) continue;
      if (bytes[index] >= 161 && bytes[index + 1] >= 161) {
        high += 2;
        paired += 2;
        index++;
      } else {
        high++;
      }
    }
    if (high && paired / high > 0.9) return "gb18030";
    const vowels = new Set(
      [..."aeiouyAEIOUY"]
        .map((letter) => letter.charCodeAt(0))
        .concat([226, 227, 234, 244, 245, 253, 194, 195, 202, 212, 213, 221]),
    );
    const toneMarks = new Set([204, 210, 222, 236, 242]);
    let tones = 0;
    for (let index = 1; index < bytes.length; index++) {
      if (toneMarks.has(bytes[index]) && vowels.has(bytes[index - 1])) tones++;
    }
    return (tones >= 3 && tones > high * 0.2) || String(language).startsWith("vi")
      ? "windows-1258"
      : "windows-1252";
  }
  /* pictures, programs, damaged files: control characters that no table has */
  function refuseBinary(bytes) {
    if ((bytes[0] === 255 && bytes[1] === 254) || (bytes[0] === 254 && bytes[1] === 255)) return;
    const part = bytes.subarray(0, 100000);
    let strange = 0;
    for (const byte of part) {
      if (byte < 9 || (byte > 13 && byte < 32 && byte !== 27 && byte !== 26)) strange++;
    }
    if (strange > part.length / 500) throw new Error("not a table");
  }
  /* Excel files begin with one of these; old systems also write text or HTML into a file named .xls */
  const isWorkbook = (/** @type {Uint8Array} */ [first, second]) =>
    (first === 0x50 && second === 0x4b) || (first === 0xd0 && second === 0xcf) || (first === 9 && second < 9);

  function fromText(buffer, language) {
    const bytes = new Uint8Array(buffer);
    refuseBinary(bytes);
    const text = new TextDecoder(encodingOf(bytes, language)).decode(buffer);
    return { table: Core.parseDelimited(text), commas: Core.commaColumn(text) };
  }

  function fromSheet(workbook, sheetName) {
    const sheet = workbook.Sheets[sheetName];
    for (const [key, entry] of Object.entries(sheet)) {
      if (key[0] !== "!" && entry && entry.t === "e") sheet[key] = { t: "s", v: entry.w || "#ERROR" };
    }
    const merged = (sheet["!merges"] || []).filter((merge) => merge.e.r > merge.s.r).length;
    const values = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true, defval: "", UTC: true });
    const shown = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: "" });
    const table = values
      .map((row, index) =>
        row.map((item, position) => Core.excelCell(item, String(shown[index]?.[position] ?? ""))),
      )
      .filter((row) => row.some((item) => String(item).trim() !== ""));
    return { table, merged };
  }

  /* workbooks stay open here, so that another sheet can be chosen */
  const workbooks = new Map();
  let lastKey = 0;
  const jobs = {
    text: ({ bytes, language }) => fromText(bytes, language),
    workbook: ({ bytes }) => {
      const content = new Uint8Array(bytes);
      if (!isWorkbook(content)) refuseBinary(content);
      const workbook = XLSX.read(bytes, { type: "array", cellDates: true });
      workbooks.set(++lastKey, workbook);
      return { key: lastKey, sheets: workbook.SheetNames };
    },
    sheet: ({ key, sheet }) => fromSheet(workbooks.get(key), sheet),
    close: ({ key }) => workbooks.delete(key),
  };
  self.ReadTable = { jobs };
})(typeof window === "undefined" ? globalThis : window);
