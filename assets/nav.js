// 能源与物联网目录：电学基础 → 计量 → 电能质量 → 采集通信 → 数据平台 → 节能与双碳 → 智能与复习
window.NAV = [
  {
    id: 'basic', title: '① 电学基础', desc: '有功、无功、三相、功率因数：看懂电表上每一个数',
    children: [
      { title: '先把电弄明白', children: [
        { title: '学习路线：从一度电到一条数据', path: 'basic/roadmap' },
        { title: '交流电功率：有功、无功与视在', path: 'basic/ac-power' },
        { title: '三相系统：接线、线电压与中性线', path: 'basic/three-phase' },
        { title: '功率因数与无功补偿', path: 'basic/power-factor' }
      ]}
    ]
  },
  {
    id: 'metering', title: '② 电能计量', desc: '电表怎么量、互感器怎么错、误差有多大、电费怎么算',
    children: [
      { title: '从电流到账单', children: [
        { title: '电表原理：从采样到电量', path: 'metering/meter' },
        { title: '互感器：变比、误差与接线错误', path: 'metering/ct' },
        { title: '精度等级与误差合成', path: 'metering/accuracy' },
        { title: '电费构成：电量、需量与力调', path: 'metering/tariff' }
      ]}
    ]
  },
  {
    id: 'quality', title: '③ 电能质量', desc: '电压、谐波、暂降与不平衡：指标怎么定义，超了会怎样',
    children: [
      { title: '指标与治理', children: [
        { title: '电能质量：指标、限值与监测', path: 'quality/overview' },
        { title: '谐波：来源、计算与危害', path: 'quality/harmonics' },
        { title: '电压暂降：记录、曲线与治理', path: 'quality/sag' },
        { title: '三相不平衡：对称分量与负序', path: 'quality/unbalance' }
      ]}
    ]
  },
  {
    id: 'comm', title: '④ 采集与通信', desc: '从电表寄存器到云端：协议、网关、补传与幂等',
    children: [
      { title: '现场侧', children: [
        { title: '读懂电表寄存器：Modbus 实战', path: 'comm/modbus' },
        { title: 'DL/T 645 与现场协议对照', path: 'comm/dlt645' }
      ]},
      { title: '上云', children: [
        { title: '边缘网关：轮询、缓存与补传', path: 'comm/gateway' },
        { title: '计量数据上云：主题、报文与幂等', path: 'comm/mqtt' }
      ]}
    ]
  },
  {
    id: 'data', title: '⑤ 数据平台', desc: '测点建模、时序存储、数据清洗与能耗统计',
    children: [
      { title: '存得下、算得准', children: [
        { title: '数据模型：设备、测点与量纲', path: 'data/model' },
        { title: '时序存储：写入、分区与降采样', path: 'data/timeseries' },
        { title: '数据质量：缺失、跳变与补数', path: 'data/quality' },
        { title: '能耗统计：分时、分项与损耗', path: 'data/statistics' }
      ]}
    ]
  },
  {
    id: 'saving', title: '⑥ 节能与双碳', desc: '基线、节能量验证、碳核算，以及光伏储能的账怎么算',
    children: [
      { title: '把效果算清楚', children: [
        { title: '能耗基线与回归模型', path: 'saving/baseline' },
        { title: 'M&V：节能量怎么算才可信', path: 'saving/mv' },
        { title: '碳排放核算：从电量到二氧化碳', path: 'saving/carbon' },
        { title: '光伏与储能：削峰、套利与收益', path: 'saving/storage' }
      ]}
    ]
  },
  {
    id: 'smart', title: '⑦ 智能与复习', desc: '负荷预测、异常检测，以及全站公式速查',
    children: [
      { title: '应用与速查', children: [
        { title: '负荷预测与异常检测', path: 'smart/forecast' },
        { title: '公式速查与易混概念', path: 'smart/cheatsheet' }
      ]}
    ]
  }
];
