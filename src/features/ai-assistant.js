/* AI providers and requests. Sends column names and the request, never measured values. */
(() => {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const isEnglish = () => document.documentElement.lang === "en";
  const localized = (vietnamese, english) =>
    isEnglish()
      ? byId("lang").textContent === "VI" && vietnamese !== english
        ? english + " · " + vietnamese
        : english
      : vietnamese;
  const note = ["Tính tiền theo lượng dùng vào tài khoản của bạn.", "Usage is billed to your own account."];
  const PROVIDERS = {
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
  const providerIds = Object.keys(PROVIDERS);
  const providerForKey = (value) =>
    providerIds.find((providerId) => PROVIDERS[providerId].like && PROVIDERS[providerId].like.test(value)) ||
    null;
  const sessionKeys = {};
  function show() {
    const aiWhoElement = byId("aiWho");
    const aiWhoValue = aiWhoElement.value || "gemini";
    aiWhoElement.replaceChildren(
      ...providerIds.map(
        (providerId) => new Option(PROVIDERS[providerId].name[isEnglish() ? 1 : 0], providerId),
      ),
    );
    aiWhoElement.value = aiWhoValue;
    const provider = PROVIDERS[byId("aiWho").value] || PROVIDERS.gemini;
    byId("aiNote").textContent =
      localized(...provider.note) +
      " " +
      localized("Đừng gửi thông tin mật.", "Do not send confidential information.");
    byId("aiGet").href = provider.get;
    byId("aiGet").textContent = provider.get.replace("https://", "");
    byId("aiHost").textContent = provider.host;
    byId("model").value = sessionKeys[aiWhoValue] || provider.model;
  }
  function check() {
    const text = byId("key").value.trim();
    const aiWhoValue = byId("aiWho").value;
    const providerForKeyResult = providerForKey(text);
    if (byId("adult").checked) {
      if (text) {
        if (/^[\x21-\x7e]{10,400}$/.test(text)) {
          if (providerForKeyResult && providerForKeyResult !== aiWhoValue) {
            return localized(
              `Key này của ${PROVIDERS[providerForKeyResult].name[0]}, không phải hãng đang chọn.`,
              `This key belongs to ${PROVIDERS[providerForKeyResult].name[1]}, not to the selected company.`,
            );
          } else if (
            providerForKeyResult ||
            !PROVIDERS[aiWhoValue].like ||
            (aiWhoValue === "openai" && /^sk-/.test(text)) ||
            aiWhoValue === "gemini"
          ) {
            if (aiWhoValue === "gemini" && /^(sk-|gsk_|xai-)/.test(text)) {
              return localized(
                "Đây không phải key Gemini. Hãy chọn đúng hãng.",
                "This is not a Gemini key. Choose the right company.",
              );
            } else if (/^[\w.:-]+(\/[\w.:-]+)?$/.test(byId("model").value.trim())) {
              return null;
            } else {
              return localized("Tên model không hợp lệ.", "Invalid model name.");
            }
          } else {
            return localized(
              "Key không đúng dạng của hãng đang chọn.",
              "This key does not look like one from the selected company.",
            );
          }
        } else {
          return localized(
            "Key có khoảng trắng hoặc ký tự lạ: chép lại cho đúng.",
            "The key contains spaces or odd characters: copy it again.",
          );
        }
      } else {
        return localized(
          'Chưa có API key (nhập trong mục "Hỏi AI").',
          'No API key yet (enter it under "Ask AI").',
        );
      }
    } else {
      return localized(
        'Hãy đánh dấu ô đủ 18 tuổi trong mục "Hỏi AI".',
        'Tick the 18+ box in the "Ask AI" section.',
      );
    }
  }
  byId("key").addEventListener("input", () => {
    const providerForKeyResult = providerForKey(byId("key").value.trim());
    if (providerForKeyResult) {
      (function (providerForKeyResult) {
        if (byId("aiWho").value !== providerForKeyResult) {
          byId("aiWho").value = providerForKeyResult;
          show();
        }
      })(providerForKeyResult);
    }
    byId("aiWarn").textContent = "";
  });
  byId("aiWho").addEventListener("change", () => {
    byId("key").value = "";
    byId("aiWarn").textContent = "";
    show();
  });
  byId("model").addEventListener("input", () => {
    sessionKeys[byId("aiWho").value] = byId("model").value.trim();
  });
  show();
  window.AskAI = {
    ask: async function (text, value) {
      const checkResult = check();
      if (checkResult) {
        throw new Error(checkResult);
      }
      const aiWhoValue = byId("aiWho").value;
      const provider = PROVIDERS[aiWhoValue];
      const xApiKey = byId("key").value.trim();
      const model = byId("model").value.trim();
      const content = JSON.stringify(value);
      const headers = {
        "Content-Type": "application/json",
      };
      let text2;
      let settings;
      if (aiWhoValue === "gemini") {
        if (model.includes("/")) {
          throw new Error(localized("Tên model không hợp lệ.", "Invalid model name."));
        }
        text2 = `https://${provider.host}/v1beta/models/${model}:generateContent`;
        headers["x-goog-api-key"] = xApiKey;
        settings = {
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
      } else if (aiWhoValue === "claude") {
        text2 = `https://${provider.host}/v1/messages`;
        Object.assign(headers, {
          "x-api-key": xApiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        });
        settings = {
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
        text2 = `https://${provider.host}${provider.path}`;
        headers.Authorization = "Bearer " + xApiKey;
        settings = {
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
      const abortController = new AbortController();
      const timer = setTimeout(() => abortController.abort(), 90000);
      let fetchResult;
      let catchResult;
      try {
        fetchResult = await fetch(text2, {
          method: "POST",
          headers,
          body: JSON.stringify(settings),
          signal: abortController.signal,
          referrerPolicy: "no-referrer",
          credentials: "omit",
        });
        catchResult = await fetchResult.json().catch(() => ({}));
      } catch (error) {
        throw new Error(
          abortController.signal.aborted
            ? localized("Chờ quá 90 giây, thử lại sau.", "No reply within 90 seconds, try later.")
            : aiWhoValue === "openai" && navigator.onLine !== false
              ? localized(
                  "OpenAI không trả lời cho trình duyệt: thường là do key sai. Nếu key đúng mà vẫn vậy, hãy dùng key OpenRouter.",
                  "OpenAI did not answer the browser: usually the key is wrong. If the key is right, use an OpenRouter key instead.",
                )
              : localized("Không kết nối được tới ", "Cannot connect to ") +
                provider.host +
                localized(
                  " (mất mạng, hoặc mạng công ty chặn).",
                  " (offline, or blocked by the company network).",
                ),
        );
      } finally {
        clearTimeout(timer);
      }
      if (!fetchResult.ok) {
        throw new Error(
          ((status = fetchResult.status),
          (condition =
            (catchResult.error && (catchResult.error.message || catchResult.error)) ||
            catchResult.message ||
            ""),
          `${status === 401 || status === 403 ? localized("Key sai, hết hạn hoặc không có quyền.", "The key is wrong, expired or has no permission.") : status === 402 || /credit|balance|billing/i.test(condition) ? localized("Tài khoản đã hết số dư.", "The account has no credit left.") : status === 404 ? localized('Không có model này. Xem lại tên trong "Đổi model".', 'No such model. Check the name under "Change model".') : status === 429 ? localized("Gửi quá nhanh hoặc hết hạn mức, thử lại sau.", "Too many requests or quota used up, try later.") : status >= 500 ? localized("Máy chủ AI đang bận, thử lại sau.", "The AI server is busy, try later.") : ""} (${status}${condition ? ": " + String(condition).slice(0, 160) : ""})`),
        );
      }
      var status;
      var condition;
      if (catchResult.stop_reason === "refusal") {
        throw new Error(localized("AI từ chối trả lời câu này.", "The AI declined to answer this."));
      }
      return (function (text) {
        try {
          return JSON.parse(text);
        } catch (error) {
          const position = text.indexOf("{");
          const lastIndexOfResult = text.lastIndexOf("}");
          if (position < 0 || lastIndexOfResult <= position) {
            return null;
          }
          try {
            return JSON.parse(text.slice(position, lastIndexOfResult + 1));
          } catch (error) {
            return null;
          }
        }
      })(
        aiWhoValue === "gemini"
          ? ((((catchResult.candidates || [])[0] || {}).content || {}).parts || [])
              .map((part) => part.text || "")
              .join("")
          : aiWhoValue === "claude"
            ? (catchResult.content || [])
                .filter((item) => item.type === "text")
                .map((item) => item.text)
                .join("")
            : String((((catchResult.choices || [])[0] || {}).message || {}).content || ""),
      );
    },
    check,
    show,
  };
})();
