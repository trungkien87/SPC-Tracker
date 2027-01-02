/* Excel, Word and PowerPoint export. */
(function (window) {
  "use strict";

  const textEncoder = new TextEncoder();
  const escapeXml = (text) =>
    String(text)
      .replace(/[^\t\n\r\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
      .replace(
        /[&<>"]/g,
        (match) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
          })[match],
      );
  const CRC_TABLE = Array.from(
    {
      length: 256,
    },
    (item, position) => {
      let index = position;
      for (let step = 0; step < 8; step++) {
        index = index & 1 ? (index >>> 1) ^ -306674912 : index >>> 1;
      }
      return index >>> 0;
    },
  );
  const crc32 = (bytes) => {
    let value = 4294967295;
    for (let index = 0; index < bytes.length; index++) {
      value = CRC_TABLE[(value ^ bytes[index]) & 255] ^ (value >>> 8);
    }
    return (value ^ -1) >>> 0;
  };
  function zip(files) {
    const list2 = [];
    const list = [];
    let total = 0;
    const packFields = (size, fields) => {
      const view = new DataView(new ArrayBuffer(size));
      let total = 0;
      for (const [value, part] of fields) {
        if (value === 2) {
          view.setUint16(total, part, true);
        } else {
          view.setUint32(total, part, true);
        }
        total += value;
      }
      return new Uint8Array(view.buffer);
    };
    for (const [part2, part] of files) {
      const partEncode = textEncoder.encode(part2);
      const encodeResult = typeof part == "string" ? textEncoder.encode(part) : part;
      const items = [
        [2, 20],
        [2, 2048],
        [2, 0],
        [2, 0],
        [2, 33],
        [4, crc32(encodeResult)],
        [4, encodeResult.length],
        [4, encodeResult.length],
        [2, partEncode.length],
        [2, 0],
      ];
      list2.push(packFields(30, [[4, 67324752], ...items]), partEncode, encodeResult);
      list.push(
        packFields(46, [[4, 33639248], [2, 20], ...items, [2, 0], [2, 0], [2, 0], [4, 0], [4, total]]),
        partEncode,
      );
      total += 30 + partEncode.length + encodeResult.length;
    }
    const total3 = list.reduce((total, row) => total + row.length, 0);
    const items = [
      ...list2,
      ...list,
      packFields(22, [
        [4, 101010256],
        [2, 0],
        [2, 0],
        [2, files.length],
        [2, files.length],
        [4, total3],
        [4, total],
        [2, 0],
      ]),
    ];
    const bytes = new Uint8Array(items.reduce((total, item) => total + item.length, 0));
    let total2 = 0;
    for (const item of items) {
      bytes.set(item, total2);
      total2 += item.length;
    }
    return bytes;
  }
  const XML_HEADER = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const RELATIONSHIP_BASE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const relationshipsXml = (relationships) =>
    `${XML_HEADER}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relationships.map(([value, amount], index) => `<Relationship Id="rId${index + 1}" Type="${RELATIONSHIP_BASE}/${value}" Target="${amount}"/>`).join("")}</Relationships>`;
  const contentTypesXml = (parts) =>
    `${XML_HEADER}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>${parts.map(([value, amount]) => `<Override PartName="${value}" ContentType="application/vnd.openxmlformats-officedocument.${amount}+xml"/>`).join("")}</Types>`;
  const NUMBER_PATTERN = /^-?\d+(\.\d+)?([eE]-?\d+)?$/;
  const cellsOf = (text) => {
    const parts = String(text).split(" / ");
    if (parts.every((part) => NUMBER_PATTERN.test(part.trim()))) {
      return parts.map(Number);
    } else {
      return [NUMBER_PATTERN.test(String(text).trim()) ? Number(text) : text];
    }
  };
  const worksheetXml = (rows, after = "", before = "") =>
    `${XML_HEADER}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${RELATIONSHIP_BASE}">${before}<sheetData>${rows
      .map(
        (row, index) =>
          `<row r="${index + 1}">${(row || [])
            .map((value, position) => {
              const text = `${((index) => {
                let text = "";
                for (index++; index > 0; index = Math.floor((index - 1) / 26)) {
                  text = String.fromCharCode(65 + ((index - 1) % 26)) + text;
                }
                return text;
              })(position)}${index + 1}`;
              const style = row.style || (row.bold ? 1 : 0);
              const text2 = style ? ` s="${style}"` : "";
              if (typeof value == "number" && Number.isFinite(value)) {
                return `<c r="${text}"${text2}><v>${value}</v></c>`;
              } else if (value === "" || value == null) {
                if (row.style) {
                  return `<c r="${text}"${text2}/>`;
                } else {
                  return "";
                }
              } else {
                return `<c r="${text}" t="inlineStr"${text2}><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
              }
            })
            .join("")}</row>`,
      )
      .join("")}</sheetData>${after}</worksheet>`;
  const KEY_RESULTS = [
    /^(Conclusion|Kết luận)/,
    /p-value|\/ p\b/,
    /Cpk|Ppk|Cpm|PPM|\bCmk?\b|\bCgk?\b|MTBF|OEE|ban đầu \/ vận hành|once \/ running/,
    /Total Gage|Repeatability|Reproducibility|Part-to-part|categories|Gage R&R|Độ lặp lại|Độ tái lập|Giữa các chi tiết|nhóm phân biệt/,
    /Equation|R-sq|Phương trình|R²/,
    /out of limits|^Signals|UCL|Centre|ngoài giới hạn|Đường giữa|Tín hiệu/,
    /mean|trung bình|Sample size|Cỡ mẫu|proportion|Tỉ lệ|λ/i,
  ];
  function pick(rows, limit = 7) {
    if (rows.some((row) => /^(Review:|Xét:|Approval:|Duyệt:)/.test(row[0]))) {
      return rows;
    }
    const list = [];
    const validRows = rows.filter((row) => /: N \//.test(row[0]));
    for (const keyResult of KEY_RESULTS) {
      for (const row of rows) {
        if (
          list.length < limit &&
          !list.includes(row) &&
          !validRows.includes(row) &&
          keyResult.test(row[0])
        ) {
          list.push(row);
        }
      }
    }
    if (validRows.length && validRows.length <= limit - list.length) {
      list.push(...validRows);
    }
    if (list.length) {
      return list;
    } else {
      return rows.slice(0, limit);
    }
  }
  const brief = (item) =>
    Object.assign({}, item, {
      rows: pick(item.rows),
    });
  function xlsx(items, isFull, value) {
    const text =
      '<cols><col min="1" max="1" width="52" customWidth="1"/><col min="2" max="12" width="16" customWidth="1"/></cols>';
    const set = new Set(["chi tiết", "dữ liệu"]);
    const sheetName = (item, index) => {
      if (items.length === 1) {
        return "Tóm tắt";
      }
      let text = `${index + 1}. ${item.title.split(" / ").pop()}`
        .replace(/[[\]:*?/\\]/g, " ")
        .slice(0, 31)
        .trim();
      while (set.has(text.toLowerCase())) {
        text = `${text.slice(0, 28)} ${index}`;
      }
      set.add(text.toLowerCase());
      return text;
    };
    const list = [];
    const list3 = [];
    const list2 = [];
    items.map(brief).forEach((item, index) => {
      const items2 = [
        Object.assign([item.title], {
          bold: true,
        }),
        [],
      ];
      tableHeader(items);
      const items3 = item.rows.map(([part, part2]) => [part, ...cellsOf(part2)]);
      const maximum = Math.max(4, ...items3.map((item) => item.length));
      const styledRow = (cells, style) =>
        Object.assign([...cells, ...Array(maximum - cells.length).fill("")], {
          style,
        });
      if (items3.length) {
        items2.push(
          styledRow(headerCells, 2),
          ...items3.map((item, index) => styledRow(item, index === items3.length - 1 ? 4 : 3)),
        );
      }
      for (const note of item.notes) {
        items2.push([note]);
      }
      items2.push([]);
      let text2 = '<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="1"/>';
      if (item.png) {
        const itemCount = items2.length;
        const rounded = Math.round((item.height * 700) / item.width);
        for (let step = Math.ceil(rounded / 20) + 1; step > 0; step--) {
          items2.push([]);
        }
        list2.push(item.png);
        list3.push({
          sheet: list.length,
          image: list2.length,
          xml: `<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${itemCount}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext cx="6667500" cy="${rounded * 9525}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="Chart ${list2.length}"/><xdr:cNvPicPr/></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`,
        });
        text2 += '<drawing r:id="rId1"/>';
      }
      const text3 = worksheetXml(items2, text2, text).replace(
        text,
        '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' + text,
      );
      list.push([sheetName(item, index), text3]);
    });
    if (value) {
      list.push([
        "Chi tiết",
        worksheetXml(
          items.flatMap((item) => [
            Object.assign([item.title], {
              bold: true,
            }),
            ...item.rows.map(([part, part2]) => [part, ...cellsOf(part2)]),
            ...item.notes.map((note) => [note]),
            [],
          ]),
          "",
          text,
        ),
      ]);
    }
    if (value && isFull) {
      (isFull.sets || [isFull])
        .filter((set) => set && set.length)
        .forEach((validSet, index) =>
          list.push([
            index ? `Dữ liệu ${index + 1}` : "Dữ liệu",
            worksheetXml(
              validSet.map((row, index) =>
                index
                  ? row
                  : Object.assign([...row], {
                      bold: true,
                    }),
              ),
            ),
          ]),
        );
    }
    return zip([
      [
        "[Content_Types].xml",
        contentTypesXml([
          ["/xl/workbook.xml", "spreadsheetml.sheet.main"],
          ["/xl/styles.xml", "spreadsheetml.styles"],
          ...list.map((item, index) => [`/xl/worksheets/sheet${index + 1}.xml`, "spreadsheetml.worksheet"]),
          ...list3.map((item, index) => [`/xl/drawings/drawing${index + 1}.xml`, "drawing"]),
        ]),
      ],
      ["_rels/.rels", relationshipsXml([["officeDocument", "xl/workbook.xml"]])],
      [
        "xl/workbook.xml",
        `${XML_HEADER}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${RELATIONSHIP_BASE}"><sheets>${list.map(([part], index) => `<sheet name="${escapeXml(part)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join("")}</sheets></workbook>`,
      ],
      [
        "xl/_rels/workbook.xml.rels",
        relationshipsXml([
          ...list.map((item, index) => ["worksheet", `worksheets/sheet${index + 1}.xml`]),
          ["styles", "styles.xml"],
        ]),
      ],
      [
        "xl/styles.xml",
        `${XML_HEADER}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="12"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="3"><border/><border><top style="medium"/><bottom style="thin"/></border><border><bottom style="medium"/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="5"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/><xf xfId="0" fontId="1" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left"/></xf><xf xfId="0" applyAlignment="1"><alignment horizontal="left"/></xf><xf xfId="0" borderId="2" applyBorder="1" applyAlignment="1"><alignment horizontal="left"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
      ],
      ...list.map(([, part], index) => [`xl/worksheets/sheet${index + 1}.xml`, part]),
      ...list3.flatMap((item, index) => [
        [
          `xl/worksheets/_rels/sheet${item.sheet + 1}.xml.rels`,
          relationshipsXml([["drawing", `../drawings/drawing${index + 1}.xml`]]),
        ],
        [
          `xl/drawings/drawing${index + 1}.xml`,
          `${XML_HEADER}<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${RELATIONSHIP_BASE}">${item.xml}</xdr:wsDr>`,
        ],
        [
          `xl/drawings/_rels/drawing${index + 1}.xml.rels`,
          relationshipsXml([["image", `../media/image${item.image}.png`]]),
        ],
      ]),
      ...list2.map((item, index) => [`xl/media/image${index + 1}.png`, item]),
    ]);
  }
  let headerCells = ["Chỉ số", "Giá trị"];
  const tableHeader = (values) =>
    (headerCells = [
      ["Statistic", "Chỉ số"],
      ["Value", "Giá trị"],
    ].map(([english, vietnamese]) => window.SPCLanguage.one(values[0]?.lang, english, vietnamese)));
  function docx(items, isFull) {
    tableHeader(items);
    const items2 = isFull ? items : items.map(brief);
    const paragraphXml = (text, isBold, size) =>
      `<w:p>${((text, isBold, size) => `<w:r><w:rPr>${isBold ? "<w:b/>" : ""}${size ? `<w:sz w:val="${size}"/>` : ""}</w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`)(text, isBold, size)}</w:p>`;
    const borderXml = (side, size) =>
      `<w:${side} w:val="single" w:sz="${size}" w:space="0" w:color="000000"/>`;
    let counter = 0;
    const text = items2
      .map((item) => {
        let paragraphXmlResult = paragraphXml(item.title, true, 28);
        if (item.png) {
          const value = ++counter;
          const value2 = 5940000;
          const rounded = Math.round((value2 * item.height) / item.width);
          paragraphXmlResult += `<w:p><w:r><w:drawing><wp:inline><wp:extent cx="${value2}" cy="${rounded}"/><wp:docPr id="${value}" name="Chart ${value}" descr="${escapeXml(item.alt || item.title)}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${value}" name="image${value}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId${value}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${value2}" cy="${rounded}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
        }
        var rows;
        if (item.rows.length) {
          rows = item.rows;
          paragraphXmlResult += `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${borderXml("top", 12)}${borderXml("bottom", 12)}</w:tblBorders></w:tblPr><w:tblGrid><w:gridCol w:w="4800"/><w:gridCol w:w="4560"/></w:tblGrid>${[headerCells, ...rows].map((item, index) => `<w:tr>${item.map((item) => `<w:tc><w:tcPr>${index ? "" : `<w:tcBorders>${borderXml("bottom", 6)}</w:tcBorders>`}</w:tcPr>${paragraphXml(item, !index, 18)}</w:tc>`).join("")}</w:tr>`).join("")}</w:tbl>`;
        }
        return paragraphXmlResult + item.notes.map((note) => paragraphXml(note, false, 18)).join("");
      })
      .join('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
    const changes = window.SPCLog.table(document);
    const logXml = changes
      ? '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' +
        paragraphXml(window.SPCLog.title(), true, 28) +
        `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${borderXml("top", 12)}${borderXml("bottom", 12)}</w:tblBorders></w:tblPr><w:tblGrid>${'<w:gridCol w:w="1170"/>'.repeat(8)}</w:tblGrid>${[...changes.rows].map((row, index) => `<w:tr>${[...row.cells].map((cell) => `<w:tc><w:tcPr><w:tcW w:w="625" w:type="pct"/></w:tcPr>${paragraphXml(cell.textContent, !index, 14)}</w:tc>`).join("")}</w:tr>`).join("")}</w:tbl><w:p/>`
      : "";
    const validItems = items2.filter((item) => item.png);
    return zip([
      ["[Content_Types].xml", contentTypesXml([["/word/document.xml", "wordprocessingml.document.main"]])],
      ["_rels/.rels", relationshipsXml([["officeDocument", "word/document.xml"]])],
      [
        "word/document.xml",
        `${XML_HEADER}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${RELATIONSHIP_BASE}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${text}${logXml}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>`,
      ],
      [
        "word/_rels/document.xml.rels",
        relationshipsXml(validItems.map((validItem, index) => ["image", `media/image${index + 1}.png`])),
      ],
      ...validItems.map((validItem, index) => [`word/media/image${index + 1}.png`, validItem.png]),
    ]);
  }
  const SLIDE_NAMESPACES =
    'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="' +
    RELATIONSHIP_BASE +
    '" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
  const GROUP_SHAPE_XML =
    '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>';
  const positionXml = (x, y, width, height, prefix = "a") =>
    `<${prefix}:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${width}" cy="${height}"/></${prefix}:xfrm>`;
  /* PowerPoint picks the font for Japanese, Chinese and Korean letters by the language of the text */
  const tagOf = (text) =>
    /[\u3040-\u30ff]/.test(text)
      ? "ja-JP"
      : /[\uac00-\ud7af]/.test(text)
        ? "ko-KR"
        : /[\u4e00-\u9fff]/.test(text)
          ? SPCLanguage.ADDED[SPCApp.language()]?.tag.replace(/^ja$/, "ja-JP") || "zh-CN"
          : "vi-VN";
  const textRunXml = (text, size, isBold, color = "1F2937") =>
    `<a:r><a:rPr lang="${tagOf(text)}" sz="${size}" b="${isBold ? 1 : 0}"><a:solidFill><a:srgbClr val="${color}"/></a:solidFill></a:rPr><a:t>${escapeXml(text)}</a:t></a:r>`;
  const textBoxXml = (id, x, y, width, height, paragraphs) =>
    `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Text ${id}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>${positionXml(x, y, width, height)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr wrap="square"><a:normAutofit/></a:bodyPr><a:lstStyle/>${paragraphs.map((paragraph) => `<a:p>${paragraph}</a:p>`).join("")}</p:txBody></p:sp>`;
  const tableBorderXml = (side, width) =>
    width
      ? `<a:${side} w="${width}"><a:solidFill><a:srgbClr val="000000"/></a:solidFill></a:${side}>`
      : `<a:${side} w="0"><a:noFill/></a:${side}>`;
  function slideTableXml(x, y, width, rowHeight, rows) {
    const items = [headerCells, ...rows];
    const items2 = [Math.round(rowHeight * 0.55), rowHeight - Math.round(rowHeight * 0.55)];
    const text = items
      .map(
        (item, index) =>
          `<a:tr h="360000">${item.map((item) => `<a:tc><a:txBody><a:bodyPr/><a:lstStyle/><a:p>${textRunXml(item, 1100, !index)}</a:p></a:txBody><a:tcPr marL="60000" marR="60000">${tableBorderXml("lnL", 0)}${tableBorderXml("lnR", 0)}${tableBorderXml("lnT", index === 0 ? 19050 : 0)}${tableBorderXml("lnB", index === 0 ? 9525 : index === items.length - 1 ? 19050 : 0)}<a:noFill/></a:tcPr></a:tc>`).join("")}</a:tr>`,
      )
      .join("");
    return `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="${x}" name="Table ${x}"/><p:cNvGraphicFramePr/><p:nvPr/></p:nvGraphicFramePr>${positionXml(y, width, rowHeight, items.length * 360000, "p")}<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr firstRow="1"/><a:tblGrid>${items2.map((item) => `<a:gridCol w="${item}"/>`).join("")}</a:tblGrid>${text}</a:tbl></a:graphicData></a:graphic></p:graphicFrame>`;
  }
  const slideXml = (content) =>
    `${XML_HEADER}<p:sld ${SLIDE_NAMESPACES}><p:cSld><p:spTree>${GROUP_SHAPE_XML}${content}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
  const themeXml = () => {
    const text = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
    const text2 = '<a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/>';
    return `${XML_HEADER}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="SPC Tracker"><a:themeElements><a:clrScheme name="SPC Tracker">${[
      ["dk1", "000000"],
      ["lt1", "FFFFFF"],
      ["dk2", "1F2937"],
      ["lt2", "F3F4F6"],
      ["accent1", "0072BD"],
      ["accent2", "D95319"],
      ["accent3", "EDB120"],
      ["accent4", "7E2F8E"],
      ["accent5", "77AC30"],
      ["accent6", "4DBEEE"],
      ["hlink", "0563C1"],
      ["folHlink", "954F72"],
    ]
      .map(([value, amount]) => `<a:${value}><a:srgbClr val="${amount}"/></a:${value}>`)
      .join(
        "",
      )}</a:clrScheme><a:fontScheme name="SPC Tracker"><a:majorFont>${text2}</a:majorFont><a:minorFont>${text2}</a:minorFont></a:fontScheme><a:fmtScheme name="SPC Tracker"><a:fillStyleLst>${text.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${`<a:ln w="9525">${text}</a:ln>`.repeat(3)}</a:lnStyleLst><a:effectStyleLst>${"<a:effectStyle><a:effectLst/></a:effectStyle>".repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${text.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
  };
  function pptx(items2, isFull) {
    tableHeader(items2);
    const list = [];
    const list2 = [];
    for (const item of items2) {
      let textBoxXmlResult = textBoxXml(2, 457200, 228600, 11277600, 640000, [
        textRunXml(item.title, 2400, true),
      ]);
      const pickResult = pick(item.rows);
      const condition = pickResult.length > 0;
      let picture = null;
      if (item.png) {
        list2.push(item.png);
        picture = list2.length;
        const value = condition ? 7600000 : 10000000;
        const rounded = Math.round((value * item.height) / item.width);
        textBoxXmlResult += `<p:pic><p:nvPicPr><p:cNvPr id="3" name="Chart" descr="${escapeXml(item.alt || item.title)}"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${positionXml(condition ? 180000 : 1096000, 960000, value, rounded)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;
      }
      const condition2 = pickResult.length > 12;
      if (condition && !condition2) {
        textBoxXmlResult += slideTableXml(
          4,
          item.png ? 7900000 : 2000000,
          1100000,
          item.png ? 4100000 : 8000000,
          pickResult,
        );
      }
      if (item.notes.length) {
        textBoxXmlResult += textBoxXml(
          5,
          457200,
          5750000,
          11277600,
          900000,
          item.notes.slice(0, 3).map((item) => textRunXml(item, 1100, false, "4B5563")),
        );
      }
      list.push({
        body: slideXml(textBoxXmlResult),
        picture,
      });
      if (condition && condition2 && !isFull) {
        for (let step = 0; step < pickResult.length; step += 12) {
          list.push({
            body: slideXml(
              textBoxXml(2, 457200, 228600, 11277600, 640000, [textRunXml(item.title, 2200, true)]) +
                slideTableXml(3, 457200, 1000000, 11277600, pickResult.slice(step, step + 12)),
            ),
            picture: null,
          });
        }
      }
      if (isFull) {
        for (let step = 0; step < item.rows.length; step += 13) {
          list.push({
            body: slideXml(
              textBoxXml(2, 457200, 228600, 11277600, 640000, [textRunXml(item.title, 2200, true)]) +
                slideTableXml(3, 457200, 1000000, 11277600, item.rows.slice(step, step + 13)),
            ),
            picture: null,
          });
        }
      }
    }
    const items = ["slideLayout", "../slideLayouts/slideLayout1.xml"];
    return zip([
      [
        "[Content_Types].xml",
        contentTypesXml([
          ["/ppt/presentation.xml", "presentationml.presentation.main"],
          ["/ppt/slideMasters/slideMaster1.xml", "presentationml.slideMaster"],
          ["/ppt/slideLayouts/slideLayout1.xml", "presentationml.slideLayout"],
          ["/ppt/theme/theme1.xml", "theme"],
          ...list.map((item, index) => [`/ppt/slides/slide${index + 1}.xml`, "presentationml.slide"]),
        ]),
      ],
      ["_rels/.rels", relationshipsXml([["officeDocument", "ppt/presentation.xml"]])],
      [
        "ppt/presentation.xml",
        `${XML_HEADER}<p:presentation ${SLIDE_NAMESPACES}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${list.map((item, index) => `<p:sldId id="${256 + index}" r:id="rId${index + 3}"/>`).join("")}</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`,
      ],
      [
        "ppt/_rels/presentation.xml.rels",
        relationshipsXml([
          ["slideMaster", "slideMasters/slideMaster1.xml"],
          ["theme", "theme/theme1.xml"],
          ...list.map((item, index) => ["slide", `slides/slide${index + 1}.xml`]),
        ]),
      ],
      ["ppt/theme/theme1.xml", themeXml()],
      [
        "ppt/slideMasters/slideMaster1.xml",
        `${XML_HEADER}<p:sldMaster ${SLIDE_NAMESPACES}><p:cSld><p:spTree>${GROUP_SHAPE_XML}</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`,
      ],
      [
        "ppt/slideMasters/_rels/slideMaster1.xml.rels",
        relationshipsXml([items, ["theme", "../theme/theme1.xml"]]),
      ],
      [
        "ppt/slideLayouts/slideLayout1.xml",
        `${XML_HEADER}<p:sldLayout ${SLIDE_NAMESPACES} type="blank"><p:cSld name="Blank"><p:spTree>${GROUP_SHAPE_XML}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`,
      ],
      [
        "ppt/slideLayouts/_rels/slideLayout1.xml.rels",
        relationshipsXml([["slideMaster", "../slideMasters/slideMaster1.xml"]]),
      ],
      ...list.flatMap((item, index) => [
        [`ppt/slides/slide${index + 1}.xml`, item.body],
        [
          `ppt/slides/_rels/slide${index + 1}.xml.rels`,
          relationshipsXml(item.picture ? [items, ["image", `../media/image${item.picture}.png`]] : [items]),
        ],
      ]),
      ...list2.map((item, index) => [`ppt/media/image${index + 1}.png`, item]),
    ]);
  }
  const safeCell = (text) => (/^\s*([=+@]|-(?![\d.,]))/.test(String(text)) ? `'${text}` : text);
  const tableHtml = (items) =>
    (tableHeader(items), items)
      .map((item) => {
        const items = [headerCells, ...item.rows];
        return `<p><b>${escapeXml(item.title)}</b></p><table style="border-collapse:collapse">${items
          .map(
            (item, index) =>
              `<tr>${item
                .map((entry) => {
                  var item;
                  item = entry;
                  return `<td style="padding:2px 10px;${index === 0 ? "border-top:2px solid #000;border-bottom:1px solid #000;font-weight:bold" : index === items.length - 1 ? "border-bottom:2px solid #000" : ""}">${escapeXml(safeCell(item))}</td>`;
                })
                .join("")}</tr>`,
          )
          .join("")}</table>${item.notes.map((note) => `<p>${escapeXml(note)}</p>`).join("")}`;
      })
      .join("");
  const officeTools = {
    xlsx,
    docx,
    pptx,
    tableHtml,
    zip,
    cellsOf,
    pick,
    brief,
  };
  if (typeof module != "undefined" && module.exports) {
    module.exports = officeTools;
    return;
  }
  window.Office = officeTools;
  const byId = (id) => document.getElementById(id);
  const cellText = (cell) => {
    const copy = cell.cloneNode(true);
    const text = [...copy.querySelectorAll(".vi")]
      .map((item) => {
        const text = item.textContent;
        item.remove();
        return text;
      })
      .join(" ");
    if (text) {
      return `${copy.textContent.trim()} / ${text.trim()}`;
    } else {
      return copy.textContent.trim();
    }
  };
  const readStatistics = (panel) => ({
    rows: [...panel.querySelectorAll("tr")].map((item) => [
      cellText(item.cells[0]),
      item.cells[1] ? cellText(item.cells[1]) : "",
    ]),
    notes: [...panel.querySelectorAll("p")].map(cellText),
  });
  const chartTitle = () => {
    const typeElement = byId("type");
    return (typeElement.options[typeElement.selectedIndex] || {}).text || "Chart";
  };
  const collectItems = async () => {
    const spcReportResult = window.SPCReport ? window.SPCReport() : [];
    if (!spcReportResult.length) {
      const inReportLanguageResult = await window.SPCApp.inReportLanguage(async (lang) => {
        const value = await (async () => {
          const chartElement = byId("chart");
          if (!chartElement.data || !chartElement.data.length) {
            return null;
          }
          const height = chartElement.style.height
            ? Math.max(540, Math.round((chartElement._fullLayout && chartElement._fullLayout.height) || 0))
            : 600;
          const settings = Object.assign(
            {
              title: chartTitle(),
              alt: chartElement.parentElement.getAttribute("aria-label").replace(/<[^>]*>/g, ""),
              width: 900,
              height,
            },
            readStatistics(window.SPCSources.attach(byId("stats").cloneNode(true))),
          );
          const image = await window.Plotly.toImage(chartElement, {
            format: "png",
            width: 900,
            height,
            scale: 2,
          });
          settings.png = Uint8Array.from(atob(image.slice(image.indexOf(",") + 1)), (item) =>
            item.charCodeAt(0),
          );
          return settings;
        })();
        return (
          value &&
          Object.assign(value, {
            lang,
          })
        );
      });
      if (inReportLanguageResult) {
        return [inReportLanguageResult];
      } else {
        return [];
      }
    }
    return spcReportResult.map((item) => {
      const container = document.createElement("div");
      container.innerHTML = item.stats;
      return Object.assign(
        {
          title: item.title,
          alt: item.alt,
          lang: item.lang,
          table: item.table,
          width: 900,
          height: 540,
          png: Uint8Array.from(atob(item.image.slice(item.image.indexOf(",") + 1)), (item) =>
            item.charCodeAt(0),
          ),
        },
        readStatistics(container),
      );
    });
  };
  const downloadFile = (content, filename, type) => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([content], {
        type,
      }),
    );
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  const wantsFullReport = () => byId("fullOut").checked;
  let isExporting = false;
  const runOnce = (task) => async () => {
    if (!isExporting) {
      isExporting = true;
      try {
        await task();
      } finally {
        isExporting = false;
      }
    }
  };
  byId("xlsOut").onclick = runOnce(async () => {
    const items = await collectItems();
    if (items.length) {
      downloadFile(
        xlsx(
          items,
          items[0].table
            ? {
                sets: [...new Set(items.map((item) => item.table))],
              }
            : window.SPCApp.table(),
          wantsFullReport(),
        ),
        "spc-tracker.xlsx",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
    }
  });
  byId("docOut").onclick = runOnce(async () => {
    const items = await collectItems();
    if (items.length) {
      downloadFile(
        docx(items, wantsFullReport()),
        "spc-tracker.docx",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      );
    }
  });
  byId("pptOut").onclick = runOnce(async () => {
    const items = await collectItems();
    if (items.length) {
      downloadFile(
        pptx(items, wantsFullReport()),
        "spc-tracker.pptx",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      );
    }
  });
  byId("tblCopy").onclick = runOnce(async () => {
    if (!byId("chart").data || !byId("stats").querySelector("tr")) {
      return;
    }
    const settings2 = Object.assign(
      {
        title: chartTitle(),
        lang: window.SPCApp.language() === "both" ? "vi" : window.SPCApp.language(),
      },
      readStatistics(byId("stats")),
    );
    const settings = wantsFullReport() ? settings2 : brief(settings2);
    const tableHtmlResult = tableHtml([settings]);
    const text = [
      settings.title,
      ...settings.rows.map((row) => row.map(safeCell).join("\t")),
      ...settings.notes,
    ].join("\n");
    const writeClipboard = (event) => {
      event.clipboardData.setData("text/html", tableHtmlResult);
      event.clipboardData.setData("text/plain", text);
      event.preventDefault();
    };
    document.addEventListener("copy", writeClipboard, {
      once: true,
    });
    const execCommandResult = document.execCommand("copy");
    document.removeEventListener("copy", writeClipboard);
    const tblCopyElement = byId("tblCopy");
    tblCopyElement.dataset.done = execCommandResult ? "✓" : "✗";
    setTimeout(() => delete tblCopyElement.dataset.done, 1500);
  });
})(typeof window != "undefined" ? window : globalThis);
