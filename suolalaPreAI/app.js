// SiliconFlow API配置（通过硅基流动访问DeepSeek）
const SILICONFLOW_API_URL = 'https://api.siliconflow.cn/v1/chat/completions';
const SILICONFLOW_API_KEY = 'sk-mpfzxjvooxdgpdqvhghmpfekukrrodsynzrwihizdljgdgdg';

// 排盘API配置（支持多个服务商）
const BAZI_API_CONFIG = {
    // 6API排盘服务（需要API密钥）
    '6api': {
        url: 'https://api.6api.net/api/bazi',
        enabled: false, // 需要配置API密钥后启用
        apiKey: '' // 在此填入6API的API密钥
    },
    // 天机爻排盘服务
    'tianjiyao': {
        url: 'https://api.tianjiyao.com/api/bazi',
        enabled: false,
        apiKey: ''
    }
};

// 排盘网页配置（通过模拟请求获取）
const BAZI_WEB_CONFIG = {
    // 尝试使用公开的排盘接口（可能受CORS限制）
    'public_api': {
        enabled: true,
        // 使用一些可能支持CORS的公开接口
        urls: [
            'https://api.6api.net/api/bazi', // 可能需要API密钥
            // 可以添加更多公开接口
        ]
    }
};

// 可用的DeepSeek模型名称（按优先级排序，如果第一个不存在会自动尝试下一个）
const DEEPSEEK_MODELS = [
    'deepseek-ai/DeepSeek-Chat',
    'deepseek-ai/DeepSeek-V3',
    'deepseek-ai/DeepSeek-R1',
    'DeepSeek/deepseek-chat',
    'deepseek-ai/deepseek-chat'
];

/**
 * 尝试使用指定模型调用API
 * @param {string} apiKey - API密钥
 * @param {string} model - 模型名称
 * @param {string} prompt - 提示词
 * @returns {Promise<Response>} API响应
 */
async function tryModel(apiKey, model, prompt) {
    const response = await fetch(SILICONFLOW_API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: model,
            messages: [
                {
                    role: 'user',
                    content: prompt
                }
            ],
            temperature: 0.7,
            max_tokens: 2000
        })
    });
    
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        if (errorData.code === 20012) { // 模型不存在错误
            return null;
        }
        throw new Error(JSON.stringify(errorData));
    }
    
    return response;
}

/**
 * 解析排盘API返回的数据
 * @param {Object} result - API返回的结果对象
 * @returns {Object} 格式化的生辰八字对象
 */
function parseBaziResult(result) {
    // 支持多种API返回格式
    return {
        year: {
            gan: result.nian_gan || result.year_gan || result.年干 || result.yearGan || '',
            zhi: result.nian_zhi || result.year_zhi || result.年支 || result.yearZhi || '',
            full: (result.nian_gan || result.year_gan || result.年干 || result.yearGan || '') + 
                  (result.nian_zhi || result.year_zhi || result.年支 || result.yearZhi || '')
        },
        month: {
            gan: result.yue_gan || result.month_gan || result.月干 || result.monthGan || '',
            zhi: result.yue_zhi || result.month_zhi || result.月支 || result.monthZhi || '',
            full: (result.yue_gan || result.month_gan || result.月干 || result.monthGan || '') + 
                  (result.yue_zhi || result.month_zhi || result.月支 || result.monthZhi || '')
        },
        day: {
            gan: result.ri_gan || result.day_gan || result.日干 || result.dayGan || '',
            zhi: result.ri_zhi || result.day_zhi || result.日支 || result.dayZhi || '',
            full: (result.ri_gan || result.day_gan || result.日干 || result.dayGan || '') + 
                  (result.ri_zhi || result.day_zhi || result.日支 || result.dayZhi || '')
        },
        hour: {
            gan: result.shi_gan || result.hour_gan || result.时干 || result.hourGan || '',
            zhi: result.shi_zhi || result.hour_zhi || result.时支 || result.hourZhi || '',
            full: (result.shi_gan || result.hour_gan || result.时干 || result.hourGan || '') + 
                  (result.shi_zhi || result.hour_zhi || result.时支 || result.hourZhi || '')
        }
    };
}

/**
 * 通过CORS代理请求（如果需要）
 * @param {string} targetUrl - 目标URL
 * @returns {string} 代理后的URL
 */
function getProxyUrl(targetUrl) {
    // 可以使用一些公开的CORS代理服务
    // 注意：这些代理服务可能不稳定，建议使用自己的代理服务
    const proxyServices = [
        'https://api.allorigins.win/raw?url=',
        'https://cors-anywhere.herokuapp.com/',
        // 可以添加更多代理服务
    ];
    
    // 如果不需要代理，直接返回原URL
    // 如果需要代理，取消下面的注释并选择一个代理服务
    // return proxyServices[0] + encodeURIComponent(targetUrl);
    return targetUrl;
}

/**
 * 通过模拟请求排盘网页获取生辰八字
 * @param {number} year - 年份
 * @param {number} month - 月份（1-12）
 * @param {number} day - 日期（1-31）
 * @param {number} hourIndex - 时辰索引（0-11）
 * @returns {Promise<Object|null>} 生辰八字对象，失败返回null
 */
async function getBaziFromWeb(year, month, day, hourIndex) {
    // 将时辰索引转换为具体小时
    const hourMap = [23, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21];
    const hour = hourMap[hourIndex] || 0;
    const minute = 0;
    
    // 尝试使用公开的排盘接口
    // 注意：由于CORS限制，可能需要使用代理
    const publicUrls = [
        // 6API公开接口（可能需要API密钥，但可以先尝试）
        `https://api.6api.net/api/bazi?year=${year}&month=${month}&day=${day}&hour=${hour}&minute=${minute}`,
        // 可以添加更多公开接口
    ];
    
    for (const url of publicUrls) {
        try {
            // 如果需要代理，使用getProxyUrl
            const requestUrl = getProxyUrl(url);
            
            const response = await fetch(requestUrl, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                },
                // 设置超时（通过AbortController）
            });
            
            if (response.ok) {
                const data = await response.json();
                
                // 处理不同的返回格式
                if (data.code === 200 && data.result) {
                    const bazi = parseBaziResult(data.result);
                    if (bazi.year.full && bazi.month.full && bazi.day.full && bazi.hour.full) {
                        console.log('通过网页排盘成功');
                        return bazi;
                    }
                } else if (data.result && data.result.nian_gan) {
                    // 直接返回结果对象
                    const bazi = parseBaziResult(data.result);
                    if (bazi.year.full && bazi.month.full && bazi.day.full && bazi.hour.full) {
                        console.log('通过网页排盘成功');
                        return bazi;
                    }
                }
            }
        } catch (error) {
            // CORS错误或其他网络错误
            if (error.message.includes('CORS') || error.message.includes('Failed to fetch')) {
                console.warn('网页排盘请求失败（CORS限制）:', error.message);
            } else {
                console.warn('网页排盘请求失败:', error.message);
            }
            continue;
        }
    }
    
    return null;
}

/**
 * 通过DeepSeek API进行排盘
 * @param {string} apiKey - API密钥
 * @param {number} year - 年份
 * @param {number} month - 月份（1-12）
 * @param {number} day - 日期（1-31）
 * @param {number} hourIndex - 时辰索引（0-11）
 * @returns {Promise<Object>} 生辰八字对象
 */
async function getBaziFromDeepSeek(apiKey, year, month, day, hourIndex) {
    // 将时辰索引转换为时辰名称
    const hourNames = ['子时', '丑时', '寅时', '卯时', '辰时', '巳时', '午时', '未时', '申时', '酉时', '戌时', '亥时'];
    const hourName = hourNames[hourIndex] || '子时';
    
    const prompt = `请根据以下出生信息计算生辰八字，只返回年柱、月柱、日柱、时柱的天干地支，格式如下：
年柱：XX
月柱：XX
日柱：XX
时柱：XX

出生信息：
年份：${year}年
月份：${month}月
日期：${day}日
时辰：${hourName}

请准确计算并只返回四柱的天干地支，每行一个，格式为：年柱：XX（例如：年柱：甲子）`;

    try {
        // 尝试多个模型名称
        let response = null;
        for (const model of DEEPSEEK_MODELS) {
            try {
                response = await tryModel(apiKey, model, prompt);
                if (response) {
                    break;
                }
            } catch (error) {
                continue;
            }
        }
        
        if (!response) {
            throw new Error('所有模型都不可用');
        }
        
        const data = await response.json();
        const content = data.choices[0].message.content;
        
        // 解析返回的八字
        const yearMatch = content.match(/年柱[：:]\s*([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])/);
        const monthMatch = content.match(/月柱[：:]\s*([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])/);
        const dayMatch = content.match(/日柱[：:]\s*([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])/);
        const hourMatch = content.match(/时柱[：:]\s*([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])/);
        
        if (yearMatch && monthMatch && dayMatch && hourMatch) {
            const yearFull = yearMatch[1];
            const monthFull = monthMatch[1];
            const dayFull = dayMatch[1];
            const hourFull = hourMatch[1];
            
            return {
                year: {
                    gan: yearFull[0],
                    zhi: yearFull[1],
                    full: yearFull
                },
                month: {
                    gan: monthFull[0],
                    zhi: monthFull[1],
                    full: monthFull
                },
                day: {
                    gan: dayFull[0],
                    zhi: dayFull[1],
                    full: dayFull
                },
                hour: {
                    gan: hourFull[0],
                    zhi: hourFull[1],
                    full: hourFull
                }
            };
        } else {
            throw new Error('无法解析DeepSeek返回的八字格式');
        }
    } catch (error) {
        console.warn('DeepSeek排盘失败:', error);
        throw error;
    }
}

/**
 * 调用专业排盘API获取生辰八字
 * @param {number} year - 年份
 * @param {number} month - 月份（1-12）
 * @param {number} day - 日期（1-31）
 * @param {number} hourIndex - 时辰索引（0-11）
 * @returns {Promise<Object>} 生辰八字对象
 */
async function getBaziFromAPI(year, month, day, hourIndex) {
    // 将时辰索引转换为具体小时（每个时辰2小时，从23:00开始）
    const hourMap = [23, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21];
    const hour = hourMap[hourIndex] || 0;
    const minute = 0;
    
    // 优先使用DeepSeek进行排盘
    try {
        const bazi = await getBaziFromDeepSeek(SILICONFLOW_API_KEY, year, month, day, hourIndex);
        console.log('使用DeepSeek排盘成功');
        return bazi;
    } catch (error) {
        console.warn('DeepSeek排盘失败，尝试其他方法:', error);
    }
    
    // 如果DeepSeek失败，尝试通过网页模拟请求
    if (BAZI_WEB_CONFIG['public_api'].enabled) {
        const webBazi = await getBaziFromWeb(year, month, day, hourIndex);
        if (webBazi) {
            return webBazi;
        }
    }
    
    // 尝试使用6API（如果已配置）
    if (BAZI_API_CONFIG['6api'].enabled && BAZI_API_CONFIG['6api'].apiKey) {
        try {
            const url = `${BAZI_API_CONFIG['6api'].url}?year=${year}&month=${month}&day=${day}&hour=${hour}&minute=${minute}&appkey=${BAZI_API_CONFIG['6api'].apiKey}`;
            const response = await fetch(url);
            const data = await response.json();
            
            if (data.code === 200 && data.result) {
                const bazi = parseBaziResult(data.result);
                // 验证返回的数据是否完整
                if (bazi.year.full && bazi.month.full && bazi.day.full && bazi.hour.full) {
                    console.log('使用6API排盘成功');
                    return bazi;
                }
            }
        } catch (error) {
            console.warn('6API排盘失败:', error);
        }
    }
    
    // 尝试使用天机爻（如果已配置）
    if (BAZI_API_CONFIG['tianjiyao'].enabled && BAZI_API_CONFIG['tianjiyao'].apiKey) {
        try {
            const response = await fetch(BAZI_API_CONFIG['tianjiyao'].url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${BAZI_API_CONFIG['tianjiyao'].apiKey}`
                },
                body: JSON.stringify({
                    year: year,
                    month: month,
                    day: day,
                    hour: hour,
                    minute: minute
                })
            });
            const data = await response.json();
            
            if (data.code === 200 && data.data) {
                const bazi = parseBaziResult(data.data);
                if (bazi.year.full && bazi.month.full && bazi.day.full && bazi.hour.full) {
                    console.log('使用天机爻排盘成功');
                    return bazi;
                }
            }
        } catch (error) {
            console.warn('天机爻排盘失败:', error);
        }
    }
    
    // 如果所有API都失败或未配置，使用本地计算作为备用
    console.log('使用本地计算排盘');
    return calculateBazi(year, month, day, hourIndex);
}

/**
 * 通过SiliconFlow调用DeepSeek API生成古诗词推荐
 * @param {string} apiKey - API密钥
 * @param {Object} bazi - 生辰八字对象
 * @returns {Promise<string>} 推荐的古诗词
 */
async function getPoetryRecommendation(apiKey, bazi) {
    const baziString = `${bazi.year.full} ${bazi.month.full} ${bazi.day.full} ${bazi.hour.full}`;
    
    const prompt = `你是算命大师索拉拉，以索拉拉自称，请根据以下生辰八字推荐一首合适的中国古诗词，并简要说明推荐理由。

生辰八字：${baziString}
年柱：${bazi.year.full}（${bazi.year.gan}年${bazi.year.zhi}年）
月柱：${bazi.month.full}（${bazi.month.gan}月${bazi.month.zhi}月）
日柱：${bazi.day.full}（${bazi.day.gan}日${bazi.day.zhi}日）
时柱：${bazi.hour.full}（${bazi.hour.gan}时${bazi.hour.zhi}时）

请：
1. 推荐一首与这个生辰八字气质相符的中国古诗词
2. 提供完整的诗词内容
3. 注明作者和朝代
4. 简要说明为什么这首诗词适合这个生辰八字（可以从五行、性格特点、人生寓意等角度分析）
5.推荐格式如下：诗词名称：诗词内容：作者：朝代：推荐理由：


请用中文回答，格式清晰美观。`;

    try {
        // 尝试多个模型名称，直到找到可用的
        let response = null;
        let lastError = null;
        
        for (const model of DEEPSEEK_MODELS) {
            try {
                response = await tryModel(apiKey, model, prompt);
                if (response) {
                    console.log(`成功使用模型: ${model}`);
                    break;
                }
            } catch (error) {
                lastError = error;
                console.log(`模型 ${model} 不可用，尝试下一个...`);
            }
        }
        
        if (!response) {
            throw new Error(`所有模型都不可用。最后错误: ${lastError?.message || '模型不存在'}`);
        }

        const data = await response.json();
        return data.choices[0].message.content;
    } catch (error) {
        throw new Error(`获取推荐失败: ${error.message}`);
    }
}

/**
 * 清理文本内容，移除不需要的字符
 * @param {string} text - 原始文本
 * @returns {string} 清理后的文本
 */
function cleanText(text) {
    // 移除多余的标点符号和特殊字符
    return text
        .replace(/[【】《》「」『』]/g, '') // 移除中文书名号等
        .replace(/\*\*/g, '') // 移除Markdown加粗标记
        .replace(/\*/g, '') // 移除星号
        .replace(/#{1,6}\s/g, '') // 移除Markdown标题标记
        .replace(/```[\s\S]*?```/g, '') // 移除代码块
        .replace(/`/g, '') // 移除反引号
        .replace(/\n{3,}/g, '\n\n') // 将多个连续换行压缩为两个
        .replace(/^\s+|\s+$/gm, '') // 移除每行首尾空格
        .trim();
}

/**
 * 提取诗词内容
 * @param {string} text - 文本内容
 * @returns {string} 提取的诗词
 */
function extractPoetry(text) {
    // 匹配常见的诗词格式（通常是短句，每行5-7个字）
    const poetryPattern = /([\u4e00-\u9fa5]{5,7}[\n，。、]?){2,}/g;
    const matches = text.match(poetryPattern);
    if (matches && matches.length > 0) {
        return matches[0].replace(/[，。、]/g, '\n').trim();
    }
    return '';
}

/**
 * 格式化古诗词显示
 * @param {string} content - API返回的内容
 * @returns {string} HTML字符串
 */
function formatPoetryDisplay(content) {
    // 先清理内容
    let cleanedContent = cleanText(content);
    
    // 提取诗歌名称（通常在开头，包含·或词牌名）
    let poetryTitle = '';
    let poetryAuthor = '';
    let poetryContent = '';
    let reasonText = '';
    
    // 匹配诗歌名称（如"临江仙·滚滚长江东逝水"）
    const titleMatch = cleanedContent.match(/([^\n]+?[···•]\s*[^\n]+?|《[^》]+》|[^\n]{2,15}词|[^\n]{2,15}诗)(?=\n|$)/);
    if (titleMatch) {
        poetryTitle = titleMatch[1].trim();
        // 移除可能的"推荐"等前缀
        poetryTitle = poetryTitle.replace(/^(索拉拉为您推荐的|推荐|生辰八字配诗推荐诗词)\s*/, '');
    }
    
    // 提取作者信息（如"杨慎（明代）"）
    const authorMatch = cleanedContent.match(/([^\n]+?（[^）]+）|[^\n]+?\([^)]+\))/);
    if (authorMatch) {
        poetryAuthor = authorMatch[1].trim();
        // 移除可能的"作者"等前缀
        poetryAuthor = poetryAuthor.replace(/^(作者|朝代)[：:]\s*/, '');
    }
    
    // 提取完整的诗词内容
    // 查找"完整诗词内容"后面的内容，或者查找连续的短句
    const contentMatch = cleanedContent.match(/(?:完整诗词内容|诗词内容|内容)[：:：]?\s*\n?([\s\S]*?)(?=\n(?:推荐理由|理由|1\.|五行|性格|人生|索拉拉|$))/);
    if (contentMatch) {
        poetryContent = contentMatch[1].trim();
    } else {
        // 如果没有找到明确标记，尝试提取连续的短句（5-12字，主要是中文）
        const lines = cleanedContent.split('\n');
        let poetryLines = [];
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            // 匹配诗词行（5-12字，主要是中文，可能包含标点）
            if (line.length >= 5 && line.length <= 15 && /^[\u4e00-\u9fa5，。、；：！？\s]+$/.test(line)) {
                // 跳过标题和作者行
                if (!line.includes('·') && !line.includes('（') && !line.includes('(') && !line.includes('推荐')) {
                    poetryLines.push(line);
                }
            } else if (poetryLines.length > 0 && line.length > 15) {
                // 如果遇到长行，停止收集
                break;
            }
        }
        if (poetryLines.length >= 2) {
            poetryContent = poetryLines.join('\n');
        }
    }
    
    // 提取推荐理由（剩余内容）
    const reasonMatch = cleanedContent.match(/(?:推荐理由|理由)[：:：]?\s*\n?([\s\S]*?)(?=索拉拉认为|$)/);
    if (reasonMatch) {
        reasonText = reasonMatch[1].trim();
    } else {
        // 如果没有找到明确标记，提取"推荐理由"之后的所有内容
        const reasonIndex = cleanedContent.indexOf('推荐理由');
        if (reasonIndex !== -1) {
            reasonText = cleanedContent.substring(reasonIndex + 4).trim();
            // 移除诗词内容部分
            if (poetryContent) {
                reasonText = reasonText.replace(poetryContent, '').trim();
            }
        }
    }
    
    // 清理推荐理由文本，去掉每行开头的字符
    reasonText = reasonText
        .replace(/^\d+[\.、]\s*/gm, '') // 去掉数字编号
        .replace(/^[•·]\s*/gm, '') // 去掉项目符号
        .replace(/^-\s*/gm, '') // 去掉短横线
        .replace(/^[（(]\d+[）)]\s*/gm, '') // 去掉括号数字
        .replace(/^[一二三四五六七八九十]+[\.、]\s*/gm, '') // 去掉中文数字编号
        .trim();
    
    // 构建HTML
    let html = '';
    
    // 诗歌名称（单独一行，居中）
    if (poetryTitle) {
        html += `<div class="poetry-title">${poetryTitle}</div>`;
    }
    
    // 作者信息（居中）
    if (poetryAuthor) {
        html += `<div class="poetry-author">${poetryAuthor}</div>`;
    }
    
    // 诗词内容（居中）
    if (poetryContent) {
        // 清理诗词内容，保持原有格式
        const cleanPoetry = poetryContent
            .replace(/[【】《》「」『』]/g, '')
            .replace(/\n{2,}/g, '\n')
            .trim();
        html += `<div class="poetry-content">${cleanPoetry}</div>`;
    }
    
    // 推荐理由（换行显示，去掉每行开头的字符）
    if (reasonText) {
        // 按行分割，每行单独显示
        const reasonLines = reasonText.split('\n').filter(line => line.trim().length > 0);
        html += `<div class="poetry-reason">`;
        for (const line of reasonLines) {
            let cleanLine = line.trim();
            // 再次清理每行开头的字符
            cleanLine = cleanLine
                .replace(/^\d+[\.、]\s*/, '')
                .replace(/^[•·]\s*/, '')
                .replace(/^-\s*/, '')
                .replace(/^[（(]\d+[）)]\s*/, '')
                .trim();
            
            if (cleanLine.length > 0) {
                // 如果是标题行（包含冒号）
                if (cleanLine.includes('：') || cleanLine.includes(':')) {
                    html += `<p class="reason-title">${cleanLine}</p>`;
                } else {
                    html += `<p class="reason-text">${cleanLine}</p>`;
                }
            }
        }
        html += `</div>`;
    }
    
    // 如果格式化失败，使用原始内容
    if (!html || html.trim().length < 50) {
        html = `<div class="poetry-content">${cleanedContent}</div>`;
    }
    
    return html;
}

// 表单提交处理
document.getElementById('birthForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const year = parseInt(document.getElementById('year').value);
    const month = parseInt(document.getElementById('month').value);
    const day = parseInt(document.getElementById('day').value);
    const hourIndex = parseInt(document.getElementById('hour').value);
    
    // 验证输入
    if (!year || !month || !day || hourIndex === undefined) {
        alert('请填写完整的生辰信息');
        return;
    }
    
    // 验证日期有效性
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
        alert('请输入有效的日期');
        return;
    }
    
    // 禁用提交按钮
    const submitBtn = document.getElementById('submitBtn');
    submitBtn.disabled = true;
    submitBtn.textContent = '正在处理...';
    
    // 显示结果区域
    const resultSection = document.getElementById('resultSection');
    resultSection.style.display = 'block';
    
    // 显示排盘加载状态
    const baziDisplay = document.getElementById('baziDisplay');
    baziDisplay.innerHTML = `
        <div class="loading" style="padding: 20px;">
            <div class="spinner"></div>
            <p>正在排盘...</p>
        </div>
    `;
    
    // 调用专业排盘API获取生辰八字
    let bazi;
    try {
        bazi = await getBaziFromAPI(year, month, day, hourIndex);
        document.getElementById('baziDisplay').innerHTML = formatBaziDisplay(bazi);
    } catch (error) {
        console.warn('排盘API失败，使用本地计算:', error);
        // 如果API失败，使用本地计算作为备用
        bazi = calculateBazi(year, month, day, hourIndex);
        document.getElementById('baziDisplay').innerHTML = formatBaziDisplay(bazi);
    }
    
    // 显示加载状态
    const poetryDisplay = document.getElementById('poetryDisplay');
    poetryDisplay.innerHTML = `
        <div class="loading" id="loading">
            <div class="spinner"></div>
            <p>正在为您生成推荐...</p>
        </div>
    `;
    
    // 调用API获取推荐
    try {
        const poetryContent = await getPoetryRecommendation(SILICONFLOW_API_KEY, bazi);
        poetryDisplay.innerHTML = formatPoetryDisplay(poetryContent);
    } catch (error) {
        poetryDisplay.innerHTML = `
            <div class="error">
                <strong>错误：</strong>${error.message}
                <br><br>
                <small>请检查：<br>
                1. API密钥是否正确<br>
                2. 网络连接是否正常<br>
                3. 是否已开通SiliconFlow API服务</small>
            </div>
        `;
    } finally {
        // 恢复提交按钮
        submitBtn.disabled = false;
        submitBtn.textContent = '生成生辰八字并推荐古诗词';
        
        // 滚动到结果区域
        resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
});
