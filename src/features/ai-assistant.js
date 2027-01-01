/* AI providers and requests. Sends column names and the request, never measured values. */
(() => {
  "use strict";

  const byId = (e) => document.getElementById(e);
  const t = () => document.documentElement.lang === "en";
  const n = (n, o) => (t() ? (byId("lang").textContent === "VI" && n !== o ? o + " · " + n : o) : n);
  const note = ["Tính tiền theo lượng dùng vào tài khoản của bạn.", "Usage is billed to your own account."];
  const i = {
    gemini: {
      name: ["Google Gemini (có gói miễn phí)", "Google Gemini (free tier available)"],
      host: "generativelanguage.googleapis.com",
      model: "gemini-3.8-flash",
      get: "https://aistudio.google.com/apikey",
      like: /^(AIza|AQ\.)/,
      note: [
        "Gói miễn phí: Google dùng nội dung gửi đi để cải thiện sản phẩm và người duyệt có thể đọc; không dùng gói miễn phí ở EU, Anh, Thuỵ Sĩ.",
        "Free tier: Google uses what you send to improve its products and human reviewers may read it; it may not be used in the EEA, UK or Switzerland.",
      ],
    },
    claude: {
      name: ["Claude (Anthropic)", "Claude (Anthropic)"],
      host: "api.anthropic.com",
      model: "claude-haiku-5-5",
      get: "https://platform.claude.com/settings/keys",
      like: /^sk-ant-/,
      note,
    },
    deepseek: {
      name: ["DeepSeek", "DeepSeek"],
      host: "api.deepseek.com",
      path: "/chat/completions",
      model: "deepseek-flash",
      get: "https://platform.deepseek.com/api_keys",
      like: null,
      note: [
        "Tính tiền theo lượng dùng vào tài khoản của bạn. Máy chủ đặt ở Trung Quốc.",
        "Usage is billed to your own account. Servers are in China.",
      ],
    },
    openai: {
      name: ["ChatGPT (OpenAI)", "ChatGPT (OpenAI)"],
      host: "api.openai.com",
      path: "/v1/chat/completions",
      model: "gpt-6.1-terra",
      get: "https://platform.openai.com/api-keys",
      like: /^sk-(proj|svcacct|admin)-/,
      note,
    },
    openrouter: {
      name: ["Hãng khác, qua OpenRouter", "Other models, via OpenRouter"],
      host: "openrouter.ai",
      path: "/api/v1/chat/completions",
      model: "openrouter/auto",
      get: "https://openrouter.ai/keys",
      like: /^sk-or-/,
      note: [
        'Một key dùng được nhiều hãng (Qwen, Mistral, Grok…): ghi tên model trong "Đổi model". OpenRouter chuyển nội dung tới hãng đó và tính tiền vào tài khoản của bạn.',
        'One key for many makers (Qwen, Mistral, Grok…): write the model name under "Change model". OpenRouter passes the content on and bills your account.',
      ],
    },
  };
  const a = Object.keys(i);
  const r = (e) => a.find((t) => i[t].like && i[t].like.test(e)) || null;
  const s = {};
  function show() {
    const o = byId("aiWho");
    const r = o.value || "gemini";
    o.replaceChildren(...a.map((e) => new Option(i[e].name[t() ? 1 : 0], e)));
    o.value = r;
    const h = i[byId("aiWho").value] || i.gemini;
    byId("aiNote").textContent =
      n(...h.note) + " " + n("Đừng gửi thông tin mật.", "Do not send confidential information.");
    byId("aiGet").href = h.get;
    byId("aiGet").textContent = h.get.replace("https://", "");
    byId("aiHost").textContent = h.host;
    byId("model").value = s[r] || h.model;
  }
  function check() {
    const t = byId("key").value.trim();
    const o = byId("aiWho").value;
    const a = r(t);
    if (byId("adult").checked) {
      if (t) {
        if (/^[\x21-\x7e]{10,400}$/.test(t)) {
          if (a && a !== o) {
            return n(
              `Key này của ${i[a].name[0]}, không phải hãng đang chọn.`,
              `This key belongs to ${i[a].name[1]}, not to the selected company.`,
            );
          } else if (a || !i[o].like || (o === "openai" && /^sk-/.test(t)) || o === "gemini") {
            if (o === "gemini" && /^(sk-|gsk_|xai-)/.test(t)) {
              return n(
                "Đây không phải key Gemini. Hãy chọn đúng hãng.",
                "This is not a Gemini key. Choose the right company.",
              );
            } else if (/^[\w.:-]+(\/[\w.:-]+)?$/.test(byId("model").value.trim())) {
              return null;
            } else {
              return n("Tên model không hợp lệ.", "Invalid model name.");
            }
          } else {
            return n(
              "Key không đúng dạng của hãng đang chọn.",
              "This key does not look like one from the selected company.",
            );
          }
        } else {
          return n(
            "Key có khoảng trắng hoặc ký tự lạ: chép lại cho đúng.",
            "The key contains spaces or odd characters: copy it again.",
          );
        }
      } else {
        return n('Chưa có API key (nhập trong mục "Hỏi AI").', 'No API key yet (enter it under "Ask AI").');
      }
    } else {
      return n('Hãy đánh dấu ô đủ 18 tuổi trong mục "Hỏi AI".', 'Tick the 18+ box in the "Ask AI" section.');
    }
  }
  byId("key").addEventListener("input", () => {
    const t = r(byId("key").value.trim());
    if (t) {
      (function (t) {
        if (byId("aiWho").value !== t) {
          byId("aiWho").value = t;
          show();
        }
      })(t);
    }
    byId("aiWarn").textContent = "";
  });
  byId("aiWho").addEventListener("change", () => {
    byId("key").value = "";
    byId("aiWarn").textContent = "";
    show();
  });
  byId("model").addEventListener("input", () => {
    s[byId("aiWho").value] = byId("model").value.trim();
  });
  show();
  window.AskAI = {
    ask: async function (text, o) {
      const a = check();
      if (a) {
        throw new Error(a);
      }
      const r = byId("aiWho").value;
      const s = i[r];
      const h = byId("key").value.trim();
      const model = byId("model").value.trim();
      const content = JSON.stringify(o);
      const headers = {
        "Content-Type": "application/json",
      };
      let u;
      let d;
      if (r === "gemini") {
        if (model.includes("/")) {
          throw new Error(n("Tên model không hợp lệ.", "Invalid model name."));
        }
        u = `https://${s.host}/v1beta/models/${model}:generateContent`;
        headers["x-goog-api-key"] = h;
        d = {
          systemInstruction: {
            parts: [
              {
                text,
              },
            ],
          },
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: content,
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
          },
        };
      } else if (r === "claude") {
        u = `https://${s.host}/v1/messages`;
        Object.assign(headers, {
          "x-api-key": h,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        });
        d = {
          model,
          max_tokens: 16000,
          system: text,
          messages: [
            {
              role: "user",
              content,
            },
          ],
        };
      } else {
        u = `https://${s.host}${s.path}`;
        headers.Authorization = "Bearer " + h;
        d = {
          model,
          messages: [
            {
              role: "system",
              content: text,
            },
            {
              role: "user",
              content,
            },
          ],
          response_format: {
            type: "json_object",
          },
        };
      }
      const p = new AbortController();
      const y = setTimeout(() => p.abort(), 90000);
      let k;
      let v;
      try {
        k = await fetch(u, {
          method: "POST",
          headers,
          body: JSON.stringify(d),
          signal: p.signal,
          referrerPolicy: "no-referrer",
          credentials: "omit",
        });
        v = await k.json().catch(() => ({}));
      } catch (e) {
        throw new Error(
          p.signal.aborted
            ? n("Chờ quá 90 giây, thử lại sau.", "No reply within 90 seconds, try later.")
            : r === "openai" && navigator.onLine !== false
              ? n(
                  "OpenAI không trả lời cho trình duyệt: thường là do key sai. Nếu key đúng mà vẫn vậy, hãy dùng key OpenRouter.",
                  "OpenAI did not answer the browser: usually the key is wrong. If the key is right, use an OpenRouter key instead.",
                )
              : n("Không kết nối được tới ", "Cannot connect to ") +
                s.host +
                n(" (mất mạng, hoặc mạng công ty chặn).", " (offline, or blocked by the company network)."),
        );
      } finally {
        clearTimeout(y);
      }
      if (!k.ok) {
        throw new Error(
          ((f = k.status),
          (w = (v.error && (v.error.message || v.error)) || v.message || ""),
          `${f === 401 || f === 403 ? n("Key sai, hết hạn hoặc không có quyền.", "The key is wrong, expired or has no permission.") : f === 402 || /credit|balance|billing/i.test(w) ? n("Tài khoản đã hết số dư.", "The account has no credit left.") : f === 404 ? n('Không có model này. Xem lại tên trong "Đổi model".', 'No such model. Check the name under "Change model".') : f === 429 ? n("Gửi quá nhanh hoặc hết hạn mức, thử lại sau.", "Too many requests or quota used up, try later.") : f >= 500 ? n("Máy chủ AI đang bận, thử lại sau.", "The AI server is busy, try later.") : ""} (${f}${w ? ": " + String(w).slice(0, 160) : ""})`),
        );
      }
      var f;
      var w;
      if (v.stop_reason === "refusal") {
        throw new Error(n("AI từ chối trả lời câu này.", "The AI declined to answer this."));
      }
      return (function (e) {
        try {
          return JSON.parse(e);
        } catch (t) {
          const n = e.indexOf("{");
          const o = e.lastIndexOf("}");
          if (n < 0 || o <= n) {
            return null;
          }
          try {
            return JSON.parse(e.slice(n, o + 1));
          } catch (e) {
            return null;
          }
        }
      })(
        r === "gemini"
          ? ((((v.candidates || [])[0] || {}).content || {}).parts || []).map((e) => e.text || "").join("")
          : r === "claude"
            ? (v.content || [])
                .filter((e) => e.type === "text")
                .map((e) => e.text)
                .join("")
            : String((((v.choices || [])[0] || {}).message || {}).content || ""),
      );
    },
    check,
    show,
  };
})();
