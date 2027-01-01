/* Moves settings saved by version 0.0.1 to the current storage names. Loaded before any file that reads them. */
(function () {
  "use strict";

  const RENAMED = {
    veNhanhMau: "spc-tracker-template",
    veNhanhMore: "spc-tracker-more-charts",
    veNhanhCore: "spc-tracker-core-charts",
    veNhanhDuAn: "spc-tracker-project",
    veNhanhNganh: "spc-tracker-industry",
    veNhanhViec: "spc-tracker-task-role",
  };
  try {
    for (const [from, entry] of Object.entries(RENAMED)) {
      const value = localStorage.getItem(from);
      if (value === null) {
        continue;
      }
      if (localStorage.getItem(entry) === null) {
        localStorage.setItem(entry, value);
      }
      localStorage.removeItem(from);
    }
  } catch (error) {}
})();
