import { Language } from "./types";

export const APP_NAME = {
  zh: "储蓄巅峰",
  en: "Savings Summit"
};

export const TEXTS = {
  zh: {
    common: {
      confirm: "确定",
      cancel: "取消",
      save: "保存",
      delete: "删除",
      edit: "编辑",
      today: "今天",
      noData: "暂无数据",
      select: "请选择...",
      noOptions: "无选项",
      loading: "加载中...",
      copy: "复制",
      share: "分享",
      shareContent: "分享结果",
      success: "成功",
      error: "错误"
    },
    nav: { home: "首页", record: "记录", simulation: "模拟", calculator: "计算", visualization: "图表", settings: "设置" },
    home: {
      allAccounts: "全部账户",
      netWorth: "净资产",
      assets: "总资产",
      liabilities: "总负债",
      manageLiabilities: "管理负债",
      addLiability: "添加负债",
      goals: "目标追踪",
      addGoal: "添加目标",
      editGoal: "编辑目标",
      editLiability: "编辑负债",
      goalType: "目标类型",
      goalManual: "手动金额",
      goalNetWorth: "净资产目标",
      goalAssets: "总资产目标",
      deadline: "截止日期",
      recent: "最近记录",
      aiTip: "AI 财富教练",
      addRecord: "记一笔",
      runSim: "去模拟",
      noGoals: "暂无目标，去设置添加一个吧！",
      daysTracked: "记录天数",
      totalGain: "累计收益",
      avgYield: "日均收益率",
      maxDaily: "单日最高",
      minDaily: "单日最低",
      change: "较上日",
      todayNoRecord: "今日尚未记录",
      goRecord: "去记录",
      expected: "预计达成",
      completed: "已完成",
      globalNetWorth: "全局净资产",
      noLiabilities: "暂无负债记录",
      placeholders: {
        goalName: "例如：买房首付",
        liabilityName: "例如：房贷",
        amount: "金额",
        currentProgress: "当前进度"
      }
    },
    record: {
      title: "每日记录",
      manageAccounts: "管理账户",
      createAccount: "创建新账户",
      switchAccount: "切换账户",
      accName: "账户名称",
      initialBalance: "初始金额",
      currentBalance: "当前余额",
      recordsCount: "记录数",
      modeBalance: "按账面金额",
      modeProfit: "按今日收益",
      amount: "金额",
      profitAmount: "收益金额",
      date: "日期",
      submit: "提交记录",
      update: "更新记录",
      history: "历史记录",
      yield: "收益率",
      profit: "收益",
      balance: "余额",
      inputType: {
        balance: "余额录入",
        profit: "收益录入"
      },
      confirmDelete: "确定删除吗？这将影响后续的计算。",
      confirmOverwrite: "该日期已有记录。是否覆盖？",
      filter: "筛选",
      stats: {
        totalDays: "记录天数",
        totalGain: "累计收益",
        avgYield: "平均日收益",
        maxWin: "单日最高",
        maxLoss: "单日最低"
      },
      tips: {
        negativeBalance: "注意：账上金额为负数",
        inputInvalid: "请输入有效金额",
        todayDone: "今日已记录，真棒！",
        noRecords: "暂无记录"
      },
      placeholders: {
        accName: "例如：股票账户"
      }
    },
    sim: {
      title: "财富模拟",
      subtitle: "预览未来财富增长",
      run: "运行模拟",
      result: "模拟结果",
      chart: "增长曲线",
      compare: "场景对比",
      history: "历史存档",
      save: "保存模拟",
      load: "读取",
      scenario: "场景",
      inputs: {
        initial: "初始金额",
        monthly: "每月存入",
        rate: "年化收益率 (%)",
        years: "年限 (年)",
        risk: "⚠️ 高风险收益率",
        importNW: "导入净资产",
        importGoal: "从目标导入",
        reset: "重置"
      },
      stats: {
        final: "最终资产",
        invested: "本金投入",
        interest: "利息收益",
        requiredSave: "需月存"
      },
      goal: {
        link: "关联目标",
        status: {
          success: "✅ 可按时达成",
          fail: "❌ 无法达成",
          early: "提前达成",
          late: "延迟达成"
        },
        diff: "差距"
      },
      ai: {
        title: "AI 优化建议",
        apply: "一键应用"
      },
      actions: {
        addScenario: "添加场景",
        remove: "删除",
        copy: "复制",
        setAsGoal: "设为目标"
      },
      modal: {
        saveTitle: "保存模拟方案",
        histTitle: "模拟历史",
        noHist: "暂无保存的模拟方案",
        namePlaceholder: "例如：激进增长方案"
      }
    },
    calc: {
      title: "收益计算器",
      mode: { daily: "每日收益", monthly: "每月收益", yearly: "每年收益", custom: "自定义" },
      period: "周期",
      solveFor: { result: "算结果", rate: "算收益率", duration: "算时间" },
      labels: {
        principal: "本金",
        rate: "收益率 (%)",
        duration: "周期时长",
        target: "目标金额",
        contribution: "每期追加",
        freq: "复利频率",
        contributionQuestion: "开启定投？"
      },
      actions: {
        importNetWorth: "导入净资产",
        importAvg: "导入平均收益",
        reset: "重置",
        saveGoal: "存为目标",
        saveHist: "保存方案",
        history: "历史方案"
      },
      results: {
        total: "最终金额",
        profit: "总收益",
        yield: "总收益率",
        apy: "等效年化",
        invested: "总投入",
        reqRate: "所需收益率",
        reqTime: "所需时间"
      },
      table: {
        details: "详细明细",
        period: "周期",
        start: "期初",
        gain: "收益",
        add: "追加",
        end: "期末"
      },
      presets: {
        day1: "日赚1% (30天)",
        mon5: "月赚5% (1年)",
        year10: "年化10% (10年)",
        fire: "定投百万计划"
      },
      modal: {
        saveTitle: "保存计算方案",
        histTitle: "计算历史",
        noHist: "暂无保存的历史",
        namePlaceholder: "例如：我的财务自由计划"
      }
    },
    viz: {
      title: "数据可视化",
      filters: { all: "全部账户", range7: "近7天", range30: "近30天", range90: "近90天", rangeYear: "近1年", rangeMax: "全部历史" },
      charts: {
        trend: "收益趋势 (日)",
        netWorth: "净资产历史曲线",
        dist: "收益率分布",
        monthly: "月度累计收益",
        allocation: "资产分配",
        goals: "目标进度",
        tooltip: {
          profit: "收益",
          netWorth: "净资产",
          value: "金额"
        }
      },
      stats: {
        netWorth: "当前净资产",
        totalGain: "累计收益",
        winRate: "正收益天数占比",
        avgYield: "平均日收益率",
        maxWin: "单日最高",
        maxLoss: "单日最低"
      },
      ai: {
        title: "图表洞察",
        good: "表现稳健",
        bad: "波动较大"
      },
      actions: {
        exportImg: "导出图片",
        exportPDF: "导出报表",
        captured: "截图已保存！",
        comingSoon: "功能即将推出！"
      }
    },
    settings: {
      title: "设置",
      sections: {
        account: "账户管理",
        data: "数据备份与恢复",
        personal: "个性化",
        privacy: "隐私与安全",
        sub: "订阅管理",
        help: "帮助与反馈",
        advanced: "高级设置"
      },
      account: {
        rename: "重命名",
        delete: "删除",
        add: "添加账户",
        count: "个账户",
        liability: "负债"
      },
      data: {
        exportCSV: "导出 CSV",
        exportPDF: "导出 PDF 报告",
        backup: "本地备份 (JSON)",
        restore: "从文件恢复",
        clear: "清除所有数据",
        clearConfirm: "确定要清除所有数据吗？此操作不可恢复！",
        restoreSuccess: "数据恢复成功！",
        invalidFile: "无效的文件格式。"
      },
      personal: {
        theme: "主题模式",
        currency: "货币单位",
        lang: "语言 / Language",
        notif: "推送通知",
        notifDaily: "每日记录提醒",
        notifWeekly: "每周进度总结",
        notifInactivity: "未记录提醒 (>3天)",
        notifNegative: "负收益警报",
        notifAI: "AI 建议推送"
      },
      privacy: {
        biometrics: "生物识别登录",
        encryption: "本地数据加密",
        policy: "隐私政策"
      },
      sub: {
        free: "当前版本：免费版",
        pro: "Savings Summit PRO",
        upgrade: "升级到专业版",
        restore: "恢复购买"
      },
      help: {
        about: "关于 APP",
        faq: "常见问题",
        feedback: "反馈与支持",
        rate: "去评分"
      },
      adv: {
        aiIntensity: "AI 建议频率"
      },
      disclaimer: "所有计算仅供参考，不构成投资建议。",
      export: "导出数据",
      placeholders: {
        accName: "例如：私房钱",
        backupName: "savings_summit_backup"
      }
    }
  },
  en: {
    common: {
      confirm: "Confirm",
      cancel: "Cancel",
      save: "Save",
      delete: "Delete",
      edit: "Edit",
      today: "Today",
      noData: "No Data",
      select: "Select...",
      noOptions: "No options",
      loading: "Loading...",
      copy: "Copy",
      share: "Share",
      shareContent: "Share Result",
      success: "Success",
      error: "Error"
    },
    nav: { home: "Home", record: "Record", simulation: "Sim", calculator: "Calc", visualization: "Viz", settings: "Settings" },
    home: {
      allAccounts: "All Accounts",
      netWorth: "Net Worth",
      assets: "Assets",
      liabilities: "Liabilities",
      manageLiabilities: "Manage Liabilities",
      addLiability: "Add Liability",
      editGoal: "Edit Goal",
      editLiability: "Edit Liability",
      goals: "Goals Tracker",
      addGoal: "Add Goal",
      goalType: "Goal Type",
      goalManual: "Manual Amount",
      goalNetWorth: "Net Worth Goal",
      goalAssets: "Total Assets Goal",
      deadline: "Target Date",
      recent: "Recent Activity",
      aiTip: "AI Coach",
      addRecord: "Add Log",
      runSim: "Simulate",
      noGoals: "No goals set. Add one now!",
      daysTracked: "Days Tracked",
      totalGain: "Total Gain",
      avgYield: "Avg Daily Yield",
      maxDaily: "Max Daily",
      minDaily: "Min Daily",
      change: "vs Last",
      todayNoRecord: "No records today",
      goRecord: "Log Now",
      expected: "Exp. Completion",
      completed: "Completed",
      globalNetWorth: "Global Net Worth",
      noLiabilities: "No liabilities recorded.",
      placeholders: {
        goalName: "e.g. Buy House",
        liabilityName: "e.g. Mortgage",
        amount: "Amount",
        currentProgress: "Current Progress"
      }
    },
    record: {
      title: "Daily Log",
      manageAccounts: "Accounts",
      createAccount: "Create Account",
      switchAccount: "Switch Account",
      accName: "Account Name",
      initialBalance: "Initial Balance",
      currentBalance: "Current Balance",
      recordsCount: "Records",
      modeBalance: "By Balance",
      modeProfit: "By Profit",
      amount: "Amount",
      profitAmount: "Profit Amount",
      date: "Date",
      submit: "Submit Log",
      update: "Update Log",
      history: "History",
      yield: "Yield",
      profit: "Profit",
      balance: "Balance",
      inputType: {
        balance: "Balance Input",
        profit: "Profit Input"
      },
      confirmDelete: "Delete record? This will affect subsequent calculations.",
      confirmOverwrite: "Record exists for this date. Overwrite?",
      filter: "Filter",
      stats: {
        totalDays: "Days",
        totalGain: "Total Gain",
        avgYield: "Avg Yield",
        maxWin: "Max Win",
        maxLoss: "Max Loss"
      },
      tips: {
        negativeBalance: "Note: Negative balance",
        inputInvalid: "Invalid input",
        todayDone: "Today recorded. Great job!",
        noRecords: "No records yet"
      },
      placeholders: {
        accName: "e.g. Stock Portfolio"
      }
    },
    sim: {
      title: "Simulation",
      subtitle: "Preview your wealth growth",
      run: "Run Sim",
      result: "Result",
      chart: "Growth Curve",
      compare: "Compare",
      history: "Saved Sims",
      save: "Save Sim",
      load: "Load",
      scenario: "Scenario",
      inputs: {
        initial: "Initial Amt",
        monthly: "Monthly Save",
        rate: "APY (%)",
        years: "Years",
        risk: "⚠️ High Risk",
        importNW: "Import NetWorth",
        importGoal: "From Goal",
        reset: "Reset"
      },
      stats: {
        final: "Final Amount",
        invested: "Principal",
        interest: "Interest",
        requiredSave: "Req. Monthly"
      },
      goal: {
        link: "Link Goal",
        status: {
          success: "✅ On Track",
          fail: "❌ Off Track",
          early: "Early",
          late: "Late"
        },
        diff: "Gap"
      },
      ai: {
        title: "AI Insights",
        apply: "Apply"
      },
      actions: {
        addScenario: "Add Scenario",
        remove: "Remove",
        copy: "Copy",
        setAsGoal: "Set as Goal"
      },
      modal: {
        saveTitle: "Save Simulation",
        histTitle: "Simulation History",
        noHist: "No saved simulations.",
        namePlaceholder: "e.g. Aggressive Growth"
      }
    },
    calc: {
      title: "Yield Calc",
      mode: { daily: "Daily", monthly: "Monthly", yearly: "Yearly", custom: "Custom" },
      period: "Period",
      solveFor: { result: "Result", rate: "Req. Rate", duration: "Req. Time" },
      labels: {
        principal: "Principal",
        rate: "Yield (%)",
        duration: "Duration",
        target: "Target Amt",
        contribution: "Contribution",
        freq: "Frequency",
        contributionQuestion: "Contribution?"
      },
      actions: {
        importNetWorth: "Import NetWorth",
        importAvg: "Import Avg Yield",
        reset: "Reset",
        saveGoal: "Set as Goal",
        saveHist: "Save Plan",
        history: "History"
      },
      results: {
        total: "Final Amount",
        profit: "Total Profit",
        yield: "Total Yield",
        apy: "Equiv. APY",
        invested: "Total Invested",
        reqRate: "Required Rate",
        reqTime: "Required Time"
      },
      table: {
        details: "Detailed Breakdown",
        period: "Period",
        start: "Start",
        gain: "Gain",
        add: "Add",
        end: "End"
      },
      presets: {
        day1: "1% Daily 30d",
        mon5: "5% Monthly 1y",
        year10: "10% Yearly 10y",
        fire: "FIRE Plan"
      },
      modal: {
        saveTitle: "Save Calculation",
        histTitle: "Calculation History",
        noHist: "No history saved.",
        namePlaceholder: "e.g. My FIRE Plan"
      }
    },
    viz: {
      title: "Visualization",
      filters: { all: "All Accounts", range7: "Last 7 Days", range30: "Last 30 Days", range90: "Last 90 Days", rangeYear: "Last 1 Year", rangeMax: "All History" },
      charts: {
        trend: "Profit Trend (Daily)",
        netWorth: "Net Worth History",
        dist: "Yield Distribution",
        monthly: "Monthly Gain",
        allocation: "Asset Allocation",
        goals: "Goals Progress",
        tooltip: {
          profit: "Profit",
          netWorth: "Net Worth",
          value: "Value"
        }
      },
      stats: {
        netWorth: "Current Net Worth",
        totalGain: "Total Gain",
        winRate: "Positive Days %",
        avgYield: "Avg Daily Yield",
        maxWin: "Max Daily Win",
        maxLoss: "Max Daily Loss"
      },
      ai: {
        title: "Chart Insights",
        good: "Steady Growth",
        bad: "High Volatility"
      },
      actions: {
        exportImg: "Export Image",
        exportPDF: "Export PDF",
        captured: "Screenshot captured!",
        comingSoon: "Feature coming soon!"
      }
    },
    settings: {
      title: "Settings",
      sections: {
        account: "Account Management",
        data: "Data Backup & Restore",
        personal: "Personalization",
        privacy: "Privacy & Security",
        sub: "Subscription",
        help: "Help & Feedback",
        advanced: "Advanced"
      },
      account: {
        rename: "Rename",
        delete: "Delete",
        add: "Add Account",
        count: "accounts",
        liability: "Liability"
      },
      data: {
        exportCSV: "Export CSV",
        exportPDF: "Export PDF Report",
        backup: "Local Backup (JSON)",
        restore: "Restore from File",
        clear: "Clear All Data",
        clearConfirm: "Are you sure? This cannot be undone!",
        restoreSuccess: "Data restored successfully!",
        invalidFile: "Invalid file format."
      },
      personal: {
        theme: "Theme",
        currency: "Currency",
        lang: "Language / 语言",
        notif: "Push Notifications",
        notifDaily: "Daily Reminder",
        notifWeekly: "Weekly Summary",
        notifInactivity: "Inactivity Alert (>3d)",
        notifNegative: "Negative Yield Alert",
        notifAI: "AI Tips"
      },
      privacy: {
        biometrics: "Biometric Login",
        encryption: "Local Data Encryption",
        policy: "Privacy Policy"
      },
      sub: {
        free: "Current: Free Plan",
        pro: "Savings Summit PRO",
        upgrade: "Upgrade to PRO",
        restore: "Restore Purchase"
      },
      help: {
        about: "About App",
        faq: "FAQ",
        feedback: "Feedback & Support",
        rate: "Rate Us"
      },
      adv: {
        aiIntensity: "AI Frequency"
      },
      disclaimer: "All calculations are for reference only, not investment advice.",
      export: "Export Data",
      placeholders: {
        accName: "e.g. Savings",
        backupName: "savings_summit_backup"
      }
    }
  }
};

export const MOCK_AI_TIPS = {
  zh: [
    "保持记录是理财的第一步！",
    "复利是世界第八大奇迹。",
    "试着减少不必要的开支来增加本金。",
    "分散投资可以降低风险哦。",
    "坚持定投，时间会给你回报。"
  ],
  en: [
    "Tracking is the first step to wealth!",
    "Compound interest is the 8th wonder.",
    "Cut unnecessary costs to boost principal.",
    "Diversify to lower your risk.",
    "Stick to the plan, time pays off."
  ]
};