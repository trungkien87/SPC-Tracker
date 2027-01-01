/* Excel, Word and PowerPoint export. */
(function (e) {
  "use strict";

  const t = new TextEncoder();
  const r = (e) =>
    String(e)
      .replace(/[^\t\n\r\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
      .replace(
        /[&<>"]/g,
        (e) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
          })[e],
      );
  const l = Array.from(
    {
      length: 256,
    },
    (e, t) => {
      let r = t;
      for (let e = 0; e < 8; e++) {
        r = r & 1 ? (r >>> 1) ^ -306674912 : r >>> 1;
      }
      return r >>> 0;
    },
  );
  const a = (e) => {
    let t = 4294967295;
    for (let r = 0; r < e.length; r++) {
      t = l[(t ^ e[r]) & 255] ^ (t >>> 8);
    }
    return (t ^ -1) >>> 0;
  };
  function zip(e) {
    const r = [];
    const l = [];
    let n = 0;
    const s = (e, t) => {
      const r = new DataView(new ArrayBuffer(e));
      let l = 0;
      for (const [e, a] of t) {
        if (e === 2) {
          r.setUint16(l, a, true);
        } else {
          r.setUint32(l, a, true);
        }
        l += e;
      }
      return new Uint8Array(r.buffer);
    };
    for (const [o, p] of e) {
      const e = t.encode(o);
      const i = typeof p == "string" ? t.encode(p) : p;
      const c = [
        [2, 20],
        [2, 2048],
        [2, 0],
        [2, 0],
        [2, 33],
        [4, a(i)],
        [4, i.length],
        [4, i.length],
        [2, e.length],
        [2, 0],
      ];
      r.push(s(30, [[4, 67324752], ...c]), e, i);
      l.push(s(46, [[4, 33639248], [2, 20], ...c, [2, 0], [2, 0], [2, 0], [4, 0], [4, n]]), e);
      n += 30 + e.length + i.length;
    }
    const o = l.reduce((e, t) => e + t.length, 0);
    const p = [
      ...r,
      ...l,
      s(22, [
        [4, 101010256],
        [2, 0],
        [2, 0],
        [2, e.length],
        [2, e.length],
        [4, o],
        [4, n],
        [2, 0],
      ]),
    ];
    const i = new Uint8Array(p.reduce((e, t) => e + t.length, 0));
    let c = 0;
    for (const e of p) {
      i.set(e, c);
      c += e.length;
    }
    return i;
  }
  const s = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const o = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const p = (e) =>
    `${s}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${e.map(([e, t], r) => `<Relationship Id="rId${r + 1}" Type="${o}/${e}" Target="${t}"/>`).join("")}</Relationships>`;
  const i = (e) =>
    `${s}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>${e.map(([e, t]) => `<Override PartName="${e}" ContentType="application/vnd.openxmlformats-officedocument.${t}+xml"/>`).join("")}</Types>`;
  const c = /^-?\d+(\.\d+)?([eE]-?\d+)?$/;
  const cellsOf = (e) => {
    const t = String(e).split(" / ");
    if (t.every((e) => c.test(e.trim()))) {
      return t.map(Number);
    } else {
      return [c.test(String(e).trim()) ? Number(e) : e];
    }
  };
  const d = (e, t = "", l = "") =>
    `${s}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${o}">${l}<sheetData>${e
      .map(
        (e, t) =>
          `<row r="${t + 1}">${(e || [])
            .map((l, a) => {
              const n = `${((e) => {
                let t = "";
                for (e++; e > 0; e = Math.floor((e - 1) / 26)) {
                  t = String.fromCharCode(65 + ((e - 1) % 26)) + t;
                }
                return t;
              })(a)}${t + 1}`;
              const s = e.style || (e.bold ? 1 : 0);
              const o = s ? ` s="${s}"` : "";
              if (typeof l == "number" && Number.isFinite(l)) {
                return `<c r="${n}"${o}><v>${l}</v></c>`;
              } else if (l === "" || l == null) {
                if (e.style) {
                  return `<c r="${n}"${o}/>`;
                } else {
                  return "";
                }
              } else {
                return `<c r="${n}" t="inlineStr"${o}><is><t xml:space="preserve">${r(l)}</t></is></c>`;
              }
            })
            .join("")}</row>`,
      )
      .join("")}</sheetData>${t}</worksheet>`;
  const h = [
    /^(Conclusion|Kết luận)/,
    /p-value|\/ p\b/,
    /Cpk|Ppk|Cpm|PPM|\bCmk?\b|\bCgk?\b|MTBF|OEE|ban đầu \/ vận hành|once \/ running/,
    /Total Gage|Repeatability|Reproducibility|Part-to-part|categories|Gage R&R|Độ lặp lại|Độ tái lập|Giữa các chi tiết|nhóm phân biệt/,
    /Equation|R-sq|Phương trình|R²/,
    /out of limits|^Signals|UCL|Centre|ngoài giới hạn|Đường giữa|Tín hiệu/,
    /mean|trung bình|Sample size|Cỡ mẫu|proportion|Tỉ lệ|λ/i,
  ];
  function pick(e, t = 7) {
    if (e.some((e) => /^(Review:|Xét:|Approval:|Duyệt:)/.test(e[0]))) {
      return e;
    }
    const r = [];
    const l = e.filter((e) => /: N \//.test(e[0]));
    for (const a of h) {
      for (const n of e) {
        if (r.length < t && !r.includes(n) && !l.includes(n) && a.test(n[0])) {
          r.push(n);
        }
      }
    }
    if (l.length && l.length <= t - r.length) {
      r.push(...l);
    }
    if (r.length) {
      return r;
    } else {
      return e.slice(0, t);
    }
  }
  const brief = (e) =>
    Object.assign({}, e, {
      rows: pick(e.rows),
    });
  function xlsx(e, t, l) {
    const a =
      '<cols><col min="1" max="1" width="52" customWidth="1"/><col min="2" max="12" width="16" customWidth="1"/></cols>';
    const c = new Set(["chi tiết", "dữ liệu"]);
    const h = (t, r) => {
      if (e.length === 1) {
        return "Tóm tắt";
      }
      let l = `${r + 1}. ${t.title.split(" / ").pop()}`
        .replace(/[\[\]:*?\/\\]/g, " ")
        .slice(0, 31)
        .trim();
      while (c.has(l.toLowerCase())) {
        l = `${l.slice(0, 28)} ${r}`;
      }
      c.add(l.toLowerCase());
      return l;
    };
    const g = [];
    const f = [];
    const $ = [];
    e.map(brief).forEach((t, r) => {
      const l = [
        Object.assign([t.title], {
          bold: true,
        }),
        [],
      ];
      w(e);
      const n = t.rows.map(([e, t]) => [e, ...cellsOf(t)]);
      const s = Math.max(4, ...n.map((e) => e.length));
      const o = (e, style) =>
        Object.assign([...e, ...Array(s - e.length).fill("")], {
          style,
        });
      if (n.length) {
        l.push(o(u, 2), ...n.map((e, t) => o(e, t === n.length - 1 ? 4 : 3)));
      }
      for (const e of t.notes) {
        l.push([e]);
      }
      l.push([]);
      let p = '<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="1"/>';
      if (t.png) {
        const e = l.length;
        const r = Math.round((t.height * 700) / t.width);
        for (let e = Math.ceil(r / 20) + 1; e > 0; e--) {
          l.push([]);
        }
        $.push(t.png);
        f.push({
          sheet: g.length,
          image: $.length,
          xml: `<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${e}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext cx="6667500" cy="${r * 9525}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="Chart ${$.length}"/><xdr:cNvPicPr/></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`,
        });
        p += '<drawing r:id="rId1"/>';
      }
      const i = d(l, p, a).replace(a, '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' + a);
      g.push([h(t, r), i]);
    });
    if (l) {
      g.push([
        "Chi tiết",
        d(
          e.flatMap((e) => [
            Object.assign([e.title], {
              bold: true,
            }),
            ...e.rows.map(([e, t]) => [e, ...cellsOf(t)]),
            ...e.notes.map((e) => [e]),
            [],
          ]),
          "",
          a,
        ),
      ]);
    }
    if (l && t) {
      (t.sets || [t])
        .filter((e) => e && e.length)
        .forEach((e, t) =>
          g.push([
            t ? `Dữ liệu ${t + 1}` : "Dữ liệu",
            d(
              e.map((e, t) =>
                t
                  ? e
                  : Object.assign([...e], {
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
        i([
          ["/xl/workbook.xml", "spreadsheetml.sheet.main"],
          ["/xl/styles.xml", "spreadsheetml.styles"],
          ...g.map((e, t) => [`/xl/worksheets/sheet${t + 1}.xml`, "spreadsheetml.worksheet"]),
          ...f.map((e, t) => [`/xl/drawings/drawing${t + 1}.xml`, "drawing"]),
        ]),
      ],
      ["_rels/.rels", p([["officeDocument", "xl/workbook.xml"]])],
      [
        "xl/workbook.xml",
        `${s}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${o}"><sheets>${g.map(([e], t) => `<sheet name="${r(e)}" sheetId="${t + 1}" r:id="rId${t + 1}"/>`).join("")}</sheets></workbook>`,
      ],
      [
        "xl/_rels/workbook.xml.rels",
        p([...g.map((e, t) => ["worksheet", `worksheets/sheet${t + 1}.xml`]), ["styles", "styles.xml"]]),
      ],
      [
        "xl/styles.xml",
        `${s}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="12"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="3"><border/><border><top style="medium"/><bottom style="thin"/></border><border><bottom style="medium"/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="5"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/><xf xfId="0" fontId="1" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left"/></xf><xf xfId="0" applyAlignment="1"><alignment horizontal="left"/></xf><xf xfId="0" borderId="2" applyBorder="1" applyAlignment="1"><alignment horizontal="left"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
      ],
      ...g.map(([, e], t) => [`xl/worksheets/sheet${t + 1}.xml`, e]),
      ...f.flatMap((e, t) => [
        [
          `xl/worksheets/_rels/sheet${e.sheet + 1}.xml.rels`,
          p([["drawing", `../drawings/drawing${t + 1}.xml`]]),
        ],
        [
          `xl/drawings/drawing${t + 1}.xml`,
          `${s}<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${o}">${e.xml}</xdr:wsDr>`,
        ],
        [`xl/drawings/_rels/drawing${t + 1}.xml.rels`, p([["image", `../media/image${e.image}.png`]])],
      ]),
      ...$.map((e, t) => [`xl/media/image${t + 1}.png`, e]),
    ]);
  }
  let u = ["Chỉ số", "Giá trị"];
  const w = (e) => (u = e[0] && e[0].lang === "en" ? ["Statistic", "Value"] : ["Chỉ số", "Giá trị"]);
  function docx(e, t) {
    w(e);
    const l = t ? e : e.map(brief);
    const a = (e, t, l) =>
      `<w:p>${((e, t, l) => `<w:r><w:rPr>${t ? "<w:b/>" : ""}${l ? `<w:sz w:val="${l}"/>` : ""}</w:rPr><w:t xml:space="preserve">${r(e)}</w:t></w:r>`)(e, t, l)}</w:p>`;
    const c = (e, t) => `<w:${e} w:val="single" w:sz="${t}" w:space="0" w:color="000000"/>`;
    let m = 0;
    const d = l
      .map((e) => {
        let t = a(e.title, true, 28);
        if (e.png) {
          const r = ++m;
          const l = 5940000;
          const a = Math.round((l * e.height) / e.width);
          t += `<w:p><w:r><w:drawing><wp:inline><wp:extent cx="${l}" cy="${a}"/><wp:docPr id="${r}" name="Chart ${r}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${r}" name="image${r}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId${r}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${l}" cy="${a}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
        }
        var r;
        if (e.rows.length) {
          r = e.rows;
          t += `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${c("top", 12)}${c("bottom", 12)}</w:tblBorders></w:tblPr><w:tblGrid><w:gridCol w:w="4800"/><w:gridCol w:w="4560"/></w:tblGrid>${[u, ...r].map((e, t) => `<w:tr>${e.map((e) => `<w:tc><w:tcPr>${t ? "" : `<w:tcBorders>${c("bottom", 6)}</w:tcBorders>`}</w:tcPr>${a(e, !t, 18)}</w:tc>`).join("")}</w:tr>`).join("")}</w:tbl>`;
        }
        return t + e.notes.map((e) => a(e, false, 18)).join("");
      })
      .join('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
    const h = l.filter((e) => e.png);
    return zip([
      ["[Content_Types].xml", i([["/word/document.xml", "wordprocessingml.document.main"]])],
      ["_rels/.rels", p([["officeDocument", "word/document.xml"]])],
      [
        "word/document.xml",
        `${s}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${o}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${d}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>`,
      ],
      ["word/_rels/document.xml.rels", p(h.map((e, t) => ["image", `media/image${t + 1}.png`]))],
      ...h.map((e, t) => [`word/media/image${t + 1}.png`, e.png]),
    ]);
  }
  const y =
    'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="' +
    o +
    '" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
  const b = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>';
  const P = (e, t, r, l, a = "a") =>
    `<${a}:xfrm><a:off x="${e}" y="${t}"/><a:ext cx="${r}" cy="${l}"/></${a}:xfrm>`;
  const v = (e, t, l, a = "1F2937") =>
    `<a:r><a:rPr lang="vi-VN" sz="${t}" b="${l ? 1 : 0}"><a:solidFill><a:srgbClr val="${a}"/></a:solidFill></a:rPr><a:t>${r(e)}</a:t></a:r>`;
  const S = (e, t, r, l, a, n) =>
    `<p:sp><p:nvSpPr><p:cNvPr id="${e}" name="Text ${e}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>${P(t, r, l, a)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr wrap="square"><a:normAutofit/></a:bodyPr><a:lstStyle/>${n.map((e) => `<a:p>${e}</a:p>`).join("")}</p:txBody></p:sp>`;
  const C = (e, t) =>
    t
      ? `<a:${e} w="${t}"><a:solidFill><a:srgbClr val="000000"/></a:solidFill></a:${e}>`
      : `<a:${e} w="0"><a:noFill/></a:${e}>`;
  function k(e, t, r, l, a) {
    const n = [u, ...a];
    const s = [Math.round(l * 0.55), l - Math.round(l * 0.55)];
    const o = n
      .map(
        (e, t) =>
          `<a:tr h="360000">${e.map((e, r) => `<a:tc><a:txBody><a:bodyPr/><a:lstStyle/><a:p>${v(e, 1100, !t)}</a:p></a:txBody><a:tcPr marL="60000" marR="60000">${C("lnL", 0)}${C("lnR", 0)}${C("lnT", t === 0 ? 19050 : 0)}${C("lnB", t === 0 ? 9525 : t === n.length - 1 ? 19050 : 0)}<a:noFill/></a:tcPr></a:tc>`).join("")}</a:tr>`,
      )
      .join("");
    return `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="${e}" name="Table ${e}"/><p:cNvGraphicFramePr/><p:nvPr/></p:nvGraphicFramePr>${P(t, r, l, n.length * 360000, "p")}<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr firstRow="1"/><a:tblGrid>${s.map((e) => `<a:gridCol w="${e}"/>`).join("")}</a:tblGrid>${o}</a:tbl></a:graphicData></a:graphic></p:graphicFrame>`;
  }
  const F = (e) =>
    `${s}<p:sld ${y}><p:cSld><p:spTree>${b}${e}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
  const L = () => {
    const e = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
    const t = '<a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/>';
    return `${s}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="SPC Tracker"><a:themeElements><a:clrScheme name="SPC Tracker">${[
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
      .map(([e, t]) => `<a:${e}><a:srgbClr val="${t}"/></a:${e}>`)
      .join(
        "",
      )}</a:clrScheme><a:fontScheme name="SPC Tracker"><a:majorFont>${t}</a:majorFont><a:minorFont>${t}</a:minorFont></a:fontScheme><a:fmtScheme name="SPC Tracker"><a:fillStyleLst>${e.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${`<a:ln w="9525">${e}</a:ln>`.repeat(3)}</a:lnStyleLst><a:effectStyleLst>${"<a:effectStyle><a:effectLst/></a:effectStyle>".repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${e.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
  };
  function pptx(e, t) {
    w(e);
    const r = [];
    const l = [];
    for (const a of e) {
      let e = S(2, 457200, 228600, 11277600, 640000, [v(a.title, 2400, true)]);
      const n = pick(a.rows);
      const s = n.length > 0;
      let o = null;
      if (a.png) {
        l.push(a.png);
        o = l.length;
        const t = s ? 7600000 : 10000000;
        const r = Math.round((t * a.height) / a.width);
        e += `<p:pic><p:nvPicPr><p:cNvPr id="3" name="Chart"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${P(s ? 180000 : 1096000, 960000, t, r)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;
      }
      const p = n.length > 12;
      if (s && !p) {
        e += k(4, a.png ? 7900000 : 2000000, 1100000, a.png ? 4100000 : 8000000, n);
      }
      if (a.notes.length) {
        e += S(
          5,
          457200,
          5750000,
          11277600,
          900000,
          a.notes.slice(0, 3).map((e) => v(e, 1100, false, "4B5563")),
        );
      }
      r.push({
        body: F(e),
        picture: o,
      });
      if (s && p && !t) {
        for (let e = 0; e < n.length; e += 12) {
          r.push({
            body: F(
              S(2, 457200, 228600, 11277600, 640000, [v(a.title, 2200, true)]) +
                k(3, 457200, 1000000, 11277600, n.slice(e, e + 12)),
            ),
            picture: null,
          });
        }
      }
      if (t) {
        for (let e = 0; e < a.rows.length; e += 13) {
          r.push({
            body: F(
              S(2, 457200, 228600, 11277600, 640000, [v(a.title, 2200, true)]) +
                k(3, 457200, 1000000, 11277600, a.rows.slice(e, e + 13)),
            ),
            picture: null,
          });
        }
      }
    }
    const a = ["slideLayout", "../slideLayouts/slideLayout1.xml"];
    return zip([
      [
        "[Content_Types].xml",
        i([
          ["/ppt/presentation.xml", "presentationml.presentation.main"],
          ["/ppt/slideMasters/slideMaster1.xml", "presentationml.slideMaster"],
          ["/ppt/slideLayouts/slideLayout1.xml", "presentationml.slideLayout"],
          ["/ppt/theme/theme1.xml", "theme"],
          ...r.map((e, t) => [`/ppt/slides/slide${t + 1}.xml`, "presentationml.slide"]),
        ]),
      ],
      ["_rels/.rels", p([["officeDocument", "ppt/presentation.xml"]])],
      [
        "ppt/presentation.xml",
        `${s}<p:presentation ${y}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${r.map((e, t) => `<p:sldId id="${256 + t}" r:id="rId${t + 3}"/>`).join("")}</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`,
      ],
      [
        "ppt/_rels/presentation.xml.rels",
        p([
          ["slideMaster", "slideMasters/slideMaster1.xml"],
          ["theme", "theme/theme1.xml"],
          ...r.map((e, t) => ["slide", `slides/slide${t + 1}.xml`]),
        ]),
      ],
      ["ppt/theme/theme1.xml", L()],
      [
        "ppt/slideMasters/slideMaster1.xml",
        `${s}<p:sldMaster ${y}><p:cSld><p:spTree>${b}</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`,
      ],
      ["ppt/slideMasters/_rels/slideMaster1.xml.rels", p([a, ["theme", "../theme/theme1.xml"]])],
      [
        "ppt/slideLayouts/slideLayout1.xml",
        `${s}<p:sldLayout ${y} type="blank"><p:cSld name="Blank"><p:spTree>${b}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`,
      ],
      [
        "ppt/slideLayouts/_rels/slideLayout1.xml.rels",
        p([["slideMaster", "../slideMasters/slideMaster1.xml"]]),
      ],
      ...r.flatMap((e, t) => [
        [`ppt/slides/slide${t + 1}.xml`, e.body],
        [
          `ppt/slides/_rels/slide${t + 1}.xml.rels`,
          p(e.picture ? [a, ["image", `../media/image${e.picture}.png`]] : [a]),
        ],
      ]),
      ...l.map((e, t) => [`ppt/media/image${t + 1}.png`, e]),
    ]);
  }
  const T = (e) => (/^\s*([=+@]|-(?![\d.,]))/.test(String(e)) ? `'${e}` : e);
  const tableHtml = (e) =>
    (w(e), e)
      .map((e) => {
        const t = [u, ...e.rows];
        return `<p><b>${r(e.title)}</b></p><table style="border-collapse:collapse">${t
          .map(
            (e, l) =>
              `<tr>${e
                .map((e) => {
                  var a;
                  a = e;
                  return `<td style="padding:2px 10px;${l === 0 ? "border-top:2px solid #000;border-bottom:1px solid #000;font-weight:bold" : l === t.length - 1 ? "border-bottom:2px solid #000" : ""}">${r(T(a))}</td>`;
                })
                .join("")}</tr>`,
          )
          .join("")}</table>${e.notes.map((e) => `<p>${r(e)}</p>`).join("")}`;
      })
      .join("");
  const I = {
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
    module.exports = I;
    return;
  }
  e.Office = I;
  const byId = (e) => document.getElementById(e);
  const O = (e) => {
    const t = e.cloneNode(true);
    const r = [...t.querySelectorAll(".vi")]
      .map((e) => {
        const t = e.textContent;
        e.remove();
        return t;
      })
      .join(" ");
    if (r) {
      return `${t.textContent.trim()} / ${r.trim()}`;
    } else {
      return t.textContent.trim();
    }
  };
  const N = (e) => ({
    rows: [...e.querySelectorAll("tr")].map((e) => [O(e.cells[0]), e.cells[1] ? O(e.cells[1]) : ""]),
    notes: [...e.querySelectorAll("p")].map(O),
  });
  const E = () => {
    const e = byId("type");
    return (e.options[e.selectedIndex] || {}).text || "Chart";
  };
  const G = async () => {
    const t = e.VeNhanhReport ? e.VeNhanhReport() : [];
    if (!t.length) {
      const t = await e.VeNhanh.inReportLanguage(async (lang) => {
        const r = await (async () => {
          const t = byId("chart");
          if (!t.data || !t.data.length) {
            return null;
          }
          const height = t.style.height
            ? Math.max(540, Math.round((t._fullLayout && t._fullLayout.height) || 0))
            : 600;
          const l = Object.assign(
            {
              title: E(),
              width: 900,
              height,
            },
            N(e.VeNhanhNguon.attach(byId("stats").cloneNode(true))),
          );
          const a = await e.Plotly.toImage(t, {
            format: "png",
            width: 900,
            height,
            scale: 2,
          });
          l.png = Uint8Array.from(atob(a.slice(a.indexOf(",") + 1)), (e) => e.charCodeAt(0));
          return l;
        })();
        return (
          r &&
          Object.assign(r, {
            lang,
          })
        );
      });
      if (t) {
        return [t];
      } else {
        return [];
      }
    }
    return t.map((e) => {
      const t = document.createElement("div");
      t.innerHTML = e.stats;
      return Object.assign(
        {
          title: e.title,
          lang: e.lang,
          table: e.table,
          width: 900,
          height: 540,
          png: Uint8Array.from(atob(e.image.slice(e.image.indexOf(",") + 1)), (e) => e.charCodeAt(0)),
        },
        N(t),
      );
    });
  };
  const R = (e, t, type) => {
    const l = document.createElement("a");
    l.href = URL.createObjectURL(
      new Blob([e], {
        type,
      }),
    );
    l.download = t;
    l.click();
    setTimeout(() => URL.revokeObjectURL(l.href), 1000);
  };
  const B = () => byId("fullOut").checked;
  let A = false;
  const _ = (e) => async () => {
    if (!A) {
      A = true;
      try {
        await e();
      } finally {
        A = false;
      }
    }
  };
  byId("xlsOut").onclick = _(async () => {
    const t = await G();
    if (t.length) {
      R(
        xlsx(
          t,
          t[0].table
            ? {
                sets: [...new Set(t.map((e) => e.table))],
              }
            : e.VeNhanh.table(),
          B(),
        ),
        "spc-tracker.xlsx",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
    }
  });
  byId("docOut").onclick = _(async () => {
    const e = await G();
    if (e.length) {
      R(
        docx(e, B()),
        "spc-tracker.docx",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      );
    }
  });
  byId("pptOut").onclick = _(async () => {
    const e = await G();
    if (e.length) {
      R(
        pptx(e, B()),
        "spc-tracker.pptx",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      );
    }
  });
  byId("tblCopy").onclick = _(async () => {
    if (!byId("chart").data || !byId("stats").querySelector("tr")) {
      return;
    }
    const e = Object.assign(
      {
        title: E(),
        lang: byId("lang").textContent === "EN+VI" ? "en" : "vi",
      },
      N(byId("stats")),
    );
    const t = B() ? e : brief(e);
    const r = tableHtml([t]);
    const l = [t.title, ...t.rows.map((e) => e.map(T).join("\t")), ...t.notes].join("\n");
    const a = (e) => {
      e.clipboardData.setData("text/html", r);
      e.clipboardData.setData("text/plain", l);
      e.preventDefault();
    };
    document.addEventListener("copy", a, {
      once: true,
    });
    const n = document.execCommand("copy");
    document.removeEventListener("copy", a);
    const s = byId("tblCopy");
    s.dataset.done = n ? "✓" : "✗";
    setTimeout(() => delete s.dataset.done, 1500);
  });
})(typeof window != "undefined" ? window : globalThis);
