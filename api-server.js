/**
 * 大乐透智能体 - API服务器
 * 用于处理500彩票网站数据抓取等后端功能
 */

const express = require('express');
const { chromium } = require('playwright');
const cors = require('cors');
const app = express();
const port = process.env.PORT || 3000;

// 支持跨域请求
app.use(cors());

// 支持JSON请求
app.use(express.json());

// 静态文件服务
app.use(express.static('public'));

/**
 * 处理500彩票数据抓取请求
 * 使用Playwright处理WAF和JS渲染
 */
app.post('/api/fetch-500-data', async (req, res) => {
  try {
    const { url } = req.body;
    
    // 验证URL
    if (!url || !url.includes('500.com')) {
      return res.status(400).json({ error: '无效的URL' });
    }
    
    console.log(`开始抓取: ${url}`);
    
    // 使用Playwright抓取
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    });
    
    const page = await context.newPage();
    
    // 设置超时
    page.setDefaultTimeout(30000);
    
    // 导航到目标URL
    await page.goto(url, { waitUntil: 'networkidle' });
    
    // 等待数据表格加载完成
    await page.waitForSelector('table.historylist', { state: 'visible' });
    
    // 获取HTML内容
    const html = await page.content();
    
    // 关闭浏览器
    await browser.close();
    
    console.log(`成功抓取页面，HTML大小: ${html.length}`);
    
    // 返回HTML内容
    res.send(html);
  } catch (error) {
    console.error('抓取数据失败:', error);
    res.status(500).json({ error: `抓取数据失败: ${error.message}` });
  }
});

/**
 * 增强版500彩票数据抓取
 * 使用Playwright处理WAF和JS渲染，增加重试和更好的错误处理
 */
app.post('/api/playwright-fetch-500', async (req, res) => {
  try {
    const { url } = req.body;
    
    // 验证URL
    if (!url || !url.includes('500.com')) {
      return res.status(400).json({ error: '无效的URL', success: false });
    }
    
    console.log(`增强版抓取开始: ${url}`);
    
    // 定义重试参数
    const maxRetries = 3;
    let retryCount = 0;
    let html = null;
    let success = false;
    
    while (retryCount < maxRetries && !success) {
      try {
        // 创建浏览器实例
        const browser = await chromium.launch({ 
          headless: true,
          // 增加一些Playwright选项来避免检测
          args: [
            '--disable-blink-features=AutomationControlled',
            '--disable-features=IsolateOrigins,site-per-process'
          ]
        });
        
        // 创建上下文
        const context = await browser.newContext({
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
          viewport: { width: 1920, height: 1080 },
          // 模拟一般用户，降低被WAF检测的可能性
          geolocation: { longitude: 116.4, latitude: 39.9 },
          locale: 'zh-CN',
          deviceScaleFactor: 1,
          hasTouch: false,
          isMobile: false,
          httpCredentials: null
        });
        
        // 添加更多的UA和随机行为避免WAF检测
        await context.addInitScript(() => {
          // 覆盖navigator和webdriver属性以避免自动化检测
          Object.defineProperty(navigator, 'webdriver', { get: () => false });
          Object.defineProperty(navigator, 'plugins', { get: () => [1, 2, 3, 4, 5] });
          Object.defineProperty(navigator, 'languages', { get: () => ['zh-CN', 'zh', 'en'] });
          
          // 添加一些随机鼠标移动等模拟真实用户的行为
          window.addEventListener('load', () => {
            const events = ['mousedown', 'mousemove', 'mouseup', 'mouseover', 'mouseout', 'click'];
            events.forEach(eventType => {
              document.addEventListener(eventType, e => {
                // 正常的事件流，不改变实际行为
              }, true);
            });
          });
        });
        
        // 创建页面
        const page = await context.newPage();
        
        // 设置超时，增加重试的超时时间
        page.setDefaultTimeout(60000);
        
        // 监听网络请求，只记录失败的请求以便调试
        page.on('requestfailed', request => {
          console.log(`请求失败: ${request.url()}, 失败原因: ${request.failure().errorText}`);
        });
        
        // 添加请求拦截，修改请求头以避免被识别为爬虫
        await page.route('**', async route => {
          const request = route.request();
          // 跳过非HTTP请求
          if (!request.url().startsWith('http')) {
            await route.continue();
            return;
          }
          
          // 修改请求头
          const headers = {
            ...request.headers(),
            'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
            'Cache-Control': 'max-age=0',
            'Sec-Ch-Ua': '"Chromium";v="121", "Google Chrome";v="121"',
            'Sec-Ch-Ua-Mobile': '?0',
            'Sec-Ch-Ua-Platform': '"Windows"',
            'Upgrade-Insecure-Requests': '1',
            'Referer': 'http://www.500.com/',
            'Sec-Fetch-Dest': 'document',
            'Sec-Fetch-Mode': 'navigate',
            'Sec-Fetch-Site': 'same-origin',
            'Sec-Fetch-User': '?1'
          };
          
          await route.continue({ headers });
        });
        
        console.log(`导航到页面: ${url}`);
        
        // 导航到目标URL，使用更保守的等待策略
        await page.goto(url, { 
          waitUntil: 'domcontentloaded', 
          timeout: 60000 
        });
        
        // 随机等待1-3秒，模拟真实用户行为
        await page.waitForTimeout(1000 + Math.random() * 2000);
        
        // 等待数据表格加载完成
        console.log('等待表格元素加载...');
        await page.waitForSelector('table.historylist', { 
          state: 'visible',
          timeout: 30000
        });
        
        // 随机滚动页面以模拟用户行为
        await page.evaluate(() => {
          window.scrollTo({
            top: Math.random() * 500,
            behavior: 'smooth'
          });
        });
        
        await page.waitForTimeout(500 + Math.random() * 1000);
        
        // 获取HTML内容
        html = await page.content();
        
        // 验证HTML内容是否包含预期数据
        const hasValidData = await page.evaluate(() => {
          return document.querySelectorAll('table.historylist tbody tr').length > 5;
        });
        
        if (!hasValidData) {
          throw new Error('抓取的页面不包含有效的大乐透数据');
        }
        
        // 关闭浏览器
        await browser.close();
        
        console.log(`成功抓取页面，HTML大小: ${html.length}`);
        success = true;
      } catch (retryError) {
        retryCount++;
        console.error(`第${retryCount}次抓取失败:`, retryError.message);
        
        if (retryCount < maxRetries) {
          // 等待一段时间后重试，每次等待时间递增
          const waitTime = 2000 * retryCount;
          console.log(`等待${waitTime}ms后重试...`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
        } else {
          throw new Error(`抓取失败，已重试${maxRetries}次: ${retryError.message}`);
        }
      }
    }
    
    if (!success || !html) {
      throw new Error('所有重试均失败，无法获取有效数据');
    }
    
    // 返回HTML内容和成功标志
    res.json({
      success: true,
      html: html,
      message: `成功抓取数据，内容大小: ${html.length} 字节`
    });
  } catch (error) {
    console.error('抓取数据失败:', error);
    res.status(500).json({ 
      success: false, 
      error: `抓取数据失败: ${error.message}`,
      message: '无法获取500.com数据，请稍后再试'
    });
  }
});

/**
 * 通用代理服务
 * 用于绕过浏览器的同源策略
 */
app.post('/api/proxy', async (req, res) => {
  try {
    const { url, headers } = req.body;
    
    // 验证URL
    if (!url) {
      return res.status(400).json({ error: '无效的URL' });
    }
    
    console.log(`代理请求: ${url}`);
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        ...headers
      }
    });
    
    if (!response.ok) {
      throw new Error(`请求失败: ${response.status} ${response.statusText}`);
    }
    
    const text = await response.text();
    console.log(`成功获取内容，大小: ${text.length}`);
    
    // 转发响应
    res.set('Content-Type', response.headers.get('Content-Type') || 'text/html');
    res.send(text);
  } catch (error) {
    console.error('代理请求失败:', error);
    res.status(500).json({ error: `代理请求失败: ${error.message}` });
  }
});

/**
 * 服务器状态检查
 */
app.get('/api/status', (req, res) => {
  res.json({
    status: 'ok',
    message: '服务器运行正常',
    timestamp: new Date().toISOString()
  });
});

// 启动服务器
app.listen(port, () => {
  console.log(`大乐透智能体API服务器运行在 http://localhost:${port}`);
}); 