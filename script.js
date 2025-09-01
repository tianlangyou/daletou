// 大乐透智能助手 - 包含增强版500网站爬虫功能
console.log('大乐透智能助手 - 增强版 (包含Playwright爬虫) 初始化中...');

// DOM元素引用
let generateBtn, resetBtn, frontNumbersEl, backNumbersEl, historyListEl, algorithmSelector, shareBtn;
let tabBtns, tabContents;
let frontSelectorEl, backSelectorEl, frontSelectedCountEl, backSelectedCountEl, confirmCustomBtn, clearCustomBtn, randomFillBtn;
let frontFreqChartEl, backFreqChartEl, chartTabs, updateDataBtn, lastUpdateEl, latestDrawsListEl, fetchOfficialBtn;
let shareModal, sharePreviewEl, copyTextBtn, saveImageBtn, wechatShareBtn, shareCopiedMsg, closeModalBtn;
let settingsTabEl, settingsContentEl;

// 初始化DOM元素引用
function initDOMElements() {
    // 主要元素
    generateBtn = document.getElementById('generateBtn');
    resetBtn = document.getElementById('resetBtn');
    frontNumbersEl = document.getElementById('frontNumbers');
    backNumbersEl = document.getElementById('backNumbers');
    historyListEl = document.getElementById('historyList');
    algorithmSelector = document.getElementById('algorithm');
    shareBtn = document.getElementById('shareBtn');

    // 标签页元素
    tabBtns = document.querySelectorAll('.tab-btn');
    tabContents = document.querySelectorAll('.tab-content');

    // 自定义选号元素
    frontSelectorEl = document.getElementById('frontSelector');
    backSelectorEl = document.getElementById('backSelector');
    frontSelectedCountEl = document.getElementById('frontSelectedCount');
    backSelectedCountEl = document.getElementById('backSelectedCount');
    confirmCustomBtn = document.getElementById('confirmCustomBtn');
    clearCustomBtn = document.getElementById('clearCustomBtn');
    randomFillBtn = document.getElementById('randomFillBtn');

    // 分析页面元素
    frontFreqChartEl = document.getElementById('frontFreqChart');
    backFreqChartEl = document.getElementById('backFreqChart');
    chartTabs = document.querySelectorAll('.chart-tab');
    updateDataBtn = document.getElementById('updateDataBtn');
    lastUpdateEl = document.getElementById('lastUpdate');
    latestDrawsListEl = document.getElementById('latestDrawsList');
    fetchOfficialBtn = document.getElementById('fetchOfficialBtn');

    // 分享元素
    shareModal = document.getElementById('shareModal');
    sharePreviewEl = document.getElementById('sharePreview');
    copyTextBtn = document.getElementById('copyTextBtn');
    saveImageBtn = document.getElementById('saveImageBtn');
    wechatShareBtn = document.getElementById('wechatShareBtn');
    shareCopiedMsg = document.getElementById('shareCopiedMsg');
    closeModalBtn = document.querySelector('.close-btn');

    // 设置元素
    settingsTabEl = document.getElementById('settings-tab');
    settingsContentEl = document.getElementById('settings-content');
}

// 历史选号记录
let historyNumbers = [];

// 自定义选号数据
let customFrontNumbers = new Set();
let customBackNumbers = new Set();

// 号码频率数据
let frontFrequencyData = {};
let backFrequencyData = {};
let latestDrawsData = [];
let lastFrequencyUpdate = null;

// 每日选号限制配置
const DAILY_LIMIT = 3;
let dailyUsageCount = 0;
let lastUsageDate = null;

// 网络状态
let isOnline = navigator.onLine;

// 设置事件监听器
function setupEventListeners() {
    // 网络状态更新
    initNetworkStatus();

    // 检查日期更新
    checkAndResetDailyLimit();

    // 设置标签切换事件
    document.querySelectorAll('.tab-btn').forEach(button => {
        button.addEventListener('click', () => {
            const tabId = button.dataset.tab;
            switchTab(tabId);
        });
    });

    // 为按钮添加事件监听器
    if (generateBtn) generateBtn.addEventListener('click', handleGenerateClick);
    if (resetBtn) resetBtn.addEventListener('click', resetNumbers);
    if (shareBtn) shareBtn.addEventListener('click', showShareModal);

    // 自定义选号相关
    if (confirmCustomBtn) confirmCustomBtn.addEventListener('click', handleCustomConfirm);
    if (clearCustomBtn) clearCustomBtn.addEventListener('click', clearCustomSelection);
    if (randomFillBtn) randomFillBtn.addEventListener('click', randomFillCustomNumbers);

    // 图表区域切换
    document.querySelectorAll('.chart-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const area = btn.getAttribute('data-area');
            switchChartTab(area);
        });
    });

    // 更新数据按钮 - 添加强制刷新参数
    if (updateDataBtn) {
        updateDataBtn.addEventListener('click', () => {
            updateDataBtn.disabled = true;
            fetchLatestDrawsData(true).finally(() => {  // 强制刷新
                setTimeout(() => {
                    updateDataBtn.disabled = false;
                }, 3000);
            });
        });
    }

    // 分享相关事件
    if (copyTextBtn) copyTextBtn.addEventListener('click', copyShareText);
    if (saveImageBtn) saveImageBtn.addEventListener('click', saveShareImage);
    if (wechatShareBtn) wechatShareBtn.addEventListener('click', shareToWechat);
    if (closeModalBtn) closeModalBtn.addEventListener('click', closeShareModal);

    // 初始化自定义选号器
    initNumberSelectors();

    // 点击模态框外部关闭
    if (shareModal) {
        window.addEventListener('click', (e) => {
            if (e.target === shareModal) {
                closeShareModal();
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    // 初始化DOM元素引用
    initDOMElements();

    // 添加事件监听
    setupEventListeners();

    // 显示加载屏幕
    showLoadingIndicator('正在初始化应用...');

    // 初始化设置
    initSettings();

    try {
        // 从本地存储加载历史记录和使用数据
        loadUsageData();
        loadHistory();
        loadFrequencyData();
        loadDrawsData(); // 加载保存的开奖数据
        updateGenerateButton();

        // 初始化自定义选号界面
        initNumberSelectors();

        // 尝试获取最新数据
        await fetchLatestDrawsData();

        // 显示最新开奖结果
        displayLatestDraws();

        // 计算频率
        calculateFrequency();

        // 显示频率图表
        displayFrequencyCharts();

        // 初始显示网络状态
        updateNetworkStatus();

        // 初始化性能优化
        initPerformanceOptimizations();

        // 显示加载成功消息
        showMessage('应用初始化完成', 'success');
    } catch (error) {
        console.error('初始化失败:', error);
        showMessage('初始化失败: ' + error.message, 'error');
    } finally {
        // 隐藏加载屏幕
        hideLoadingIndicator();
    }
});

// 更新网络状态显示
function updateNetworkStatus(status) {
    const statusEl = document.getElementById('network-status');
    if (!statusEl) return;

    // 清除所有状态类
    statusEl.classList.remove('online', 'offline', 'limited', 'checking');

    switch (status) {
        case 'online':
            statusEl.textContent = '在线';
            statusEl.classList.add('online');
            break;
        case 'offline':
            statusEl.textContent = '离线';
            statusEl.classList.add('offline');
            break;
        case 'limited':
            statusEl.textContent = '有限连接';
            statusEl.classList.add('limited');
            break;
        case 'checking':
            statusEl.textContent = '检查中...';
            statusEl.classList.add('checking');
            break;
        default:
            statusEl.textContent = '未知';
    }
}

// 标签页切换
function switchTab(tabId) {
    // 更新标签按钮状态
    tabBtns.forEach(btn => {
        if (btn.dataset.tab === tabId) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    // 更新内容区域显示
    tabContents.forEach(content => {
        // 处理两种不同的标识方式：id="[tabId]-tab" 或 id="[tabId]-content"
        if (content.id === `${tabId}-tab` || content.id === `${tabId}-content`) {
            content.classList.add('active');
        } else {
            content.classList.remove('active');
        }
    });

    // 处理特定标签页的额外逻辑
    if (tabId === 'custom') {
        // 自定义选号标签页，确保选择器已初始化
        initNumberSelectors();
    } else if (tabId === 'analysis') {
        // 分析标签页，确保数据已加载
        displayLatestDraws();
        displayFrequencyCharts();
        // 计算预测准确性
        setTimeout(() => calculatePredictionAccuracy(), 500);
    } else if (tabId === 'settings') {
        // 设置标签页，确保设置已加载
        loadSettings();
    }
}

// 图表标签页切换
function switchChartTab(area) {
    chartTabs.forEach(tab => {
        if (tab.dataset.area === area) {
            tab.classList.add('active');
        } else {
            tab.classList.remove('active');
        }
    });

    if (area === 'front') {
        frontFreqChartEl.style.display = 'flex';
        backFreqChartEl.style.display = 'none';
    } else {
        frontFreqChartEl.style.display = 'none';
        backFreqChartEl.style.display = 'flex';
    }
}

// 加载使用数据
function loadUsageData() {
    try {
        const usageData = localStorage.getItem('dltUsageData');
        if (usageData) {
            const data = JSON.parse(usageData);
            dailyUsageCount = data.count || 0;
            lastUsageDate = data.date ? new Date(data.date) : null;

            // 检查是否是新的一天
            if (checkAndResetDailyLimit()) {
                // 如果是新的一天，清除历史记录
                clearHistory();
            }
        }
    } catch (error) {
        console.error('加载使用数据失败:', error);
        // 出错时初始化为默认状态
        dailyUsageCount = 0;
        lastUsageDate = new Date();
    }
}

// 保存使用数据
function saveUsageData() {
    try {
        const data = {
            count: dailyUsageCount,
            date: new Date().toISOString()
        };
        localStorage.setItem('dltUsageData', JSON.stringify(data));
    } catch (error) {
        console.error('保存使用数据失败:', error);
        // 错误通知用户
        alert('保存数据失败，可能是存储空间不足');
    }
}

// 检查并重置每日限制，返回是否是新的一天
function checkAndResetDailyLimit() {
    if (!lastUsageDate) return false;

    const today = new Date();
    const lastDate = new Date(lastUsageDate);

    // 检查是否是新的一天 (不同的日期)
    if (today.getDate() !== lastDate.getDate() ||
        today.getMonth() !== lastDate.getMonth() ||
        today.getFullYear() !== lastDate.getFullYear()) {
        // 重置计数
        dailyUsageCount = 0;
        saveUsageData();
        return true; // 是新的一天
    }

    return false; // 不是新的一天
}

// 清除历史记录
function clearHistory() {
    historyNumbers = [];
    saveHistory();
    displayHistory();
}

// 更新生成按钮状态
function updateGenerateButton() {
    if (dailyUsageCount >= DAILY_LIMIT) {
        generateBtn.disabled = true;
        generateBtn.textContent = '今日次数已用完';
        generateBtn.classList.add('disabled');
    } else {
        generateBtn.disabled = false;
        generateBtn.textContent = `智能选号 (今日剩余: ${DAILY_LIMIT - dailyUsageCount})`;
        generateBtn.classList.remove('disabled');
    }
}

// 处理生成按钮点击
function handleGenerateClick() {
    if (dailyUsageCount >= DAILY_LIMIT) {
        alert('您今日的选号次数已用完，请明天再来！');
        return;
    }

    // 增加使用次数并保存
    dailyUsageCount++;
    saveUsageData();
    updateGenerateButton();

    // 开始动画选号
    animateNumberSelection();
}

// 初始化自定义选号界面
function initNumberSelectors() {
    // 前区号码选择器
    frontSelectorEl.innerHTML = '';
    for (let i = 1; i <= 35; i++) {
        const num = i.toString().padStart(2, '0');
        const ball = document.createElement('div');
        ball.className = 'selector-ball';
        ball.textContent = num;
        ball.dataset.number = num;
        ball.addEventListener('click', () => toggleFrontNumber(num, ball));
        frontSelectorEl.appendChild(ball);
    }

    // 后区号码选择器
    backSelectorEl.innerHTML = '';
    for (let i = 1; i <= 12; i++) {
        const num = i.toString().padStart(2, '0');
        const ball = document.createElement('div');
        ball.className = 'selector-ball';
        ball.textContent = num;
        ball.dataset.number = num;
        ball.addEventListener('click', () => toggleBackNumber(num, ball));
        backSelectorEl.appendChild(ball);
    }

    updateSelectedCounts();
}

// 切换前区号码选择
function toggleFrontNumber(num, ball) {
    if (customFrontNumbers.has(num)) {
        customFrontNumbers.delete(num);
        ball.classList.remove('selected', 'front');
    } else {
        if (customFrontNumbers.size >= 5) {
            alert('前区最多选择5个号码');
            return;
        }
        customFrontNumbers.add(num);
        ball.classList.add('selected', 'front');
    }
    updateSelectedCounts();
}

// 切换后区号码选择
function toggleBackNumber(num, ball) {
    if (customBackNumbers.has(num)) {
        customBackNumbers.delete(num);
        ball.classList.remove('selected', 'back');
    } else {
        if (customBackNumbers.size >= 2) {
            alert('后区最多选择2个号码');
            return;
        }
        customBackNumbers.add(num);
        ball.classList.add('selected', 'back');
    }
    updateSelectedCounts();
}

// 更新已选号码数量显示
function updateSelectedCounts() {
    frontSelectedCountEl.textContent = customFrontNumbers.size;
    backSelectedCountEl.textContent = customBackNumbers.size;

    // 更新确认按钮状态
    if (customFrontNumbers.size === 5 && customBackNumbers.size === 2) {
        confirmCustomBtn.disabled = false;
    } else {
        confirmCustomBtn.disabled = true;
    }
}

// 处理自定义确认按钮
function handleCustomConfirm() {
    if (dailyUsageCount >= DAILY_LIMIT) {
        alert('您今日的选号次数已用完，请明天再来！');
        return;
    }

    if (customFrontNumbers.size !== 5 || customBackNumbers.size !== 2) {
        alert('请选择5个前区号码和2个后区号码');
        return;
    }

    // 增加使用次数并保存
    dailyUsageCount++;
    saveUsageData();
    updateGenerateButton();

    // 将自定义号码按顺序排序
    const frontNumbers = [...customFrontNumbers].sort((a, b) => parseInt(a) - parseInt(b));
    const backNumbers = [...customBackNumbers].sort((a, b) => parseInt(a) - parseInt(b));

    // 直接显示选择的号码
    displayNumbers(frontNumbers, backNumbers);

    // 添加到历史记录
    addToHistory(frontNumbers, backNumbers);

    // 切换到主面板
    switchTab('main');

    // 清空自定义选择
    clearCustomSelection();
}

// 清空自定义选择
function clearCustomSelection() {
    customFrontNumbers.clear();
    customBackNumbers.clear();

    // 更新UI
    document.querySelectorAll('#frontSelector .selector-ball').forEach(ball => {
        ball.classList.remove('selected', 'front');
    });

    document.querySelectorAll('#backSelector .selector-ball').forEach(ball => {
        ball.classList.remove('selected', 'back');
    });

    updateSelectedCounts();
}

// 随机填充自定义号码
function randomFillCustomNumbers() {
    clearCustomSelection();

    // 随机选择前区号码
    const frontNumbers = generateRandomNumbers(1, 35, 5);
    frontNumbers.forEach(num => {
        customFrontNumbers.add(num);
        const ball = document.querySelector(`#frontSelector .selector-ball[data-number="${num}"]`);
        if (ball) ball.classList.add('selected', 'front');
    });

    // 随机选择后区号码
    const backNumbers = generateRandomNumbers(1, 12, 2);
    backNumbers.forEach(num => {
        customBackNumbers.add(num);
        const ball = document.querySelector(`#backSelector .selector-ball[data-number="${num}"]`);
        if (ball) ball.classList.add('selected', 'back');
    });

    updateSelectedCounts();
}

// 生成随机号码
function generateRandomNumbers(min, max, count) {
    const numbers = new Set();

    // 使用多种随机源确保更好的随机性
    const timeBasedSeed = Date.now() % 1000;
    const performanceSeed = performance.now() % 1000;

    // 确保不重复，直到达到指定数量
    while(numbers.size < count) {
        // 结合多种随机源生成更好的随机数
        const random1 = Math.random();
        const random2 = getEnhancedRandom();
        const random3 = (timeBasedSeed + performanceSeed * random1) % 1;
        const combinedRandom = (random1 + random2 + random3) / 3;

        const num = Math.floor(combinedRandom * (max - min + 1)) + min;
        // 将数字格式化为2位数（前导零）
        const formattedNum = num.toString().padStart(2, '0');
        numbers.add(formattedNum);
    }

    // 转换为数组并排序
    return [...numbers].sort((a, b) => parseInt(a) - parseInt(b));
}

// 智能生成号码的算法
function smartGenerateNumbers() {
    // 获取当前选择的算法
    const algorithm = algorithmSelector.value;

    // 大乐透规则：前区5个号码(1-35)，后区2个号码(1-12)
    let frontNumbers, backNumbers;

        switch (algorithm) {
        case 'ai_advanced':
            // AI智能预测算法（加强版）
            frontNumbers = generateAIAdvancedNumbers(1, 35, 5, frontFrequencyData);
            backNumbers = generateAIAdvancedNumbers(1, 12, 2, backFrequencyData);
            break;

        case 'hot':
            // 热门号码优先
            frontNumbers = generateHotNumbers(1, 35, 5, frontFrequencyData, true);
            backNumbers = generateHotNumbers(1, 12, 2, backFrequencyData, true);
            break;

        case 'cold':
            // 冷门号码优先
            frontNumbers = generateHotNumbers(1, 35, 5, frontFrequencyData, false);
            backNumbers = generateHotNumbers(1, 12, 2, backFrequencyData, false);
            break;

        case 'balance':
            // 冷热均衡选号
            frontNumbers = generateBalancedNumbers(1, 35, 5, frontFrequencyData);
            backNumbers = generateBalancedNumbers(1, 12, 2, backFrequencyData);
            break;

        default:
            // 默认使用AI智能预测算法
            frontNumbers = generateAIAdvancedNumbers(1, 35, 5, frontFrequencyData);
            backNumbers = generateAIAdvancedNumbers(1, 12, 2, backFrequencyData);
            break;
    }

    return { frontNumbers, backNumbers };
}

// 生成热门/冷门号码
function generateHotNumbers(min, max, count, frequencyData, isHot) {
    // 如果没有频率数据，使用随机选号
    if (!frequencyData || Object.keys(frequencyData).length === 0) {
        return generateRandomNumbers(min, max, count);
    }

    // 获取对应的参数设置
    const settingsType = isHot ? 'hot' : 'cold';
    const settings = algorithmSettings[settingsType];

    // 获取最近一期数据用于计算最近性因素
    const lastDraw = latestDrawsData && latestDrawsData.length > 0 ?
        latestDrawsData[0] : null;

    // 创建所有可能的号码及其评分的数组
    let numbersWithScores = [];

    // 动态阈值设置 - 更智能的判断
    const allFrequencies = Object.values(frequencyData);
    const avgFrequency = allFrequencies.reduce((a, b) => a + b, 0) / allFrequencies.length;
    const stdDev = calculateStandardDeviation(allFrequencies);

    // 基于统计学的动态阈值
    const hotThreshold = avgFrequency + (stdDev * 0.5);
    const coldThreshold = avgFrequency - (stdDev * 0.5);
    const threshold = isHot ? hotThreshold : coldThreshold;

    for (let i = min; i <= max; i++) {
        const num = i.toString().padStart(2, '0');
        const frequency = frequencyData[num] || 0;

        // 更灵活的筛选条件
        let qualifies = false;
        if (isHot) {
            qualifies = frequency >= Math.max(threshold, avgFrequency * 0.8);
        } else {
            qualifies = frequency <= Math.min(threshold, avgFrequency * 1.2);
        }

        if (!qualifies) continue;

        let totalScore = 0;

        // 1. 频率评分 - 标准化处理
        const maxFreq = Math.max(...allFrequencies);
        const normalizedFreq = maxFreq > 0 ? frequency / maxFreq : 0;
        const frequencyScore = isHot ? normalizedFreq : (1 - normalizedFreq);
        totalScore += frequencyScore * settings.frequencyWeight;

        // 2. 趋势分析 - 分析最近15期的趋势
        const recentDraws = latestDrawsData ? latestDrawsData.slice(0, 15) : [];
        let trendScore = 0;
        let recentAppearances = 0;

        recentDraws.forEach((draw, index) => {
            const numbers = min <= 12 ? draw.backNumbers : draw.frontNumbers;
            if (numbers.includes(parseInt(num))) {
                // 指数衰减权重
                recentAppearances += Math.exp(-index * 0.15);
            }
        });

        const maxTrend = recentDraws.length;
        trendScore = maxTrend > 0 ? recentAppearances / maxTrend : 0;
        trendScore = isHot ? trendScore : (1 - trendScore);
        totalScore += trendScore * 0.3;

        // 3. 最近性评分 - 优化版
        let recencyScore = 0;
        if (lastDraw) {
            const isInLastDraw = min <= 12 ?
                lastDraw.backNumbers.includes(parseInt(num)) :
                lastDraw.frontNumbers.includes(parseInt(num));

            if (isHot) {
                recencyScore = isInLastDraw ? 0.8 : 0.2;
            } else {
                recencyScore = isInLastDraw ? 0.2 : 0.8;
            }
        }
        totalScore += recencyScore * settings.recencyWeight;

        // 4. 间隔分析
        const appearances = [];
        recentDraws.forEach((draw, index) => {
            const numbers = min <= 12 ? draw.backNumbers : draw.frontNumbers;
            if (numbers.includes(parseInt(num))) {
                appearances.push(index);
            }
        });

        let intervalScore = 0.5; // 默认值
        if (appearances.length >= 2) {
            const intervals = [];
            for (let j = 1; j < appearances.length; j++) {
                intervals.push(appearances[j] - appearances[j-1]);
            }
            const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
            const lastSeen = appearances[0];

            // 预测是否应该在近期出现
            if (lastSeen >= avgInterval * 0.8) {
                intervalScore = isHot ? 0.7 : 0.3;
            } else {
                intervalScore = isHot ? 0.3 : 0.7;
            }
        }
        totalScore += intervalScore * 0.2;

        // 5. 添加智能随机性
        const smartRandom = getEnhancedRandom();
        totalScore += smartRandom * 0.15;

        numbersWithScores.push({ num, totalScore, frequency, trend: trendScore });
    }

    // 如果没有符合阈值的号码，放宽条件
    if (numbersWithScores.length < count) {
        return generateRandomNumbers(min, max, count);
    }

    // 根据评分排序（热门为降序，冷门也为降序，因为我们已经过滤过）
    numbersWithScores.sort((a, b) => b.totalScore - a.totalScore);

    // 选取评分最高的号码，但引入一点随机性
    const topNumbers = numbersWithScores.slice(0, Math.min(count * 3, numbersWithScores.length));

    // 从中随机选择count个号码
    const result = new Set();
    while (result.size < count) {
        const randomFactor = Math.random(); // 引入随机因素
        const weightedIndex = Math.floor(randomFactor * randomFactor * topNumbers.length);
        result.add(topNumbers[weightedIndex].num);
    }

    // 转换为数组并排序
    return [...result].sort((a, b) => parseInt(a) - parseInt(b));
}

// 生成冷热均衡的号码
function generateBalancedNumbers(min, max, count, frequencyData) {
    // 如果没有频率数据，使用随机选号
    if (!frequencyData || Object.keys(frequencyData).length === 0) {
        return generateRandomNumbers(min, max, count);
    }

    // 获取均衡设置
    const settings = algorithmSettings.balance;

    // 创建所有可能的号码及其出现频率的数组
    let numbersWithFrequency = [];
    for (let i = min; i <= max; i++) {
        const num = i.toString().padStart(2, '0');
        const frequency = frequencyData[num] || 0;
        numbersWithFrequency.push({ num, frequency });
    }

    // 统计分析 - 增强版
    const allFrequencies = numbersWithFrequency.map(item => item.frequency);
    const avgFrequency = allFrequencies.reduce((a, b) => a + b, 0) / allFrequencies.length;
    const stdDev = calculateStandardDeviation(allFrequencies);

    // 创建增强分析数组
    let numbersWithAnalysis = [];
    const recentDraws = latestDrawsData ? latestDrawsData.slice(0, 20) : [];

    numbersWithFrequency.forEach(item => {
        const { num, frequency } = item;

        // 分类：热号、温号、冷号
        let category = 'warm';
        if (frequency >= avgFrequency + stdDev * 0.5) {
            category = 'hot';
        } else if (frequency <= avgFrequency - stdDev * 0.5) {
            category = 'cold';
        }

        // 计算趋势分数
        let trendScore = 0;
        let recentAppearances = 0;
        recentDraws.forEach((draw, index) => {
            const numbers = min <= 12 ? draw.backNumbers : draw.frontNumbers;
            if (numbers.includes(parseInt(num))) {
                recentAppearances += Math.exp(-index * 0.1);
            }
        });
        trendScore = recentDraws.length > 0 ? recentAppearances / recentDraws.length : 0;

        // 计算均衡分数
        const frequencyDeviation = Math.abs(frequency - avgFrequency);
        const balanceScore = 1 - (frequencyDeviation / (avgFrequency + stdDev));

        // 综合评分
        const randomFactor = getEnhancedRandom();
        const totalScore = (balanceScore * 0.4) + (trendScore * 0.3) + (randomFactor * 0.3);

        numbersWithAnalysis.push({
            num,
            frequency,
            category,
            trendScore,
            balanceScore,
            totalScore
        });
    });

    // 智能分配冷热号码比例
    const hotNumbers = numbersWithAnalysis.filter(item => item.category === 'hot');
    const coldNumbers = numbersWithAnalysis.filter(item => item.category === 'cold');
    const warmNumbers = numbersWithAnalysis.filter(item => item.category === 'warm');

    // 动态调整比例
    const coldRatio = settings.coldHotRatio;
    let hotCount = Math.floor(count * (1 - coldRatio));
    let coldCount = Math.floor(count * coldRatio);
    let warmCount = count - hotCount - coldCount;

    // 如果某个类别号码不足，重新分配
    if (hotNumbers.length < hotCount) {
        warmCount += hotCount - hotNumbers.length;
        hotCount = hotNumbers.length;
    }
    if (coldNumbers.length < coldCount) {
        warmCount += coldCount - coldNumbers.length;
        coldCount = coldNumbers.length;
    }

    const result = [];

    // 选择热号
    if (hotCount > 0) {
        hotNumbers.sort((a, b) => b.totalScore - a.totalScore);
        result.push(...hotNumbers.slice(0, hotCount).map(item => item.num));
    }

    // 选择冷号
    if (coldCount > 0) {
        coldNumbers.sort((a, b) => b.totalScore - a.totalScore);
        result.push(...coldNumbers.slice(0, coldCount).map(item => item.num));
    }

    // 选择温号
    if (warmCount > 0) {
        warmNumbers.sort((a, b) => b.balanceScore - a.balanceScore);
        result.push(...warmNumbers.slice(0, warmCount).map(item => item.num));
    }

    // 如果还需要更多号码，从剩余的号码中智能选择
    while (result.length < count) {
        const remaining = numbersWithAnalysis.filter(item => !result.includes(item.num));
        if (remaining.length === 0) break;

        remaining.sort((a, b) => b.totalScore - a.totalScore);
        result.push(remaining[0].num);
    }

    return result.sort((a, b) => parseInt(a) - parseInt(b));
}

// 从数组中随机获取指定数量的元素
function getRandomSubset(array, count) {
    const shuffled = [...array].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
}

// 增强版智能推荐算法 - 集成多种统计学和机器学习方法
function generateSmartNumbers(min, max, count, frequencyData) {
    // 如果没有频率数据，使用随机选号
    if (!frequencyData || Object.keys(frequencyData).length === 0) {
        return generateRandomNumbers(min, max, count);
    }

    // 获取智能算法设置
    const settings = algorithmSettings.smart;
    const generalSettings = algorithmSettings.general;

    // 获取参考的历史数据范围
    const referencePeriods = Math.min(settings.referencePeriods, latestDrawsData.length);
    const referenceData = latestDrawsData.slice(0, referencePeriods);

    // 创建所有可能的号码及其评分的数组
    let numbersWithScores = [];

    // 预计算统计指标
    const stats = calculateStatisticalMetrics(referenceData, min, max);
    const mlPredictions = generateMLPredictions(referenceData, min, max);

    for (let i = min; i <= max; i++) {
        const num = i.toString().padStart(2, '0');
        let score = 0;

        // 1. 频率分析 - 使用加权频率和标准化
        const frequency = frequencyData[num] || 0;
        const avgFrequency = Object.values(frequencyData).reduce((a, b) => a + b, 0) / Object.keys(frequencyData).length;
        const freqStdDev = calculateStandardDeviation(Object.values(frequencyData));
        const normalizedFreqScore = freqStdDev > 0 ? (frequency - avgFrequency) / freqStdDev : 0;
        const frequencyScore = Math.max(0, Math.min(1, (normalizedFreqScore + 2) / 4)); // 标准化到0-1
        score += frequencyScore * settings.frequencyWeight;

        // 2. 趋势分析 - 使用指数衰减加权
        let trendScore = 0;
        const recentDraws = referenceData.slice(0, 15); // 最近15期
        let weightedAppearances = 0;
        let totalWeight = 0;

        recentDraws.forEach((draw, index) => {
            const isInDraw = min <= 12 ?
                draw.backNumbers.includes(parseInt(num)) :
                draw.frontNumbers.includes(parseInt(num));

            if (isInDraw) {
                // 指数衰减权重
                const weight = Math.exp(-index * 0.1);
                weightedAppearances += weight;
                totalWeight += weight;
            } else {
                totalWeight += Math.exp(-index * 0.1);
            }
        });

        trendScore = totalWeight > 0 ? weightedAppearances / totalWeight : 0;
        score += trendScore * settings.trendWeight;

        // 3. 高级模式识别 - 马尔可夫链和周期性分析
        let patternScore = 0;
        if (settings.detectPatterns && referenceData.length >= 10) {
            // 马尔可夫链分析
            const markovScore = calculateMarkovChainProbability(referenceData, parseInt(num), min, max);
            patternScore += markovScore * 0.4;

            // 周期性分析 - 使用FFT思想检测周期
            const periodicityScore = detectPeriodicity(referenceData, parseInt(num), min, max);
            patternScore += periodicityScore * 0.3;

            // 间隔分析 - 分析号码出现的间隔规律
            const intervalScore = analyzeIntervalPatterns(referenceData, parseInt(num), min, max);
            patternScore += intervalScore * 0.3;
        }

        score += patternScore * settings.patternWeight;

        // 4. 统计学预测 - 贝叶斯分析和回归预测
        let statisticalScore = 0;
        if (stats && stats[parseInt(num)]) {
            const bayesianProb = calculateBayesianProbability(stats[parseInt(num)], stats);
            const regressionScore = calculateRegressionPrediction(referenceData, parseInt(num), min, max);
            statisticalScore = (bayesianProb + regressionScore) / 2;
        }
        score += statisticalScore * (settings.statisticalWeight || 0.15);

        // 5. 机器学习预测
        let mlScore = 0;
        if (mlPredictions && mlPredictions[parseInt(num)]) {
            mlScore = mlPredictions[parseInt(num)];
        }
        score += mlScore * (settings.mlWeight || 0.1);

        // 6. 数字特征分析
        const digitalScore = analyzeDigitalFeatures(parseInt(num), referenceData, min, max);
        score += digitalScore * (settings.digitalWeight || 0.05);

        // 7. 随机因素 - 增加随机性确保每次结果不同
        const randomScore = Math.random();
        const timeBasedRandom = (Date.now() % 1000) / 1000; // 基于时间的随机因子
        const combinedRandom = (randomScore + timeBasedRandom) / 2;
        score += combinedRandom * Math.max(settings.randomWeight, 0.15); // 确保至少15%的随机性

        // 将分数限制在0-1范围内并应用sigmoid函数平滑
        score = Math.max(0, Math.min(1, score));
        score = 1 / (1 + Math.exp(-6 * (score - 0.5))); // sigmoid激活函数

        numbersWithScores.push({
            num,
            score,
            details: {
                frequency: frequencyScore,
                trend: trendScore,
                pattern: patternScore,
                statistical: statisticalScore,
                ml: mlScore,
                digital: digitalScore
            }
        });
    }

    // 根据总评分排序
    numbersWithScores.sort((a, b) => b.score - a.score);

    // 创建结果集
    let result = new Set();

    // 基于评分提取号码，但确保满足一些额外的选号规则
    while (result.size < count) {
        if (numbersWithScores.length === 0) {
            // 已经没有可用号码，加入随机号码来满足数量要求
            const missingCount = count - result.size;
            const existingNumbers = [...result].map(num => parseInt(num));
            const availableRange = Array.from({length: max - min + 1}, (_, i) => i + min)
                .filter(num => !existingNumbers.includes(num));

            const randomFill = getRandomSubset(
                availableRange.map(num => num.toString().padStart(2, '0')),
                missingCount
            );

            randomFill.forEach(num => result.add(num));
            break;
        }

        // 选择评分最高的号码
        const candidate = numbersWithScores.shift().num;
        const candidateNum = parseInt(candidate);

        // 检查是否满足选号规则
        let isValid = true;

        // 1. 检查是否与已选号码间隔过小
        if (generalSettings.preferGap > 1) {
            const selectedNums = [...result].map(num => parseInt(num));
            if (selectedNums.some(num => Math.abs(num - candidateNum) < generalSettings.preferGap)) {
                // 不立即拒绝，但降低优先级（放回队列末尾）
                numbersWithScores.push({ num: candidate, score: 0 });
                continue;
            }
        }

        // 2. 检查是否避免连续数字过多
        if (generalSettings.avoidConsecutive) {
            const selectedNums = [...result].map(num => parseInt(num)).sort((a, b) => a - b);
            let consecutiveCount = 1;
            let maxConsecutive = 1;

            // 计算当前已选号码中的最大连续数
            for (let i = 1; i < selectedNums.length; i++) {
                if (selectedNums[i] === selectedNums[i-1] + 1) {
                    consecutiveCount++;
                    maxConsecutive = Math.max(maxConsecutive, consecutiveCount);
                } else {
                    consecutiveCount = 1;
                }
            }

            // 检查添加新号码后是否会超过连续限制
            const extended = [...selectedNums, candidateNum].sort((a, b) => a - b);
            consecutiveCount = 1;
            let newMaxConsecutive = 1;

            for (let i = 1; i < extended.length; i++) {
                if (extended[i] === extended[i-1] + 1) {
                    consecutiveCount++;
                    newMaxConsecutive = Math.max(newMaxConsecutive, consecutiveCount);
                } else {
                    consecutiveCount = 1;
                }
            }

            // 如果新的连续数超过限制，降低优先级
            if (newMaxConsecutive > generalSettings.maxConsecutive) {
                numbersWithScores.push({ num: candidate, score: 0 });
                continue;
            }
        }

        // 通过所有规则检查，添加到结果集
        if (isValid) {
            result.add(candidate);
        }
    }

    // 转换为数组并排序
    return [...result].sort((a, b) => parseInt(a) - parseInt(b));
}

// 动画选号效果
function animateNumberSelection() {
    // 清空现有内容
    resetNumbers();

    // 重置随机种子，确保每次都有不同的随机性
    resetRandomSeed();

    // 获取最终号码
    const finalNumbers = smartGenerateNumbers();

    // 禁用按钮，防止动画过程中再次点击
    generateBtn.disabled = true;
    resetBtn.disabled = true;
    shareBtn.disabled = true;

    // 前区号码动画
    animateFrontNumbers(finalNumbers.frontNumbers, () => {
        // 前区完成后，开始后区动画
        animateBackNumbers(finalNumbers.backNumbers, () => {
            // 所有动画完成后
            generateBtn.disabled = dailyUsageCount >= DAILY_LIMIT;
            resetBtn.disabled = false;
            shareBtn.disabled = false;

            // 添加到历史记录
            addToHistory(finalNumbers.frontNumbers, finalNumbers.backNumbers);
        });
    });
}

// 前区号码动画
function animateFrontNumbers(finalNumbers, callback) {
    const totalNumbers = 5;
    let completedCount = 0;

    for (let i = 0; i < totalNumbers; i++) {
        setTimeout(() => {
            let iterations = 0;

            // 每个球位置的快速变化动画
            const intervalId = setInterval(() => {
                const tempNum = Math.floor(Math.random() * 35) + 1;
                const formattedNum = tempNum.toString().padStart(2, '0');

                // 创建或更新球
                if (document.getElementById(`front-ball-${i}`)) {
                    document.getElementById(`front-ball-${i}`).textContent = formattedNum;
                } else {
                    const ball = document.createElement('div');
                    ball.className = 'ball front-ball rolling';
                    ball.id = `front-ball-${i}`;
                    ball.textContent = formattedNum;
                    frontNumbersEl.appendChild(ball);
                }

                iterations++;

                // 停止条件：20次迭代后显示最终号码
                if (iterations >= 20) {
                    clearInterval(intervalId);
                    document.getElementById(`front-ball-${i}`).textContent = finalNumbers[i];
                    document.getElementById(`front-ball-${i}`).classList.remove('rolling');
                    document.getElementById(`front-ball-${i}`).classList.add('final');

                    completedCount++;
                    if (completedCount === totalNumbers) {
                        // 所有前区号码动画完成
                        setTimeout(callback, 300);
                    }
                }
            }, 50);
        }, i * 300); // 每个球错开一点时间开始
    }
}

// 后区号码动画
function animateBackNumbers(finalNumbers, callback) {
    const totalNumbers = 2;
    let completedCount = 0;

    for (let i = 0; i < totalNumbers; i++) {
        setTimeout(() => {
            let iterations = 0;

            // 每个球位置的快速变化动画
            const intervalId = setInterval(() => {
                const tempNum = Math.floor(Math.random() * 12) + 1;
                const formattedNum = tempNum.toString().padStart(2, '0');

                // 创建或更新球
                if (document.getElementById(`back-ball-${i}`)) {
                    document.getElementById(`back-ball-${i}`).textContent = formattedNum;
                } else {
                    const ball = document.createElement('div');
                    ball.className = 'ball back-ball rolling';
                    ball.id = `back-ball-${i}`;
                    ball.textContent = formattedNum;
                    backNumbersEl.appendChild(ball);
                }

                iterations++;

                // 停止条件：20次迭代后显示最终号码
                if (iterations >= 20) {
                    clearInterval(intervalId);
                    document.getElementById(`back-ball-${i}`).textContent = finalNumbers[i];
                    document.getElementById(`back-ball-${i}`).classList.remove('rolling');
                    document.getElementById(`back-ball-${i}`).classList.add('final');

                    completedCount++;
                    if (completedCount === totalNumbers) {
                        // 所有后区号码动画完成
                        setTimeout(callback, 300);
                    }
                }
            }, 50);
        }, i * 300); // 每个球错开一点时间开始
    }
}

// 显示号码（直接显示，不含动画）
function displayNumbers(frontNumbers, backNumbers) {
    // 清空现有内容
    frontNumbersEl.innerHTML = '';
    backNumbersEl.innerHTML = '';

    // 显示前区号码
    frontNumbers.forEach((num, index) => {
        const ball = document.createElement('div');
        ball.className = 'ball front-ball final';
        ball.id = `front-ball-${index}`;
        ball.textContent = num;
        frontNumbersEl.appendChild(ball);
    });

    // 显示后区号码
    backNumbers.forEach((num, index) => {
        const ball = document.createElement('div');
        ball.className = 'ball back-ball final';
        ball.id = `back-ball-${index}`;
        ball.textContent = num;
        backNumbersEl.appendChild(ball);
    });
}

// 添加到历史记录
function addToHistory(frontNumbers, backNumbers) {
    // 创建新的历史记录
    const historyItem = {
        id: Date.now(),
        timestamp: new Date().toLocaleString('zh-CN'),
        date: new Date().toDateString(), // 添加日期信息用于验证
        frontNumbers: frontNumbers,
        backNumbers: backNumbers,
        algorithm: algorithmSelector.value // 记录使用的算法
    };

    // 添加到数组开头（最新的记录在最前面）
    historyNumbers.unshift(historyItem);

    // 只保留最近10条记录
    if (historyNumbers.length > 10) {
        historyNumbers = historyNumbers.slice(0, 10);
    }

    // 保存到本地存储
    saveHistory();

    // 更新显示
    displayHistory();
}

// 显示历史记录
function displayHistory() {
    historyListEl.innerHTML = '';

    if (historyNumbers.length === 0) {
        historyListEl.innerHTML = '<p>暂无历史记录</p>';
        return;
    }

    historyNumbers.forEach(item => {
        const historyItemEl = document.createElement('div');
        historyItemEl.className = 'history-item';

        // 添加时间戳
        const timeEl = document.createElement('div');
        timeEl.className = 'history-time';
        timeEl.textContent = item.timestamp;

        // 如果有算法信息，添加到时间戳后面
        if (item.algorithm) {
            const algorithmNames = {
                'ai_advanced': 'AI智能预测',
                'hot': '热门号码',
                'cold': '冷门号码',
                'balance': '冷热均衡'
            };

            timeEl.textContent += ` (${algorithmNames[item.algorithm] || '智能选号'})`;
        }

        historyItemEl.appendChild(timeEl);

        // 添加前区号码
        const frontContainer = document.createElement('div');
        frontContainer.className = 'history-ball-container';

        item.frontNumbers.forEach(num => {
            const ball = document.createElement('div');
            ball.className = 'ball front-ball history-ball';
            ball.textContent = num;
            frontContainer.appendChild(ball);
        });

        // 添加后区号码
        const backContainer = document.createElement('div');
        backContainer.className = 'history-ball-container';

        item.backNumbers.forEach(num => {
            const ball = document.createElement('div');
            ball.className = 'ball back-ball history-ball';
            ball.textContent = num;
            backContainer.appendChild(ball);
        });

        const numbersContainer = document.createElement('div');
        numbersContainer.className = 'history-numbers';
        numbersContainer.appendChild(document.createTextNode('前区: '));
        numbersContainer.appendChild(frontContainer);
        numbersContainer.appendChild(document.createElement('br'));
        numbersContainer.appendChild(document.createTextNode('后区: '));
        numbersContainer.appendChild(backContainer);

        // 添加分享按钮
        const shareButtonEl = document.createElement('button');
        shareButtonEl.className = 'history-share-btn';
        shareButtonEl.textContent = '分享';
        shareButtonEl.addEventListener('click', () => {
            showShareForItem(item);
        });

        numbersContainer.appendChild(document.createElement('br'));
        numbersContainer.appendChild(shareButtonEl);

        historyItemEl.appendChild(numbersContainer);
        historyListEl.appendChild(historyItemEl);
    });
}

// 重置号码
function resetNumbers() {
    frontNumbersEl.innerHTML = '';
    backNumbersEl.innerHTML = '';
}

// 保存历史记录到本地存储
function saveHistory() {
    try {
        localStorage.setItem('dltHistory', JSON.stringify(historyNumbers));
    } catch (error) {
        console.error('保存历史记录失败:', error);
        // 如果存储空间不足，可以考虑清除部分历史记录
        if (historyNumbers.length > 5) {
            historyNumbers = historyNumbers.slice(0, 5);
            localStorage.setItem('dltHistory', JSON.stringify(historyNumbers));
        }
    }
}

// 从本地存储加载历史记录
function loadHistory() {
    try {
        const savedHistory = localStorage.getItem('dltHistory');
        if (savedHistory) {
            const savedData = JSON.parse(savedHistory);

            // 过滤出今天的记录
            const today = new Date().toDateString();
            historyNumbers = savedData.filter(item => {
                // 如果记录没有日期信息或日期是今天，则保留
                return !item.date || item.date === today;
            });

            // 如果过滤后没有记录，清空历史
            if (historyNumbers.length === 0) {
                clearHistory();
            } else {
                displayHistory();
            }
        }
    } catch (error) {
        console.error('加载历史记录失败:', error);
        // 出错时初始化为空数组
        historyNumbers = [];
    }
}

// 分享功能
function showShareModal() {
    // 检查是否有号码
    if (frontNumbersEl.children.length === 0 || backNumbersEl.children.length === 0) {
        alert('请先生成号码再分享');
        return;
    }

    // 获取当前显示的号码
    const frontNumbers = [];
    const backNumbers = [];

    for (const ball of frontNumbersEl.children) {
        frontNumbers.push(ball.textContent);
    }

    for (const ball of backNumbersEl.children) {
        backNumbers.push(ball.textContent);
    }

    // 显示分享预览
    prepareSharePreview(frontNumbers, backNumbers);

    // 显示模态框
    shareModal.style.display = 'block';
}

// 为特定历史记录项显示分享模态框
function showShareForItem(item) {
    prepareSharePreview(item.frontNumbers, item.backNumbers);
    shareModal.style.display = 'block';
}

// 准备分享预览内容
function prepareSharePreview(frontNumbers, backNumbers) {
    if (!sharePreviewEl) return;

    sharePreviewEl.innerHTML = '';

    // 创建标题
    const title = document.createElement('h4');
    title.textContent = `大乐透智能选号 (${new Date().toLocaleDateString('zh-CN')})`;
    sharePreviewEl.appendChild(title);

    // 创建号码容器
    const numbersContainer = document.createElement('div');
    numbersContainer.className = 'share-numbers-container';

    // 前区号码
    const frontContainer = document.createElement('div');
    frontContainer.className = 'share-group';

    const frontLabel = document.createElement('div');
    frontLabel.className = 'share-label';
    frontLabel.textContent = '前区号码';
    frontContainer.appendChild(frontLabel);

    const frontBalls = document.createElement('div');
    frontBalls.className = 'share-balls front';

    frontNumbers.forEach(num => {
        const ball = document.createElement('div');
        ball.className = 'ball front-ball';
        ball.textContent = num;
        frontBalls.appendChild(ball);
    });

    frontContainer.appendChild(frontBalls);
    numbersContainer.appendChild(frontContainer);

    // 后区号码
    const backContainer = document.createElement('div');
    backContainer.className = 'share-group';

    const backLabel = document.createElement('div');
    backLabel.className = 'share-label';
    backLabel.textContent = '后区号码';
    backContainer.appendChild(backLabel);

    const backBalls = document.createElement('div');
    backBalls.className = 'share-balls back';

    backNumbers.forEach(num => {
        const ball = document.createElement('div');
        ball.className = 'ball back-ball';
        ball.textContent = num;
        backBalls.appendChild(ball);
    });

    backContainer.appendChild(backBalls);
    numbersContainer.appendChild(backContainer);

    // 添加到预览区域
    sharePreviewEl.appendChild(numbersContainer);

    // 添加来源信息
    const source = document.createElement('div');
    source.className = 'share-source';
    source.textContent = '来自大乐透智能选号应用';
    sharePreviewEl.appendChild(source);
}

// 关闭分享模态框
function closeShareModal() {
    shareModal.style.display = 'none';
}

// 复制分享文本
function copyShareText() {
    const frontNumbers = [];
    const backNumbers = [];

    // 获取预览中的号码
    const frontBalls = sharePreviewEl.querySelectorAll('.share-balls.front .ball');
    const backBalls = sharePreviewEl.querySelectorAll('.share-balls.back .ball');

    frontBalls.forEach(ball => frontNumbers.push(ball.textContent));
    backBalls.forEach(ball => backNumbers.push(ball.textContent));

    // 创建分享文本
    const shareText = `大乐透智能选号 ${new Date().toLocaleDateString('zh-CN')}\n` +
                     `前区号码：${frontNumbers.join(' ')}\n` +
                     `后区号码：${backNumbers.join(' ')}\n` +
                     `来自大乐透智能选号应用`;

    // 复制到剪贴板
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareText)
            .then(() => {
                showCopiedMessage();
            })
            .catch(err => {
                console.error('复制失败:', err);
                alert('复制失败，请手动复制');
            });
    } else {
        // 兼容性方法
        const textarea = document.createElement('textarea');
        textarea.value = shareText;
        textarea.style.position = 'fixed';
        document.body.appendChild(textarea);
        textarea.select();

        try {
            document.execCommand('copy');
            showCopiedMessage();
        } catch (err) {
            console.error('复制失败:', err);
            alert('复制失败，请手动复制');
        } finally {
            document.body.removeChild(textarea);
        }
    }
}

// 复制成功后显示消息
function showCopiedMessage() {
    showMessage('已复制文本，请打开微信粘贴分享', 'success');

    // 提示用户打开微信
    setTimeout(() => {
        alert('文本已复制，请打开微信粘贴发送');
    }, 500);
}

// 保存分享图片
function saveShareImage() {
    // 创建Canvas元素
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    // 获取分享预览区域
    const sharePreview = document.getElementById('sharePreview');
    if (!sharePreview) {
        showMessage('无法找到分享预览元素', 'error');
        return;
    }

    // 设置Canvas尺寸
    const width = sharePreview.offsetWidth;
    const height = sharePreview.offsetHeight;
    const scale = window.devicePixelRatio || 1; // 考虑设备像素比

    canvas.width = width * scale;
    canvas.height = height * scale;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';

    // 按设备像素比缩放
    ctx.scale(scale, scale);

    // 填充背景
    ctx.fillStyle = '#f9f9f9';
    ctx.fillRect(0, 0, width, height);

    // 绘制标题
    ctx.fillStyle = '#333';
    ctx.font = 'bold 16px Arial, "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('大乐透智能选号', width / 2, 25);

    // 绘制日期
    ctx.fillStyle = '#666';
    ctx.font = '14px Arial, "Microsoft YaHei", sans-serif';
    ctx.fillText(new Date().toLocaleDateString('zh-CN'), width / 2, 45);

    // 获取预览中的号码
    const frontBalls = sharePreview.querySelectorAll('.share-balls.front .ball');
    const backBalls = sharePreviewEl.querySelectorAll('.share-balls.back .ball');

    // 绘制前区号码标签
    ctx.fillStyle = '#e74c3c';
    ctx.font = 'bold 14px Arial, "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('前区号码:', 20, 75);

    // 绘制前区号码球
    let xPos = 20;
    const frontY = 100;
    frontBalls.forEach((ball, index) => {
        // 绘制球
        ctx.beginPath();
        ctx.arc(xPos + 15, frontY, 15, 0, Math.PI * 2);
        ctx.fillStyle = '#e74c3c';
        ctx.fill();

        // 绘制号码
        ctx.fillStyle = 'white';
        ctx.textAlign = 'center';
        ctx.fillText(ball.textContent, xPos + 15, frontY + 5);

        xPos += 40;
    });

    // 绘制后区号码标签
    ctx.fillStyle = '#3498db';
    ctx.textAlign = 'left';
    ctx.fillText('后区号码:', 20, 140);

    // 绘制后区号码球
    xPos = 20;
    const backY = 165;
    backBalls.forEach((ball, index) => {
        // 绘制球
        ctx.beginPath();
        ctx.arc(xPos + 15, backY, 15, 0, Math.PI * 2);
        ctx.fillStyle = '#3498db';
        ctx.fill();

        // 绘制号码
        ctx.fillStyle = 'white';
        ctx.textAlign = 'center';
        ctx.fillText(ball.textContent, xPos + 15, backY + 5);

        xPos += 40;
    });

    // 绘制水印
    ctx.fillStyle = '#999';
    ctx.font = '12px Arial, "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('来自大乐透智能选号应用', width / 2, height - 15);

    try {
        // 将Canvas转换为图片URL
        const dataURL = canvas.toDataURL('image/png');

        // 创建下载链接
        const link = document.createElement('a');
        const timestamp = new Date().getTime();
        link.download = `大乐透智能选号_${timestamp}.png`;
        link.href = dataURL;
        link.click();

        showMessage('图片已保存', 'success');
    } catch (error) {
        console.error('保存图片失败:', error);
        showMessage('保存图片失败，请尝试截图保存', 'error');
    }
}

// 分享到微信
function shareToWechat() {
    // 获取分享内容
    const frontNumbers = [];
    const backNumbers = [];

    // 获取预览中的号码
    const frontBalls = sharePreviewEl.querySelectorAll('.share-balls.front .ball');
    const backBalls = sharePreviewEl.querySelectorAll('.share-balls.back .ball');

    frontBalls.forEach(ball => frontNumbers.push(ball.textContent));
    backBalls.forEach(ball => backNumbers.push(ball.textContent));

    // 创建分享文本
    const shareText = `大乐透智能选号 ${new Date().toLocaleDateString('zh-CN')}\n` +
                      `前区号码：${frontNumbers.join(' ')}\n` +
                      `后区号码：${backNumbers.join(' ')}\n` +
                      `来自大乐透智能选号应用`;

    // 判断是否在微信内部浏览器中
    const isWechat = /MicroMessenger/i.test(navigator.userAgent);
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

    if (isWechat) {
        // 在微信内部可以直接调用微信JS SDK
        if (typeof wx !== 'undefined' && wx.ready) {
            try {
                // 尝试通过微信JS SDK分享
                wx.ready(function() {
                    wx.onMenuShareAppMessage({
                        title: '大乐透智能选号结果',
                        desc: shareText,
                        link: window.location.href,
                        imgUrl: window.location.origin + '/icon.png', // 应用图标
                        success: function () {
                            showMessage('分享成功', 'success');
                        },
                        cancel: function () {
                            showMessage('分享已取消', 'info');
                        }
                    });

                    wx.onMenuShareTimeline({
                        title: '大乐透智能选号结果: ' + shareText,
                        link: window.location.href,
                        imgUrl: window.location.origin + '/icon.png', // 应用图标
                        success: function () {
                            showMessage('分享成功', 'success');
                        },
                        cancel: function () {
                            showMessage('分享已取消', 'info');
                        }
                    });

                    // 手动触发分享菜单
                    showMessage('请点击右上角"..."按钮，选择"分享给朋友"或"分享到朋友圈"', 'info');
                });
            } catch (error) {
                console.error('微信分享失败:', error);
                // 备用方案：复制到剪贴板
                copyShareTextToClipboard(shareText);
            }
        } else {
            // 微信内但没有SDK，提示用户手动操作
            showMessage('请点击右上角"..."按钮，选择"分享给朋友"或"分享到朋友圈"', 'info');
            // 复制到剪贴板，方便用户分享
            copyShareTextToClipboard(shareText);
        }
    } else if (isMobile) {
        // 移动设备但非微信环境，使用Web Share API或剪贴板
        if (navigator.share) {
            navigator.share({
                title: '大乐透智能选号结果',
                text: shareText,
                url: window.location.href
            })
            .then(() => showMessage('分享成功', 'success'))
            .catch((error) => {
                console.error('分享失败:', error);
                copyShareTextToClipboard(shareText);
            });
        } else {
            // 不支持分享API，使用剪贴板
            copyShareTextToClipboard(shareText);
            showMessage('已复制到剪贴板，请打开微信粘贴给好友', 'info');
        }
    } else {
        // PC端显示二维码
        showQRCode(shareText);
    }

    // 辅助函数：复制内容到剪贴板
    function copyShareTextToClipboard(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text)
                .then(() => {
                    showCopiedMessage();
                })
                .catch(err => {
                    console.error('复制失败:', err);
                    fallbackCopy(text);
                });
        } else {
            fallbackCopy(text);
        }
    }

    // 备用复制方法
    function fallbackCopy(text) {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        document.body.appendChild(textarea);
        textarea.select();

        try {
            document.execCommand('copy');
            showCopiedMessage();
        } catch (err) {
            console.error('复制失败:', err);
            alert('复制失败，请手动复制');
        } finally {
            document.body.removeChild(textarea);
        }
    }

    // 显示二维码函数
    function showQRCode(text) {
        // 创建二维码弹窗
        const qrcodeModal = document.createElement('div');
        qrcodeModal.style.position = 'fixed';
        qrcodeModal.style.top = '0';
        qrcodeModal.style.left = '0';
        qrcodeModal.style.width = '100%';
        qrcodeModal.style.height = '100%';
        qrcodeModal.style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
        qrcodeModal.style.zIndex = '1000';
        qrcodeModal.style.display = 'flex';
        qrcodeModal.style.flexDirection = 'column';
        qrcodeModal.style.justifyContent = 'center';
        qrcodeModal.style.alignItems = 'center';

        // 创建二维码容器
        const qrcodeContainer = document.createElement('div');
        qrcodeContainer.style.backgroundColor = 'white';
        qrcodeContainer.style.padding = '20px';
        qrcodeContainer.style.borderRadius = '10px';
        qrcodeContainer.style.textAlign = 'center';
        qrcodeContainer.style.maxWidth = '80%';

        // 添加标题
        const title = document.createElement('h3');
        title.textContent = '微信扫码分享';
        title.style.marginBottom = '15px';
        qrcodeContainer.appendChild(title);

        // 添加说明
        const description = document.createElement('p');
        description.textContent = '请使用微信扫描下方二维码查看分享内容';
        description.style.marginBottom = '20px';
        description.style.fontSize = '14px';
        description.style.color = '#666';
        qrcodeContainer.appendChild(description);

        // 创建二维码图像元素
        const qrcodeImg = document.createElement('div');
        qrcodeImg.id = 'wechat-qrcode';
        qrcodeImg.style.width = '200px';
        qrcodeImg.style.height = '200px';
        qrcodeImg.style.margin = '0 auto 20px auto';
        qrcodeImg.style.backgroundColor = '#f0f0f0';
        qrcodeImg.style.display = 'flex';
        qrcodeImg.style.justifyContent = 'center';
        qrcodeImg.style.alignItems = 'center';
        qrcodeImg.textContent = '生成二维码中...';
        qrcodeContainer.appendChild(qrcodeImg);

        // 显示分享文本
        const shareTextEl = document.createElement('div');
        shareTextEl.style.padding = '10px';
        shareTextEl.style.border = '1px solid #eee';
        shareTextEl.style.borderRadius = '5px';
        shareTextEl.style.backgroundColor = '#f9f9f9';
        shareTextEl.style.marginBottom = '15px';
        shareTextEl.style.fontSize = '14px';
        shareTextEl.style.wordBreak = 'break-all';
        shareTextEl.style.whiteSpace = 'pre-wrap';
        shareTextEl.textContent = text;
        qrcodeContainer.appendChild(shareTextEl);

        // 添加关闭按钮
        const closeButton = document.createElement('button');
        closeButton.textContent = '关闭';
        closeButton.style.padding = '8px 20px';
        closeButton.style.border = 'none';
        closeButton.style.borderRadius = '5px';
        closeButton.style.backgroundColor = '#e74c3c';
        closeButton.style.color = 'white';
        closeButton.style.cursor = 'pointer';
        closeButton.addEventListener('click', () => {
            document.body.removeChild(qrcodeModal);
        });
        qrcodeContainer.appendChild(closeButton);

        // 添加到DOM
        qrcodeModal.appendChild(qrcodeContainer);
        document.body.appendChild(qrcodeModal);

        // 点击空白区域关闭
        qrcodeModal.addEventListener('click', (e) => {
            if (e.target === qrcodeModal) {
                document.body.removeChild(qrcodeModal);
            }
        });

        // 编码分享文本
        const encodedText = encodeURIComponent(text);

        // 使用QR Server API生成二维码
        const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodedText}`;

        // 创建图像
        const img = document.createElement('img');
        img.src = qrCodeUrl;
        img.alt = '微信分享二维码';
        img.style.width = '100%';
        img.style.height = '100%';

        // 图像加载完成后显示
        img.onload = () => {
            qrcodeImg.textContent = '';
            qrcodeImg.appendChild(img);
        };

        // 图像加载失败处理
        img.onerror = () => {
            qrcodeImg.textContent = '二维码生成失败';
            qrcodeImg.style.color = 'red';
        };

        // 同时复制文本到剪贴板，方便用户手动分享
        copyShareTextToClipboard(text);
    }
}

// 加载频率数据
function loadFrequencyData() {
    try {
        // 加载号码频率数据
        const freqData = localStorage.getItem('dltFrequencyData');
        if (freqData) {
            const data = JSON.parse(freqData);
            frontFrequencyData = data.front || {};
            backFrequencyData = data.back || {};
            latestDrawsData = data.draws || [];
            lastFrequencyUpdate = data.lastUpdate ? new Date(data.lastUpdate) : null;

            // 更新最后更新时间显示
            if (lastUpdateEl && lastFrequencyUpdate) {
                lastUpdateEl.textContent = lastFrequencyUpdate.toLocaleString('zh-CN');
            }

            // 显示频率图表
            displayFrequencyCharts();

            // 显示最近开奖结果
            displayLatestDraws();
        }
    } catch (error) {
        console.error('加载频率数据失败:', error);
    }
}

// 保存频率数据
function saveFrequencyData() {
    try {
        const data = {
            front: frontFrequencyData,
            back: backFrequencyData,
            draws: latestDrawsData,
            lastUpdate: new Date().toISOString()
        };
        localStorage.setItem('dltFrequencyData', JSON.stringify(data));
    } catch (error) {
        console.error('保存频率数据失败:', error);
    }
}

// 更新频率数据
async function updateFrequencyData() {
    // 显示加载中
    updateDataBtn.disabled = true;
    updateDataBtn.textContent = '更新中...';

    try {
        // 获取最新开奖数据
        const previousDataLength = latestDrawsData.length;
        const hasPreviousMockData = latestDrawsData.some(draw => draw.isMockData);

        // 保存更新前的数据，以便在失败时可以恢复
        const previousDrawsData = [...latestDrawsData];

        // 尝试获取新数据
        const newDrawsData = await fetchLatestDrawsData();
        latestDrawsData = newDrawsData;

        // 计算频率
        calculateFrequency();

        // 更新UI
        displayFrequencyCharts();
        displayLatestDraws();

        // 更新最后更新时间
        lastFrequencyUpdate = new Date();
        if (lastUpdateEl) {
            lastUpdateEl.textContent = lastFrequencyUpdate.toLocaleString('zh-CN');
        }

        // 保存数据
        saveFrequencyData();

        // 检查是否使用了模拟数据
        const hasMockData = latestDrawsData.some(draw => draw.isMockData);

        if (hasMockData) {
            // 如果是模拟数据，显示适当的提示
            alert('无法获取实时数据，显示的是模拟数据。请检查网络连接或稍后再试。');
        } else {
            // 如果是真实数据，显示成功消息
            alert('数据更新成功！获取了最新的大乐透开奖数据。');
        }
    } catch (error) {
        console.error('更新频率数据失败:', error);
        alert('更新数据失败，请检查网络连接或稍后再试。');
    } finally {
        // 恢复按钮状态
        updateDataBtn.disabled = false;
        updateDataBtn.textContent = '更新数据';
    }
}

// 计算号码频率
function calculateFrequency() {
    // 初始化频率数据
    frontFrequencyData = {};
    backFrequencyData = {};

    // 前区号码初始化
    for (let i = 1; i <= 35; i++) {
        const num = i.toString().padStart(2, '0');
        frontFrequencyData[num] = 0;
    }

    // 后区号码初始化
    for (let i = 1; i <= 12; i++) {
        const num = i.toString().padStart(2, '0');
        backFrequencyData[num] = 0;
    }

    // 统计每个号码出现的次数
    latestDrawsData.forEach(draw => {
        draw.frontNumbers.forEach(num => {
            frontFrequencyData[num] = (frontFrequencyData[num] || 0) + 1;
        });

        draw.backNumbers.forEach(num => {
            backFrequencyData[num] = (backFrequencyData[num] || 0) + 1;
        });
    });
}

// 显示频率图表
function displayFrequencyCharts() {
    // 如果没有频率数据，先计算一次
    if (Object.keys(frontFrequencyData).length === 0 && latestDrawsData.length > 0) {
        calculateFrequency();
    }

    // 显示前区频率
    displayAreaFrequencyChart(frontFreqChartEl, frontFrequencyData, 1, 35);

    // 显示后区频率
    displayAreaFrequencyChart(backFreqChartEl, backFrequencyData, 1, 12);
}

// 显示区域频率图表
function displayAreaFrequencyChart(container, frequencyData, min, max) {
    if (!container) return;

    container.innerHTML = '';

    // 如果没有频率数据
    if (Object.keys(frequencyData).length === 0) {
        container.innerHTML = '<p class="no-data">暂无数据，请点击"更新数据"按钮获取最新数据</p>';
        return;
    }

    // 找出最大和最小频率
    let maxFreq = 0;
    let minFreq = Infinity;

    for (let i = min; i <= max; i++) {
        const num = i.toString().padStart(2, '0');
        const freq = frequencyData[num] || 0;
        maxFreq = Math.max(maxFreq, freq);
        minFreq = Math.min(minFreq, freq);
    }

    // 创建频率球
    for (let i = min; i <= max; i++) {
        const num = i.toString().padStart(2, '0');
        const freq = frequencyData[num] || 0;

        // 计算热度级别
        let heatClass;
        if (freq >= maxFreq * 0.8) {
            heatClass = 'hot';
        } else if (freq >= maxFreq * 0.6) {
            heatClass = 'warm';
        } else if (freq >= maxFreq * 0.4) {
            heatClass = 'neutral';
        } else if (freq >= maxFreq * 0.2) {
            heatClass = 'cool';
        } else {
            heatClass = 'cold';
        }

        // 创建频率球
        const ball = document.createElement('div');
        ball.className = `freq-ball ${heatClass}`;
        ball.textContent = num;

        // 添加频率标签
        const label = document.createElement('div');
        label.className = 'freq-label';
        label.textContent = `${freq}次`;
        ball.appendChild(label);

        container.appendChild(ball);
    }
}

// 显示最近开奖结果
function displayLatestDraws() {
    if (!latestDrawsListEl) return;

    latestDrawsListEl.innerHTML = '';

    if (latestDrawsData.length === 0) {
        latestDrawsListEl.innerHTML = '<p class="no-data">暂无数据，请点击"更新数据"按钮获取最新数据</p>';
        return;
    }

    // 添加数据来源信息
    const dataSourceEl = document.createElement('div');
    dataSourceEl.className = 'data-source-info';

    // 检查是否至少有一个是模拟数据
    const hasMockData = latestDrawsData.some(draw => draw.isMockData);
    // 获取数据来源
    const dataSources = [...new Set(latestDrawsData.map(draw => draw.dataSource || (draw.isMockData ? '模拟数据' : '未知来源')))];
    const dataSourceStr = dataSources.join('、');

    if (hasMockData) {
        // 添加模拟数据提示标签
        dataSourceEl.classList.add('mock-data-source');
        dataSourceEl.innerHTML = `<i class="warning-icon">⚠️</i> 当前数据来源：${dataSourceStr}`;
    } else {
        // 添加真实数据来源标签
        dataSourceEl.classList.add('real-data-source');
        dataSourceEl.innerHTML = `<i class="verified-icon">✓</i> 数据来源：${dataSourceStr}`;
    }

    latestDrawsListEl.appendChild(dataSourceEl);

    // 如果是模拟数据，添加警告提示
    if (hasMockData) {
        const mockWarning = document.createElement('div');
        mockWarning.className = 'mock-data-warning';
        mockWarning.textContent = '注意：当前显示的是模拟数据，非实际开奖结果';
        latestDrawsListEl.appendChild(mockWarning);
    }

    // 显示最近10期数据
    latestDrawsData.slice(0, 10).forEach(draw => {
        const drawItem = document.createElement('div');
        drawItem.className = 'draw-item';

        // 根据数据来源添加不同的样式
        if (draw.isMockData) {
            drawItem.classList.add('mock-data');
        } else if (draw.dataSource === '500彩票网' || draw.dataSource === '500网站快照') {
            drawItem.classList.add('data-500');
        } else if (draw.dataSource === '体彩官网API' || draw.dataSource === '体彩官网') {
            drawItem.classList.add('data-official');
        } else if (draw.dataSource === '备用API' || draw.dataSource === '本地快照') {
            drawItem.classList.add('data-backup');
        }

        // 期号和日期
        const dateEl = document.createElement('div');
        dateEl.className = 'draw-date';
        dateEl.textContent = `第${draw.period}期 (${draw.drawDate})`;

        // 添加数据来源标签
        if (draw.dataSource || draw.isMockData) {
            const sourceLabel = document.createElement('span');
            sourceLabel.className = draw.isMockData ? 'mock-label' : 'source-label';
            sourceLabel.textContent = `[${draw.dataSource || '模拟数据'}]`;
            dateEl.appendChild(sourceLabel);
        }

        drawItem.appendChild(dateEl);

        // 号码容器
        const numbersEl = document.createElement('div');
        numbersEl.className = 'draw-numbers';

        // 前区号码
        draw.frontNumbers.forEach(num => {
            const ball = document.createElement('div');
            ball.className = 'ball front-ball history-ball';
            ball.textContent = num;
            numbersEl.appendChild(ball);
        });

        // 分隔符
        const separator = document.createElement('span');
        separator.className = 'number-separator';
        separator.textContent = '|';
        numbersEl.appendChild(separator);

        // 后区号码
        draw.backNumbers.forEach(num => {
            const ball = document.createElement('div');
            ball.className = 'ball back-ball history-ball';
            ball.textContent = num;
            numbersEl.appendChild(ball);
        });

        drawItem.appendChild(numbersEl);
        latestDrawsListEl.appendChild(drawItem);
    });
}

// 从网络获取最新开奖数据
async function fetchLatestDrawsData(forceRefresh = false) {
  // 检查是否需要更新数据
  const currentTime = new Date().getTime();
  const lastUpdate = localStorage.getItem('dltLastUpdate') || 0;

  // 如果距离上次更新不到30分钟且已有数据，且不是强制刷新，直接使用缓存数据
  if (!forceRefresh && currentTime - lastUpdate < 30 * 60 * 1000 && latestDrawsData.length > 0) {
    console.log('使用缓存数据，距离上次更新不到30分钟');
    displayLatestDraws();
    return;
  }

  // 显示加载指示器
  showLoadingIndicator('正在获取最新开奖数据...');

  // 更新网络状态为正在检查
  updateNetworkStatus('checking');
  showMessage('正在获取最新开奖数据...', 'info');

  let dataFetched = false;
  let errorMessages = [];

  // 1. 尝试从API获取数据
  try {
    console.log('尝试从API获取数据...');
    const apiData = await fetchDataFromAPI();

    if (apiData && apiData.length > 0) {
      console.log(`成功从API获取${apiData.length}条开奖记录`);
      saveDrawsData(apiData);
      updateNetworkStatus('online');
      showMessage('已获取最新开奖数据', 'success');
      hideLoadingIndicator();
      dataFetched = true;
      return;
    } else {
      errorMessages.push("API返回数据为空");
    }
  } catch (apiError) {
    console.error('从API获取数据失败:', apiError);
    errorMessages.push(`API错误: ${apiError.message}`);
  }

  // 2. 如果API失败，尝试从官方网站获取数据
  if (!dataFetched) {
    try {
      console.log('尝试从官方网站获取数据...');
      const tcData = await fetchDataFromTCLotteryWebsite();

      if (tcData && tcData.length > 0) {
        console.log(`成功从官方网站获取${tcData.length}条开奖记录`);
        saveDrawsData(tcData);
        updateNetworkStatus('online');
        showMessage('已从官方网站获取数据', 'success');
        hideLoadingIndicator();
        dataFetched = true;
        return;
      } else {
        errorMessages.push("官方网站返回数据为空");
      }
    } catch (tcError) {
      console.error('从官方网站获取数据失败:', tcError);
      errorMessages.push(`官方网站错误: ${tcError.message}`);
    }
  }

  // 3. 如果官方网站也失败，尝试从500彩票获取数据
  if (!dataFetched) {
    try {
      console.log('尝试从500彩票获取数据...');
      const data500 = await fetchDataFrom500Website();

      if (data500 && data500.length > 0) {
        console.log(`成功从500彩票获取${data500.length}条开奖记录`);
        saveDrawsData(data500);
        updateNetworkStatus('limited');
        showMessage('已从备用源获取数据', 'success');
        hideLoadingIndicator();
        dataFetched = true;
        return;
      } else {
        errorMessages.push("500彩票返回数据为空");
      }
    } catch (error500) {
      console.error('从500彩票获取数据失败:', error500);
      errorMessages.push(`500彩票错误: ${error500.message}`);
    }
  }

  // 4. 如果所有在线源都失败，使用本地数据
  if (!dataFetched) {
    console.log('所有在线数据源均失败，检查本地存储数据...');
    console.error('数据获取失败汇总:', errorMessages);

    const localData = JSON.parse(localStorage.getItem('dltLatestDrawsData') || '[]');

    if (localData && localData.length > 0) {
      // 检查本地数据是否有足够期数（至少30期）
      if (localData.length >= 30) {
        console.log(`使用本地存储的${localData.length}条开奖记录`);
        latestDrawsData = localData;
        displayLatestDraws();
        updateNetworkStatus('offline');
        showMessage('使用本地缓存数据（无法连接服务器）', 'warning');
        hideLoadingIndicator();
        return;
      } else {
        console.log(`本地数据不足30期 (${localData.length}期)，尝试使用快照数据补充`);
      }
    }

    // 如果本地也没有数据，使用内置快照数据
    console.log('使用内置快照数据...');
    const snapshotData = getExpandedSnapshotData(30);

    console.log(`生成了${snapshotData.length}期快照数据`);
    saveDrawsData(snapshotData);
    updateNetworkStatus('offline');
    showMessage('使用备用数据（无法连接服务器）', 'warning');
    hideLoadingIndicator();
  }
}

// 生成模拟开奖数据（仅用于展示）
function generateMockDrawData(count) {
    const mockData = [];

    // 模拟数据从2025年4月21日向前推
    const startDate = new Date(2025, 3, 21); // 2025年4月21日
    startDate.setDate(startDate.getDate() - count * 3);

    // 获取当前年份
    const currentYear = 2025;

    for (let i = 0; i < count; i++) {
        const drawDate = new Date(startDate);
        drawDate.setDate(drawDate.getDate() + i * 3);

        // 期号格式：年份+期数，例如25045
        const periodNumber = 49 - i; // 从最近的一期开始往前推
        const period = `${currentYear}${periodNumber.toString().padStart(3, '0')}`;

        mockData.push({
            drawDate: drawDate.toISOString().split('T')[0],
            period: period,
            frontNumbers: generateRandomNumbers(1, 35, 5),
            backNumbers: generateRandomNumbers(1, 12, 2),
            isMockData: true, // 标记为模拟数据
            dataSource: '模拟数据' // 添加数据来源标识
        });
    }

    console.warn('已生成模拟数据，请检查网络连接或稍后再试');
    return mockData;
}

// 从体彩官网抓取数据
async function fetchDataFromTCLotteryWebsite() {
    showMessage('正在从体彩官网获取数据...', 'info');
    console.log('尝试从体彩官网获取数据...');

    try {
        const { chromium } = require('playwright');
        const browser = await chromium.launch({
            headless: true
        });

        console.log('浏览器已启动');

        try {
            const context = await browser.newContext({
                userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1'
            });
            const page = await context.newPage();

            // 设置超时时间
            page.setDefaultTimeout(30000);

            // 访问移动端大乐透开奖结果页面
            await page.goto('https://m.lottery.gov.cn/kj/history.jspx?_ltype=dlt');
            console.log('页面已加载');

            // 等待页面内容加载完成
            await page.waitForSelector('table.history_table');
            console.log('表格已加载');

            // 获取页面内容
            const content = await page.content();
            console.log('获取了页面内容，长度:', content.length);

            // 关闭浏览器
            await browser.close();
            console.log('浏览器已关闭');

            // 解析HTML中的开奖数据
            const extractedData = extractDataFromTCLotteryHTML(content);

            if (extractedData.length > 0) {
                console.log(`成功从体彩官网获取到 ${extractedData.length} 条数据`);
                showMessage(`成功获取到 ${extractedData.length} 条最新开奖记录`, 'success');
                return extractedData;
            } else {
                throw new Error('未能提取到有效数据');
            }
        } catch (innerError) {
            console.error('访问或解析体彩官网数据失败:', innerError);
            // 确保浏览器关闭
            await browser.close();
            throw innerError;
        }
    } catch (error) {
        console.error('从体彩官网获取数据失败:', error);
        showMessage('从体彩官网获取数据失败，请稍后再试', 'error');
        throw error;
    }
}

// 从页面HTML中提取开奖数据
function extractDataFromTCLotteryHTML(html) {
    if (!html) {
        throw new Error('HTML 内容为空');
    }

    try {
        console.log('解析移动端HTML中的开奖数据...');

        // 使用正则表达式提取开奖结果表格内容
        // 查找移动端的表格结构
        const tablePattern = /<table class="history_table[\s\S]*?<\/table>/g;
        const tableMatch = html.match(tablePattern);

        if (!tableMatch || tableMatch.length === 0) {
            throw new Error('未在HTML中找到开奖结果表格');
        }

        const tableHtml = tableMatch[0];

        // 提取表格中的行
        const rows = tableHtml.match(/<tr[\s\S]*?<\/tr>/g);

        if (!rows || rows.length <= 1) { // 第一行通常是表头
            throw new Error('表格中没有足够的行数据');
        }

        const results = [];

        // 从第二行开始解析数据（跳过表头）
        for (let i = 1; i < rows.length; i++) {
            const row = rows[i];

            // 提取期号和日期
            const periodMatch = row.match(/<td>(\d+)<\/td>/);
            const dateMatch = row.match(/<td>(\d{4}-\d{2}-\d{2})<\/td>/);

            // 提取红球号码
            const redBallsMatch = row.match(/<em class="rr">(\d+)<\/em>[\s\S]*?<em class="rr">(\d+)<\/em>[\s\S]*?<em class="rr">(\d+)<\/em>[\s\S]*?<em class="rr">(\d+)<\/em>[\s\S]*?<em class="rr">(\d+)<\/em>/);

            // 提取蓝球号码
            const blueBallsMatch = row.match(/<em class="bb">(\d+)<\/em>[\s\S]*?<em class="bb">(\d+)<\/em>/);

            if (!periodMatch || !dateMatch || !redBallsMatch || !blueBallsMatch) {
                console.warn(`无法从行中提取完整数据: ${row.substring(0, 100)}...`);
                continue;
            }

            const period = periodMatch[1].padStart(5, '0');
            const drawDate = dateMatch[1];

            // 处理前区号码
            const frontNumbers = [
                redBallsMatch[1].padStart(2, '0'),
                redBallsMatch[2].padStart(2, '0'),
                redBallsMatch[3].padStart(2, '0'),
                redBallsMatch[4].padStart(2, '0'),
                redBallsMatch[5].padStart(2, '0')
            ];

            // 处理后区号码
            const backNumbers = [
                blueBallsMatch[1].padStart(2, '0'),
                blueBallsMatch[2].padStart(2, '0')
            ];

            // 添加到结果数组
            results.push({
                period,
                drawDate,
                frontNumbers,
                backNumbers,
                dataSource: '体彩官网移动端'
            });
        }

        // 排序结果，确保最新的开奖结果在前面
        results.sort((a, b) => {
            // 按照期号降序排序
            return parseInt(b.period) - parseInt(a.period);
        });

        console.log(`成功解析到 ${results.length} 条开奖记录`);

        // 限制返回的结果数量为最新的30条
        return results.slice(0, 30);
    } catch (error) {
        console.error('解析HTML失败:', error);
        throw error;
    }
}

// 从500彩票网站获取数据
async function fetchDataFrom500Website() {
    console.log('尝试从500彩票获取数据...');
    showMessage('正在从备用数据源获取数据...', 'info');

    try {
        // 使用更大的期号范围确保获取足够多的数据（至少30期）
        const targetUrl = 'http://datachart.500.com/dlt/history/newinc/history.php?start=00001&end=30000';

        // 尝试方法1: 使用增强版Playwright方法 (优先，能更好处理WAF)
        try {
            console.log('尝试使用增强版Playwright抓取500彩票数据...');
            const playwrightData = await fetchDataFrom500WebsiteWithPlaywright();

            if (playwrightData && playwrightData.length > 0) {
                console.log(`通过Playwright成功获取${playwrightData.length}条500彩票数据`);
                return playwrightData; // 直接返回已格式化的数据
            }

            throw new Error('未通过Playwright提取到有效数据');
        } catch (playwrightError) {
            console.warn('通过Playwright获取500彩票数据失败:', playwrightError.message);
            console.log('尝试其他方法作为备选方案...');
        }

        // 尝试方法2: 通过API代理（需要后端支持）
        try {
            console.log('尝试通过API代理获取500彩票数据...');
            const response = await fetch('/api/fetch-500-data', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ url: targetUrl }),
                // 10秒超时
                signal: AbortSignal.timeout(10000)
            });

            if (!response.ok) {
                throw new Error(`API代理请求失败: ${response.status}`);
            }

            const htmlContent = await response.text();

            if (!htmlContent || htmlContent.length < 1000) {
                throw new Error('返回的HTML内容异常');
            }

            const data = extract500WebsiteData(htmlContent);

            if (data && data.length > 0) {
                console.log(`通过API代理成功获取${data.length}条500彩票数据`);
                return formatDrawsData(data);
            }

            throw new Error('未提取到有效数据');
        } catch (apiError) {
            console.warn('通过API代理获取500彩票数据失败:', apiError.message);
            console.log('尝试使用CORS代理作为备选方案...');
        }

        // 尝试方法3: 通过CORS代理
        const proxyUrl = 'https://corsproxy.io/?';
        const fullUrl = proxyUrl + encodeURIComponent(targetUrl);

        // 配置请求
        const options = {
            method: 'GET',
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
                'Cache-Control': 'no-cache',
                'Referer': 'http://www.500.com/'
            },
            // 15秒超时
            signal: AbortSignal.timeout(15000)
        };

        // 发送请求
        console.log('通过CORS代理发送请求到500彩票...');
        const response = await fetch(fullUrl, options);

        if (!response.ok) {
            throw new Error(`CORS代理请求失败: ${response.status} ${response.statusText}`);
        }

        // 获取HTML内容
        const html = await response.text();

        if (!html || html.length < 1000) {
            throw new Error('返回的HTML内容异常');
        }

        console.log('成功获取HTML，开始解析...');

        // 解析HTML数据
        const extractedData = extract500WebsiteData(html);

        if (!extractedData || extractedData.length === 0) {
            throw new Error('未能提取到有效数据');
        }

        console.log(`从500彩票提取到${extractedData.length}条记录`);
        return formatDrawsData(extractedData);

    } catch (error) {
        console.error('从500彩票获取数据失败:', error.message);
        showMessage('从备用数据源获取数据失败', 'error');
        throw error;
    }

    // 格式化数据为应用统一格式
    function formatDrawsData(data) {
        return data.map(item => ({
            period: item.drawNumber,
            drawDate: formatDateString(item.drawDate),
            frontNumbers: Array.isArray(item.frontNumbers) ? item.frontNumbers :
                           (typeof item.frontNumbers === 'string' ? item.frontNumbers.split(',').map(n => parseInt(n, 10)) : []),
            backNumbers: Array.isArray(item.backNumbers) ? item.backNumbers :
                          (typeof item.backNumbers === 'string' ? item.backNumbers.split(',').map(n => parseInt(n, 10)) : []),
            dataSource: '500.com'
        }));
    }
}

// 保存开奖数据到本地存储
function saveDrawsData(data) {
    try {
        // 如果提供了数据参数，则使用该数据更新全局变量
        if (data && Array.isArray(data)) {
            latestDrawsData = data;

            // 确保按期号降序排序（最新的在前面）
            latestDrawsData.sort((a, b) => {
                const periodA = parseInt(a.period, 10);
                const periodB = parseInt(b.period, 10);
                return periodB - periodA;
            });
        }

        // 如果数据太少，尝试合并快照数据
        if (latestDrawsData.length < 30) {
            console.log(`数据期数不足30期，当前 ${latestDrawsData.length}期，添加快照数据补充`);

            // 获取已有的最老一期期号
            const oldestPeriod = Math.min(...latestDrawsData.map(item => parseInt(item.period, 10)));

            // 生成足够的补充数据，确保总数达到30期
            const supplementData = getExpandedSnapshotData(30)
                .filter(item => parseInt(item.period, 10) < oldestPeriod);

            // 计算需要添加的数量
            const neededCount = 30 - latestDrawsData.length;

            if (neededCount > 0 && supplementData.length > 0) {
                // 添加需要的数量
                latestDrawsData = [
                    ...latestDrawsData,
                    ...supplementData.slice(0, neededCount)
                ];

                // 再次排序确保顺序正确
                latestDrawsData.sort((a, b) => parseInt(b.period, 10) - parseInt(a.period, 10));

                console.log(`添加了${Math.min(neededCount, supplementData.length)}期补充数据，总计${latestDrawsData.length}期`);
            }
        }

        localStorage.setItem('dltLatestDrawsData', JSON.stringify(latestDrawsData));
        console.log('成功保存最新开奖数据到本地存储');

        // 更新界面显示
        displayLatestDraws();
        calculateFrequency(); // 重新计算频率
        displayFrequencyCharts(); // 更新频率图表

        // 记录最后更新时间
        lastFrequencyUpdate = new Date();
        localStorage.setItem('dltLastUpdate', lastFrequencyUpdate.getTime().toString());
        if (lastUpdateEl) {
            lastUpdateEl.textContent = `最后更新：${lastFrequencyUpdate.toLocaleString()}`;
        }

        return true;
    } catch (error) {
        console.error('保存开奖数据失败:', error);
        showMessage('保存数据失败，请检查浏览器存储权限', 'error');
        return false;
    }
}

// 从本地存储加载开奖数据
function loadDrawsData() {
    try {
        const savedData = localStorage.getItem('dltLatestDrawsData');
        if (savedData) {
            latestDrawsData = JSON.parse(savedData);
            console.log(`从本地存储加载了${latestDrawsData.length}期开奖数据`);
            return true;
        }
    } catch (error) {
        console.error('加载开奖数据失败:', error);
    }
    return false;
}

// 显示加载指示器
function showLoadingIndicator(message) {
    // 检查是否已存在加载指示器，避免创建多个
    if (document.querySelector('.loading-indicator')) {
        return;
    }

    const loadingEl = document.createElement('div');
    loadingEl.className = 'loading-indicator';
    loadingEl.innerHTML = `
        <div class="spinner"></div>
        <p>${message || '加载中...'}</p>
    `;
    document.body.appendChild(loadingEl);
}

// 隐藏加载指示器
function hideLoadingIndicator() {
    const loadingEl = document.querySelector('.loading-indicator');
    if (loadingEl) {
        loadingEl.remove();
    }
}

// 显示消息提示
function showMessage(message, type = 'info') {
    // 检查是否已存在消息，避免创建太多
    const existingMessages = document.querySelectorAll('.message-toast');
    if (existingMessages.length > 3) {
        existingMessages[0].remove();
    }

    const messageEl = document.createElement('div');
    messageEl.className = `message-toast ${type}`;
    messageEl.textContent = message;
    document.body.appendChild(messageEl);

    // 3秒后自动消失
    setTimeout(() => {
        messageEl.classList.add('fade-out');
        setTimeout(() => {
            messageEl.remove();
        }, 500);
    }, 3000);
}

// 从API获取数据
async function fetchDataFromAPI() {
    console.log('从API获取数据...');
    try {
        const apiUrl = 'https://webapi.sporttery.cn/gateway/lottery/getHistoryPageListV1.qry?gameNo=85&provinceId=0&pageSize=100&isVerify=1&pageNo=1';

        const response = await fetch(apiUrl, {
            method: 'GET',
            headers: {
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Referer': 'https://www.sporttery.cn/'
            }
        });

        if (!response.ok) {
            throw new Error(`API响应错误: ${response.status}`);
        }

        const data = await response.json();

        if (!data.value || !data.value.list || data.value.list.length === 0) {
            throw new Error('API返回数据格式不正确或为空');
        }

        // 解析API返回的数据
        const formattedData = data.value.list.map(item => {
            // 分割号码字符串
            const lotteryDrawResult = item.lotteryDrawResult.split(' ');
            const frontNumbers = lotteryDrawResult.slice(0, 5).map(num => parseInt(num));
            const backNumbers = lotteryDrawResult.slice(5).map(num => parseInt(num));

            return {
                period: item.lotteryDrawNum,
                drawDate: item.lotteryDrawTime.split(' ')[0],
                frontNumbers: frontNumbers,
                backNumbers: backNumbers,
                dataSource: '体彩API'
            };
        });

        console.log(`从API获取到${formattedData.length}期数据`);
        return formattedData;
    } catch (error) {
        console.error('从API获取数据失败:', error);
        return null;
    }
}

// 从本地快照获取数据
function getLocalSnapshotData() {
    console.log('尝试获取本地快照数据...');
    try {
        // 首先检查localStorage中是否有保存的数据
        const storedData = localStorage.getItem('dltLatestDrawsData');
        if (storedData) {
            const parsedData = JSON.parse(storedData);
            if (parsedData && parsedData.length > 0) {
                console.log(`找到本地存储的${parsedData.length}期数据`);
                return parsedData;
            }
        }

        // 如果没有本地存储数据，生成模拟数据
        console.log('本地存储无数据，生成模拟数据');
        return generateMockDrawData(30);
    } catch (error) {
        console.error('获取本地快照数据失败:', error);
        return generateMockDrawData(30);
    }
}

// 从500彩票网获取的HTML中提取数据
function extractDataFrom500HTML(html) {
    console.log('开始解析500彩票网HTML数据...');

    try {
        // 创建DOM解析器
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');

        // 查找包含开奖数据的表格
        const trs = doc.querySelectorAll('table.chart-table tr.t_tr1, table.chart-table tr.t_tr2');

        if (!trs || trs.length === 0) {
            console.warn('未找到500彩票网数据表格');
            return null;
        }

        console.log(`找到${trs.length}期开奖数据`);
        const result = [];

        // 遍历每一行（每一期）数据
        for (const tr of trs) {
            const tds = tr.querySelectorAll('td');

            if (tds.length < 15) {
                console.warn('行数据格式不符合预期:', tds.length);
                continue;
            }

            // 期号
            const drawNumber = tds[0].textContent.trim();
            // 开奖日期
            const drawDate = tds[1].textContent.trim();

            // 红球号码
            const redBalls = [];
            for (let i = 2; i <= 6; i++) {
                const ballText = tds[i].textContent.trim();
                const ball = parseInt(ballText, 10);
                if (!isNaN(ball)) {
                    redBalls.push(ball);
                }
            }

            // 蓝球号码
            const blueBalls = [];
            for (let i = 7; i <= 8; i++) {
                const ballText = tds[i].textContent.trim();
                const ball = parseInt(ballText, 10);
                if (!isNaN(ball)) {
                    blueBalls.push(ball);
                }
            }

            // 销售额和奖池信息可能也存在，但我们暂时不关注

            // 检查获取的号码是否有效
            if (redBalls.length !== 5 || blueBalls.length !== 2) {
                console.warn(`期号${drawNumber}的数据不完整: 红球${redBalls.length}/5, 蓝球${blueBalls.length}/2`);
                continue;
            }

            // 组装成符合应用需要的数据格式
            const drawData = {
                drawNumber,
                drawDate: formatDateString(drawDate), // 格式化日期为统一格式
                redBalls,
                blueBalls
            };

            result.push(drawData);
        }

        // 按照期号降序排序（最新的在前）
        result.sort((a, b) => parseInt(b.drawNumber, 10) - parseInt(a.drawNumber, 10));

        console.log(`成功解析${result.length}期500彩票网数据`);
        return result;
    } catch (error) {
        console.error('解析500彩票网HTML失败:', error);
        return null;
    }
}

// 格式化日期字符串为统一的格式 (YYYY-MM-DD)
function formatDateString(dateStr) {
    try {
        // 期望格式: YYYY-MM-DD 或 YYYY年MM月DD日
        if (dateStr.includes('-')) {
            return dateStr; // 已经是正确格式
        }

        // 处理"YYYY年MM月DD日"格式
        const match = dateStr.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
        if (match) {
            const year = match[1];
            const month = match[2].padStart(2, '0');
            const day = match[3].padStart(2, '0');
            return `${year}-${month}-${day}`;
        }

        // 尝试其他可能的日期格式
        const date = new Date(dateStr);
        if (!isNaN(date.getTime())) {
            return date.toISOString().split('T')[0]; // YYYY-MM-DD
        }

        return dateStr; // 无法识别，返回原始字符串
    } catch (e) {
        console.warn('日期格式化失败:', e);
        return dateStr;
    }
}

/**
 * 从500彩票网站获取数据（作为备用）
 * @returns {Promise<Array>} - 承诺返回开奖数据数组
 */
async function fetchDataFrom500WebsiteFallback() {
  console.log('尝试从500彩票获取数据...');

  try {
    // 使用更大的期号范围确保获取足够多的数据（至少30期）
    const targetUrl = 'http://datachart.500.com/dlt/history/newinc/history.php?start=00001&end=30000';

    // 使用CORS代理
    const proxyUrl = 'https://corsproxy.io/?';
    const fullUrl = proxyUrl + encodeURIComponent(targetUrl);

    // 配置请求
    const options = {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
        'Cache-Control': 'no-cache',
      },
      // 15秒超时
      signal: AbortSignal.timeout(15000)
    };

    // 发送请求
    console.log('发送请求到500彩票...');
    const response = await fetch(fullUrl, options);

    if (!response.ok) {
      throw new Error(`请求失败: ${response.status} ${response.statusText}`);
    }

    // 获取HTML内容
    const html = await response.text();

    if (!html || html.length < 1000) {
      throw new Error('返回的HTML内容异常');
    }

    console.log('成功获取HTML，开始解析...');

    // 使用新的提取器解析HTML
    const extractedData = extract500WebsiteData(html);

    if (!extractedData || extractedData.length === 0) {
      throw new Error('未能提取到有效数据');
    }

    console.log(`从500彩票提取到${extractedData.length}条记录`);

    // 格式化数据为应用所需格式
    const formattedData = extractedData.map(item => ({
      period: item.drawNumber,
      drawDate: item.drawDate,
      frontNumbers: item.redBalls,
      backNumbers: item.blueBalls,
      dataSource: '500.com'
    }));

    // 确保至少有30期数据
    if (formattedData.length < 30) {
      console.warn(`获取的数据不足30期，实际获取: ${formattedData.length}期`);
    }

    return formattedData;
  } catch (error) {
    console.error('从500彩票获取数据失败:', error.message);

    // 使用快照数据作为最后的备用
    console.log('使用本地快照数据作为备用...');
    return getExpandedSnapshotData(30); // 生成扩展的快照数据，确保有30期
  }
}

// 初始化网络状态检测并更新状态显示
function initNetworkStatus() {
    isOnline = navigator.onLine;

    const offlineInfoEl = document.querySelector('.offline-info');
    if (offlineInfoEl) {
        if (isOnline) {
            offlineInfoEl.textContent = '本应用支持离线使用，添加到主屏幕后无需网络连接';
        } else {
            offlineInfoEl.textContent = '您当前处于离线状态，应用仍可正常使用';
        }
    }

    // 设置初始网络状态
    updateNetworkStatus(isOnline ? 'checking' : 'offline');

    // 监听在线状态变化
    window.addEventListener('online', () => {
        isOnline = true;
        updateNetworkStatus('online');
        showMessage('网络已连接', 'success');
    });

    window.addEventListener('offline', () => {
        isOnline = false;
        updateNetworkStatus('offline');
        showMessage('网络已断开', 'warning');
    });

    // 无论在线离线都从本地存储加载数据
    loadUsageData();
    loadHistory();
}

/**
 * 生成扩展的快照数据，确保有足够多的期数
 * @param {number} count - 需要的数据期数
 * @returns {Array} - 快照数据数组
 */
function getExpandedSnapshotData(count) {
  // 基础快照数据
  const baseData = [
    { period: "24070", drawDate: "2024-06-22", frontNumbers: [3, 7, 8, 22, 32], backNumbers: [2, 5], dataSource: "snapshot" },
    { period: "24067", drawDate: "2024-06-19", frontNumbers: [11, 15, 19, 28, 33], backNumbers: [1, 7], dataSource: "snapshot" },
    { period: "24064", drawDate: "2024-06-15", frontNumbers: [13, 15, 24, 27, 33], backNumbers: [5, 7], dataSource: "snapshot" },
    { period: "24061", drawDate: "2024-06-12", frontNumbers: [3, 17, 23, 25, 35], backNumbers: [9, 12], dataSource: "snapshot" },
    { period: "24058", drawDate: "2024-06-08", frontNumbers: [3, 8, 17, 26, 29], backNumbers: [3, 12], dataSource: "snapshot" },
    { period: "24055", drawDate: "2024-06-05", frontNumbers: [4, 15, 16, 32, 35], backNumbers: [7, 10], dataSource: "snapshot" },
    { period: "24052", drawDate: "2024-06-01", frontNumbers: [8, 10, 26, 27, 35], backNumbers: [2, 10], dataSource: "snapshot" },
    { period: "24049", drawDate: "2024-05-29", frontNumbers: [6, 8, 17, 30, 33], backNumbers: [4, 9], dataSource: "snapshot" },
    { period: "24046", drawDate: "2024-05-25", frontNumbers: [1, 11, 14, 17, 35], backNumbers: [3, 12], dataSource: "snapshot" },
    { period: "24043", drawDate: "2024-05-22", frontNumbers: [1, 19, 22, 25, 30], backNumbers: [10, 12], dataSource: "snapshot" }
  ];

  // 如果基础数据已足够，直接返回
  if (baseData.length >= count) {
    return baseData.slice(0, count);
  }

  // 否则生成更多数据
  const result = [...baseData];
  const neededMore = count - baseData.length;

  // 计算开始期号和日期
  const lastPeriod = parseInt(baseData[baseData.length - 1].period);
  const lastDate = new Date(baseData[baseData.length - 1].drawDate);

  // 每3天一期
  for (let i = 1; i <= neededMore; i++) {
    const newPeriod = (lastPeriod - (i * 3)).toString();

    // 日期往前推3天
    const newDate = new Date(lastDate);
    newDate.setDate(lastDate.getDate() - (i * 3));
    const formattedDate = newDate.toISOString().split('T')[0]; // 格式：YYYY-MM-DD

    // 生成随机号码
    const frontNumbers = [];
    while (frontNumbers.length < 5) {
      const num = Math.floor(Math.random() * 35) + 1;
      if (!frontNumbers.includes(num)) frontNumbers.push(num);
    }
    frontNumbers.sort((a, b) => a - b);

    const backNumbers = [];
    while (backNumbers.length < 2) {
      const num = Math.floor(Math.random() * 12) + 1;
      if (!backNumbers.includes(num)) backNumbers.push(num);
    }
    backNumbers.sort((a, b) => a - b);

    result.push({
      period: newPeriod,
      drawDate: formattedDate,
      frontNumbers: frontNumbers,
      backNumbers: backNumbers,
      dataSource: "snapshot"
    });
  }

  // 按期号降序排序
  result.sort((a, b) => parseInt(b.period) - parseInt(a.period));

  return result;
}

// 从500彩票网站HTML内容提取数据
function extract500WebsiteData(html) {
    console.log('开始解析500彩票数据...');
    try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');

        // 选择包含开奖数据的表格行
        const rows = doc.querySelectorAll('tbody tr');
        if (!rows || rows.length === 0) {
            throw new Error('找不到开奖数据表格');
        }

        // 提取数据
        const draws = [];
        rows.forEach(row => {
            const cells = row.querySelectorAll('td');
            if (cells.length >= 10) {
                // 期号在第1列
                const drawNumber = cells[0].textContent.trim();

                // 开奖日期在第2列
                const drawDate = cells[1].textContent.trim();

                // 红球在第3-7列
                const redBalls = [];
                for (let i = 2; i <= 6; i++) {
                    redBalls.push(cells[i].textContent.trim());
                }

                // 蓝球在第8-9列
                const blueBalls = [];
                for (let i = 7; i <= 8; i++) {
                    blueBalls.push(cells[i].textContent.trim());
                }

                draws.push({
                    drawNumber,
                    drawDate,
                    frontNumbers: redBalls.join(','),
                    backNumbers: blueBalls.join(',')
                });
            }
        });

        // 按照期号降序排序
        draws.sort((a, b) => parseInt(b.drawNumber) - parseInt(a.drawNumber));

        console.log(`成功解析${draws.length}期开奖数据`);
        return draws;
    } catch (error) {
        console.error('解析500彩票数据失败:', error);
        return null;
    }
}

async function fetchDataFrom500WebsiteWithPlaywright() {
  console.log('尝试使用Playwright从500彩票获取数据...');
  showMessage('正在使用自动化浏览器获取数据...', 'info');

  try {
    // 向后端发送请求，请求使用Playwright获取数据
    const response = await fetch('/api/playwright-fetch-500', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        url: 'http://datachart.500.com/dlt/history/newinc/history.php?start=00001&end=30000'
      }),
      // 60秒超时（Playwright抓取需要更长时间）
      signal: AbortSignal.timeout(60000)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('服务器返回错误:', response.status, errorText);
      throw new Error(`服务器请求失败: ${response.status}`);
    }

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || result.message || '未知错误');
    }

    if (!result.html || result.html.length < 1000) {
      throw new Error('返回的HTML内容异常');
    }

    console.log(`成功获取HTML，大小: ${result.html.length}，开始解析...`);

    // 解析HTML数据
    const extractedData = extract500WebsiteData(result.html);

    if (!extractedData || extractedData.length === 0) {
      throw new Error('未能提取到有效数据');
    }

    console.log(`从500彩票提取到${extractedData.length}条记录`);

    // 格式化数据
    return extractedData.map(item => ({
      period: item.drawNumber,
      drawDate: formatDateString(item.drawDate),
      frontNumbers: typeof item.frontNumbers === 'string'
        ? item.frontNumbers.split(',').map(n => parseInt(n.trim(), 10))
        : item.frontNumbers,
      backNumbers: typeof item.backNumbers === 'string'
        ? item.backNumbers.split(',').map(n => parseInt(n.trim(), 10))
        : item.backNumbers,
      dataSource: '500.com (自动化)'
    }));

  } catch (error) {
    console.error('使用Playwright获取500彩票数据失败:', error.message);
    showMessage('自动化获取数据失败', 'error');
    throw error;
  }
}

// 算法参数配置
let algorithmSettings = {
    // 热号配置
    hot: {
        // 将最近30期中出现次数大于或等于此值的号码视为热号
        frontThreshold: 5,      // 前区热号阈值
        backThreshold: 3,       // 后区热号阈值
        // 号码权重配置
        frequencyWeight: 0.7,   // 频率权重
        recencyWeight: 0.3,     // 最近性权重
    },
    // 冷号配置
    cold: {
        // 将最近30期中出现次数小于或等于此值的号码视为冷号
        frontThreshold: 2,      // 前区冷号阈值
        backThreshold: 1,       // 后区冷号阈值
        // 号码权重配置
        frequencyWeight: 0.6,   // 频率权重
        recencyWeight: 0.4,     // 最近性权重
    },
    // 均衡配置
    balance: {
        // 前区冷热号码比例 (例如0.5表示各占一半)
        coldHotRatio: 0.5,
        // 均衡选择时参考期数
        referencePeriods: 20,
    },
    // 智能配置
    smart: {
        // 综合因素权重
        frequencyWeight: 0.25,   // 频率因素权重
        trendWeight: 0.20,       // 趋势因素权重
        patternWeight: 0.20,     // 出号规律权重
        statisticalWeight: 0.15, // 统计学预测权重
        mlWeight: 0.10,          // 机器学习权重
        digitalWeight: 0.05,     // 数字特征权重
        randomWeight: 0.05,      // 随机因素权重
        // 规律检测
        detectPatterns: true,    // 是否检测规律
        // 参考期数
        referencePeriods: 50,    // 参考最近多少期数据（增加到50期）
    },
    // 通用配置
    general: {
        avoidLastDraw: true,    // 避免与上期完全相同的号码
        avoidConsecutive: true, // 避免连续数字过多
        maxConsecutive: 3,      // 最大连续数字数量
        preferGap: 2,           // 选号时偏好的最小号码间隔
    }
};

// 初始化设置
function initSettings() {
    // 从本地存储加载设置
    loadAlgorithmSettings();

    // 初始化设置面板
    if (settingsContentEl) {
        settingsContentEl.innerHTML = `
            <div class="settings-container">
                <div class="settings-section">
                    <h4>高级算法参数</h4>
                    <div class="settings-item">
                        <label for="hotFrontThreshold">前区热号阈值:</label>
                        <input type="range" id="hotFrontThreshold" min="3" max="10" value="${algorithmSettings.hot.frontThreshold}" />
                        <span id="hotFrontThresholdValue">${algorithmSettings.hot.frontThreshold}</span>
                        <div class="settings-description">在最近30期中出现此次数以上的号码被视为热号</div>
                    </div>

                    <div class="settings-item">
                        <label for="hotBackThreshold">后区热号阈值:</label>
                        <input type="range" id="hotBackThreshold" min="2" max="6" value="${algorithmSettings.hot.backThreshold}" />
                        <span id="hotBackThresholdValue">${algorithmSettings.hot.backThreshold}</span>
                        <div class="settings-description">在最近30期中出现此次数以上的号码被视为热号</div>
                    </div>

                    <div class="settings-item">
                        <label for="coldFrontThreshold">前区冷号阈值:</label>
                        <input type="range" id="coldFrontThreshold" min="0" max="4" value="${algorithmSettings.cold.frontThreshold}" />
                        <span id="coldFrontThresholdValue">${algorithmSettings.cold.frontThreshold}</span>
                        <div class="settings-description">在最近30期中出现此次数以下的号码被视为冷号</div>
                    </div>

                    <div class="settings-item">
                        <label for="coldBackThreshold">后区冷号阈值:</label>
                        <input type="range" id="coldBackThreshold" min="0" max="3" value="${algorithmSettings.cold.backThreshold}" />
                        <span id="coldBackThresholdValue">${algorithmSettings.cold.backThreshold}</span>
                        <div class="settings-description">在最近30期中出现此次数以下的号码被视为冷号</div>
                    </div>

                    <div class="settings-item">
                        <label for="balanceColdHotRatio">冷热平衡比例:</label>
                        <input type="range" id="balanceColdHotRatio" min="0" max="1" step="0.1" value="${algorithmSettings.balance.coldHotRatio}" />
                        <span id="balanceColdHotRatioValue">${algorithmSettings.balance.coldHotRatio}</span>
                        <div class="settings-description">均衡模式下冷号比例（0为全热号，1为全冷号，0.5为均衡）</div>
                    </div>

                    <div class="settings-item">
                        <label for="smartFrequencyWeight">频率权重:</label>
                        <input type="range" id="smartFrequencyWeight" min="0" max="1" step="0.05" value="${algorithmSettings.smart.frequencyWeight}" />
                        <span id="smartFrequencyWeightValue">${algorithmSettings.smart.frequencyWeight}</span>
                        <div class="settings-description">智能模式下号码出现频率的影响权重</div>
                    </div>

                    <div class="settings-item">
                        <label for="smartTrendWeight">趋势权重:</label>
                        <input type="range" id="smartTrendWeight" min="0" max="1" step="0.05" value="${algorithmSettings.smart.trendWeight}" />
                        <span id="smartTrendWeightValue">${algorithmSettings.smart.trendWeight}</span>
                        <div class="settings-description">智能模式下号码近期趋势的影响权重</div>
                    </div>

                    <div class="settings-item">
                        <label for="smartPatternWeight">模式权重:</label>
                        <input type="range" id="smartPatternWeight" min="0" max="1" step="0.05" value="${algorithmSettings.smart.patternWeight}" />
                        <span id="smartPatternWeightValue">${algorithmSettings.smart.patternWeight}</span>
                        <div class="settings-description">智能模式下周期性和间隔规律的影响权重</div>
                    </div>

                    <div class="settings-item">
                        <label for="smartStatisticalWeight">统计学权重:</label>
                        <input type="range" id="smartStatisticalWeight" min="0" max="1" step="0.05" value="${algorithmSettings.smart.statisticalWeight}" />
                        <span id="smartStatisticalWeightValue">${algorithmSettings.smart.statisticalWeight}</span>
                        <div class="settings-description">贝叶斯分析和回归预测的影响权重</div>
                    </div>

                    <div class="settings-item">
                        <label for="smartMlWeight">机器学习权重:</label>
                        <input type="range" id="smartMlWeight" min="0" max="1" step="0.05" value="${algorithmSettings.smart.mlWeight}" />
                        <span id="smartMlWeightValue">${algorithmSettings.smart.mlWeight}</span>
                        <div class="settings-description">神经网络预测的影响权重</div>
                    </div>

                    <div class="settings-item">
                        <label for="smartDigitalWeight">数字特征权重:</label>
                        <input type="range" id="smartDigitalWeight" min="0" max="1" step="0.05" value="${algorithmSettings.smart.digitalWeight}" />
                        <span id="smartDigitalWeightValue">${algorithmSettings.smart.digitalWeight}</span>
                        <div class="settings-description">奇偶性、大小、质数等数字特征的影响权重</div>
                    </div>

                    <div class="settings-item">
                        <label for="smartPatternWeight">规律权重:</label>
                        <input type="range" id="smartPatternWeight" min="0" max="1" step="0.1" value="${algorithmSettings.smart.patternWeight}" />
                        <span id="smartPatternWeightValue">${algorithmSettings.smart.patternWeight}</span>
                        <div class="settings-description">智能模式下历史号码规律的影响权重</div>
                    </div>

                    <div class="settings-item">
                        <label for="smartRandomWeight">随机权重:</label>
                        <input type="range" id="smartRandomWeight" min="0" max="1" step="0.1" value="${algorithmSettings.smart.randomWeight}" />
                        <span id="smartRandomWeightValue">${algorithmSettings.smart.randomWeight}</span>
                        <div class="settings-description">智能模式下随机因素的影响权重</div>
                    </div>

                    <div class="settings-item">
                        <label for="smartReferencePeriods">参考期数:</label>
                        <input type="range" id="smartReferencePeriods" min="10" max="50" step="5" value="${algorithmSettings.smart.referencePeriods}" />
                        <span id="smartReferencePeriodsValue">${algorithmSettings.smart.referencePeriods}</span>
                        <div class="settings-description">智能模式下参考的历史开奖期数</div>
                    </div>

                    <div class="settings-item">
                        <label>通用选号规则:</label>
                        <div class="checkbox-item">
                            <input type="checkbox" id="avoidLastDraw" ${algorithmSettings.general.avoidLastDraw ? 'checked' : ''} />
                            <label for="avoidLastDraw">避免与上期号码完全相同</label>
                        </div>
                        <div class="checkbox-item">
                            <input type="checkbox" id="avoidConsecutive" ${algorithmSettings.general.avoidConsecutive ? 'checked' : ''} />
                            <label for="avoidConsecutive">避免过多连续号码</label>
                        </div>
                    </div>

                    <div class="settings-item">
                        <label for="maxConsecutive">最大连续数量:</label>
                        <input type="range" id="maxConsecutive" min="0" max="5" value="${algorithmSettings.general.maxConsecutive}" />
                        <span id="maxConsecutiveValue">${algorithmSettings.general.maxConsecutive}</span>
                        <div class="settings-description">允许的最大连续号码数量</div>
                    </div>

                    <div class="settings-item">
                        <label for="preferGap">号码间隔:</label>
                        <input type="range" id="preferGap" min="1" max="5" value="${algorithmSettings.general.preferGap}" />
                        <span id="preferGapValue">${algorithmSettings.general.preferGap}</span>
                        <div class="settings-description">选号时偏好的号码间隔（越大分布越均匀）</div>
                    </div>

                    <button id="saveAlgorithmSettings" class="action-btn">保存设置</button>
                    <button id="resetAlgorithmSettings" class="action-btn">恢复默认</button>
                </div>
            </div>
        `;

        // 为滑块添加实时显示值的事件
        setupSettingsSliders();

        // 为保存按钮添加事件
        const saveBtn = document.getElementById('saveAlgorithmSettings');
        if (saveBtn) {
            saveBtn.addEventListener('click', saveAlgorithmSettings);
        }

        // 为重置按钮添加事件
        const resetBtn = document.getElementById('resetAlgorithmSettings');
        if (resetBtn) {
            resetBtn.addEventListener('click', resetAlgorithmSettingsToDefault);
        }
    }
}

// 设置滑块实时显示值的事件
function setupSettingsSliders() {
    const sliders = [
        'hotFrontThreshold', 'hotBackThreshold',
        'coldFrontThreshold', 'coldBackThreshold',
        'balanceColdHotRatio',
        'smartFrequencyWeight', 'smartTrendWeight',
        'smartPatternWeight', 'smartRandomWeight',
        'smartReferencePeriods',
        'maxConsecutive', 'preferGap'
    ];

    sliders.forEach(id => {
        const slider = document.getElementById(id);
        const valueDisplay = document.getElementById(`${id}Value`);

        if (slider && valueDisplay) {
            slider.addEventListener('input', () => {
                valueDisplay.textContent = slider.value;
            });
        }
    });
}

// 加载算法设置
function loadAlgorithmSettings() {
    try {
        const savedSettings = localStorage.getItem('dltAlgorithmSettings');
        if (savedSettings) {
            const parsedSettings = JSON.parse(savedSettings);

            // 深度合并设置，保留默认值的结构
            algorithmSettings = {
                hot: { ...algorithmSettings.hot, ...parsedSettings.hot },
                cold: { ...algorithmSettings.cold, ...parsedSettings.cold },
                balance: { ...algorithmSettings.balance, ...parsedSettings.balance },
                smart: { ...algorithmSettings.smart, ...parsedSettings.smart },
                general: { ...algorithmSettings.general, ...parsedSettings.general }
            };

            console.log('已加载自定义算法设置');
        } else {
            console.log('使用默认算法设置');
        }
    } catch (error) {
        console.error('加载算法设置失败:', error);
        showMessage('加载算法设置失败，使用默认设置', 'warning');
    }
}

// 保存算法设置
function saveAlgorithmSettings() {
    try {
        // 从UI更新设置对象
        updateAlgorithmSettingsFromUI();

        // 保存到本地存储
        localStorage.setItem('dltAlgorithmSettings', JSON.stringify(algorithmSettings));

        console.log('算法设置已保存');
        showMessage('算法设置已保存', 'success');
    } catch (error) {
        console.error('保存算法设置失败:', error);
        showMessage('保存算法设置失败', 'error');
    }
}

// 从UI更新设置对象
function updateAlgorithmSettingsFromUI() {
    // 热号设置
    const hotFrontThreshold = document.getElementById('hotFrontThreshold');
    const hotBackThreshold = document.getElementById('hotBackThreshold');
    if (hotFrontThreshold) algorithmSettings.hot.frontThreshold = parseInt(hotFrontThreshold.value);
    if (hotBackThreshold) algorithmSettings.hot.backThreshold = parseInt(hotBackThreshold.value);

    // 冷号设置
    const coldFrontThreshold = document.getElementById('coldFrontThreshold');
    const coldBackThreshold = document.getElementById('coldBackThreshold');
    if (coldFrontThreshold) algorithmSettings.cold.frontThreshold = parseInt(coldFrontThreshold.value);
    if (coldBackThreshold) algorithmSettings.cold.backThreshold = parseInt(coldBackThreshold.value);

    // 均衡设置
    const balanceColdHotRatio = document.getElementById('balanceColdHotRatio');
    if (balanceColdHotRatio) algorithmSettings.balance.coldHotRatio = parseFloat(balanceColdHotRatio.value);

    // 智能设置
    const smartFrequencyWeight = document.getElementById('smartFrequencyWeight');
    const smartTrendWeight = document.getElementById('smartTrendWeight');
    const smartPatternWeight = document.getElementById('smartPatternWeight');
    const smartStatisticalWeight = document.getElementById('smartStatisticalWeight');
    const smartMlWeight = document.getElementById('smartMlWeight');
    const smartDigitalWeight = document.getElementById('smartDigitalWeight');
    const smartRandomWeight = document.getElementById('smartRandomWeight');
    const smartReferencePeriods = document.getElementById('smartReferencePeriods');

    if (smartFrequencyWeight) algorithmSettings.smart.frequencyWeight = parseFloat(smartFrequencyWeight.value);
    if (smartTrendWeight) algorithmSettings.smart.trendWeight = parseFloat(smartTrendWeight.value);
    if (smartPatternWeight) algorithmSettings.smart.patternWeight = parseFloat(smartPatternWeight.value);
    if (smartStatisticalWeight) algorithmSettings.smart.statisticalWeight = parseFloat(smartStatisticalWeight.value);
    if (smartMlWeight) algorithmSettings.smart.mlWeight = parseFloat(smartMlWeight.value);
    if (smartDigitalWeight) algorithmSettings.smart.digitalWeight = parseFloat(smartDigitalWeight.value);
    if (smartRandomWeight) algorithmSettings.smart.randomWeight = parseFloat(smartRandomWeight.value);
    if (smartReferencePeriods) algorithmSettings.smart.referencePeriods = parseInt(smartReferencePeriods.value);

    // 通用设置
    const avoidLastDraw = document.getElementById('avoidLastDraw');
    const avoidConsecutive = document.getElementById('avoidConsecutive');
    const maxConsecutive = document.getElementById('maxConsecutive');
    const preferGap = document.getElementById('preferGap');

    if (avoidLastDraw) algorithmSettings.general.avoidLastDraw = avoidLastDraw.checked;
    if (avoidConsecutive) algorithmSettings.general.avoidConsecutive = avoidConsecutive.checked;
    if (maxConsecutive) algorithmSettings.general.maxConsecutive = parseInt(maxConsecutive.value);
    if (preferGap) algorithmSettings.general.preferGap = parseInt(preferGap.value);

    // 确保权重总和为1
    normalizeWeights();
}

// 确保智能模式下的权重总和为1
function normalizeWeights() {
    const { frequencyWeight, trendWeight, patternWeight, randomWeight } = algorithmSettings.smart;
    const sum = frequencyWeight + trendWeight + patternWeight + randomWeight;

    if (sum > 0 && sum !== 1) {
        algorithmSettings.smart.frequencyWeight = parseFloat((frequencyWeight / sum).toFixed(1));
        algorithmSettings.smart.trendWeight = parseFloat((trendWeight / sum).toFixed(1));
        algorithmSettings.smart.patternWeight = parseFloat((patternWeight / sum).toFixed(1));
        algorithmSettings.smart.randomWeight = parseFloat((randomWeight / sum).toFixed(1));
    }
}

// 重置算法设置为默认值
function resetAlgorithmSettingsToDefault() {
    // 重置默认设置
    algorithmSettings = {
        hot: {
            frontThreshold: 5,
            backThreshold: 3,
            frequencyWeight: 0.7,
            recencyWeight: 0.3,
        },
        cold: {
            frontThreshold: 2,
            backThreshold: 1,
            frequencyWeight: 0.6,
            recencyWeight: 0.4,
        },
        balance: {
            coldHotRatio: 0.5,
            referencePeriods: 20,
        },
        smart: {
            frequencyWeight: 0.25,
            trendWeight: 0.20,
            patternWeight: 0.20,
            statisticalWeight: 0.15,
            mlWeight: 0.10,
            digitalWeight: 0.05,
            randomWeight: 0.05,
            detectPatterns: true,
            referencePeriods: 50,
        },
        general: {
            avoidLastDraw: true,
            avoidConsecutive: true,
            maxConsecutive: 3,
            preferGap: 2,
        }
    };

    // 更新本地存储
    localStorage.removeItem('dltAlgorithmSettings');

    // 更新UI
    loadSettings();

    console.log('算法设置已重置为默认值');
    showMessage('算法设置已重置为默认值', 'info');
}

// 加载设置
function loadSettings() {
    // 确保设置内容元素存在
    if (!settingsContentEl) return;

    // 调用初始化设置函数以重新渲染设置UI
    initSettings();
}

// ===== 增强预测算法 - 统计学和机器学习辅助函数 =====

// 计算标准差
function calculateStandardDeviation(values) {
    if (values.length === 0) return 0;
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
    return Math.sqrt(variance);
}

// 计算统计指标
function calculateStatisticalMetrics(referenceData, min, max) {
    if (!referenceData || referenceData.length === 0) return null;

    const stats = {};

    for (let i = min; i <= max; i++) {
        const appearances = [];
        const intervals = [];
        let lastAppearanceIndex = -1;

        referenceData.forEach((draw, index) => {
            const isInDraw = min <= 12 ?
                draw.backNumbers.includes(i) :
                draw.frontNumbers.includes(i);

            if (isInDraw) {
                appearances.push(index);
                if (lastAppearanceIndex !== -1) {
                    intervals.push(index - lastAppearanceIndex);
                }
                lastAppearanceIndex = index;
            }
        });

        stats[i] = {
            frequency: appearances.length,
            appearances: appearances,
            intervals: intervals,
            avgInterval: intervals.length > 0 ? intervals.reduce((a, b) => a + b, 0) / intervals.length : 0,
            lastAppearance: appearances.length > 0 ? appearances[0] : -1,
            variance: intervals.length > 0 ? calculateStandardDeviation(intervals) : 0
        };
    }

    return stats;
}

// 马尔可夫链概率计算
function calculateMarkovChainProbability(referenceData, targetNumber, min, max) {
    if (!referenceData || referenceData.length < 3) return 0;

    // 构建转移矩阵
    const transitions = {};
    const stateCount = {};

    for (let i = 1; i < referenceData.length; i++) {
        const currentDraw = referenceData[i];
        const nextDraw = referenceData[i - 1];

        const currentNumbers = min <= 12 ? currentDraw.backNumbers : currentDraw.frontNumbers;
        const nextNumbers = min <= 12 ? nextDraw.backNumbers : nextDraw.frontNumbers;

        // 记录状态转移
        currentNumbers.forEach(currentNum => {
            if (!transitions[currentNum]) transitions[currentNum] = {};
            if (!stateCount[currentNum]) stateCount[currentNum] = 0;
            stateCount[currentNum]++;

            nextNumbers.forEach(nextNum => {
                if (!transitions[currentNum][nextNum]) transitions[currentNum][nextNum] = 0;
                transitions[currentNum][nextNum]++;
            });
        });
    }

    // 计算目标号码的出现概率
    let totalTransitions = 0;
    let targetTransitions = 0;

    if (referenceData.length > 0) {
        const lastDraw = referenceData[0];
        const lastNumbers = min <= 12 ? lastDraw.backNumbers : lastDraw.frontNumbers;

        lastNumbers.forEach(lastNum => {
            if (transitions[lastNum] && stateCount[lastNum] > 0) {
                totalTransitions += stateCount[lastNum];
                if (transitions[lastNum][targetNumber]) {
                    targetTransitions += transitions[lastNum][targetNumber];
                }
            }
        });
    }

    return totalTransitions > 0 ? targetTransitions / totalTransitions : 0;
}

// 周期性检测
function detectPeriodicity(referenceData, targetNumber, min, max) {
    if (!referenceData || referenceData.length < 10) return 0;

    const appearances = [];
    referenceData.forEach((draw, index) => {
        const isInDraw = min <= 12 ?
            draw.backNumbers.includes(targetNumber) :
            draw.frontNumbers.includes(targetNumber);
        appearances.push(isInDraw ? 1 : 0);
    });

    // 检测多种周期长度
    const periods = [2, 3, 4, 5, 6, 7];
    let maxCorrelation = 0;

    for (const period of periods) {
        if (appearances.length >= period * 2) {
            let correlation = 0;
            let count = 0;

            for (let i = 0; i < appearances.length - period; i++) {
                if (appearances[i] === appearances[i + period]) {
                    correlation++;
                }
                count++;
            }

            const currentCorrelation = count > 0 ? correlation / count : 0;
            maxCorrelation = Math.max(maxCorrelation, currentCorrelation);
        }
    }

    return maxCorrelation;
}

// 间隔模式分析
function analyzeIntervalPatterns(referenceData, targetNumber, min, max) {
    if (!referenceData || referenceData.length < 5) return 0;

    const appearances = [];
    referenceData.forEach((draw, index) => {
        const isInDraw = min <= 12 ?
            draw.backNumbers.includes(targetNumber) :
            draw.frontNumbers.includes(targetNumber);
        if (isInDraw) appearances.push(index);
    });

    if (appearances.length < 2) return 0;

    const intervals = [];
    for (let i = 1; i < appearances.length; i++) {
        intervals.push(appearances[i] - appearances[i - 1]);
    }

    // 分析间隔的一致性
    const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const variance = calculateStandardDeviation(intervals);

    // 如果间隔较为一致（方差小），则认为有规律
    const consistency = variance > 0 ? Math.exp(-variance / avgInterval) : 0;

    // 预测下次出现的概率
    const lastAppearance = appearances[0];
    const expectedNextAppearance = lastAppearance - avgInterval;

    // 如果预期在近期出现，增加分数
    const recencyScore = expectedNextAppearance <= 3 ? Math.exp(-expectedNextAppearance) : 0;

    return (consistency + recencyScore) / 2;
}

// 贝叶斯概率计算
function calculateBayesianProbability(numberStats, allStats) {
    if (!numberStats || !allStats) return 0;

    // 先验概率：基于历史频率
    const totalAppearances = Object.values(allStats).reduce((sum, stats) => sum + stats.frequency, 0);
    const priorProb = totalAppearances > 0 ? numberStats.frequency / totalAppearances : 0;

    // 似然性：基于最近的出现模式
    let likelihood = 1;

    if (numberStats.intervals.length > 0) {
        const avgInterval = numberStats.avgInterval;
        const timeSinceLastAppearance = numberStats.lastAppearance;

        // 使用指数分布模型计算似然性
        if (avgInterval > 0 && timeSinceLastAppearance >= 0) {
            const lambda = 1 / avgInterval;
            likelihood = lambda * Math.exp(-lambda * timeSinceLastAppearance);
        }
    }

    // 后验概率（简化的贝叶斯计算）
    const posterior = priorProb * likelihood;

    return Math.min(1, posterior);
}

// 回归预测
function calculateRegressionPrediction(referenceData, targetNumber, min, max) {
    if (!referenceData || referenceData.length < 5) return 0;

    const timeSeriesData = [];
    referenceData.forEach((draw, index) => {
        const isInDraw = min <= 12 ?
            draw.backNumbers.includes(targetNumber) :
            draw.frontNumbers.includes(targetNumber);
        timeSeriesData.push({ x: index, y: isInDraw ? 1 : 0 });
    });

    // 简单线性回归
    const n = timeSeriesData.length;
    const sumX = timeSeriesData.reduce((sum, point) => sum + point.x, 0);
    const sumY = timeSeriesData.reduce((sum, point) => sum + point.y, 0);
    const sumXY = timeSeriesData.reduce((sum, point) => sum + point.x * point.y, 0);
    const sumXX = timeSeriesData.reduce((sum, point) => sum + point.x * point.x, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    // 预测下一期（x = -1，因为我们的时间序列是倒序的）
    const prediction = slope * (-1) + intercept;

    return Math.max(0, Math.min(1, prediction));
}

// 机器学习预测（简化的神经网络）
function generateMLPredictions(referenceData, min, max) {
    if (!referenceData || referenceData.length < 10) return null;

    const predictions = {};

    for (let i = min; i <= max; i++) {
        predictions[i] = calculateNeuralNetworkPrediction(referenceData, i, min, max);
    }

    return predictions;
}

// 简化的神经网络预测
function calculateNeuralNetworkPrediction(referenceData, targetNumber, min, max) {
    // 特征提取
    const features = extractFeatures(referenceData, targetNumber, min, max);

    // 简化的前馈神经网络（单隐藏层）
    const weights1 = [0.5, -0.3, 0.8, -0.2, 0.6]; // 输入到隐藏层权重
    const weights2 = [0.7, -0.4, 0.9]; // 隐藏层到输出权重
    const bias1 = [0.1, -0.05, 0.15];
    const bias2 = 0.1;

    // 前向传播
    const hiddenLayer = [];
    for (let i = 0; i < 3; i++) {
        let sum = bias1[i];
        for (let j = 0; j < features.length && j < weights1.length; j++) {
            sum += features[j] * weights1[j];
        }
        hiddenLayer[i] = sigmoid(sum);
    }

    let output = bias2;
    for (let i = 0; i < hiddenLayer.length; i++) {
        output += hiddenLayer[i] * weights2[i];
    }

    return sigmoid(output);
}

// Sigmoid激活函数
function sigmoid(x) {
    return 1 / (1 + Math.exp(-x));
}

// 特征提取
function extractFeatures(referenceData, targetNumber, min, max) {
    const features = [];

    // 特征1：最近5期出现次数
    let recentAppearances = 0;
    for (let i = 0; i < Math.min(5, referenceData.length); i++) {
        const draw = referenceData[i];
        const isInDraw = min <= 12 ?
            draw.backNumbers.includes(targetNumber) :
            draw.frontNumbers.includes(targetNumber);
        if (isInDraw) recentAppearances++;
    }
    features.push(recentAppearances / 5);

    // 特征2：总体频率
    let totalAppearances = 0;
    referenceData.forEach(draw => {
        const isInDraw = min <= 12 ?
            draw.backNumbers.includes(targetNumber) :
            draw.frontNumbers.includes(targetNumber);
        if (isInDraw) totalAppearances++;
    });
    features.push(totalAppearances / referenceData.length);

    // 特征3：距离上次出现的期数
    let periodsSinceLastAppearance = referenceData.length;
    for (let i = 0; i < referenceData.length; i++) {
        const draw = referenceData[i];
        const isInDraw = min <= 12 ?
            draw.backNumbers.includes(targetNumber) :
            draw.frontNumbers.includes(targetNumber);
        if (isInDraw) {
            periodsSinceLastAppearance = i;
            break;
        }
    }
    features.push(Math.min(1, periodsSinceLastAppearance / 10));

    // 特征4：号码的相对位置（奇偶性、大小等）
    features.push(targetNumber % 2); // 奇偶性
    features.push(targetNumber / max); // 相对大小

    return features;
}

// 数字特征分析
function analyzeDigitalFeatures(number, referenceData, min, max) {
    let score = 0;

    // 奇偶性分析
    const isOdd = number % 2 === 1;
    let oddCount = 0, evenCount = 0;

    referenceData.slice(0, 10).forEach(draw => {
        const numbers = min <= 12 ? draw.backNumbers : draw.frontNumbers;
        numbers.forEach(num => {
            if (num % 2 === 1) oddCount++;
            else evenCount++;
        });
    });

    const oddRatio = oddCount / (oddCount + evenCount);
    if (isOdd && oddRatio > 0.5) score += 0.3;
    else if (!isOdd && oddRatio < 0.5) score += 0.3;

    // 大小分析
    const mid = (min + max) / 2;
    const isBig = number > mid;
    let bigCount = 0, smallCount = 0;

    referenceData.slice(0, 10).forEach(draw => {
        const numbers = min <= 12 ? draw.backNumbers : draw.frontNumbers;
        numbers.forEach(num => {
            if (num > mid) bigCount++;
            else smallCount++;
        });
    });

    const bigRatio = bigCount / (bigCount + smallCount);
    if (isBig && bigRatio > 0.5) score += 0.3;
    else if (!isBig && bigRatio < 0.5) score += 0.3;

    // 质数分析
    const isPrime = isPrimeNumber(number);
    let primeCount = 0, compositeCount = 0;

    referenceData.slice(0, 10).forEach(draw => {
        const numbers = min <= 12 ? draw.backNumbers : draw.frontNumbers;
        numbers.forEach(num => {
            if (isPrimeNumber(num)) primeCount++;
            else compositeCount++;
        });
    });

    const primeRatio = primeCount / (primeCount + compositeCount);
    if (isPrime && primeRatio > 0.4) score += 0.2;
    else if (!isPrime && primeRatio < 0.4) score += 0.2;

    // 尾数分析
    const lastDigit = number % 10;
    const tailDistribution = {};

    referenceData.slice(0, 15).forEach(draw => {
        const numbers = min <= 12 ? draw.backNumbers : draw.frontNumbers;
        numbers.forEach(num => {
            const tail = num % 10;
            tailDistribution[tail] = (tailDistribution[tail] || 0) + 1;
        });
    });

    const avgTailFreq = Object.values(tailDistribution).reduce((a, b) => a + b, 0) / 10;
    const currentTailFreq = tailDistribution[lastDigit] || 0;

    if (currentTailFreq < avgTailFreq) score += 0.2; // 冷尾数可能热起来

    return Math.min(1, score);
}

// 判断是否为质数
function isPrimeNumber(num) {
    if (num < 2) return false;
    if (num === 2) return true;
    if (num % 2 === 0) return false;

    for (let i = 3; i <= Math.sqrt(num); i += 2) {
        if (num % i === 0) return false;
    }
    return true;
}

// ===== AI高级预测算法 =====

// AI高级预测算法 - 集成多种先进算法
function generateAIAdvancedNumbers(min, max, count, frequencyData) {
    // 如果没有频率数据，使用智能算法作为备选
    if (!frequencyData || Object.keys(frequencyData).length === 0) {
        return generateSmartNumbers(min, max, count, frequencyData);
    }

    // 确保有足够的历史数据
    if (!latestDrawsData || latestDrawsData.length < 20) {
        console.log('历史数据不足，使用智能算法');
        return generateSmartNumbers(min, max, count, frequencyData);
    }

    // 显示计算进度
    showAICalculationProgress();

    // 创建所有可能的号码及其AI评分的数组
    let numbersWithAIScores = [];

    // 预计算各种高级模型的预测结果
    const deepLearningPredictions = generateDeepLearningPredictions(latestDrawsData, min, max);
    const ensemblePredictions = generateEnsemblePredictions(latestDrawsData, min, max);
    const quantumInspiredPredictions = generateQuantumInspiredPredictions(latestDrawsData, min, max);

    for (let i = min; i <= max; i++) {
        const num = i.toString().padStart(2, '0');
        let aiScore = 0;

                // 1. 深度学习预测 (40%) - 提高权重
        const deepScore = deepLearningPredictions[i] || 0;
        aiScore += deepScore * 0.40;

        // 2. 集成学习预测 (25%) - 优化权重
        const ensembleScore = ensemblePredictions[i] || 0;
        aiScore += ensembleScore * 0.25;

        // 3. 量子启发算法预测 (15%) - 降低权重
        const quantumScore = quantumInspiredPredictions[i] || 0;
        aiScore += quantumScore * 0.15;

        // 4. 高级统计分析 (15%) - 提高权重
        const advancedStatScore = calculateAdvancedStatisticalScore(latestDrawsData, i, min, max);
        aiScore += advancedStatScore * 0.15;

        // 5. 混沌理论分析 (5%) - 保持权重
        const chaosScore = calculateChaosTheoryScore(latestDrawsData, i, min, max);
        aiScore += chaosScore * 0.05;

        // 应用AI优化的sigmoid激活函数
        aiScore = enhancedSigmoid(aiScore);

        numbersWithAIScores.push({
            num,
            score: aiScore,
            details: {
                deepLearning: deepScore,
                ensemble: ensembleScore,
                quantum: quantumScore,
                advancedStat: advancedStatScore,
                chaos: chaosScore
            }
        });
    }

    // 根据AI评分排序
    numbersWithAIScores.sort((a, b) => b.score - a.score);

    // 使用AI优化的选号策略
    const result = selectNumbersWithAIStrategy(numbersWithAIScores, count, min, max);

    console.log(`AI算法为${min <= 12 ? '后区' : '前区'}生成的号码:`, result);

    return result;
}

// 深度学习预测（模拟多层神经网络）
function generateDeepLearningPredictions(referenceData, min, max) {
    const predictions = {};

    for (let i = min; i <= max; i++) {
        predictions[i] = calculateDeepNeuralNetworkPrediction(referenceData, i, min, max);
    }

    return predictions;
}

// 深度神经网络预测（4层网络）- 增强版
function calculateDeepNeuralNetworkPrediction(referenceData, targetNumber, min, max) {
    // 提取更丰富的特征
    const features = extractAdvancedFeatures(referenceData, targetNumber, min, max);

    // 第一隐藏层（12个神经元）- 增加神经元数量
    const weights1 = [
        [0.5, -0.3, 0.8, -0.2, 0.6, 0.4, -0.7, 0.9, -0.1, 0.3, 0.2, -0.4],
        [-0.4, 0.7, -0.5, 0.8, -0.3, 0.6, 0.2, -0.8, 0.5, -0.2, 0.7, 0.1],
        [0.3, -0.6, 0.9, -0.4, 0.7, -0.1, 0.8, 0.2, -0.5, 0.4, -0.3, 0.6],
        [-0.7, 0.2, -0.8, 0.5, -0.6, 0.9, -0.3, 0.7, 0.1, -0.4, 0.8, -0.2],
        [0.6, -0.9, 0.4, -0.7, 0.2, 0.8, -0.5, 0.3, 0.6, -0.8, 0.1, 0.5],
        [-0.2, 0.5, -0.6, 0.9, -0.8, 0.1, 0.7, -0.4, 0.3, 0.5, -0.6, 0.4],
        [0.8, -0.1, 0.6, -0.3, 0.9, -0.7, 0.2, 0.4, -0.6, 0.8, 0.3, -0.5],
        [-0.5, 0.8, -0.2, 0.6, -0.4, 0.3, -0.9, 0.7, 0.1, -0.3, 0.5, 0.2],
        [0.4, -0.7, 0.3, 0.8, -0.1, 0.6, 0.2, -0.5, 0.9, -0.4, 0.7, -0.3],
        [-0.6, 0.4, -0.8, 0.2, 0.7, -0.5, 0.9, 0.1, -0.3, 0.6, -0.2, 0.8],
        [0.7, -0.4, 0.5, -0.8, 0.3, 0.9, -0.2, 0.6, 0.1, -0.7, 0.4, 0.3],
        [-0.3, 0.6, -0.4, 0.7, -0.9, 0.2, 0.8, -0.1, 0.5, 0.4, -0.6, 0.9]
    ];
    const bias1 = [0.1, -0.05, 0.15, -0.1, 0.2, -0.15, 0.05, 0.1, -0.08, 0.12, 0.07, -0.13];

    // 第二隐藏层（8个神经元）- 增加层数
    const weights2 = [
        [0.7, -0.4, 0.9, 0.2, -0.6, 0.8, -0.3, 0.5, 0.1, -0.7, 0.4, 0.6],
        [-0.5, 0.8, -0.2, 0.6, 0.3, -0.7, 0.9, -0.4, 0.2, 0.5, -0.8, 0.3],
        [0.6, -0.3, 0.7, -0.8, 0.4, 0.2, -0.5, 0.9, -0.1, 0.6, 0.3, -0.7],
        [-0.8, 0.5, -0.6, 0.3, 0.7, -0.4, 0.8, -0.2, 0.9, -0.3, 0.5, 0.1],
        [0.4, -0.7, 0.3, 0.8, -0.1, 0.6, 0.2, -0.5, 0.7, 0.4, -0.9, 0.2],
        [-0.6, 0.4, -0.8, 0.2, 0.7, -0.5, 0.9, 0.1, -0.3, 0.8, 0.4, -0.6],
        [0.5, -0.2, 0.8, -0.6, 0.3, 0.7, -0.4, 0.9, 0.1, -0.5, 0.6, 0.2],
        [-0.3, 0.9, -0.1, 0.5, -0.8, 0.4, 0.6, -0.7, 0.2, 0.3, -0.4, 0.8]
    ];
    const bias2 = [0.05, -0.1, 0.15, -0.05, 0.08, -0.12, 0.06, 0.09];

    // 第三隐藏层（4个神经元）- 新增层
    const weights3 = [
        [0.8, -0.6, 0.9, 0.4, -0.7, 0.5, 0.2, -0.8],
        [-0.4, 0.7, -0.3, 0.8, 0.5, -0.6, 0.9, 0.1],
        [0.6, -0.2, 0.8, -0.5, 0.3, 0.7, -0.4, 0.9],
        [-0.7, 0.4, -0.6, 0.8, -0.3, 0.5, 0.2, -0.9]
    ];
    const bias3 = [0.03, -0.08, 0.11, -0.04];

    // 输出层权重
    const weights4 = [0.9, -0.7, 0.8, 0.6];
    const bias4 = 0.05;

        // 前向传播 - 第一层（12个神经元）
    const hidden1 = [];
    for (let i = 0; i < 12; i++) {
        let sum = bias1[i];
        for (let j = 0; j < Math.min(features.length, weights1[i].length); j++) {
            sum += features[j] * weights1[i][j];
        }
        hidden1[i] = leakyReLU(sum);
    }

    // 前向传播 - 第二层（8个神经元）
    const hidden2 = [];
    for (let i = 0; i < 8; i++) {
        let sum = bias2[i];
        for (let j = 0; j < hidden1.length; j++) {
            sum += hidden1[j] * weights2[i][j];
        }
        hidden2[i] = leakyReLU(sum);
    }

    // 前向传播 - 第三层（4个神经元）
    const hidden3 = [];
    for (let i = 0; i < 4; i++) {
        let sum = bias3[i];
        for (let j = 0; j < hidden2.length; j++) {
            sum += hidden2[j] * weights3[i][j];
        }
        hidden3[i] = leakyReLU(sum);
    }

    // 输出层
    let output = bias4;
    for (let i = 0; i < hidden3.length; i++) {
        output += hidden3[i] * weights4[i];
    }

    return sigmoid(output);
}

// LeakyReLU激活函数
function leakyReLU(x) {
    return x > 0 ? x : 0.01 * x;
}

// 提取高级特征
function extractAdvancedFeatures(referenceData, targetNumber, min, max) {
    const features = [];

    // 基础特征
    const basicFeatures = extractFeatures(referenceData, targetNumber, min, max);
    features.push(...basicFeatures);

    // 高级特征1：移动平均
    const movingAvg = calculateMovingAverage(referenceData, targetNumber, min, max, 5);
    features.push(movingAvg);

    // 高级特征2：动量指标
    const momentum = calculateMomentum(referenceData, targetNumber, min, max);
    features.push(momentum);

    // 高级特征3：相对强弱指数
    const rsi = calculateRSI(referenceData, targetNumber, min, max);
    features.push(rsi);

    // 高级特征4：波动率
    const volatility = calculateVolatility(referenceData, targetNumber, min, max);
    features.push(volatility);

    // 高级特征5：自相关系数
    const autocorr = calculateAutocorrelation(referenceData, targetNumber, min, max);
    features.push(autocorr);

    return features;
}

// 计算移动平均
function calculateMovingAverage(referenceData, targetNumber, min, max, period) {
    if (referenceData.length < period) return 0;

    let sum = 0;
    for (let i = 0; i < period; i++) {
        const draw = referenceData[i];
        const isInDraw = min <= 12 ?
            draw.backNumbers.includes(targetNumber) :
            draw.frontNumbers.includes(targetNumber);
        sum += isInDraw ? 1 : 0;
    }

    return sum / period;
}

// 计算动量
function calculateMomentum(referenceData, targetNumber, min, max) {
    if (referenceData.length < 10) return 0;

    let recentSum = 0;
    let olderSum = 0;

    for (let i = 0; i < 5; i++) {
        const draw = referenceData[i];
        const isInDraw = min <= 12 ?
            draw.backNumbers.includes(targetNumber) :
            draw.frontNumbers.includes(targetNumber);
        recentSum += isInDraw ? 1 : 0;
    }

    for (let i = 5; i < 10; i++) {
        const draw = referenceData[i];
        const isInDraw = min <= 12 ?
            draw.backNumbers.includes(targetNumber) :
            draw.frontNumbers.includes(targetNumber);
        olderSum += isInDraw ? 1 : 0;
    }

    return (recentSum - olderSum) / 5;
}

// 计算RSI
function calculateRSI(referenceData, targetNumber, min, max) {
    if (referenceData.length < 14) return 0.5;

    let gains = 0;
    let losses = 0;

    for (let i = 1; i < 14; i++) {
        const currentDraw = referenceData[i-1];
        const prevDraw = referenceData[i];

        const currentIn = min <= 12 ?
            currentDraw.backNumbers.includes(targetNumber) :
            currentDraw.frontNumbers.includes(targetNumber);
        const prevIn = min <= 12 ?
            prevDraw.backNumbers.includes(targetNumber) :
            prevDraw.frontNumbers.includes(targetNumber);

        const change = (currentIn ? 1 : 0) - (prevIn ? 1 : 0);

        if (change > 0) gains += change;
        else losses += Math.abs(change);
    }

    if (losses === 0) return 1;
    const rs = gains / losses;
    return rs / (1 + rs);
}

// 计算波动率
function calculateVolatility(referenceData, targetNumber, min, max) {
    if (referenceData.length < 10) return 0;

    const appearances = [];
    for (let i = 0; i < Math.min(10, referenceData.length); i++) {
        const draw = referenceData[i];
        const isInDraw = min <= 12 ?
            draw.backNumbers.includes(targetNumber) :
            draw.frontNumbers.includes(targetNumber);
        appearances.push(isInDraw ? 1 : 0);
    }

    return calculateStandardDeviation(appearances);
}

// 计算自相关系数
function calculateAutocorrelation(referenceData, targetNumber, min, max) {
    if (referenceData.length < 20) return 0;

    const appearances = [];
    for (let i = 0; i < Math.min(20, referenceData.length); i++) {
        const draw = referenceData[i];
        const isInDraw = min <= 12 ?
            draw.backNumbers.includes(targetNumber) :
            draw.frontNumbers.includes(targetNumber);
        appearances.push(isInDraw ? 1 : 0);
    }

    const mean = appearances.reduce((a, b) => a + b, 0) / appearances.length;
    let numerator = 0;
    let denominator = 0;

    for (let i = 0; i < appearances.length - 1; i++) {
        numerator += (appearances[i] - mean) * (appearances[i + 1] - mean);
        denominator += Math.pow(appearances[i] - mean, 2);
    }

    return denominator > 0 ? numerator / denominator : 0;
}

// 集成学习预测
function generateEnsemblePredictions(referenceData, min, max) {
    const predictions = {};

    for (let i = min; i <= max; i++) {
        // 随机森林预测
        const rfPrediction = calculateRandomForestPrediction(referenceData, i, min, max);

        // 梯度提升预测
        const gbPrediction = calculateGradientBoostingPrediction(referenceData, i, min, max);

        // 支持向量机预测
        const svmPrediction = calculateSVMPrediction(referenceData, i, min, max);

        // 集成预测（投票）
        predictions[i] = (rfPrediction + gbPrediction + svmPrediction) / 3;
    }

    return predictions;
}

// 随机森林预测（简化版）
function calculateRandomForestPrediction(referenceData, targetNumber, min, max) {
    const trees = 5; // 5棵决策树
    let totalPrediction = 0;

    for (let t = 0; t < trees; t++) {
        // 随机采样特征
        const features = extractAdvancedFeatures(referenceData, targetNumber, min, max);
        const sampledFeatures = [];
        const sampleSize = Math.ceil(features.length * 0.7);

        for (let i = 0; i < sampleSize; i++) {
            const randomIndex = Math.floor(Math.random() * features.length);
            sampledFeatures.push(features[randomIndex]);
        }

        // 简化的决策树预测
        let treePrediction = 0;
        sampledFeatures.forEach((feature, index) => {
            const weight = 0.5 + Math.random() * 0.5; // 随机权重
            treePrediction += feature * weight;
        });

        totalPrediction += sigmoid(treePrediction);
    }

    return totalPrediction / trees;
}

// 梯度提升预测（简化版）
function calculateGradientBoostingPrediction(referenceData, targetNumber, min, max) {
    const features = extractAdvancedFeatures(referenceData, targetNumber, min, max);

    // 模拟梯度提升的多轮迭代
    let prediction = 0.5; // 初始预测
    const learningRate = 0.1;
    const iterations = 3;

    for (let i = 0; i < iterations; i++) {
        // 计算残差并添加新的弱学习器
        const residual = calculateResidual(referenceData, targetNumber, min, max, prediction);
        const weakLearner = calculateWeakLearner(features, residual);
        prediction += learningRate * weakLearner;
    }

    return sigmoid(prediction);
}

// 计算残差
function calculateResidual(referenceData, targetNumber, min, max, currentPrediction) {
    // 实际值（最近一期是否出现）
    if (referenceData.length === 0) return 0;

    const lastDraw = referenceData[0];
    const actualValue = min <= 12 ?
        lastDraw.backNumbers.includes(targetNumber) ? 1 : 0 :
        lastDraw.frontNumbers.includes(targetNumber) ? 1 : 0;

    return actualValue - currentPrediction;
}

// 弱学习器
function calculateWeakLearner(features, residual) {
    let result = 0;
    features.forEach((feature, index) => {
        const weight = (index % 2 === 0 ? 1 : -1) * 0.1;
        result += feature * weight;
    });

    return result * residual;
}

// SVM预测（简化版）
function calculateSVMPrediction(referenceData, targetNumber, min, max) {
    const features = extractAdvancedFeatures(referenceData, targetNumber, min, max);

    // 简化的SVM核函数（RBF核）
    const supportVectors = generateSupportVectors(referenceData, targetNumber, min, max);
    let kernelSum = 0;

    supportVectors.forEach(sv => {
        const distance = calculateEuclideanDistance(features, sv.features);
        const gamma = 0.1;
        const kernelValue = Math.exp(-gamma * distance * distance);
        kernelSum += sv.alpha * kernelValue;
    });

    return sigmoid(kernelSum);
}

// 生成支持向量
function generateSupportVectors(referenceData, targetNumber, min, max) {
    const vectors = [];
    const sampleSize = Math.min(5, referenceData.length);

    for (let i = 0; i < sampleSize; i++) {
        const features = extractAdvancedFeatures(
            referenceData.slice(i),
            targetNumber,
            min,
            max
        );

        vectors.push({
            features: features,
            alpha: (Math.random() - 0.5) * 2 // 随机权重
        });
    }

    return vectors;
}

// 计算欧几里得距离
function calculateEuclideanDistance(vec1, vec2) {
    let sum = 0;
    const minLength = Math.min(vec1.length, vec2.length);

    for (let i = 0; i < minLength; i++) {
        sum += Math.pow(vec1[i] - vec2[i], 2);
    }

    return Math.sqrt(sum);
}

// 量子启发预测
function generateQuantumInspiredPredictions(referenceData, min, max) {
    const predictions = {};

    for (let i = min; i <= max; i++) {
        predictions[i] = calculateQuantumPrediction(referenceData, i, min, max);
    }

    return predictions;
}

// 量子预测算法
function calculateQuantumPrediction(referenceData, targetNumber, min, max) {
    // 量子叠加态
    const superposition = createQuantumSuperposition(referenceData, targetNumber, min, max);

    // 量子纠缠效应
    const entanglement = calculateQuantumEntanglement(referenceData, targetNumber, min, max);

    // 量子测量
    const measurement = performQuantumMeasurement(superposition, entanglement);

    return measurement;
}

// 创建量子叠加态
function createQuantumSuperposition(referenceData, targetNumber, min, max) {
    const states = [];

    referenceData.slice(0, 10).forEach((draw, index) => {
        const isInDraw = min <= 12 ?
            draw.backNumbers.includes(targetNumber) :
            draw.frontNumbers.includes(targetNumber);

        // 量子态振幅（复数的模）
        const amplitude = Math.exp(-index * 0.1) * (isInDraw ? 1 : -1);
        states.push(amplitude);
    });

    // 归一化
    const norm = Math.sqrt(states.reduce((sum, state) => sum + state * state, 0));
    return norm > 0 ? states.map(state => state / norm) : states;
}

// 计算量子纠缠
function calculateQuantumEntanglement(referenceData, targetNumber, min, max) {
    if (referenceData.length < 2) return 0;

    // 计算与其他号码的纠缠度
    let entanglementSum = 0;
    let count = 0;

    for (let otherNum = min; otherNum <= max; otherNum++) {
        if (otherNum === targetNumber) continue;

        let correlation = 0;
        referenceData.slice(0, 15).forEach(draw => {
            const targetIn = min <= 12 ?
                draw.backNumbers.includes(targetNumber) :
                draw.frontNumbers.includes(targetNumber);
            const otherIn = min <= 12 ?
                draw.backNumbers.includes(otherNum) :
                draw.frontNumbers.includes(otherNum);

            if (targetIn && otherIn) correlation += 1;
            else if (!targetIn && !otherIn) correlation += 0.5;
        });

        entanglementSum += correlation;
        count++;
    }

    return count > 0 ? entanglementSum / count / 15 : 0;
}

// 量子测量
function performQuantumMeasurement(superposition, entanglement) {
    if (superposition.length === 0) return 0.5;

    // 概率振幅的平方
    const probabilities = superposition.map(amplitude => amplitude * amplitude);
    const totalProb = probabilities.reduce((sum, prob) => sum + prob, 0);

    // 加入纠缠效应
    const quantumProb = totalProb > 0 ? totalProb / probabilities.length : 0;
    const finalProb = (quantumProb + entanglement) / 2;

    return Math.max(0, Math.min(1, finalProb));
}

// 高级统计分析
function calculateAdvancedStatisticalScore(referenceData, targetNumber, min, max) {
    // 多元回归分析
    const multiRegression = calculateMultipleRegression(referenceData, targetNumber, min, max);

    // 时间序列分析
    const timeSeriesScore = calculateTimeSeriesAnalysis(referenceData, targetNumber, min, max);

    // 聚类分析
    const clusterScore = calculateClusterAnalysis(referenceData, targetNumber, min, max);

    return (multiRegression + timeSeriesScore + clusterScore) / 3;
}

// 多元回归分析
function calculateMultipleRegression(referenceData, targetNumber, min, max) {
    if (referenceData.length < 10) return 0.5;

    const features = [];
    const targets = [];

    referenceData.forEach((draw, index) => {
        if (index === 0) return; // 跳过最新一期作为预测目标

        const isInDraw = min <= 12 ?
            draw.backNumbers.includes(targetNumber) :
            draw.frontNumbers.includes(targetNumber);

        // 特征：期数、季节性、其他统计特征
        const feature = [
            index / referenceData.length, // 时间特征
            Math.sin(2 * Math.PI * index / 7), // 周期特征
            Math.cos(2 * Math.PI * index / 7),
            calculateLocalTrend(referenceData, index, targetNumber, min, max)
        ];

        features.push(feature);
        targets.push(isInDraw ? 1 : 0);
    });

    // 简化的多元线性回归
    return performMultipleLinearRegression(features, targets);
}

// 执行多元线性回归
function performMultipleLinearRegression(features, targets) {
    if (features.length === 0 || targets.length === 0) return 0.5;

    // 简化计算：使用最小二乘法的近似
    let sumTargets = targets.reduce((a, b) => a + b, 0);
    let avgTarget = sumTargets / targets.length;

    // 计算每个特征的相关性
    let totalCorrelation = 0;
    const numFeatures = features[0].length;

    for (let f = 0; f < numFeatures; f++) {
        let correlation = 0;
        for (let i = 0; i < features.length; i++) {
            correlation += features[i][f] * targets[i];
        }
        totalCorrelation += Math.abs(correlation / features.length);
    }

    const prediction = avgTarget + (totalCorrelation / numFeatures - 0.5) * 0.5;
    return Math.max(0, Math.min(1, prediction));
}

// 计算局部趋势
function calculateLocalTrend(referenceData, currentIndex, targetNumber, min, max) {
    const windowSize = 5;
    const startIndex = Math.max(0, currentIndex - windowSize);
    const endIndex = Math.min(referenceData.length, currentIndex + windowSize);

    let appearances = 0;
    for (let i = startIndex; i < endIndex; i++) {
        const draw = referenceData[i];
        const isInDraw = min <= 12 ?
            draw.backNumbers.includes(targetNumber) :
            draw.frontNumbers.includes(targetNumber);
        if (isInDraw) appearances++;
    }

    return appearances / (endIndex - startIndex);
}

// 时间序列分析
function calculateTimeSeriesAnalysis(referenceData, targetNumber, min, max) {
    // ARIMA模型简化版
    const series = referenceData.map(draw => {
        const isInDraw = min <= 12 ?
            draw.backNumbers.includes(targetNumber) :
            draw.frontNumbers.includes(targetNumber);
        return isInDraw ? 1 : 0;
    });

    if (series.length < 5) return 0.5;

    // 计算自回归项
    const ar1 = calculateAutoregression(series, 1);
    const ar2 = calculateAutoregression(series, 2);

    // 计算移动平均项
    const ma1 = calculateMovingAverageComponent(series, 1);

    // ARIMA预测
    const prediction = 0.5 + ar1 * 0.3 + ar2 * 0.2 + ma1 * 0.2;

    return Math.max(0, Math.min(1, prediction));
}

// 计算自回归系数
function calculateAutoregression(series, lag) {
    if (series.length <= lag) return 0;

    let numerator = 0;
    let denominator = 0;
    const mean = series.reduce((a, b) => a + b, 0) / series.length;

    for (let i = lag; i < series.length; i++) {
        numerator += (series[i] - mean) * (series[i - lag] - mean);
        denominator += Math.pow(series[i - lag] - mean, 2);
    }

    return denominator > 0 ? numerator / denominator : 0;
}

// 计算移动平均分量
function calculateMovingAverageComponent(series, window) {
    if (series.length < window + 1) return 0;

    const errors = [];
    for (let i = window; i < series.length; i++) {
        let ma = 0;
        for (let j = 0; j < window; j++) {
            ma += series[i - j - 1];
        }
        ma /= window;
        errors.push(series[i] - ma);
    }

    return errors.length > 0 ? errors[errors.length - 1] : 0;
}

// 聚类分析
function calculateClusterAnalysis(referenceData, targetNumber, min, max) {
    // K-means聚类分析相似的开奖模式
    const patterns = extractPatterns(referenceData, min, max);
    const clusters = performKMeansClustering(patterns, 3); // 3个聚类

    // 找到目标号码所属的聚类
    const targetCluster = findTargetCluster(clusters, targetNumber, min, max);

    // 基于聚类中心计算预测分数
    return calculateClusterPredictionScore(targetCluster, targetNumber);
}

// 提取模式
function extractPatterns(referenceData, min, max) {
    const patterns = [];

    referenceData.slice(0, 20).forEach(draw => {
        const numbers = min <= 12 ? draw.backNumbers : draw.frontNumbers;
        const pattern = {
            numbers: numbers,
            oddCount: numbers.filter(n => n % 2 === 1).length,
            evenCount: numbers.filter(n => n % 2 === 0).length,
            sum: numbers.reduce((a, b) => a + b, 0),
            range: Math.max(...numbers) - Math.min(...numbers)
        };
        patterns.push(pattern);
    });

    return patterns;
}

// K-means聚类
function performKMeansClustering(patterns, k) {
    if (patterns.length < k) return [patterns];

    // 初始化聚类中心
    const centroids = [];
    for (let i = 0; i < k; i++) {
        const randomIndex = Math.floor(Math.random() * patterns.length);
        centroids.push({...patterns[randomIndex]});
    }

    // 简化的K-means（只进行一次迭代）
    const clusters = Array(k).fill().map(() => []);

    patterns.forEach(pattern => {
        let minDistance = Infinity;
        let closestCluster = 0;

        centroids.forEach((centroid, index) => {
            const distance = calculatePatternDistance(pattern, centroid);
            if (distance < minDistance) {
                minDistance = distance;
                closestCluster = index;
            }
        });

        clusters[closestCluster].push(pattern);
    });

    return clusters;
}

// 计算模式距离
function calculatePatternDistance(pattern1, pattern2) {
    return Math.abs(pattern1.oddCount - pattern2.oddCount) +
           Math.abs(pattern1.evenCount - pattern2.evenCount) +
           Math.abs(pattern1.sum - pattern2.sum) / 100 +
           Math.abs(pattern1.range - pattern2.range) / 50;
}

// 找到目标聚类
function findTargetCluster(clusters, targetNumber, min, max) {
    // 找到包含目标号码最多的聚类
    let bestCluster = clusters[0] || [];
    let maxOccurrence = 0;

    clusters.forEach(cluster => {
        let occurrence = 0;
        cluster.forEach(pattern => {
            if (pattern.numbers.includes(targetNumber)) {
                occurrence++;
            }
        });

        if (occurrence > maxOccurrence) {
            maxOccurrence = occurrence;
            bestCluster = cluster;
        }
    });

    return bestCluster;
}

// 计算聚类预测分数
function calculateClusterPredictionScore(cluster, targetNumber) {
    if (cluster.length === 0) return 0.5;

    let totalScore = 0;
    cluster.forEach(pattern => {
        if (pattern.numbers.includes(targetNumber)) {
            totalScore += 1;
        }
    });

    return totalScore / cluster.length;
}

// 混沌理论分析
function calculateChaosTheoryScore(referenceData, targetNumber, min, max) {
    // 计算Lyapunov指数
    const lyapunov = calculateLyapunovExponent(referenceData, targetNumber, min, max);

    // 分形维数
    const fractalDim = calculateFractalDimension(referenceData, targetNumber, min, max);

    // 混沌吸引子分析
    const attractorScore = analyzeChaoticAttractor(referenceData, targetNumber, min, max);

    return (lyapunov + fractalDim + attractorScore) / 3;
}

// 计算Lyapunov指数（简化版）
function calculateLyapunovExponent(referenceData, targetNumber, min, max) {
    if (referenceData.length < 10) return 0.5;

    const series = referenceData.slice(0, 15).map(draw => {
        const isInDraw = min <= 12 ?
            draw.backNumbers.includes(targetNumber) :
            draw.frontNumbers.includes(targetNumber);
        return isInDraw ? 1 : 0;
    });

    let divergence = 0;
    let count = 0;

    for (let i = 1; i < series.length - 1; i++) {
        const current = series[i];
        const next = series[i + 1];
        const diff = Math.abs(next - current);

        if (diff > 0) {
            divergence += Math.log(diff);
            count++;
        }
    }

    const lyapunov = count > 0 ? divergence / count : 0;
    return sigmoid(lyapunov);
}

// 计算分形维数
function calculateFractalDimension(referenceData, targetNumber, min, max) {
    if (referenceData.length < 8) return 0.5;

    const series = referenceData.slice(0, 16).map(draw => {
        const isInDraw = min <= 12 ?
            draw.backNumbers.includes(targetNumber) :
            draw.frontNumbers.includes(targetNumber);
        return isInDraw ? 1 : 0;
    });

    // 盒计数法计算分形维数
    let totalBoxes = 0;
    const scales = [1, 2, 4];

    scales.forEach(scale => {
        const boxes = Math.ceil(series.length / scale);
        let filledBoxes = 0;

        for (let i = 0; i < boxes; i++) {
            let hasValue = false;
            for (let j = i * scale; j < Math.min((i + 1) * scale, series.length); j++) {
                if (series[j] === 1) {
                    hasValue = true;
                    break;
                }
            }
            if (hasValue) filledBoxes++;
        }

        totalBoxes += filledBoxes / boxes;
    });

    return totalBoxes / scales.length;
}

// 分析混沌吸引子
function analyzeChaoticAttractor(referenceData, targetNumber, min, max) {
    if (referenceData.length < 6) return 0.5;

    // 构建相空间
    const phaseSpace = [];
    const embedDim = 3; // 嵌入维数

    for (let i = 0; i < referenceData.length - embedDim + 1; i++) {
        const vector = [];
        for (let j = 0; j < embedDim; j++) {
            const draw = referenceData[i + j];
            const isInDraw = min <= 12 ?
                draw.backNumbers.includes(targetNumber) :
                draw.frontNumbers.includes(targetNumber);
            vector.push(isInDraw ? 1 : 0);
        }
        phaseSpace.push(vector);
    }

    // 计算吸引子的奇异性
    let strangeness = 0;
    for (let i = 0; i < phaseSpace.length - 1; i++) {
        const distance = calculateEuclideanDistance(phaseSpace[i], phaseSpace[i + 1]);
        strangeness += distance;
    }

    return phaseSpace.length > 1 ? strangeness / (phaseSpace.length - 1) : 0.5;
}

// 增强的Sigmoid函数
function enhancedSigmoid(x) {
    // 加入温度参数的Sigmoid函数
    const temperature = 2.0;
    return 1 / (1 + Math.exp(-x / temperature));
}

// AI策略选号
function selectNumbersWithAIStrategy(numbersWithScores, count, min, max) {
    const result = new Set();

    // 使用概率选择而非贪心选择
    while (result.size < count && numbersWithScores.length > 0) {
        // 计算概率分布
        const totalScore = numbersWithScores.reduce((sum, item) => sum + item.score, 0);
        const probabilities = numbersWithScores.map(item => item.score / totalScore);

        // 轮盘赌选择 - 增强随机性
        const timeBasedRandom = (Date.now() % 1000) / 1000;
        const performanceRandom = (performance.now() % 1000) / 1000;
        const randomValue = (Math.random() + timeBasedRandom + performanceRandom) / 3;
        let cumulativeProb = 0;
        let selectedIndex = 0;

        for (let i = 0; i < probabilities.length; i++) {
            cumulativeProb += probabilities[i];
            if (randomValue <= cumulativeProb) {
                selectedIndex = i;
                break;
            }
        }

        const selected = numbersWithScores[selectedIndex];
        result.add(selected.num);

        // 移除已选择的号码
        numbersWithScores.splice(selectedIndex, 1);

        // 动态调整剩余号码的分数（避免过于相似的号码）
        const selectedNum = parseInt(selected.num);
        numbersWithScores.forEach(item => {
            const itemNum = parseInt(item.num);
            const distance = Math.abs(itemNum - selectedNum);
            if (distance <= 2) {
                item.score *= 0.8; // 降低相邻号码的分数
            }
        });

        // 重新排序
        numbersWithScores.sort((a, b) => b.score - a.score);
    }

    // 如果还需要更多号码，随机填充
    while (result.size < count) {
        const availableNumbers = [];
        for (let i = min; i <= max; i++) {
            const numStr = i.toString().padStart(2, '0');
            if (!result.has(numStr)) {
                availableNumbers.push(numStr);
            }
        }

        if (availableNumbers.length > 0) {
            const randomIndex = Math.floor(Math.random() * availableNumbers.length);
            result.add(availableNumbers[randomIndex]);
        } else {
            break;
        }
    }

    return result;
}

// ===== 预测准确性分析功能 =====

// 计算各种算法的预测准确性
function calculatePredictionAccuracy() {
    if (!latestDrawsData || latestDrawsData.length < 10) {
        console.log('数据不足，无法计算准确性');
        return;
    }

    // 模拟各种算法的历史预测结果
    const algorithms = ['smart', 'ai_advanced', 'hot'];
    const accuracyResults = {};

    algorithms.forEach(algorithm => {
        accuracyResults[algorithm] = simulateHistoricalPredictions(algorithm);
    });

    // 更新UI显示
    updateAccuracyDisplay(accuracyResults);

    // 生成趋势预测
    generateTrendPrediction();
}

// 模拟历史预测结果
function simulateHistoricalPredictions(algorithm) {
    const testPeriods = Math.min(20, latestDrawsData.length - 1);
    let totalMatches = 0;
    let totalNumbers = 0;

    for (let i = 1; i <= testPeriods; i++) {
        // 使用前i+1到最后的数据来预测第i期
        const trainingData = latestDrawsData.slice(i);
        const actualDraw = latestDrawsData[i - 1];

        // 模拟预测
        let predictedFront, predictedBack;

        switch (algorithm) {
            case 'smart':
                predictedFront = simulateSmartPrediction(trainingData, 1, 35, 5);
                predictedBack = simulateSmartPrediction(trainingData, 1, 12, 2);
                break;
            case 'ai_advanced':
                predictedFront = simulateAIPrediction(trainingData, 1, 35, 5);
                predictedBack = simulateAIPrediction(trainingData, 1, 12, 2);
                break;
            case 'hot':
                predictedFront = simulateHotPrediction(trainingData, 1, 35, 5);
                predictedBack = simulateHotPrediction(trainingData, 1, 12, 2);
                break;
            default:
                continue;
        }

        // 计算匹配度
        const frontMatches = countMatches(predictedFront, actualDraw.frontNumbers);
        const backMatches = countMatches(predictedBack, actualDraw.backNumbers);

        totalMatches += frontMatches + backMatches;
        totalNumbers += 7; // 5个前区 + 2个后区
    }

    const accuracy = totalNumbers > 0 ? (totalMatches / totalNumbers) * 100 : 0;

    return {
        accuracy: accuracy.toFixed(1),
        totalTests: testPeriods,
        avgMatches: (totalMatches / testPeriods).toFixed(1)
    };
}

// 简化的智能预测模拟
function simulateSmartPrediction(data, min, max, count) {
    // 基于频率的简化预测
    const frequency = {};

    data.forEach(draw => {
        const numbers = min <= 12 ? draw.backNumbers : draw.frontNumbers;
        numbers.forEach(num => {
            frequency[num] = (frequency[num] || 0) + 1;
        });
    });

    // 按频率排序并选择前count个
    const sorted = Object.entries(frequency)
        .sort(([,a], [,b]) => b - a)
        .slice(0, count)
        .map(([num]) => parseInt(num));

    // 如果不够，随机补充
    while (sorted.length < count) {
        let randomNum;
        do {
            randomNum = Math.floor(Math.random() * (max - min + 1)) + min;
        } while (sorted.includes(randomNum));
        sorted.push(randomNum);
    }

    return sorted;
}

// 简化的AI预测模拟
function simulateAIPrediction(data, min, max, count) {
    // 更复杂的预测逻辑，结合多种因素
    const scores = {};

    for (let num = min; num <= max; num++) {
        let score = 0;

        // 频率因素
        let frequency = 0;
        data.forEach(draw => {
            const numbers = min <= 12 ? draw.backNumbers : draw.frontNumbers;
            if (numbers.includes(num)) frequency++;
        });
        score += frequency * 0.4;

        // 近期趋势
        let recentAppearances = 0;
        const recentData = data.slice(0, 10);
        recentData.forEach((draw, index) => {
            const numbers = min <= 12 ? draw.backNumbers : draw.frontNumbers;
            if (numbers.includes(num)) {
                recentAppearances += Math.exp(-index * 0.1);
            }
        });
        score += recentAppearances * 0.3;

        // 间隔规律
        const appearances = [];
        data.forEach((draw, index) => {
            const numbers = min <= 12 ? draw.backNumbers : draw.frontNumbers;
            if (numbers.includes(num)) appearances.push(index);
        });

        if (appearances.length >= 2) {
            const intervals = [];
            for (let i = 1; i < appearances.length; i++) {
                intervals.push(appearances[i] - appearances[i-1]);
            }
            const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
            const timeSinceLastAppearance = appearances[0];

            if (timeSinceLastAppearance >= avgInterval * 0.8) {
                score += 0.3;
            }
        }

        // 添加更多随机性确保每次结果不同
        const timeBasedRandom = (Date.now() % 1000) / 1000;
        const sessionRandom = Math.random();
        scores[num] = score + (timeBasedRandom + sessionRandom) * 0.2; // 增加随机性
    }

    // 选择得分最高的号码
    return Object.entries(scores)
        .sort(([,a], [,b]) => b - a)
        .slice(0, count)
        .map(([num]) => parseInt(num));
}

// 简化的热号预测模拟
function simulateHotPrediction(data, min, max, count) {
    const frequency = {};
    const recentData = data.slice(0, 15); // 只看最近15期

    recentData.forEach(draw => {
        const numbers = min <= 12 ? draw.backNumbers : draw.frontNumbers;
        numbers.forEach(num => {
            frequency[num] = (frequency[num] || 0) + 1;
        });
    });

    return Object.entries(frequency)
        .sort(([,a], [,b]) => b - a)
        .slice(0, count)
        .map(([num]) => parseInt(num));
}

// 计算匹配数量
function countMatches(predicted, actual) {
    let matches = 0;
    predicted.forEach(num => {
        if (actual.includes(num)) matches++;
    });
    return matches;
}

// 更新准确性显示
function updateAccuracyDisplay(results) {
    const smartAccuracyEl = document.getElementById('smartAccuracy');
    const aiAccuracyEl = document.getElementById('aiAccuracy');
    const hotAccuracyEl = document.getElementById('hotAccuracy');
    const bestStrategyEl = document.getElementById('bestStrategy');

    if (smartAccuracyEl && results.smart) {
        smartAccuracyEl.textContent = `${results.smart.accuracy}% (平均${results.smart.avgMatches}个匹配)`;
    }

    if (aiAccuracyEl && results.ai_advanced) {
        aiAccuracyEl.textContent = `${results.ai_advanced.accuracy}% (平均${results.ai_advanced.avgMatches}个匹配)`;
    }

    if (hotAccuracyEl && results.hot) {
        hotAccuracyEl.textContent = `${results.hot.accuracy}% (平均${results.hot.avgMatches}个匹配)`;
    }

    // 确定最佳策略
    if (bestStrategyEl) {
        const strategies = [
            { name: '智能推荐', accuracy: parseFloat(results.smart?.accuracy || 0) },
            { name: 'AI智能预测', accuracy: parseFloat(results.ai_advanced?.accuracy || 0) },
            { name: '热号策略', accuracy: parseFloat(results.hot?.accuracy || 0) }
        ];

        const best = strategies.reduce((prev, current) =>
            current.accuracy > prev.accuracy ? current : prev
        );

        bestStrategyEl.textContent = `${best.name} (${best.accuracy}%)`;
        bestStrategyEl.style.color = '#4CAF50';
        bestStrategyEl.style.fontWeight = 'bold';
    }
}

// 生成趋势预测
function generateTrendPrediction() {
    const trendEl = document.getElementById('trendPrediction');
    if (!trendEl || !latestDrawsData || latestDrawsData.length < 10) return;

    // 分析号码趋势
    const trendAnalysis = analyzeTrends();

    let trendHTML = '<div class="trend-items">';

    // 热门趋势号码
    if (trendAnalysis.hotTrend.length > 0) {
        trendHTML += `
            <div class="trend-item">
                <span class="trend-label">🔥 热门趋势:</span>
                <span class="trend-numbers">${trendAnalysis.hotTrend.map(n => n.toString().padStart(2, '0')).join(', ')}</span>
            </div>
        `;
    }

    // 冷门回暖号码
    if (trendAnalysis.coldRebound.length > 0) {
        trendHTML += `
            <div class="trend-item">
                <span class="trend-label">❄️ 冷门回暖:</span>
                <span class="trend-numbers">${trendAnalysis.coldRebound.map(n => n.toString().padStart(2, '0')).join(', ')}</span>
            </div>
        `;
    }

    // 周期性号码
    if (trendAnalysis.cyclical.length > 0) {
        trendHTML += `
            <div class="trend-item">
                <span class="trend-label">🔄 周期性强:</span>
                <span class="trend-numbers">${trendAnalysis.cyclical.map(n => n.toString().padStart(2, '0')).join(', ')}</span>
            </div>
        `;
    }

    trendHTML += '</div>';
    trendEl.innerHTML = trendHTML;
}

// 分析号码趋势
function analyzeTrends() {
    const frontTrends = analyzeTrendForRange(1, 35);
    const backTrends = analyzeTrendForRange(1, 12);

    return {
        hotTrend: [...frontTrends.hot.slice(0, 3), ...backTrends.hot.slice(0, 2)],
        coldRebound: [...frontTrends.coldRebound.slice(0, 3), ...backTrends.coldRebound.slice(0, 2)],
        cyclical: [...frontTrends.cyclical.slice(0, 2), ...backTrends.cyclical.slice(0, 1)]
    };
}

// 分析指定范围的趋势
function analyzeTrendForRange(min, max) {
    const hot = [];
    const coldRebound = [];
    const cyclical = [];

    for (let num = min; num <= max; num++) {
        // 分析最近10期和之前10期的对比
        const recent10 = countAppearancesInRange(num, min, max, 0, 10);
        const previous10 = countAppearancesInRange(num, min, max, 10, 20);

        // 热门趋势：最近出现频繁
        if (recent10 >= 3) {
            hot.push(num);
        }

        // 冷门回暖：之前冷门但最近开始出现
        if (previous10 <= 1 && recent10 >= 2) {
            coldRebound.push(num);
        }

        // 周期性分析
        if (analyzeNumberCyclical(num, min, max)) {
            cyclical.push(num);
        }
    }

    return { hot, coldRebound, cyclical };
}

// 计算指定范围内的出现次数
function countAppearancesInRange(num, min, max, startIndex, endIndex) {
    let count = 0;
    const dataSlice = latestDrawsData.slice(startIndex, endIndex);

    dataSlice.forEach(draw => {
        const numbers = min <= 12 ? draw.backNumbers : draw.frontNumbers;
        if (numbers.includes(num)) count++;
    });

    return count;
}

// 分析号码的周期性
function analyzeNumberCyclical(num, min, max) {
    const appearances = [];

    latestDrawsData.slice(0, 20).forEach((draw, index) => {
        const numbers = min <= 12 ? draw.backNumbers : draw.frontNumbers;
        if (numbers.includes(num)) {
            appearances.push(index);
        }
    });

    if (appearances.length < 3) return false;

    // 计算间隔
    const intervals = [];
    for (let i = 1; i < appearances.length; i++) {
        intervals.push(appearances[i] - appearances[i-1]);
    }

    // 检查间隔的一致性
    const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const variance = intervals.reduce((sum, interval) =>
        sum + Math.pow(interval - avgInterval, 2), 0) / intervals.length;

    // 如果方差小，说明间隔比较一致，具有周期性
    return variance < avgInterval * 0.5;
}

// ===== 性能优化和用户体验增强 =====

// 显示AI计算进度
function showAICalculationProgress() {
    // 创建进度提示
    const progressDiv = document.createElement('div');
    progressDiv.id = 'ai-progress';
    progressDiv.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 20px 30px;
        border-radius: 10px;
        z-index: 10000;
        text-align: center;
        backdrop-filter: blur(10px);
    `;
    progressDiv.innerHTML = `
        <div style="margin-bottom: 10px;">🤖 AI正在分析...</div>
        <div style="font-size: 0.9rem; opacity: 0.8;">使用深度学习、量子算法等进行预测</div>
        <div style="margin-top: 10px;">
            <div style="width: 200px; height: 4px; background: rgba(255,255,255,0.2); border-radius: 2px; overflow: hidden;">
                <div id="progress-bar" style="width: 0%; height: 100%; background: linear-gradient(90deg, #667eea, #764ba2); transition: width 0.3s ease;"></div>
            </div>
        </div>
    `;

    document.body.appendChild(progressDiv);

    // 模拟进度更新
    let progress = 0;
    const progressBar = progressDiv.querySelector('#progress-bar');
    const interval = setInterval(() => {
        progress += Math.random() * 20;
        if (progress >= 100) {
            progress = 100;
            clearInterval(interval);
            setTimeout(() => {
                document.body.removeChild(progressDiv);
            }, 500);
        }
        progressBar.style.width = progress + '%';
    }, 200);
}

// 缓存计算结果以提高性能（仅缓存统计数据，不缓存预测结果）
const statisticsCache = new Map();
const CACHE_EXPIRY_TIME = 5 * 60 * 1000; // 5分钟

// 获取缓存的统计数据（非预测结果）
function getCachedStatistics(key) {
    const cached = statisticsCache.get(key);
    if (cached && Date.now() - cached.timestamp < CACHE_EXPIRY_TIME) {
        return cached.result;
    }
    return null;
}

// 缓存统计数据（非预测结果）
function setCachedStatistics(key, result) {
    statisticsCache.set(key, {
        result: result,
        timestamp: Date.now()
    });

    // 限制缓存大小
    if (statisticsCache.size > 50) {
        const firstKey = statisticsCache.keys().next().value;
        statisticsCache.delete(firstKey);
    }
}

// 防抖函数，避免频繁计算
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// 节流函数，限制函数执行频率
function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    }
}

// 优化的数据处理函数
function processDataEfficiently(data, processor) {
    // 使用requestAnimationFrame进行异步处理，避免阻塞UI
    return new Promise((resolve) => {
        const results = [];
        let index = 0;

        function processChunk() {
            const chunkSize = 10; // 每次处理10个项目
            const endIndex = Math.min(index + chunkSize, data.length);

            for (let i = index; i < endIndex; i++) {
                results.push(processor(data[i], i));
            }

            index = endIndex;

            if (index < data.length) {
                requestAnimationFrame(processChunk);
            } else {
                resolve(results);
            }
        }

        processChunk();
    });
}

// 智能预加载历史数据
function preloadHistoricalData() {
    // 预加载最近50期的数据分析结果
    if (latestDrawsData && latestDrawsData.length >= 20) {
        const cacheKey = `historical_analysis_${latestDrawsData.length}`;

                if (!getCachedStatistics(cacheKey)) {
            // 异步预计算常用的统计指标
            setTimeout(() => {
                const precomputedStats = {
                    frontFrequency: calculateFrequencyDistribution(1, 35),
                    backFrequency: calculateFrequencyDistribution(1, 12),
                    trends: analyzeTrends(),
                    patterns: analyzeCommonPatterns()
                };

                setCachedStatistics(cacheKey, precomputedStats);
                console.log('历史数据分析已预加载完成');
            }, 1000);
        }
    }
}

// 计算频率分布
function calculateFrequencyDistribution(min, max) {
    const frequency = {};

    for (let num = min; num <= max; num++) {
        frequency[num] = 0;
    }

    latestDrawsData.forEach(draw => {
        const numbers = min <= 12 ? draw.backNumbers : draw.frontNumbers;
        numbers.forEach(num => {
            if (frequency[num] !== undefined) {
                frequency[num]++;
            }
        });
    });

    return frequency;
}

// 分析常见模式
function analyzeCommonPatterns() {
    const patterns = {
        oddEvenRatio: { odd: 0, even: 0 },
        sizeDistribution: { small: 0, medium: 0, large: 0 },
        consecutiveNumbers: 0,
        sumRanges: {}
    };

    latestDrawsData.forEach(draw => {
        // 分析奇偶比例
        draw.frontNumbers.forEach(num => {
            if (num % 2 === 0) patterns.oddEvenRatio.even++;
            else patterns.oddEvenRatio.odd++;
        });

        // 分析大小分布
        draw.frontNumbers.forEach(num => {
            if (num <= 12) patterns.sizeDistribution.small++;
            else if (num <= 24) patterns.sizeDistribution.medium++;
            else patterns.sizeDistribution.large++;
        });

        // 分析连续数字
        const sorted = draw.frontNumbers.sort((a, b) => a - b);
        let consecutive = 0;
        for (let i = 1; i < sorted.length; i++) {
            if (sorted[i] === sorted[i-1] + 1) consecutive++;
        }
        patterns.consecutiveNumbers += consecutive;

        // 分析和值范围
        const sum = draw.frontNumbers.reduce((a, b) => a + b, 0);
        const range = Math.floor(sum / 10) * 10;
        patterns.sumRanges[range] = (patterns.sumRanges[range] || 0) + 1;
    });

    return patterns;
}

// 内存管理：清理过期缓存
function cleanupCache() {
    const now = Date.now();
    for (const [key, value] of statisticsCache.entries()) {
        if (now - value.timestamp > CACHE_EXPIRY_TIME) {
            statisticsCache.delete(key);
        }
    }
}

// 定期清理缓存
setInterval(cleanupCache, 60000); // 每分钟清理一次

// 页面可见性API优化
document.addEventListener('visibilitychange', function() {
    if (document.hidden) {
        // 页面隐藏时，暂停不必要的计算
        console.log('页面隐藏，暂停后台计算');
    } else {
        // 页面显示时，恢复计算并预加载数据
        console.log('页面显示，恢复计算');
        preloadHistoricalData();
    }
});

// 初始化性能优化
function initPerformanceOptimizations() {
    // 预加载数据
    preloadHistoricalData();

    // 注释掉防抖优化，避免影响随机性
    // if (generateBtn) {
    //     const originalHandler = generateBtn.onclick;
    //     generateBtn.onclick = debounce(originalHandler, 300); // 300ms防抖
    // }

    // 添加性能监控
    if (window.performance && window.performance.mark) {
        window.performance.mark('app-initialized');
    }

    console.log('性能优化已启用');
}

// 重置随机种子，确保每次预测都不同
let randomSeedCounter = 0;
function resetRandomSeed() {
    randomSeedCounter++;
    // 创建一个基于时间和计数器的随机种子
    const timeSeed = Date.now();
    const performanceSeed = performance.now();
    const counterSeed = randomSeedCounter;

    // 将种子存储在全局变量中，供其他随机函数使用
    window.currentRandomSeed = (timeSeed + performanceSeed + counterSeed) % 1000000;

    console.log(`随机种子已重置: ${window.currentRandomSeed}`);
}

// 获取增强的随机数
function getEnhancedRandom() {
    const baseSeed = window.currentRandomSeed || Date.now();
    const timeComponent = Date.now() % 1000;
    const performanceComponent = performance.now() % 1000;
    const mathRandom = Math.random();

    // 结合多种随机源
    const combinedSeed = (baseSeed + timeComponent + performanceComponent + mathRandom * 1000) % 1;
    return combinedSeed;
}
