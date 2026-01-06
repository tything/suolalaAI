// 天干数组
const TIAN_GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];

// 地支数组
const DI_ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

// 时辰对应表（小时 -> 地支索引）
const HOUR_TO_DIZHI = {
    23: 0, 0: 0,   // 子时
    1: 1, 2: 1,    // 丑时
    3: 2, 4: 2,    // 寅时
    5: 3, 6: 3,    // 卯时
    7: 4, 8: 4,    // 辰时
    9: 5, 10: 5,   // 巳时
    11: 6, 12: 6,  // 午时
    13: 7, 14: 7,  // 未时
    15: 8, 16: 8,  // 申时
    17: 9, 18: 9,  // 酉时
    19: 10, 20: 10, // 戌时
    21: 11, 22: 11  // 亥时
};

/**
 * 计算年柱
 * @param {number} year - 年份
 * @returns {Object} 年柱的天干地支索引
 */
function calculateYearPillar(year) {
    // 1984年是甲子年（索引0,0），以此为基准
    const baseYear = 1984;
    const yearDiff = year - baseYear;
    const yearGan = ((yearDiff % 10) + 10) % 10;
    const yearZhi = ((yearDiff % 12) + 12) % 12;
    return { gan: yearGan, zhi: yearZhi };
}

/**
 * 计算月柱（使用五虎遁口诀）
 * @param {number} yearGan - 年干索引
 * @param {number} month - 月份（1-12）
 * @returns {Object} 月柱的天干地支索引
 */
function calculateMonthPillar(yearGan, month) {
    // 正月为寅月（索引2）
    const monthZhi = ((month - 1 + 2) % 12);
    
    // 五虎遁口诀：甲己之年丙作首，乙庚之年戊为头，丙辛之年寻庚起，丁壬壬寅顺水流，若问戊癸何处起，甲寅之上好追求
    // 即：甲己(0,5) -> 丙(2), 乙庚(1,6) -> 戊(4), 丙辛(2,7) -> 庚(6), 丁壬(3,8) -> 壬(8), 戊癸(4,9) -> 甲(0)
    const monthGanMap = {
        0: 2, 5: 2,  // 甲己 -> 丙
        1: 4, 6: 4,  // 乙庚 -> 戊
        2: 6, 7: 6,  // 丙辛 -> 庚
        3: 8, 8: 8,  // 丁壬 -> 壬
        4: 0, 9: 0   // 戊癸 -> 甲
    };
    
    const baseMonthGan = monthGanMap[yearGan] || 2;
    // 正月（寅月，索引2）的天干是baseMonthGan，其他月份按顺序推算
    const monthGan = (baseMonthGan + monthZhi - 2 + 10) % 10;
    
    return { gan: monthGan, zhi: monthZhi };
}

/**
 * 计算日柱
 * @param {number} year - 年份
 * @param {number} month - 月份（1-12）
 * @param {number} day - 日期（1-31）
 * @returns {Object} 日柱的天干地支索引
 */
function calculateDayPillar(year, month, day) {
    // 使用1924年2月5日（甲子日，索引0,0）作为基准
    // 这是1924年立春后的第一个甲子日，是一个准确的基准点
    const baseDate = new Date(1924, 1, 5); // 1924年2月5日，注意月份从0开始
    const targetDate = new Date(year, month - 1, day);
    
    // 计算天数差（注意时区问题，使用UTC避免时区影响）
    const baseUTC = Date.UTC(1924, 1, 5);
    const targetUTC = Date.UTC(year, month - 1, day);
    const daysDiff = Math.floor((targetUTC - baseUTC) / (1000 * 60 * 60 * 24));
    
    // 基准日是甲子日（索引0,0），所以天数差直接取模
    const dayGan = ((daysDiff % 10) + 10) % 10;
    const dayZhi = ((daysDiff % 12) + 12) % 12;
    
    return { gan: dayGan, zhi: dayZhi };
}

/**
 * 计算时柱（使用五鼠遁口诀）
 * @param {number} dayGan - 日干索引
 * @param {number} hourIndex - 时辰索引（0-11，对应子到亥）
 * @returns {Object} 时柱的天干地支索引
 */
function calculateHourPillar(dayGan, hourIndex) {
    const hourZhi = hourIndex;
    
    // 五鼠遁口诀：甲己还生甲，乙庚丙作初，丙辛从戊起，丁壬庚子居，戊癸何方发，壬子是真途
    // 即：甲己(0,5) -> 甲(0), 乙庚(1,6) -> 丙(2), 丙辛(2,7) -> 戊(4), 丁壬(3,8) -> 庚(6), 戊癸(4,9) -> 壬(8)
    const hourGanMap = {
        0: 0, 5: 0,  // 甲己 -> 甲
        1: 2, 6: 2,  // 乙庚 -> 丙
        2: 4, 7: 4,  // 丙辛 -> 戊
        3: 6, 8: 6,  // 丁壬 -> 庚
        4: 8, 9: 8   // 戊癸 -> 壬
    };
    
    const baseHourGan = hourGanMap[dayGan] || 0;
    const hourGan = (baseHourGan + hourZhi + 10) % 10;
    
    return { gan: hourGan, zhi: hourZhi };
}

/**
 * 计算生辰八字
 * @param {number} year - 年份
 * @param {number} month - 月份（1-12）
 * @param {number} day - 日期（1-31）
 * @param {number} hourIndex - 时辰索引（0-11，对应子到亥）
 * @returns {Object} 包含年月日时四柱的对象
 */
function calculateBazi(year, month, day, hourIndex) {
    // 计算年柱
    const yearPillar = calculateYearPillar(year);
    
    // 计算月柱
    const monthPillar = calculateMonthPillar(yearPillar.gan, month);
    
    // 计算日柱
    const dayPillar = calculateDayPillar(year, month, day);
    
    // 计算时柱
    const hourPillar = calculateHourPillar(dayPillar.gan, hourIndex);
    
    return {
        year: {
            gan: TIAN_GAN[yearPillar.gan],
            zhi: DI_ZHI[yearPillar.zhi],
            full: TIAN_GAN[yearPillar.gan] + DI_ZHI[yearPillar.zhi]
        },
        month: {
            gan: TIAN_GAN[monthPillar.gan],
            zhi: DI_ZHI[monthPillar.zhi],
            full: TIAN_GAN[monthPillar.gan] + DI_ZHI[monthPillar.zhi]
        },
        day: {
            gan: TIAN_GAN[dayPillar.gan],
            zhi: DI_ZHI[dayPillar.zhi],
            full: TIAN_GAN[dayPillar.gan] + DI_ZHI[dayPillar.zhi]
        },
        hour: {
            gan: TIAN_GAN[hourPillar.gan],
            zhi: DI_ZHI[hourPillar.zhi],
            full: TIAN_GAN[hourPillar.gan] + DI_ZHI[hourPillar.zhi]
        }
    };
}

/**
 * 格式化生辰八字显示
 * @param {Object} bazi - 生辰八字对象
 * @returns {string} HTML字符串
 */
function formatBaziDisplay(bazi) {
    return `
        <div class="bazi-item">
            <div class="bazi-label">年柱</div>
            <div class="bazi-value">${bazi.year.full}</div>
        </div>
        <div class="bazi-item">
            <div class="bazi-label">月柱</div>
            <div class="bazi-value">${bazi.month.full}</div>
        </div>
        <div class="bazi-item">
            <div class="bazi-label">日柱</div>
            <div class="bazi-value">${bazi.day.full}</div>
        </div>
        <div class="bazi-item">
            <div class="bazi-label">时柱</div>
            <div class="bazi-value">${bazi.hour.full}</div>
        </div>
    `;
}
