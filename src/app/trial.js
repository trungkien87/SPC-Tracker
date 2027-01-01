/* Trial period check. */
(function () {
  "use strict";

  const e = "spc-tracker-key";
  const o = 86400000;
  const r = (e, t, n) => Date.UTC(e, t - 1, n) / o;
  const a = new Date();
  const i = r(a.getFullYear(), a.getMonth() + 1, a.getDate());
  const c = (e) => {
    const t = new Date(e * o);
    const n = (e) => String(e).padStart(2, "0");
    return `${n(t.getUTCDate())}/${n(t.getUTCMonth() + 1)}/${t.getUTCFullYear()}`;
  };
  const s = (e) => {
    const t = /^SPC-(\d{4})(\d\d)(\d\d)-([0-9A-Z]{7})$/.exec(
      String(e || "")
        .trim()
        .toUpperCase(),
    );
    if (
      t &&
      ((e) => {
        let t = 2166136261;
        for (const n of "spc-tracker|" + e) {
          t ^= n.charCodeAt(0);
          t = Math.imul(t, 16777619) >>> 0;
        }
        return t.toString(36).toUpperCase().padStart(7, "0");
      })(t[1] + t[2] + t[3]) === t[4]
    ) {
      return r(+t[1], +t[2], +t[3]);
    } else {
      return 0;
    }
  };
  let h = 0;
  try {
    h = s(localStorage.getItem(e));
  } catch (e) {}
  const l = Math.max(r(..."2026-12-31".split("-").map(Number)) + 99, h);
  const d = l - i;
  const u = (e, t, ...n) => {
    const o = Object.assign(document.createElement(e), t);
    o.append(...n);
    return o;
  };
  if (d >= 0) {
    const e = u("p", {
      id: "trial",
      className: d <= 14 ? "soon" : "",
    });
    const t = () => {
      const t = document.documentElement.lang === "vi";
      e.textContent =
        d <= 14
          ? t
            ? `Bản dùng thử còn ${d} ngày (đến ${c(l)})`
            : `Trial: ${d} days left (through ${c(l)}, dd/mm/yyyy)`
          : t
            ? `Bản dùng thử đến ${c(l)}`
            : `Trial valid through ${c(l)} (dd/mm/yyyy)`;
    };
    t();
    new MutationObserver(t).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["lang"],
    });
    document.getElementById("footTrial").append(e);
    return;
  }
  const p = u("input", {
    id: "trialKey",
    type: "text",
    placeholder: "SPC-YYYYMMDD-XXXXXXX",
    autocomplete: "off",
    ariaLabel: "Key gia hạn · Extension key",
  });
  const m = u("p", {
    id: "trialMsg",
  });
  m.setAttribute("role", "status");
  const k = u(
    "div",
    {
      className: "row",
    },
    p,
    u("button", {
      id: "trialOk",
      type: "button",
      textContent: "Dùng key · Apply",
    }),
  );
  const f = u(
    "section",
    {
      id: "expired",
    },
    u("h2", {
      textContent: `Bản thử đã hết hạn ngày ${c(l)} · This trial version has expired`,
    }),
    u("p", {
      textContent: "Nhập key gia hạn để tiếp tục sử dụng. · Enter an extension key to continue.",
    }),
    k,
    m,
    u("p", {
      className: "hint",
      textContent:
        "File dữ liệu của bạn vẫn nguyên trên máy, app không giữ và không xoá gì. · Your data files are untouched on your computer.",
    }),
  );
  const b = document.querySelector("main");
  b.hidden = b.inert = true;
  b.before(f);
  const C = () => {
    const t = s(p.value);
    if (t) {
      if (t < i) {
        m.textContent = `Key này đã hết hạn ngày ${c(t)}. · This key has expired.`;
      } else if (t > i + 99) {
        m.textContent =
          "Key dài hơn 99 ngày nên không dùng được. Hãy kiểm tra ngày giờ của máy. · Key is too long; check the computer's date.";
      } else {
        try {
          localStorage.setItem(e, p.value.trim().toUpperCase());
        } catch (e) {
          m.textContent = "Trình duyệt không cho lưu key. · The browser blocks saving.";
          return;
        }
        location.reload();
      }
    } else {
      m.textContent = "Key không đúng. Hãy chép lại đủ cả dòng. · Invalid key.";
    }
  };
  document.getElementById("trialOk").onclick = C;
  p.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      C();
    }
  });
})();
