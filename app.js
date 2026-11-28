(function () {
  "use strict";

  const DATA = window.SCHEDULE_DATA;
  const META = DATA.meta;
  const DAY_NAMES = ["", "周一", "周二", "周三", "周四", "周五", "周六", "周日"];
  const DAY_SHORT = ["", "一", "二", "三", "四", "五", "六", "日"];
  const DAY_FULL = ["", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六", "星期日"];

  const STORAGE_KEYS = {
    major: "info_grad_schedule_major_v1",
    theme: "info_grad_schedule_theme_v1",
    hidden: "info_grad_schedule_hidden_v1",
    ghost: "info_grad_schedule_ghost_v1"
  };

  // 高对比度、温和舒适的课程配色（浅色 / 深色双套）
  const PALETTES = [
    {
      light: { accent: "#2563eb", soft: "#eff6ff", border: "#bfdbfe", ink: "#1e3a8a" },
      dark: { accent: "#60a5fa", soft: "rgba(37, 99, 235, 0.2)", border: "rgba(96, 165, 250, 0.38)", ink: "#dbeafe" }
    },
    {
      light: { accent: "#0d9488", soft: "#f0fdfa", border: "#99f6e4", ink: "#115e59" },
      dark: { accent: "#2dd4bf", soft: "rgba(13, 148, 136, 0.2)", border: "rgba(45, 212, 191, 0.36)", ink: "#ccfbf1" }
    },
    {
      light: { accent: "#7c3aed", soft: "#f5f3ff", border: "#ddd6fe", ink: "#4c1d95" },
      dark: { accent: "#a78bfa", soft: "rgba(124, 58, 237, 0.22)", border: "rgba(167, 139, 250, 0.38)", ink: "#ede9fe" }
    },
    {
      light: { accent: "#d97706", soft: "#fffbeb", border: "#fde68a", ink: "#78350f" },
      dark: { accent: "#fbbf24", soft: "rgba(217, 119, 6, 0.2)", border: "rgba(251, 191, 36, 0.38)", ink: "#fef3c7" }
    },
    {
      light: { accent: "#e11d48", soft: "#fff1f2", border: "#fecdd3", ink: "#881337" },
      dark: { accent: "#fb7185", soft: "rgba(225, 29, 72, 0.2)", border: "rgba(251, 113, 133, 0.38)", ink: "#ffe4e6" }
    },
    {
      light: { accent: "#059669", soft: "#ecfdf5", border: "#a7f3d0", ink: "#065f46" },
      dark: { accent: "#34d399", soft: "rgba(5, 150, 105, 0.2)", border: "rgba(52, 211, 153, 0.36)", ink: "#d1fae5" }
    },
    {
      light: { accent: "#0284c7", soft: "#f0f9ff", border: "#bae6fd", ink: "#0c4a6e" },
      dark: { accent: "#38bdf8", soft: "rgba(2, 132, 199, 0.2)", border: "rgba(56, 189, 248, 0.38)", ink: "#e0f2fe" }
    },
    {
      light: { accent: "#ea580c", soft: "#fff7ed", border: "#fed7aa", ink: "#7c2d12" },
      dark: { accent: "#fb923c", soft: "rgba(234, 88, 12, 0.2)", border: "rgba(251, 146, 60, 0.38)", ink: "#ffedd5" }
    },
    {
      light: { accent: "#4f46e5", soft: "#eef2ff", border: "#c7d2fe", ink: "#312e81" },
      dark: { accent: "#818cf8", soft: "rgba(79, 70, 229, 0.22)", border: "rgba(129, 140, 248, 0.38)", ink: "#e0e7ff" }
    },
    {
      light: { accent: "#db2777", soft: "#fdf2f8", border: "#fbcfe8", ink: "#831843" },
      dark: { accent: "#f472b6", soft: "rgba(219, 39, 119, 0.2)", border: "rgba(244, 114, 182, 0.38)", ink: "#fce7f3" }
    }
  ];

  // ==================== 日期与周次工具 ====================
  function parseLocalDate(iso) {
    const parts = iso.split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  const WEEK2_START = parseLocalDate(META.week2StartDate);

  function addDays(date, days) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() + days);
    return d;
  }

  function getDateForWeekDay(week, day) {
    return addDays(WEEK2_START, (week - 2) * 7 + (day - 1));
  }

  function formatMD(date) {
    return (date.getMonth() + 1) + "月" + date.getDate() + "日";
  }

  function formatShortMD(date) {
    return (date.getMonth() + 1) + "/" + date.getDate();
  }

  function getTodayInfo() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.round((today.getTime() - WEEK2_START.getTime()) / 86400000);
    const week = Math.floor(diffDays / 7) + 2;
    const rawDay = today.getDay(); // 0=Sun..6=Sat
    const day = rawDay === 0 ? 7 : rawDay;
    const inTerm = week >= META.minWeek && week <= META.maxWeek;
    return { today, week, day, inTerm };
  }

  const TODAY_INFO = getTodayInfo();

  // ==================== 状态管理 ====================
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {}
  }

  function loadString(key, fallback) {
    try {
      return localStorage.getItem(key) || fallback;
    } catch (e) {
      return fallback;
    }
  }

  function saveString(key, val) {
    try {
      localStorage.setItem(key, val);
    } catch (e) {}
  }

  const savedMajorId = loadString(STORAGE_KEYS.major, DATA.majors[0].id);
  const validMajor = DATA.majors.some(function (m) { return m.id === savedMajorId; });

  const state = {
    majorId: validMajor ? savedMajorId : DATA.majors[0].id,
    view: window.innerWidth <= 768 ? "day" : "week",
    selectedWeek: TODAY_INFO.inTerm ? TODAY_INFO.week : META.minWeek,
    selectedDay: TODAY_INFO.inTerm ? TODAY_INFO.day : 1,
    allWeeksMode: false,
    showNonCurrent: loadJSON(STORAGE_KEYS.ghost, false),
    searchQuery: "",
    categoryFilter: "全部",
    hiddenMap: loadJSON(STORAGE_KEYS.hidden, {}),
    theme: initTheme()
  };

  function initTheme() {
    const saved = loadString(STORAGE_KEYS.theme, "");
    if (saved === "light" || saved === "dark") {
      document.documentElement.setAttribute("data-theme", saved);
      return saved;
    }
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = prefersDark ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", theme);
    return theme;
  }

  function toggleTheme() {
    state.theme = state.theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", state.theme);
    saveString(STORAGE_KEYS.theme, state.theme);
    renderAll();
  }

  // ==================== 课程数据处理 ====================
  function getCurrentMajor() {
    return DATA.majors.find(function (m) { return m.id === state.majorId; }) || DATA.majors[0];
  }

  function getHiddenCourses(majorId) {
    const list = state.hiddenMap[majorId];
    return Array.isArray(list) ? list : [];
  }

  function isCourseHidden(majorId, courseKey) {
    return getHiddenCourses(majorId).indexOf(courseKey) !== -1;
  }

  function toggleHideCourse(majorId, courseKey) {
    const list = getHiddenCourses(majorId).slice();
    const idx = list.indexOf(courseKey);
    if (idx === -1) {
      list.push(courseKey);
    } else {
      list.splice(idx, 1);
    }
    state.hiddenMap[majorId] = list;
    saveJSON(STORAGE_KEYS.hidden, state.hiddenMap);
  }

  function resetHiddenCourses(majorId) {
    state.hiddenMap[majorId] = [];
    saveJSON(STORAGE_KEYS.hidden, state.hiddenMap);
  }

  function getUniqueCourses(major) {
    const map = new Map();
    major.sessions.forEach(function (s) {
      if (!map.has(s.courseKey)) {
        map.set(s.courseKey, {
          courseKey: s.courseKey,
          name: s.name,
          hours: s.hours,
          category: s.category,
          teachers: s.teachers,
          formative100: s.formative100,
          sessions: [],
          allWeeksSet: new Set(),
          roomsSet: new Set()
        });
      }
      const item = map.get(s.courseKey);
      item.sessions.push(s);
      s.weeks.forEach(function (w) { item.allWeeksSet.add(w); });
      item.roomsSet.add(s.room);
    });
    const list = [];
    let colorIdx = 0;
    map.forEach(function (item) {
      item.colorIndex = colorIdx % PALETTES.length;
      item.allWeeks = Array.from(item.allWeeksSet).sort(function (a, b) { return a - b; });
      item.rooms = Array.from(item.roomsSet);
      item.hasMultipleRooms = item.rooms.length > 1;
      list.push(item);
      colorIdx++;
    });
    return list;
  }

  function getCourseLookup(major) {
    const lookup = {};
    getUniqueCourses(major).forEach(function (c) {
      lookup[c.courseKey] = c;
    });
    return lookup;
  }

  function getCourseColorStyle(colorIndex) {
    const palette = PALETTES[colorIndex % PALETTES.length];
    const p = state.theme === "dark" ? palette.dark : palette.light;
    return "--course-accent:" + p.accent + ";--course-soft:" + p.soft + ";--course-border:" + p.border + ";--course-ink:" + p.ink + ";";
  }

  function getPartOfDay(startPeriod, endPeriod) {
    if (endPeriod <= 4) return "上午";
    if (startPeriod >= 9) return "晚上";
    if (startPeriod >= 5 && endPeriod <= 8) return "下午";
    if (startPeriod <= 4 && endPeriod >= 5) return "全天";
    return "下午至晚";
  }

  // 合并单周内同一课程同一教室相邻节次（例如第8周的5-6和7-8合并为5-8）
  function mergeConsecutiveForWeek(sessions) {
    const sorted = sessions.slice().sort(function (a, b) {
      if (a.day !== b.day) return a.day - b.day;
      if (a.startPeriod !== b.startPeriod) return a.startPeriod - b.startPeriod;
      return a.endPeriod - b.endPeriod;
    });
    const merged = [];
    sorted.forEach(function (s) {
      const prev = merged[merged.length - 1];
      if (
        prev &&
        prev.day === s.day &&
        prev.courseKey === s.courseKey &&
        prev.room === s.room &&
        prev.isGhost === s.isGhost &&
        prev.endPeriod + 1 === s.startPeriod
      ) {
        prev.endPeriod = s.endPeriod;
        if (prev.weekText !== s.weekText) {
          prev.weekText = prev.weekText + " / " + s.weekText;
        }
      } else {
        merged.push(Object.assign({}, s));
      }
    });
    return merged;
  }

  // 全部周次模式下：合并同一天同一课程相同或重叠时间段（如按周换教室的数值分析、新时代）
  function buildAllWeeksBlocks(major, includeHidden) {
    const hidden = includeHidden ? [] : getHiddenCourses(major.id);
    const filtered = major.sessions.filter(function (s) {
      return hidden.indexOf(s.courseKey) === -1;
    });

    const groups = new Map();
    filtered.forEach(function (s) {
      // 按 day + courseKey + 时间段重叠归组
      const baseKey = s.day + "::" + s.courseKey;
      if (!groups.has(baseKey)) {
        groups.set(baseKey, []);
      }
      const buckets = groups.get(baseKey);
      let target = null;
      for (let i = 0; i < buckets.length; i++) {
        const b = buckets[i];
        const overlapsOrTouches =
          s.startPeriod <= b.endPeriod + 1 && s.endPeriod >= b.startPeriod - 1;
        if (overlapsOrTouches) {
          target = b;
          break;
        }
      }
      if (!target) {
        buckets.push({
          id: s.id,
          courseKey: s.courseKey,
          name: s.name,
          day: s.day,
          startPeriod: s.startPeriod,
          endPeriod: s.endPeriod,
          rooms: [s.room],
          weekTexts: [s.weekText],
          hours: s.hours,
          category: s.category,
          teachers: s.teachers,
          formative100: s.formative100,
          isGhost: false
        });
      } else {
        target.startPeriod = Math.min(target.startPeriod, s.startPeriod);
        target.endPeriod = Math.max(target.endPeriod, s.endPeriod);
        if (target.rooms.indexOf(s.room) === -1) target.rooms.push(s.room);
        if (target.weekTexts.indexOf(s.weekText) === -1) target.weekTexts.push(s.weekText);
      }
    });

    const blocks = [];
    groups.forEach(function (buckets) {
      buckets.forEach(function (b) {
        blocks.push({
          id: b.id,
          courseKey: b.courseKey,
          name: b.name,
          day: b.day,
          startPeriod: b.startPeriod,
          endPeriod: b.endPeriod,
          room: b.rooms.length > 1 ? b.rooms[0] + " 等" + b.rooms.length + "室" : b.rooms[0],
          allRoomsInSlot: b.rooms,
          weekText: b.weekTexts.join("；"),
          hours: b.hours,
          category: b.category,
          teachers: b.teachers,
          formative100: b.formative100,
          isGhost: false
        });
      });
    });

    return blocks.sort(function (a, b) {
      if (a.day !== b.day) return a.day - b.day;
      if (a.startPeriod !== b.startPeriod) return a.startPeriod - b.startPeriod;
      return a.endPeriod - b.endPeriod;
    });
  }

  function getActiveBlocksForWeek(major, week, includeHidden) {
    const hidden = includeHidden ? [] : getHiddenCourses(major.id);
    const active = major.sessions
      .filter(function (s) {
        return hidden.indexOf(s.courseKey) === -1 && s.weeks.indexOf(week) !== -1;
      })
      .map(function (s) {
        return Object.assign({}, s, { isGhost: false });
      });
    return mergeConsecutiveForWeek(active);
  }

  function getGhostBlocksForWeek(major, week) {
    const hidden = getHiddenCourses(major.id);
    const allBlocks = buildAllWeeksBlocks(major, false);
    const activeKeys = new Set();
    major.sessions.forEach(function (s) {
      if (hidden.indexOf(s.courseKey) === -1 && s.weeks.indexOf(week) !== -1) {
        activeKeys.add(s.day + "::" + s.courseKey + "::" + s.startPeriod);
      }
    });
    return allBlocks
      .filter(function (b) {
        // 如果该时间槽本周已有该课程，不显示重复虚框
        for (let p = b.startPeriod; p <= b.endPeriod; p++) {
          if (activeKeys.has(b.day + "::" + b.courseKey + "::" + p)) return false;
        }
        return true;
      })
      .map(function (b) {
        return Object.assign({}, b, { isGhost: true });
      });
  }

  function countPeriodsInWeek(major, week) {
    const blocks = getActiveBlocksForWeek(major, week, false);
    return blocks.reduce(function (sum, b) {
      return sum + (b.endPeriod - b.startPeriod + 1);
    }, 0);
  }

  // 计算同日重叠课程的并排布局（类似日历列拆分）
  function computeDayLayout(blocks) {
    const sorted = blocks.slice().sort(function (a, b) {
      if (a.startPeriod !== b.startPeriod) return a.startPeriod - b.startPeriod;
      if (a.isGhost !== b.isGhost) return a.isGhost ? 1 : -1;
      return (b.endPeriod - b.startPeriod) - (a.endPeriod - a.startPeriod);
    });

    const clusters = [];
    sorted.forEach(function (block) {
      let placedCluster = null;
      for (let i = 0; i < clusters.length; i++) {
        const c = clusters[i];
        if (block.startPeriod <= c.maxEnd) {
          placedCluster = c;
          break;
        }
      }
      if (!placedCluster) {
        clusters.push({ items: [block], maxEnd: block.endPeriod });
      } else {
        placedCluster.items.push(block);
        placedCluster.maxEnd = Math.max(placedCluster.maxEnd, block.endPeriod);
      }
    });

    const layoutItems = [];
    clusters.forEach(function (cluster) {
      const cols = [];
      cluster.items.forEach(function (item) {
        let colIndex = -1;
        for (let c = 0; c < cols.length; c++) {
          const last = cols[c][cols[c].length - 1];
          if (last.endPeriod < item.startPeriod) {
            colIndex = c;
            break;
          }
        }
        if (colIndex === -1) {
          colIndex = cols.length;
          cols.push([item]);
        } else {
          cols[colIndex].push(item);
        }
        layoutItems.push({ block: item, colIndex: colIndex, colCount: 1, _clusterCols: cols });
      });
    });

    return layoutItems.map(function (entry) {
      return {
        block: entry.block,
        colIndex: entry.colIndex,
        colCount: entry._clusterCols.length
      };
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ==================== DOM 引用 ====================
  const els = {
    majorTriggerBtn: document.getElementById("majorTriggerBtn"),
    currentMajorLabel: document.getElementById("currentMajorLabel"),
    themeToggleBtn: document.getElementById("themeToggleBtn"),
    weekControlsBar: document.getElementById("weekControlsBar"),
    prevWeekBtn: document.getElementById("prevWeekBtn"),
    nextWeekBtn: document.getElementById("nextWeekBtn"),
    weekPickerBtn: document.getElementById("weekPickerBtn"),
    weekTitleText: document.getElementById("weekTitleText"),
    weekStatusBadge: document.getElementById("weekStatusBadge"),
    weekDateRangeText: document.getElementById("weekDateRangeText"),
    todayJumpBtn: document.getElementById("todayJumpBtn"),
    allWeeksToggleBtn: document.getElementById("allWeeksToggleBtn"),

    viewDay: document.getElementById("viewDay"),
    dayStrip: document.getElementById("dayStrip"),
    daySummaryText: document.getElementById("daySummaryText"),
    dayShowHiddenBtn: document.getElementById("dayShowHiddenBtn"),
    dayCardsContainer: document.getElementById("dayCardsContainer"),

    viewWeek: document.getElementById("viewWeek"),
    weekSummaryText: document.getElementById("weekSummaryText"),
    ghostSwitchWrap: document.getElementById("ghostSwitchWrap"),
    showNonCurrentToggle: document.getElementById("showNonCurrentToggle"),
    timetableGrid: document.getElementById("timetableGrid"),

    viewCourses: document.getElementById("viewCourses"),
    courseSearchInput: document.getElementById("courseSearchInput"),
    clearSearchBtn: document.getElementById("clearSearchBtn"),
    categoryChips: document.getElementById("categoryChips"),
    courseListSummary: document.getElementById("courseListSummary"),
    resetHiddenBtn: document.getElementById("resetHiddenBtn"),
    courseListGrid: document.getElementById("courseListGrid"),

    officialNotesList: document.getElementById("officialNotesList"),
    officialMetaLine: document.getElementById("officialMetaLine"),

    majorModal: document.getElementById("majorModal"),
    majorOptionList: document.getElementById("majorOptionList"),
    weekModal: document.getElementById("weekModal"),
    weekPickerGrid: document.getElementById("weekPickerGrid"),
    modalCurrentWeekBtn: document.getElementById("modalCurrentWeekBtn"),
    modalAllWeeksBtn: document.getElementById("modalAllWeeksBtn"),
    courseModal: document.getElementById("courseModal"),
    courseModalBadges: document.getElementById("courseModalBadges"),
    courseModalTitle: document.getElementById("courseModalTitle"),
    courseModalBody: document.getElementById("courseModalBody")
  };

  // ==================== 渲染函数 ====================
  function renderHeader() {
    const major = getCurrentMajor();
    els.currentMajorLabel.textContent = major.name;
    document.title = major.name + " · 信息学院研究生课程表";

    // 更新桌面端和移动端标签激活态
    document.querySelectorAll("[data-view]").forEach(function (btn) {
      const active = btn.getAttribute("data-view") === state.view;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-current", active ? "page" : "false");
    });

    // 切换视图可见性
    els.viewDay.hidden = state.view !== "day";
    els.viewWeek.hidden = state.view !== "week";
    els.viewCourses.hidden = state.view !== "courses";
    els.weekControlsBar.hidden = state.view === "courses";

    // 周次栏文案
    if (state.allWeeksMode) {
      els.weekTitleText.textContent = "全部周次总览";
      els.weekDateRangeText.innerHTML =
        '<span class="range-long">第2周～第19周完整排课</span><span class="range-short">第2～19周总览</span>';
      els.weekStatusBadge.hidden = true;
      els.prevWeekBtn.disabled = true;
      els.nextWeekBtn.disabled = true;
    } else {
      const start = getDateForWeekDay(state.selectedWeek, 1);
      const end = getDateForWeekDay(state.selectedWeek, 7);
      els.weekTitleText.textContent = "第 " + state.selectedWeek + " 周";
      els.weekDateRangeText.innerHTML =
        '<span class="range-long">' +
        formatMD(start) +
        " - " +
        formatMD(end) +
        '</span><span class="range-short">' +
        formatShortMD(start) +
        " - " +
        formatShortMD(end) +
        "</span>";
      const isCurrentWeek = TODAY_INFO.inTerm && state.selectedWeek === TODAY_INFO.week;
      els.weekStatusBadge.hidden = !isCurrentWeek;
      els.weekStatusBadge.textContent = "本周";
      els.prevWeekBtn.disabled = state.selectedWeek <= META.minWeek;
      els.nextWeekBtn.disabled = state.selectedWeek >= META.maxWeek;
    }

    const showTodayBtn =
      TODAY_INFO.inTerm &&
      (state.allWeeksMode ||
        state.selectedWeek !== TODAY_INFO.week ||
        (state.view === "day" && state.selectedDay !== TODAY_INFO.day));
    els.todayJumpBtn.hidden = !showTodayBtn;
    els.todayJumpBtn.textContent = state.view === "day" ? "回到今天" : "回到本周";

    els.allWeeksToggleBtn.classList.toggle("active", state.allWeeksMode);
    els.allWeeksToggleBtn.textContent = state.allWeeksMode ? "按周筛选" : "全部周次";
  }

  function renderDayView() {
    const major = getCurrentMajor();
    const lookup = getCourseLookup(major);
    const blocks = state.allWeeksMode
      ? buildAllWeeksBlocks(major, false)
      : getActiveBlocksForWeek(major, state.selectedWeek, false);

    // 7天日期条
    let stripHtml = "";
    for (let d = 1; d <= 7; d++) {
      const dayBlocks = blocks.filter(function (b) { return b.day === d; });
      const dateObj = state.allWeeksMode ? null : getDateForWeekDay(state.selectedWeek, d);
      const isToday = !state.allWeeksMode && TODAY_INFO.inTerm && state.selectedWeek === TODAY_INFO.week && d === TODAY_INFO.day;
      const isActive = d === state.selectedDay;
      const dotCount = Math.min(dayBlocks.length, 4);
      let dotsHtml = "";
      for (let i = 0; i < dotCount; i++) {
        dotsHtml += '<span class="day-dot"></span>';
      }
      stripHtml +=
        '<button class="day-pill' +
        (isActive ? " active" : "") +
        (isToday ? " is-today" : "") +
        '" type="button" role="tab" aria-selected="' +
        (isActive ? "true" : "false") +
        '" data-select-day="' +
        d +
        '">' +
        '<span class="day-pill-weekday">' +
        (isToday ? "今" : DAY_SHORT[d]) +
        "</span>" +
        '<span class="day-pill-date">' +
        (dateObj ? dateObj.getDate() : DAY_SHORT[d]) +
        "</span>" +
        '<span class="day-pill-dots">' +
        dotsHtml +
        "</span>" +
        "</button>";
    }
    els.dayStrip.innerHTML = stripHtml;

    // 当日摘要
    const todayBlocks = blocks.filter(function (b) { return b.day === state.selectedDay; });
    const hiddenCount = getHiddenCourses(major.id).length;
    if (state.allWeeksMode) {
      els.daySummaryText.textContent =
        DAY_FULL[state.selectedDay] + "（全部周次）· 共 " + todayBlocks.length + " 门课程安排";
    } else {
      const dateObj = getDateForWeekDay(state.selectedWeek, state.selectedDay);
      const totalPeriods = todayBlocks.reduce(function (acc, b) {
        return acc + (b.endPeriod - b.startPeriod + 1);
      }, 0);
      els.daySummaryText.textContent =
        formatMD(dateObj) +
        " · " +
        DAY_FULL[state.selectedDay] +
        (todayBlocks.length > 0
          ? " · " + todayBlocks.length + " 场课（共 " + totalPeriods + " 节）"
          : " · 无课程安排");
    }

    if (hiddenCount > 0) {
      els.dayShowHiddenBtn.hidden = false;
      els.dayShowHiddenBtn.textContent = "已隐藏 " + hiddenCount + " 门课";
    } else {
      els.dayShowHiddenBtn.hidden = true;
    }

    // 渲染当日课程卡片
    if (todayBlocks.length === 0) {
      const nextHint = findNextClassHint(major);
      els.dayCardsContainer.innerHTML =
        '<div class="empty-state">' +
        '<div class="empty-icon"><svg viewBox="0 0 24 24" fill="none"><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/></svg></div>' +
        '<h3 class="empty-title">' +
        (state.allWeeksMode ? DAY_FULL[state.selectedDay] + "暂无排课" : "当天无课，自由安排") +
        "</h3>" +
        '<p class="empty-desc">' +
        (nextHint ? nextHint.label : "可切换上方星期或周次查看其他安排") +
        "</p>" +
        (nextHint
          ? '<button class="empty-action-btn" type="button" data-jump-week="' +
            nextHint.week +
            '" data-jump-day="' +
            nextHint.day +
            '">查看 ' +
            escapeHtml(nextHint.cta) +
            "</button>"
          : "") +
        "</div>";
      return;
    }

    // 检查当天是否存在同节次可选/重叠课程（如控制科学与工程周日 日语/俄语）
    const overlapIds = new Set();
    for (let i = 0; i < todayBlocks.length; i++) {
      for (let j = i + 1; j < todayBlocks.length; j++) {
        const a = todayBlocks[i];
        const b = todayBlocks[j];
        if (a.startPeriod <= b.endPeriod && b.startPeriod <= a.endPeriod) {
          overlapIds.add(a.id);
          overlapIds.add(b.id);
        }
      }
    }

    let cardsHtml = "";
    todayBlocks.forEach(function (b) {
      const course = lookup[b.courseKey];
      const style = getCourseColorStyle(course ? course.colorIndex : 0);
      const periodText = b.startPeriod + "-" + b.endPeriod + "节";
      const partText = getPartOfDay(b.startPeriod, b.endPeriod);
      const teachersText = b.teachers.join("、");
      const showMultiRoomTag = course && course.hasMultipleRooms;

      cardsHtml +=
        '<button class="day-course-card" type="button" style="' +
        style +
        '" data-open-course="' +
        escapeHtml(b.courseKey) +
        '">' +
        '<div class="day-card-accent"></div>' +
        '<div class="day-card-time">' +
        '<span class="day-card-period">' +
        periodText +
        "</span>" +
        '<span class="day-card-part">' +
        partText +
        "</span>" +
        "</div>" +
        '<div class="day-card-body">' +
        '<div class="day-card-top">' +
        '<h3 class="day-card-title">' +
        escapeHtml(b.name) +
        "</h3>" +
        '<span class="day-card-room">' +
        '<svg viewBox="0 0 20 20" fill="none"><path d="M10 17.5s5.5-4.3 5.5-9a5.5 5.5 0 1 0-11 0c0 4.7 5.5 9 5.5 9Z" stroke="currentColor" stroke-width="1.6"/><circle cx="10" cy="8.5" r="2" stroke="currentColor" stroke-width="1.6"/></svg>' +
        escapeHtml(b.room) +
        "</span>" +
        "</div>" +
        '<div class="day-card-meta">' +
        '<span class="meta-item"><svg viewBox="0 0 20 20" fill="none"><circle cx="10" cy="6.5" r="3" stroke="currentColor" stroke-width="1.6"/><path d="M4.5 16.5a5.5 5.5 0 0 1 11 0" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>' +
        escapeHtml(teachersText) +
        "</span>" +
        '<span class="meta-item"><svg viewBox="0 0 20 20" fill="none"><rect x="3" y="4.5" width="14" height="12.5" rx="2" stroke="currentColor" stroke-width="1.6"/><path d="M3 8.5h14M7 2.8v3M13 2.8v3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>' +
        escapeHtml(b.weekText) +
        "</span>" +
        "</div>" +
        '<div class="badge-row">' +
        '<span class="pill-tag">' +
        escapeHtml(b.category) +
        "</span>" +
        '<span class="pill-tag">' +
        escapeHtml(b.hours) +
        " 学时</span>" +
        (b.formative100 ? '<span class="pill-tag tag-formative">100%形成性评价</span>' : "") +
        (showMultiRoomTag ? '<span class="pill-tag tag-room-change">分周换教室</span>' : "") +
        (overlapIds.has(b.id) ? '<span class="pill-tag tag-conflict">同时间段课程</span>' : "") +
        "</div>" +
        "</div>" +
        "</button>";
    });

    els.dayCardsContainer.innerHTML = cardsHtml;
  }

  function findNextClassHint(major) {
    if (state.allWeeksMode) {
      const blocks = buildAllWeeksBlocks(major, false);
      for (let offset = 1; offset <= 6; offset++) {
        const d = ((state.selectedDay - 1 + offset) % 7) + 1;
        const found = blocks.find(function (b) { return b.day === d; });
        if (found) {
          return {
            week: state.selectedWeek,
            day: d,
            label: "下一天有课：" + DAY_FULL[d] + " · " + found.name,
            cta: DAY_FULL[d]
          };
        }
      }
      return null;
    }

    for (let w = state.selectedWeek; w <= META.maxWeek; w++) {
      const blocks = getActiveBlocksForWeek(major, w, false);
      const startD = w === state.selectedWeek ? state.selectedDay + 1 : 1;
      for (let d = startD; d <= 7; d++) {
        const found = blocks.find(function (b) { return b.day === d; });
        if (found) {
          const dt = getDateForWeekDay(w, d);
          const prefix = w === state.selectedWeek ? DAY_FULL[d] : "第" + w + "周" + DAY_NAMES[d];
          return {
            week: w,
            day: d,
            label: "下一次上课：" + prefix + "（" + formatMD(dt) + "）" + found.name,
            cta: prefix + "（" + formatShortMD(dt) + "）"
          };
        }
      }
    }
    return null;
  }

  function renderWeekView() {
    const major = getCurrentMajor();
    const lookup = getCourseLookup(major);

    els.ghostSwitchWrap.hidden = state.allWeeksMode;
    els.showNonCurrentToggle.checked = state.showNonCurrent;

    let displayBlocks = [];
    if (state.allWeeksMode) {
      displayBlocks = buildAllWeeksBlocks(major, false);
      const uniqueCount = new Set(displayBlocks.map(function (b) { return b.courseKey; })).size;
      els.weekSummaryText.textContent = "学期总览 · 显示 " + uniqueCount + " 门课程，共 " + displayBlocks.length + " 个上课时间块";
    } else {
      const activeBlocks = getActiveBlocksForWeek(major, state.selectedWeek, false);
      const totalPeriods = activeBlocks.reduce(function (sum, b) {
        return sum + (b.endPeriod - b.startPeriod + 1);
      }, 0);
      els.weekSummaryText.textContent =
        "第 " + state.selectedWeek + " 周共 " + activeBlocks.length + " 场课（" + totalPeriods + " 节）";
      displayBlocks = activeBlocks.slice();
      if (state.showNonCurrent) {
        displayBlocks = displayBlocks.concat(getGhostBlocksForWeek(major, state.selectedWeek));
      }
    }

    // 构建网格表头
    let html = '<div class="tt-corner">节次</div>';
    for (let d = 1; d <= 7; d++) {
      const dateObj = state.allWeeksMode ? null : getDateForWeekDay(state.selectedWeek, d);
      const isToday =
        !state.allWeeksMode &&
        TODAY_INFO.inTerm &&
        state.selectedWeek === TODAY_INFO.week &&
        d === TODAY_INFO.day;
      html +=
        '<div class="tt-day-head' +
        (isToday ? " is-today" : "") +
        '">' +
        '<span class="tt-day-name">' +
        DAY_NAMES[d] +
        (isToday ? " · 今" : "") +
        "</span>" +
        (dateObj ? '<span class="tt-day-date">' + formatShortMD(dateObj) + "</span>" : "") +
        "</div>";
    }

    // 左侧节次列（1~10节）
    html += '<div class="tt-period-col">';
    DATA.periods.forEach(function (p) {
      const isDivider = p.num === 4 || p.num === 8;
      const showPart = p.num === 1 || p.num === 5 || p.num === 9;
      html +=
        '<div class="tt-period-cell' +
        (isDivider ? " section-divider" : "") +
        '">' +
        '<span class="tt-period-num">' +
        p.num +
        "</span>" +
        (showPart ? '<span class="tt-period-part">' + p.part + "</span>" : "") +
        "</div>";
    });
    html += "</div>";

    // 7天课程列
    for (let d = 1; d <= 7; d++) {
      const isToday =
        !state.allWeeksMode &&
        TODAY_INFO.inTerm &&
        state.selectedWeek === TODAY_INFO.week &&
        d === TODAY_INFO.day;
      const dayBlocks = displayBlocks.filter(function (b) { return b.day === d; });
      const layout = computeDayLayout(dayBlocks);

      html += '<div class="tt-day-col' + (isToday ? " is-today" : "") + '">';
      // 上午/下午/晚上分隔线
      html += '<div class="tt-divider-line" style="top: calc(var(--row-height) * 4 - 1px)"></div>';
      html += '<div class="tt-divider-line" style="top: calc(var(--row-height) * 8 - 1px)"></div>';

      layout.forEach(function (item) {
        const b = item.block;
        const course = lookup[b.courseKey];
        const span = b.endPeriod - b.startPeriod + 1;
        const topExpr = "calc(var(--row-height) * " + (b.startPeriod - 1) + ")";
        const heightExpr = "calc(var(--row-height) * " + span + ")";
        const widthPct = 100 / item.colCount;
        const leftPct = item.colIndex * widthPct;
        const style =
          "top:" +
          topExpr +
          ";height:" +
          heightExpr +
          ";left:" +
          leftPct +
          "%;width:" +
          widthPct +
          "%;" +
          (b.isGhost ? "" : getCourseColorStyle(course ? course.colorIndex : 0));

        html +=
          '<div class="tt-block' +
          (item.colCount > 1 ? " is-split" : "") +
          '" style="' +
          style +
          '">' +
          '<button class="tt-block-inner' +
          (b.isGhost ? " is-ghost" : "") +
          '" type="button" data-open-course="' +
          escapeHtml(b.courseKey) +
          '" title="' +
          escapeHtml(b.name + " · " + b.room + " · " + b.weekText) +
          '">' +
          '<span class="tt-block-title">' +
          (b.isGhost ? "[非本周] " : "") +
          escapeHtml(b.name) +
          "</span>" +
          '<span class="tt-block-room">@' +
          escapeHtml(b.room) +
          "</span>" +
          (span >= 2
            ? '<span class="tt-block-meta">' +
              escapeHtml(b.teachers.join("、")) +
              "</span>"
            : "") +
          (span >= 3 || state.allWeeksMode
            ? '<span class="tt-block-meta">' + escapeHtml(b.weekText) + "</span>"
            : "") +
          "</button>" +
          "</div>";
      });

      html += "</div>";
    }

    els.timetableGrid.innerHTML = html;
  }

  function renderCoursesView() {
    const major = getCurrentMajor();
    const allCourses = getUniqueCourses(major);
    const hiddenList = getHiddenCourses(major.id);

    // 类别筛选项
    const categories = ["全部"];
    allCourses.forEach(function (c) {
      if (categories.indexOf(c.category) === -1) categories.push(c.category);
    });
    if (categories.indexOf(state.categoryFilter) === -1) {
      state.categoryFilter = "全部";
    }

    els.categoryChips.innerHTML = categories
      .map(function (cat) {
        const active = cat === state.categoryFilter;
        return (
          '<button class="filter-chip' +
          (active ? " active" : "") +
          '" type="button" data-category="' +
          escapeHtml(cat) +
          '">' +
          escapeHtml(cat) +
          "</button>"
        );
      })
      .join("");

    els.clearSearchBtn.hidden = !state.searchQuery;
    els.resetHiddenBtn.hidden = hiddenList.length === 0;

    const q = state.searchQuery.trim().toLowerCase();
    const filtered = allCourses.filter(function (c) {
      if (state.categoryFilter !== "全部" && c.category !== state.categoryFilter) {
        return false;
      }
      if (!q) return true;
      const hay = [
        c.name,
        c.category,
        c.teachers.join(" "),
        c.rooms.join(" ")
      ]
        .join(" ")
        .toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    els.courseListSummary.textContent =
      "共 " +
      filtered.length +
      " 门课程" +
      (hiddenList.length > 0 ? "（其中已隐藏 " + hiddenList.length + " 门）" : "");

    if (filtered.length === 0) {
      els.courseListGrid.innerHTML =
        '<div class="empty-state" style="grid-column: 1 / -1">' +
        '<h3 class="empty-title">没有找到匹配的课程</h3>' +
        '<p class="empty-desc">试试更换关键词，或点击“全部”查看本专业全部课程</p>' +
        "</div>";
      return;
    }

    els.courseListGrid.innerHTML = filtered
      .map(function (c) {
        const isHidden = hiddenList.indexOf(c.courseKey) !== -1;
        const style = getCourseColorStyle(c.colorIndex);
        const slotsHtml = c.sessions
          .map(function (s) {
            return (
              '<div class="cs-slot-line">' +
              "<span>" +
              DAY_NAMES[s.day] +
              " " +
              s.startPeriod +
              "-" +
              s.endPeriod +
              "节 · " +
              escapeHtml(s.weekText) +
              "</span>" +
              '<span class="cs-slot-room">' +
              escapeHtml(s.room) +
              "</span>" +
              "</div>"
            );
          })
          .join("");

        return (
          '<article class="course-summary-card' +
          (isHidden ? " is-hidden-course" : "") +
          '" style="' +
          style +
          '">' +
          '<div class="cs-head">' +
          '<h3 class="cs-title" data-open-course="' +
          escapeHtml(c.courseKey) +
          '">' +
          escapeHtml(c.name) +
          "</h3>" +
          '<span class="cs-hours">' +
          escapeHtml(c.hours) +
          " 学时</span>" +
          "</div>" +
          '<div class="badge-row">' +
          '<span class="pill-tag">' +
          escapeHtml(c.category) +
          "</span>" +
          (c.formative100 ? '<span class="pill-tag tag-formative">100%形成性评价</span>' : "") +
          (c.hasMultipleRooms ? '<span class="pill-tag tag-room-change">分周换教室</span>' : "") +
          (isHidden ? '<span class="pill-tag">已从课表隐藏</span>' : "") +
          "</div>" +
          '<div class="cs-slots">' +
          slotsHtml +
          "</div>" +
          '<div class="cs-foot">' +
          '<span class="cs-teacher">教师：' +
          escapeHtml(c.teachers.join("、")) +
          "</span>" +
          '<div class="cs-actions">' +
          '<button class="mini-btn" type="button" data-toggle-hide="' +
          escapeHtml(c.courseKey) +
          '">' +
          (isHidden ? "恢复显示" : "隐藏") +
          "</button>" +
          '<button class="mini-btn mini-primary" type="button" data-open-course="' +
          escapeHtml(c.courseKey) +
          '">详情</button>' +
          "</div>" +
          "</div>" +
          "</article>"
        );
      })
      .join("");
  }

  function renderFooter() {
    els.officialNotesList.innerHTML = META.notes
      .map(function (n) {
        return "<li>" + escapeHtml(n) + "</li>";
      })
      .join("");
    els.officialMetaLine.textContent =
      META.college + " · " + META.term + " · " + META.effectiveLabel + " · " + META.officialWeeksLabel;
  }

  function renderAll() {
    renderHeader();
    if (state.view === "day") {
      renderDayView();
    } else if (state.view === "week") {
      renderWeekView();
    } else {
      renderCoursesView();
    }
  }

  // ==================== 弹窗管理 ====================
  function openModal(overlayEl) {
    overlayEl.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal(overlayEl) {
    overlayEl.hidden = true;
    const anyOpen = Array.from(document.querySelectorAll(".sheet-overlay")).some(function (el) {
      return !el.hidden;
    });
    if (!anyOpen) {
      document.body.style.overflow = "";
    }
  }

  function openMajorModal() {
    els.majorTriggerBtn.setAttribute("aria-expanded", "true");
    els.majorOptionList.innerHTML = DATA.majors
      .map(function (m) {
        const active = m.id === state.majorId;
        const courseCount = getUniqueCourses(m).length;
        return (
          '<button class="major-option' +
          (active ? " active" : "") +
          '" type="button" data-select-major="' +
          escapeHtml(m.id) +
          '">' +
          "<div>" +
          '<div class="major-opt-title">' +
          escapeHtml(m.name) +
          "</div>" +
          '<div class="major-opt-sub">' +
          escapeHtml(m.tag) +
          " · 共 " +
          courseCount +
          " 门专业及公共课</div>" +
          "</div>" +
          (active ? '<span class="major-opt-check">当前</span>' : "") +
          "</button>"
        );
      })
      .join("");
    openModal(els.majorModal);
  }

  function openWeekModal() {
    const major = getCurrentMajor();
    let html = "";
    for (let w = META.minWeek; w <= META.maxWeek; w++) {
      const start = getDateForWeekDay(w, 1);
      const periods = countPeriodsInWeek(major, w);
      const isCurrent = TODAY_INFO.inTerm && w === TODAY_INFO.week;
      const isActive = !state.allWeeksMode && w === state.selectedWeek;
      html +=
        '<button class="week-cell-btn' +
        (isCurrent ? " is-current" : "") +
        (isActive ? " active" : "") +
        '" type="button" data-pick-week="' +
        w +
        '">' +
        '<span class="wc-num">第 ' +
        w +
        " 周" +
        (isCurrent ? "·今" : "") +
        "</span>" +
        '<span class="wc-date">' +
        formatShortMD(start) +
        "起</span>" +
        '<span class="wc-count">' +
        (periods > 0 ? periods + " 节" : "无课") +
        "</span>" +
        "</button>";
    }
    els.weekPickerGrid.innerHTML = html;
    els.modalCurrentWeekBtn.hidden = !TODAY_INFO.inTerm;
    openModal(els.weekModal);
  }

  function openCourseModal(courseKey) {
    const major = getCurrentMajor();
    const course = getCourseLookup(major)[courseKey];
    if (!course) return;

    const isHidden = isCourseHidden(major.id, courseKey);

    els.courseModalTitle.textContent = course.name;
    els.courseModalBadges.innerHTML =
      '<span class="pill-tag">' +
      escapeHtml(course.category) +
      "</span>" +
      '<span class="pill-tag">' +
      escapeHtml(course.hours) +
      " 学时</span>" +
      (course.formative100 ? '<span class="pill-tag tag-formative">100%形成性评价</span>' : "") +
      (course.hasMultipleRooms ? '<span class="pill-tag tag-room-change">不同周次教室有变化</span>' : "");

    // 上课时间与教室列表
    const slotsHtml = course.sessions
      .map(function (s) {
        const isActiveThisWeek = !state.allWeeksMode && s.weeks.indexOf(state.selectedWeek) !== -1;
        return (
          '<div class="detail-slot-item' +
          (isActiveThisWeek ? " is-active-slot" : "") +
          '">' +
          '<div class="detail-slot-main">' +
          '<span class="detail-slot-time">' +
          DAY_FULL[s.day] +
          " · 第 " +
          s.startPeriod +
          "～" +
          s.endPeriod +
          " 节" +
          (isActiveThisWeek ? "（第" + state.selectedWeek + "周生效）" : "") +
          "</span>" +
          '<span class="detail-slot-weeks">上课周次：' +
          escapeHtml(s.weekText) +
          "</span>" +
          "</div>" +
          '<span class="detail-slot-room">' +
          escapeHtml(s.room) +
          "</span>" +
          "</div>"
        );
      })
      .join("");

    // 2~19周可视化周次矩阵
    let matrixHtml = "";
    for (let w = META.minWeek; w <= META.maxWeek; w++) {
      const hasClass = course.allWeeks.indexOf(w) !== -1;
      const isSelected = !state.allWeeksMode && w === state.selectedWeek;
      matrixHtml +=
        '<span class="wm-pill' +
        (hasClass ? " has-class" : "") +
        (isSelected ? " is-selected-week" : "") +
        '" title="第' +
        w +
        "周" +
        (hasClass ? "有课" : "无课") +
        '">' +
        w +
        "</span>";
    }

    els.courseModalBody.innerHTML =
      '<div class="detail-kv-grid">' +
      '<div class="detail-kv"><div class="detail-k">任课教师</div><div class="detail-v">' +
      escapeHtml(course.teachers.join("、")) +
      "</div></div>" +
      '<div class="detail-kv"><div class="detail-k">总学时</div><div class="detail-v">' +
      escapeHtml(course.hours) +
      " 学时</div></div>" +
      '<div class="detail-kv"><div class="detail-k">课程类别</div><div class="detail-v">' +
      escapeHtml(course.category) +
      "</div></div>" +
      '<div class="detail-kv"><div class="detail-k">是否100%形成性评价</div><div class="detail-v">' +
      (course.formative100 ? "是" : "未标注 / 否") +
      "</div></div>" +
      "</div>" +
      '<div><div class="detail-section-label">上课时间与教室安排</div><div class="detail-slot-list">' +
      slotsHtml +
      "</div></div>" +
      '<div><div class="detail-section-label">行课周次一览（第2周 ～ 第19周）</div><div class="weeks-matrix">' +
      matrixHtml +
      "</div></div>" +
      '<button class="detail-hide-btn' +
      (isHidden ? " is-restore" : "") +
      '" type="button" data-modal-toggle-hide="' +
      escapeHtml(courseKey) +
      '">' +
      (isHidden ? "恢复在课表中显示此课程" : "隐藏此课程（如未选修该语种或选修课）") +
      "</button>";

    openModal(els.courseModal);
  }

  // ==================== 事件绑定 ====================
  function bindEvents() {
    // 专业选择弹窗
    els.majorTriggerBtn.addEventListener("click", openMajorModal);
    els.majorOptionList.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-select-major]");
      if (!btn) return;
      state.majorId = btn.getAttribute("data-select-major");
      saveString(STORAGE_KEYS.major, state.majorId);
      state.categoryFilter = "全部";
      els.majorTriggerBtn.setAttribute("aria-expanded", "false");
      closeModal(els.majorModal);
      renderAll();
    });

    // 深浅色主题
    els.themeToggleBtn.addEventListener("click", toggleTheme);

    // 视图切换（桌面顶栏 + 手机底栏）
    document.querySelectorAll("[data-view]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.view = btn.getAttribute("data-view");
        renderAll();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    // 周次步进 & 周次选择弹窗
    els.prevWeekBtn.addEventListener("click", function () {
      if (!state.allWeeksMode && state.selectedWeek > META.minWeek) {
        state.selectedWeek--;
        renderAll();
      }
    });
    els.nextWeekBtn.addEventListener("click", function () {
      if (!state.allWeeksMode && state.selectedWeek < META.maxWeek) {
        state.selectedWeek++;
        renderAll();
      }
    });
    els.weekPickerBtn.addEventListener("click", openWeekModal);
    els.weekPickerGrid.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-pick-week]");
      if (!btn) return;
      state.selectedWeek = Number(btn.getAttribute("data-pick-week"));
      state.allWeeksMode = false;
      closeModal(els.weekModal);
      renderAll();
    });
    els.modalCurrentWeekBtn.addEventListener("click", function () {
      if (TODAY_INFO.inTerm) {
        state.selectedWeek = TODAY_INFO.week;
        state.selectedDay = TODAY_INFO.day;
        state.allWeeksMode = false;
      }
      closeModal(els.weekModal);
      renderAll();
    });
    els.modalAllWeeksBtn.addEventListener("click", function () {
      state.allWeeksMode = true;
      closeModal(els.weekModal);
      renderAll();
    });

    // 回到本周/今天 & 全部周次切换
    els.todayJumpBtn.addEventListener("click", function () {
      if (TODAY_INFO.inTerm) {
        state.selectedWeek = TODAY_INFO.week;
        state.selectedDay = TODAY_INFO.day;
        state.allWeeksMode = false;
        renderAll();
      }
    });
    els.allWeeksToggleBtn.addEventListener("click", function () {
      state.allWeeksMode = !state.allWeeksMode;
      renderAll();
    });

    // 显示非本周开关
    els.showNonCurrentToggle.addEventListener("change", function () {
      state.showNonCurrent = els.showNonCurrentToggle.checked;
      saveJSON(STORAGE_KEYS.ghost, state.showNonCurrent);
      renderWeekView();
    });

    // 按日视图：切换星期、跳转有课日期、打开详情
    els.dayStrip.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-select-day]");
      if (!btn) return;
      state.selectedDay = Number(btn.getAttribute("data-select-day"));
      renderHeader();
      renderDayView();
    });

    els.dayShowHiddenBtn.addEventListener("click", function () {
      state.view = "courses";
      renderAll();
    });

    els.dayCardsContainer.addEventListener("click", function (e) {
      const jumpBtn = e.target.closest("[data-jump-day]");
      if (jumpBtn) {
        state.selectedWeek = Number(jumpBtn.getAttribute("data-jump-week"));
        state.selectedDay = Number(jumpBtn.getAttribute("data-jump-day"));
        renderAll();
        return;
      }
      const card = e.target.closest("[data-open-course]");
      if (card) {
        openCourseModal(card.getAttribute("data-open-course"));
      }
    });

    // 手机端按日视图支持左右滑动切日
    let touchStartX = 0;
    let touchStartY = 0;
    els.dayCardsContainer.addEventListener(
      "touchstart",
      function (e) {
        if (e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      },
      { passive: true }
    );
    els.dayCardsContainer.addEventListener(
      "touchend",
      function (e) {
        if (e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
        if (dx < 0) {
          // 下一天
          if (state.selectedDay < 7) {
            state.selectedDay++;
          } else if (!state.allWeeksMode && state.selectedWeek < META.maxWeek) {
            state.selectedWeek++;
            state.selectedDay = 1;
          }
        } else {
          // 上一天
          if (state.selectedDay > 1) {
            state.selectedDay--;
          } else if (!state.allWeeksMode && state.selectedWeek > META.minWeek) {
            state.selectedWeek--;
            state.selectedDay = 7;
          }
        }
        renderAll();
      },
      { passive: true }
    );

    // 周课表视图点击课程块
    els.timetableGrid.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-open-course]");
      if (!btn) return;
      openCourseModal(btn.getAttribute("data-open-course"));
    });

    // 课程清单：搜索、筛选、隐藏/详情
    els.courseSearchInput.addEventListener("input", function () {
      state.searchQuery = els.courseSearchInput.value;
      renderCoursesView();
    });
    els.clearSearchBtn.addEventListener("click", function () {
      state.searchQuery = "";
      els.courseSearchInput.value = "";
      renderCoursesView();
      els.courseSearchInput.focus();
    });
    els.categoryChips.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-category]");
      if (!btn) return;
      state.categoryFilter = btn.getAttribute("data-category");
      renderCoursesView();
    });
    els.resetHiddenBtn.addEventListener("click", function () {
      resetHiddenCourses(state.majorId);
      renderCoursesView();
    });
    els.courseListGrid.addEventListener("click", function (e) {
      const hideBtn = e.target.closest("[data-toggle-hide]");
      if (hideBtn) {
        toggleHideCourse(state.majorId, hideBtn.getAttribute("data-toggle-hide"));
        renderCoursesView();
        return;
      }
      const openBtn = e.target.closest("[data-open-course]");
      if (openBtn) {
        openCourseModal(openBtn.getAttribute("data-open-course"));
      }
    });

    // 课程详情弹窗内的隐藏/恢复按钮
    els.courseModalBody.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-modal-toggle-hide]");
      if (!btn) return;
      const key = btn.getAttribute("data-modal-toggle-hide");
      toggleHideCourse(state.majorId, key);
      openCourseModal(key);
      renderAll();
    });

    // 关闭弹窗（点击关闭按钮或遮罩）
    document.querySelectorAll("[data-close-modal]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const targetId = btn.getAttribute("data-close-modal");
        const modal = document.getElementById(targetId);
        if (modal) closeModal(modal);
        if (targetId === "majorModal") {
          els.majorTriggerBtn.setAttribute("aria-expanded", "false");
        }
      });
    });

    document.querySelectorAll(".sheet-overlay").forEach(function (overlay) {
      overlay.addEventListener("click", function (e) {
        if (e.target === overlay) {
          closeModal(overlay);
          if (overlay.id === "majorModal") {
            els.majorTriggerBtn.setAttribute("aria-expanded", "false");
          }
        }
      });
    });

    // 键盘快捷键
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        document.querySelectorAll(".sheet-overlay").forEach(function (overlay) {
          if (!overlay.hidden) closeModal(overlay);
        });
        els.majorTriggerBtn.setAttribute("aria-expanded", "false");
        return;
      }
      const activeTag = document.activeElement && document.activeElement.tagName;
      if (activeTag === "INPUT" || activeTag === "TEXTAREA") return;
      const anyModalOpen = Array.from(document.querySelectorAll(".sheet-overlay")).some(function (el) {
        return !el.hidden;
      });
      if (anyModalOpen || state.view === "courses" || state.allWeeksMode) return;
      if (e.key === "ArrowLeft" && state.selectedWeek > META.minWeek) {
        state.selectedWeek--;
        renderAll();
      } else if (e.key === "ArrowRight" && state.selectedWeek < META.maxWeek) {
        state.selectedWeek++;
        renderAll();
      }
    });
  }

  // ==================== 初始化 ====================
  renderFooter();
  bindEvents();
  renderAll();
})();
