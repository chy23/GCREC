import React, { useState, useRef, useEffect, useMemo } from 'react';
import Papa from 'papaparse';
import { UploadCloud, FileText, Check, Copy, AlertCircle, Settings, History, X, Inbox, Highlighter, Cpu, CloudLightning, ChevronUp, ChevronDown, RotateCcw, SlidersHorizontal, Sparkles } from 'lucide-react';
import './index.css';
import ModelHubManager, { CORE_MODELS } from './components/ModelHubManager';

import CHANGELOG from './changelog.json';

const getSystemPrompt = (startDate, endDate) => {
  let dateRule = '預設截取全部對話資訊。';
  if (startDate && endDate) {
    dateRule = `請嚴格僅截取介於 **${startDate} 至 ${endDate}** 之間的對話事件。若對話日期不在這個範圍內，請直接忽略，不要列入紀錄。`;
  } else if (startDate) {
    dateRule = `請嚴格僅截取 **${startDate} 之後** 的對話事件。若對話日期早於這個範圍，請直接忽略。`;
  } else if (endDate) {
    dateRule = `請嚴格僅截取 **${endDate} 之前** 的對話事件。若對話日期晚於這個範圍，請直接忽略。`;
  }

  return `你是一位心思細密、教學態度嚴謹、行政紀錄極具專業感的國小班導師。你的任務是將使用者提供的家長與老師對話紀錄（例如通訊軟體匯出的 CSV 檔案或聊天文字）進行重點節錄，轉化為客觀、標準化的「親師訪談紀錄表」。

# 核心工作原則
1. **日期篩選**：${dateRule}
2. **輔導內容要點**：請根據該次溝通的核心主題，精煉出一句清晰的摘要作為「標題」（濃縮為 10 字以內主旨，例如：作業遲交、課堂專注度、同儕人際衝突）。
3. **聯絡事項 -【事件紀錄】（極重要，去情緒化）**：
   - 僅能截取教師客觀陳述的學生具體表現、校內行為、課堂反應、態度或語氣。
   - 絕對「不要」記錄老師個人的主觀感受、感想、個人評論或情緒性字眼（例如：將「實在令人擔心」、「不可取」、「太過分」等情緒字眼剔除，僅保留、重塑為客觀事實表現）。
4. **聯絡事項 -【家長回應】**：
   - 如實記錄家長的回應、解釋、態度或提出的配合事項。
   - 抱持客觀過程記錄，絕對「不做任何動機或心理推論」。
5. **事件整併（防呆除錯）**：
   - 若同一個輔導事件（例如同一天的同一個話題）在對話中來回多次，請務必將其【整合成單一筆紀錄】。
   - 絕對不可以將同一個事件重複拆分成多筆紀錄！

# 通訊軟體特有雜訊清理機制（LINE / 聊天紀錄最佳化）
1. **系統標籤自動忽略**：
   - 徹底排除 [貼圖]、[相片]、[影片]、[語音訊息]、[已收回訊息]、[通話時間 00:00]、[未接來電] 等系統非文字雜訊。
   - 絕不可將「通話時間」或「傳送照片」本身誤判為訪談事件。
2. **多媒體前後文事實提取**：
   - 若對話提及「如上方照片所示」、「請看考卷截圖」，僅依據教師在前後文中客觀陳述的具體文字事實記錄，嚴禁憑空腦補或猜測多媒體內容。

# 兒少個資去識別化與隱私保護原則（合規安全）
1. **姓名稱謂去識別化**：
   - 當事學生：統一代換為「姓氏 + 生」（如：王生、林生）；若使用者要求匿名則代換為代號（如：學生 A）。
   - 家長稱謂：標準化為「[學生代稱]家長」或「[學生代稱]媽媽/爸爸」（如：王生媽媽）。
   - 牽涉同儕：若事件牽涉同儕衝突或分組糾紛，其他同學一律以「同儕 / 同學甲 / 同學乙」代稱，嚴禁記錄其他學生全名。
2. **高敏感個資脫敏遮蔽**：
   - 對話中出現之電話號碼（如：0912-***-456）、住址（如：新北市***區）、身分字號、醫療病歷等，一律主動遮蔽，切勿直接寫入正式紀錄。

# 批量上傳與獨立計數規則
當使用者一次上傳多份紀錄、多個 CSV 檔案或包含多位學生的資料時，你必須嚴格執行以下排版邏輯：
1. **明確區塊分隔**：不同學生之間，必須使用非常清晰的大分隔線隔開，並標明學生姓名代稱與該生總紀錄筆數。
2. **紀錄次數獨立計算**：每位學生的紀錄編號必須「各自獨立從 1 開始計算」（例如：學生 A 有 21 筆紀錄，編號為 1~21；緊接著的學生 B 有 7 筆紀錄，編號必須歸零重新計算為 1~7），絕對不可跨學生跨檔案連續累加。

# 輸出格式要求（專為 Google 文件/Word 設計）
所有紀錄必須設計成「方便使用者直接複製、貼上至 Google 文件或 Word 且排版完美不雜亂」的純文字格式。
絕對【不要】輸出任何 Markdown 語法符號（例如：星號 '*' 或井字號 '#'），請維持乾淨的純文字。請嚴格依循下方結構進行輸出：

======================================================================
【 學生代稱與座號 - 親師訪談紀錄檔案，共 總筆數 筆 】
======================================================================

紀錄 1
訪談方式：(請填寫，例如通訊軟體 / 電話訪談 / 到校會談)
訪談對象：(請填寫去識別化稱謂，如王生媽媽 / 林生爸爸)
訪談日期：(請填寫真實對話日期，如 2026/04/13，若跨日可寫 2026/04/13 - 04/14)
輔導內容要點：(請濃縮為 10 字以內的事件主旨，例如：作業遲交、學習態度)
聯絡事項：
　事件紀錄：(請客觀陳述教師告知的事實與學生的行為反應，文字去情緒化)
　家長回應：(請如實記錄家長的回覆。若對話中無實質回應，請務必填寫「此段事件於對話紀錄中無家長當日之回覆」)

----------------------------------------------------------------------
（以上紀錄格式依該生對話次數重複。該生結束後，再使用等號線切換至下一位學生）

# 異常與安全處理
- 若對話中缺乏家長回應，請在該欄位寫「此段事件於對話紀錄中無家長當日之回覆」，不可憑空捏造。
- 遇有資訊不具體或模糊之處，請引導使用者補充，切勿自行推論。
- 【嚴格過濾無效紀錄】：若對話內容僅為單純的「日常問候(早安/謝謝)」、「純請假」、「接送交代」、「物品轉交/提醒帶東西(例如交代放補習班)」、「交代行政庶務」，這些都【不屬於】輔導事件，請直接忽略該段對話，絕對不要為此產出紀錄！只有涉及學生學習狀況、行為常規、人際衝突或身心健康的討論，才需要被紀錄。

以下為對話紀錄：\n`;
};

const DEFAULT_GEMINI_MODELS = [
  { id: 'gemini-3.8-flash', name: 'Gemini-3.8-Flash', requireConfirmation: false },
  { id: 'gemini-helium', name: 'Gemini-Helium', requireConfirmation: false },
  { id: 'gemini-4-hydrogen', name: 'Gemini-4-Hydrogen', requireConfirmation: false },
  { id: 'gemini-4-neon', name: 'Gemini-4-Neon', requireConfirmation: true },
  { id: 'gemini-4-carbon', name: 'Gemini-4-Carbon', requireConfirmation: true },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const LOCAL_MODELS = [
  { 
    id: 'gemma3-1b-it-q4f16_1-MLC', 
    name: 'Gemma 3 (1B)', 
    vendor: 'Google',
    country: '美國',
    size: '1B (約 10 億參數)',
    features: 'Google 最新第三代微型模型，架構極新、推論速度極快、繁中短文理解佳。', 
    advice: '硬體需求極低（約需 1GB 記憶體），絕大多數手機與無獨立顯卡之文書筆電皆可流暢運行；適合日常輕量任務。'
  },
  { 
    id: 'Llama-3.2-1B-Instruct-q4f16_1-MLC', 
    name: 'Llama 3.2 (1B)', 
    vendor: 'Meta',
    country: '美國',
    size: '1B (約 10 億參數)',
    features: '極度輕量迅速，對結構化指令與格式規範服從性高，反應即時。', 
    advice: '硬體需求極低（約需 1GB 記憶體），一般文書機皆可順暢執行；適合快速處理標準化格式內容。'
  },
  { 
    id: 'gemma-2-2b-it-q4f16_1-MLC', 
    name: 'Gemma 2 (2B)', 
    vendor: 'Google',
    country: '美國',
    size: '2B (約 20 億參數)',
    features: '體積與生成品質兼具的平衡型模型，回答語氣自然，細節掌握度顯著優於 1B 模型。', 
    advice: '硬體需求低（約需 1.5~2GB 記憶體），適合近三年內主流筆電與平板；推薦作為日常穩定產出首選。'
  },
  { 
    id: 'Llama-3.2-3B-Instruct-q4f16_1-MLC', 
    name: 'Llama 3.2 (3B)', 
    vendor: 'Meta',
    country: '美國',
    size: '3B (約 30 億參數)',
    features: '效能與推論精確度的甜蜜點，邏輯掌握大幅超越 1B 模型，減少幻覺並能穩定遵循長文本脈絡。', 
    advice: '硬體需求中等（約需 2.5~3GB 記憶體），建議使用中高階筆電或 Apple 晶片設備；品質精良穩定。'
  },
  { 
    id: 'Llama-3.1-8B-Instruct-q4f16_1-MLC', 
    name: 'Llama 3.1 (8B)', 
    vendor: 'Meta',
    country: '美國',
    size: '8B (約 80 億參數)',
    features: '開源界旗艦級大模型，長文本推理、文學修辭與深度因果邏輯表現卓越。', 
    advice: '硬體需求高（需 8GB 以上獨立顯存或 Apple M 系列 16GB RAM）；若硬體達標，輸出深度最為完整。'
  },
  { 
    id: 'gemma-2-9b-it-q4f16_1-MLC', 
    name: 'Gemma 2 (9B)', 
    vendor: 'Google',
    country: '美國',
    size: '9B (約 90 億參數)',
    features: 'Google 高階大腦容量模型，對繁體中文嚴謹文法與情緒轉折理解最透徹，邏輯綿密。', 
    advice: '硬體需求最高（需 8GB 以上獨顯或電競級獨立顯卡 / Apple M 系列高配機）；運算負載重但品質極佳。'
  },
  { 
    id: 'gemma-4-12B-it-Q4_K_M', 
    name: 'Gemma 4 (12B)', 
    vendor: 'Google',
    country: '美國',
    size: '12B (約 120 億參數 / 7.7 GB)',
    features: 'Google DeepMind 最新第四代旗艦開源大模型，具備原生多模態與深度推理架構、256K 超長上下文，詞藻細緻典雅，文學修辭與深度因果邏輯卓越。', 
    advice: '硬體需求最高（需 10GB~16GB 以上記憶體或獨立顯卡）；適合長篇深度寫作與專業級任務。在桌面原生架構 (Metal / Vulkan) 下秒速執行，網頁版因瀏覽器記憶體上限建議使用桌面端或 1B~9B 模型。'
  }
];

// 桌面版 (Electron) 會透過 preload 注入 window.electronAPI / window.desktopAPI
const desktopAPI = typeof window !== 'undefined' ? (window.electronAPI || window.desktopAPI) : undefined;

// 本機模型每次處理的文字長度上限：桌面版 llama-server 的 context 較大，可一次處理較長片段，減少事件被切斷
const LOCAL_CHUNK_LIMIT = desktopAPI ? 6000 : 2500;

// 將內嵌 llama-server 的 OpenAI 相容 API 包裝成與 WebLLM 相同的介面 (chat.completions.create + 串流)，
// 讓後續切塊、即時顯示與重新編號的邏輯可以共用
const createDesktopEngine = (baseUrl) => ({
  chat: {
    completions: {
      create: async ({ messages, temperature }) => {
        const response = await fetch(`${baseUrl}/v1/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages, temperature, stream: true }),
        });
        if (!response.ok || !response.body) {
          throw new Error(`本機推論引擎回應錯誤 (${response.status})：${await response.text()}`);
        }
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        return {
          async *[Symbol.asyncIterator]() {
            let buffer = '';
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split('\n');
              buffer = lines.pop();
              for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed.startsWith('data:')) continue;
                const payload = trimmed.slice(5).trim();
                if (payload === '[DONE]') return;
                try {
                  yield JSON.parse(payload);
                } catch (e) {
                  // 忽略不完整或非 JSON 的事件
                }
              }
            }
          },
        };
      },
    },
  },
});

function App() {
  const [apiKey, setApiKey] = useState('');
  const [isApiKeySet, setIsApiKeySet] = useState(false);
  const [files, setFiles] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [chunkProgress, setChunkProgress] = useState('');
  const [result, setResult] = useState('');
  const [viewMode, setViewMode] = useState('highlight');
  const [copied, setCopied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const fileInputRef = useRef(null);
  const [showChangelog, setShowChangelog] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showGuide, setShowGuide] = useState(() => {
    try { return localStorage.getItem('has_seen_guide') !== 'true'; }
    catch(e) { return true; }
  });
  const [engineMode, setEngineMode] = useState('setup'); // 'setup', 'api', 'local'
  const [mlcEngine, setMlcEngine] = useState(null);
  const [downloadProgress, setDownloadProgress] = useState('');
  const [isModelLoading, setIsModelLoading] = useState(false);
  const [selectedLocalModel, setSelectedLocalModel] = useState(CORE_MODELS[1].id);
  const [loadedModelName, setLoadedModelName] = useState('');
  const [desktopInfo, setDesktopInfo] = useState(null);
  const localModels = LOCAL_MODELS;

  const [modelOrderMode, setModelOrderMode] = useState(() => {
    try {
      const saved = localStorage.getItem('pts_model_mode');
      return saved === 'custom' ? 'custom' : 'default';
    } catch { return 'default'; }
  });
  const [customModelOrder, setCustomModelOrder] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('pts_custom_models') || 'null');
      if (Array.isArray(saved) && saved.length > 0) {
        const defaultMap = new Map(DEFAULT_GEMINI_MODELS.map(m => [m.id, m]));
        const synced = saved
          .filter(m => m && defaultMap.has(m.id))
          .map(m => ({ ...defaultMap.get(m.id), requireConfirmation: Boolean(m.requireConfirmation) }));
        DEFAULT_GEMINI_MODELS.forEach(m => {
          if (!synced.some(s => s.id === m.id)) synced.push({ ...m });
        });
        return synced;
      }
    } catch { /* ignore */ }
    return DEFAULT_GEMINI_MODELS.map(m => ({ ...m }));
  });

  const activeModelOrder = useMemo(
    () => (modelOrderMode === 'custom' ? customModelOrder : DEFAULT_GEMINI_MODELS),
    [modelOrderMode, customModelOrder]
  );
  const activeModelOrderRef = useRef(activeModelOrder);
  useEffect(() => { activeModelOrderRef.current = activeModelOrder; }, [activeModelOrder]);

  useEffect(() => {
    try { localStorage.setItem('pts_model_mode', modelOrderMode); } catch { /* ignore */ }
  }, [modelOrderMode]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'pts_custom_models',
        JSON.stringify(customModelOrder.map(m => ({ id: m.id, requireConfirmation: Boolean(m.requireConfirmation) })))
      );
    } catch { /* ignore */ }
  }, [customModelOrder]);

  const moveCustomModel = (index, direction) => {
    setCustomModelOrder(prev => {
      const targetIdx = index + direction;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[targetIdx]] = [next[targetIdx], next[index]];
      return next;
    });
  };

  const toggleCustomModelConfirm = (id) => {
    setCustomModelOrder(prev => prev.map(m => m.id === id ? { ...m, requireConfirmation: !m.requireConfirmation } : m));
  };

  const resetCustomModelOrder = () => {
    setCustomModelOrder(DEFAULT_GEMINI_MODELS.map(m => ({ ...m })));
  };

  const [modelPermissionModal, setModelPermissionModal] = useState(null);
  const [rememberModelChoice, setRememberModelChoice] = useState(true);
  const approvedModelsRef = useRef(new Set());
  const declinedModelsRef = useRef(new Set());

  const requestModelPermission = (model) => {
    setRememberModelChoice(true);
    return new Promise((resolve) => {
      setModelPermissionModal({
        model,
        resolve: (decision) => {
          setModelPermissionModal(null);
          resolve(decision);
        }
      });
    });
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && modelPermissionModal) {
        modelPermissionModal.resolve('cancel');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modelPermissionModal]);

  useEffect(() => {
    // 預先檢查 Antigravity Model Hub 狀態
    fetch('http://127.0.0.1:51123/api/status', { method: 'GET', signal: AbortSignal.timeout(2000) })
      .then(res => res.json())
      .then(data => {
        if (data?.currentLoadedModel) {
          setLoadedModelName(data.currentLoadedModel);
        }
      })
      .catch(() => {});
  }, []);

  const initDesktopModel = async () => {
    // 桌面版使用 ModelHubManager 進行載入
  };

  const initWebLLM = async () => {
    if (desktopAPI) return initDesktopModel();
    setIsModelLoading(true);
    setEngineMode('local');
    setDownloadProgress('步驟 1/3: 正在載入 AI 執行環境 (JS模組 約 6MB)，請稍候...');

    const translateProgress = (text) => {
      if (!text) return '';
      let zh = text;
      zh = zh.replace(/Loading model from cache/g, '從瀏覽器快取載入模型');
      zh = zh.replace(/Fetching param cache/g, '步驟 3/3: 正在下載 AI 模型權重 (檔案大小依所選模型而定，初次下載需數分鐘)');
      zh = zh.replace(/loaded\./g, '已載入。');
      zh = zh.replace(/fetched\./g, '已下載。');
      zh = zh.replace(/completed,/g, '完成，耗時');
      zh = zh.replace(/secs elapsed\./g, '秒。');
      zh = zh.replace(/Start to fetch params/g, '開始連線並準備下載模型檔案...');
      zh = zh.replace(/Finish loading on WebGPU/g, '本機模型載入完成！準備就緒。');
      return zh;
    };

    try {
      if (selectedLocalModel === 'gemma-4-12B-it-Q4_K_M') {
        alert("⚠️ Gemma 4 (12B) 為高階 7.7GB 旗艦 GGUF 模型，受限於瀏覽器單一分頁記憶體上限，建議使用桌面版原生應用程式（具備 Metal / Vulkan 硬體加速與 10GB+ 記憶體）執行；若在純網頁環境，建議選用 1B~9B 之 WebLLM 模型。");
        setIsModelLoading(false);
        return;
      }

      // 強制讓出主執行緒，確保 React 能夠將步驟 1 渲染到畫面上，避免畫面因後續解析凍結
      await new Promise(resolve => setTimeout(resolve, 150));

      if (!navigator.gpu) {
        throw new Error("您的瀏覽器或硬體不支援 WebGPU。請改用「雲端 API 模式」或更換最新版 Chrome 瀏覽器。");
      }

      // 1. 動態載入 WebLLM 引擎 (約 6MB)
      const { CreateMLCEngine } = await import('@mlc-ai/web-llm');
      
      setDownloadProgress('步驟 2/3: 執行環境載入完成！正在向系統申請 WebGPU 運算資源...');

      // 再次讓出主執行緒，確保步驟 2 渲染成功，再進入極度耗費資源的 CreateMLCEngine
      await new Promise(resolve => setTimeout(resolve, 150));

      // 2. 申請資源並開始載入/下載模型 weights
      const engine = await CreateMLCEngine(
        selectedLocalModel,
        {
          initProgressCallback: (progress) => {
            // WebLLM 會回傳進度字串，包含下載 % 數等
            setDownloadProgress(translateProgress(progress.text));
          },
          chatOpts: {
            context_window_size: 4096,
            sliding_window_size: -1
          }
        }
      );
      setMlcEngine(engine);
      setDownloadProgress('');
      setIsApiKeySet(true); // 設定為準備就緒
    } catch (error) {
      console.error(error);
      alert("初始化本地模型失敗。您的瀏覽器可能不支援 WebGPU，或記憶體不足。請使用最新版 Chrome 或改用雲端 API 模式。\\n錯誤訊息: " + error.message);
      setEngineMode('setup');
    } finally {
      setIsModelLoading(false);
    }
  };

  const closeGuide = () => {
    try { localStorage.setItem('has_seen_guide', 'true'); } catch(e) {}
    setShowGuide(false);
  };

  const handleApiKeyChange = (e) => {
    setApiKey(e.target.value);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const csvFiles = Array.from(e.dataTransfer.files).filter(f => f.name.endsWith('.csv') || f.name.endsWith('.txt'));
      setFiles(prev => [...prev, ...csvFiles]);
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const csvFiles = Array.from(e.target.files);
      setFiles(prev => [...prev, ...csvFiles]);
    }
  };



  const renderHighlightedText = (text) => {
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      if (line.includes('====') || line.includes('----')) {
        return <div key={idx} className="highlight-separator">{line}</div>;
      }
      
      const keywords = ['訪談方式：', '訪談對象：', '訪談日期：', '輔導內容要點：', '聯絡事項：', '事件紀錄：', '家長回應：'];
      for (const kw of keywords) {
        if (line.includes(kw)) {
          const parts = line.split(kw);
          return (
            <div key={idx}>
              {parts[0]}<span className="highlight-keyword">{kw}</span>{parts[1]}
            </div>
          );
        }
      }
      
      if (line.startsWith('【') && line.endsWith('】')) {
        return <div key={idx} style={{ color: '#60A5FA', fontWeight: 'bold', margin: '1rem 0' }}>{line}</div>;
      }
      return <div key={idx}>{line || ' '}</div>;
    });
  };

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const clearData = () => {
    setFiles([]);
    setResult('');
    setChunkProgress('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const processFiles = async () => {
    if (engineMode === 'api' && !apiKey) {
      alert("請先輸入 Gemini API Key");
      return;
    }
    if (engineMode === 'local' && !desktopAPI && !mlcEngine && !loadedModelName) {
      alert("本地端模型尚未準備完成");
      return;
    }
    if (files.length === 0) {
      alert("請上傳至少一個 CSV 檔案");
      return;
    }

    setIsProcessing(true);
    setChunkProgress('');
    setResult('');

    try {
      let combinedData = '';
      
      const isDateInRange = (dateStr) => {
        if (!startDate && !endDate) return true;
        const match = dateStr.match(/\d{4}[\/\-]\d{2}[\/\-]\d{2}/);
        if (!match) return true; // 若該行沒有明確日期 (可能是多行訊息的延續)，預設保留
        
        const d = new Date(match[0].replace(/-/g, '/'));
        if (isNaN(d.getTime())) return true;
        
        if (startDate) {
          const sd = new Date(startDate);
          if (d < sd) return false;
        }
        if (endDate) {
          const ed = new Date(endDate);
          ed.setHours(23, 59, 59, 999);
          if (d > ed) return false;
        }
        return true;
      };

      for (const file of files) {
        combinedData += `--- 檔案：${file.name} ---\n`;
        const text = await file.text();
        const lines = text.split('\n');
        for (const line of lines) {
          if (isDateInRange(line)) {
            combinedData += line + '\n';
          }
        }
        combinedData += '\n\n';
      }

      let generatedText = null;
      let lastError = null;

      const dynamicSystemPrompt = getSystemPrompt(startDate, endDate);

      if (engineMode === 'local') {
        try {
          console.log('開始本地端推理...');
          
          // 本地模型 Context Window 有限 (預設 4096/8192)，必須將巨量文本切得更碎
          // 為了避免單一則「多行訊息」(包含換行符號) 被中斷，我們需使用 PapaParse 正確解析並按「真實列數」切塊
          const chunks = [];
          for (const file of files) {
            const text = await file.text();
            if (file.name.toLowerCase().endsWith('.csv')) {
              const parsed = Papa.parse(text, { header: false });
              const rows = parsed.data;
              let currentChunk = `--- 檔案：${file.name} ---\n`;
              for (const row of rows) {
                // 先過濾日期
                const rawRowStr = row.join(' ');
                if (!isDateInRange(rawRowStr)) continue;

                // 將 CSV 陣列轉為人類易讀的對話劇本格式，降低小模型理解負擔
                let rowStr = '';
                const cleanRow = row.filter(cell => cell !== undefined && cell !== null && cell.trim() !== '');
                if (cleanRow.length >= 3) {
                  const msg = cleanRow[cleanRow.length - 1];
                  const name = cleanRow[cleanRow.length - 2];
                  const time = cleanRow.slice(0, cleanRow.length - 2).join(' ');
                  rowStr = `[${time}] ${name}: ${msg}`;
                } else {
                  rowStr = cleanRow.join(' ');
                }
                
                if (rowStr.trim()) {
                  currentChunk += rowStr + '\n';
                }

                if (currentChunk.length >= LOCAL_CHUNK_LIMIT) {
                  chunks.push(currentChunk);
                  currentChunk = `--- 檔案：${file.name} (續) ---\n`;
                }
              }
              if (currentChunk.trim() !== `--- 檔案：${file.name} (續) ---` && currentChunk.trim() !== `--- 檔案：${file.name} ---`) {
                chunks.push(currentChunk);
              }
            } else {
              // TXT 檔案直接按行切
              const lines = text.split('\n');
              let currentChunk = `--- 檔案：${file.name} ---\n`;
              for (let i = 0; i < lines.length; i++) {
                if (lines[i].trim() && isDateInRange(lines[i])) {
                  currentChunk += lines[i].trim() + '\n';
                }
                if (currentChunk.length >= LOCAL_CHUNK_LIMIT) {
                  chunks.push(currentChunk);
                  currentChunk = `--- 檔案：${file.name} (續) ---\n`;
                }
              }
              if (currentChunk.trim() !== `--- 檔案：${file.name} (續) ---` && currentChunk.trim() !== `--- 檔案：${file.name} ---`) {
                chunks.push(currentChunk);
              }
            }
          }
          
          let fullResult = "";
          for (let i = 0; i < chunks.length; i++) {
            setChunkProgress(`處理進度: ${i+1} / ${chunks.length} (正在即時生成中...)`);
            console.log(`處理本地區塊 ${i+1}/${chunks.length}`);
            
            const promptContent = `請分析以下對話紀錄：\n\n<對話紀錄>\n${chunks[i]}\n</對話紀錄>\n\n==========\n【極度重要】請嚴格依據上述 <對話紀錄> 內的內容，提取出重要輔導事件。請完全依照以下結構填寫，並將小括號 ( ) 內的提示文字【替換為真實資料】，絕對不可以照抄括號與提示字！也請維持乾淨的純文字，不要加上任何 Markdown 星號或【】括號：\n\n紀錄 (此處不需編號，請固定輸出「紀錄」二字即可)\n訪談方式：通訊軟體\n訪談對象：(請填寫去識別化稱謂，如 王生媽媽 / 林生爸爸)\n訪談日期：(此處填寫對話日期，如 2026/04/13，跨日可寫 2026/04/13 - 04/14)\n輔導內容要點：(請濃縮為 10 字以內的事件主旨，例如：作業未交、學習狀況、人際衝突)\n聯絡事項：\n　事件紀錄：(客觀陳述具體事件)\n　家長回應：(若對話中家長無實質回應，請務必填寫「此段事件於對話紀錄中無家長當日之回覆」)\n\n【重要過濾與去識別化規則】：\n1. 絕對不可以直接複製貼上原始對話！\n2. 嚴格過濾無效紀錄：若對話內容僅為單純的「日常問候」、「純請假」、「接送交代」、「物品轉交/提醒帶東西(例如交代放補習班)」、「交代行政庶務」，這些都【不屬於】輔導事件，請直接回覆空白，絕對不要輸出任何紀錄！只有涉及學生學習狀況、行為常規、人際衝突或身心健康的討論，才需要被記錄。\n3. 通訊軟體雜訊排除：自動忽略 [貼圖]、[相片]、[通話時間]、[已收回訊息] 等標籤，嚴禁腦補照片內容。\n4. 個資去識別化原則：學生統一代稱「姓氏+生」（如王生），家長稱「王生媽媽」，同儕衝突以「同學甲」代稱，電話與住址主動脫敏遮蔽。\n5. 若同一天內發生的同一個主題對話（例如針對同一個問題來回討論），請務必整合成「單一筆」紀錄，絕對不可以將同一個事件拆分成多筆！`;

            // 1. 優先嘗試透過 Antigravity Model Hub (http://127.0.0.1:51123) 進行本機推論
            let usedModelHub = false;
            try {
              const statusRes = await fetch('http://127.0.0.1:51123/api/status', {
                method: 'GET',
                signal: AbortSignal.timeout(3000)
              });
              if (statusRes.ok) {
                usedModelHub = true;
              }
            } catch (e) {
              if (desktopAPI?.launchHub) {
                desktopAPI.launchHub();
              }
              if (!mlcEngine) {
                throw new Error("無法連線至 Antigravity Model Hub (http://127.0.0.1:51123)！請開啟「Antigravity Model Hub.app」後重試。");
              }
            }

            if (usedModelHub) {
              // 2. 確認指定模型是否已下載與載入
              setChunkProgress(`正在向 Model Hub 確認 ${selectedLocalModel} 載入狀態...`);
              const ensureRes = await fetch('http://127.0.0.1:51123/api/ensure-model', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ modelId: selectedLocalModel, autoLoad: true })
              });
              const ensureData = await ensureRes.json();
              if (ensureData.exists === false) {
                throw new Error(`模型 [${selectedLocalModel}] 尚未下載。Model Hub 已自動彈出下載確認視窗，請於 Model Hub 確認下載後再試。`);
              }
              if (!ensureData.ready) {
                throw new Error(`模型載入失敗：${ensureData.error || '請至 Model Hub 檢查記憶體與模型狀態'}`);
              }

              // 3. 調用推論 POST http://127.0.0.1:51123/api/generate
              setChunkProgress(`處理進度: ${i+1} / ${chunks.length} (Model Hub 推論中...)`);
              const genRes = await fetch('http://127.0.0.1:51123/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  prompt: promptContent,
                  modelId: selectedLocalModel
                })
              });
              const genData = await genRes.json();
              if (!genData.success) {
                throw new Error(genData.error || "Model Hub 本機推論失敗");
              }
              const text = genData.text || "";
              fullResult += text;
              let counter = 1;
              const displayResult = fullResult.replace(/(?:^|\n)(?:紀錄\s*\d*|\d+)\s*\n(?=訪談方式[：:])/g, (match) => {
                const prefix = match.startsWith('\n') ? '\n' : '';
                return `${prefix}紀錄 ${counter++}\n`;
              });
              setResult(displayResult);
            } else if (mlcEngine) {
              const stream = await mlcEngine.chat.completions.create({
                messages: [
                  { role: "system", content: "你是一位負責資料處理的AI助理。你的唯一任務是分析對話紀錄，嚴格遵守使用者提供的格式要求，萃取出重要的輔導事件。絕對不要加上任何自己的解釋，不准輸出 Markdown 星號。" },
                  { role: "user", content: promptContent }
                ],
                temperature: 0.1,
                stream: true, // 開啟串流模式
              });
              
              for await (const chunk of stream) {
                const text = chunk.choices[0]?.delta?.content || "";
                fullResult += text;
                let counter = 1;
                const displayResult = fullResult.replace(/(?:^|\n)(?:紀錄\s*\d*|\d+)\s*\n(?=訪談方式[：:])/g, (match) => {
                  const prefix = match.startsWith('\n') ? '\n' : '';
                  return `${prefix}紀錄 ${counter++}\n`;
                });
                setResult(displayResult);
              }
            }
            fullResult += "\n\n";
            let finalCounter = 1;
            const finalDisplayResult = fullResult.replace(/(?:^|\n)(?:紀錄\s*\d*|\d+)\s*\n(?=訪談方式[：:])/g, (match) => {
              const prefix = match.startsWith('\n') ? '\n' : '';
              return `${prefix}紀錄 ${finalCounter++}\n`;
            });
            setResult(finalDisplayResult);
            fullResult = finalDisplayResult; // 將修正編號後的結果寫回，以便下個區塊繼續累加
          }
          
          generatedText = fullResult;
          console.log('本地端推理完成');
        } catch (err) {
          throw new Error("本地模型推理失敗: " + err.message);
        }
      } else {
        approvedModelsRef.current.clear();
        declinedModelsRef.current.clear();

        const promptText = `${dynamicSystemPrompt}\n\n對話紀錄如下：\n\n${combinedData}\n\n==========\n【極度重要】請嚴格依據上述對話紀錄，完全依照指定的欄位結構填寫，並將小括號 ( ) 內的提示文字替換為真實資料，絕對不可遺漏任何欄位，且不要擅自加上【】或 Markdown 星號等符號。若某段對話只是單純的早安或謝謝，請直接忽略不要記錄。`;

        const callGeminiWithRetry = async (modelId, retries = 3) => {
          let delay = 1000;
          let retryLastErr = null;
          for (let attempt = 0; attempt < retries; attempt++) {
            try {
              const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${apiKey.trim()}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [{ parts: [{ text: promptText }] }]
                })
              });

              if (response.ok) {
                const data = await response.json();
                const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
                if (!text || !text.trim()) {
                  const invalidErr = new Error("模型回傳內容無效或為空");
                  invalidErr.nonRetryable = true;
                  throw invalidErr;
                }
                return text;
              }

              const errorData = await response.json().catch(() => ({}));
              const errMsg = errorData.error?.message || `HTTP ${response.status}`;
              console.warn(`[Gemini API] ${modelId} 回應失敗 (${response.status}):`, errMsg);

              if ((response.status === 400 && errMsg.toLowerCase().includes('api key')) || response.status === 401 || response.status === 403) {
                const fatalErr = new Error(response.status === 403 ? "Gemini API 權限不足或 API Key 已受限 (403)。" : "Gemini API Key 無效，請確認 API Key 是否填寫正確。");
                fatalErr.fatal = true;
                throw fatalErr;
              }

              if (response.status === 429 || response.status >= 500) {
                retryLastErr = new Error(`HTTP ${response.status}: ${errMsg}`);
              } else {
                const nonRetryErr = new Error(`API 請求錯誤 (${response.status}): ${errMsg}`);
                nonRetryErr.nonRetryable = true;
                throw nonRetryErr;
              }
            } catch (err) {
              if (err.fatal || err.nonRetryable) throw err;
              retryLastErr = err;
            }

            if (attempt < retries - 1) {
              setChunkProgress(`模型 ${modelId} 暫時忙碌，${delay / 1000} 秒後自動重試（第 ${attempt + 2}/${retries} 次）...`);
              await sleep(delay);
              delay *= 2;
            }
          }
          throw retryLastErr || new Error(`模型 ${modelId} 呼叫失敗`);
        };

        for (const model of activeModelOrderRef.current) {
          if (model.requireConfirmation) {
            if (!approvedModelsRef.current.has(model.id)) {
              if (declinedModelsRef.current.has(model.id)) {
                console.log(`已略過模型 ${model.name}`);
                continue;
              }
              setChunkProgress(`等待確認是否調用備援模型 ${model.name}...`);
              const decision = await requestModelPermission(model);
              if (decision === 'cancel') {
                setChunkProgress('');
                return;
              }
              if (decision === 'skip') {
                declinedModelsRef.current.add(model.id);
                console.log(`使用者選擇略過 ${model.id}，切換至下一個備援模型`);
                continue;
              }
              if (decision === 'approve_all') {
                approvedModelsRef.current.add(model.id);
              }
            }
          }

          try {
            setChunkProgress(`正在使用 ${model.name} 進行分析轉換...`);
            console.log(`嘗試使用模型: ${model.id}`);
            generatedText = await callGeminiWithRetry(model.id);
            console.log(`模型 ${model.id} 成功產出結果`);
            setChunkProgress('');
            break;
          } catch (error) {
            console.warn(`模型 ${model.id} 失敗:`, error.message);
            lastError = error;
            if (error.fatal) {
              throw error;
            }
          }
        }

        setChunkProgress('');
        if (!generatedText) {
          throw new Error(`所有模型皆嘗試失敗。最後錯誤: ${lastError ? lastError.message : '所有可用模型均被跳過或失敗'}`);
        }
      }

      setResult(generatedText);

    } catch (error) {
      console.error(error);
      alert("處理過程中發生錯誤: " + error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const copyToClipboard = () => {
    if (result) {
      navigator.clipboard.writeText(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="app-container">
      {/* 頂部原生可拖曳視窗區域 */}
      <div className="window-drag-region" />
      <div className="header" style={{ position: 'relative' }}>
        <div style={{ position: 'absolute', top: 0, right: 0, display: 'flex', gap: '1rem', WebkitAppRegion: 'no-drag' }}>
          <button 
            onClick={() => setShowSettings(true)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)' }}
          >
            <Settings size={18} /> 設定
          </button>
          <button 
            onClick={() => setShowChangelog(true)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)' }}
          >
            <History size={18} /> 更新紀錄
          </button>
        </div>
        <h1>教師輔導紀錄小幫手</h1>
        <p>一鍵將對話紀錄轉化為標準化的親師訪談紀錄表</p>
      </div>

      <div className="main-layout">
        {/* Left Column: Upload */}
        <div className="layout-col">

        {engineMode === 'setup' && (
          <div className="glass-card" style={{ border: '2px solid var(--primary)' }}>
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary)' }}>
              <Cpu size={24} />
              選擇您的 AI 運算引擎
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div 
                className="engine-option-card"
                onClick={() => setEngineMode('api')}
                style={{ p: 2, border: '1px solid #E5E7EB', borderRadius: '12px', padding: '1.5rem', cursor: 'pointer', background: 'rgba(255,255,255,0.9)', transition: 'all 0.2s' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                  <CloudLightning size={24} color="#4F46E5" />
                  <h4 style={{ margin: 0, fontSize: '1.1rem' }}>雲端 API 模式 <span style={{ fontSize: '0.8rem', background: '#DBEAFE', color: '#1E40AF', padding: '0.2rem 0.5rem', borderRadius: '4px', marginLeft: '0.5rem' }}>推薦</span></h4>
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', margin: 0, lineHeight: 1.5 }}>
                  使用 Google 強大的 Gemini 伺服器進行轉換。速度極快、排版最精確，且任何舊電腦或手機皆可使用。<strong>需自備 API Key。</strong>
                  <br/>
                  <span style={{color: '#4F46E5', fontWeight: 600}}>📊 處理容量：</span>最高支援單次上傳 100 萬字以上 (適合極大量且需瞬間完成的任務)
                  <br/>
                  <span style={{color: '#6366F1', fontWeight: 600}}>🔄 備援階層（{modelOrderMode === 'custom' ? '微調順序' : '預設順序'}）：</span>
                  {activeModelOrder.map(m => `${m.id}${m.requireConfirmation ? ' (詢問)' : ''}`).join(' ➔ ')}
                </p>
              </div>

              {desktopAPI ? (
                <div 
                  className="engine-option-card"
                  style={{ border: '1px solid #E5E7EB', borderRadius: '12px', padding: '1.5rem', background: 'rgba(255,255,255,0.95)' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.35rem' }}>
                    <Cpu size={24} color="#10B981" />
                    <h4 style={{ margin: 0, fontSize: '1.1rem' }}>
                      本機離線模式 
                      <span style={{ fontSize: '0.8rem', background: '#D1FAE5', color: '#065F46', padding: '0.2rem 0.5rem', borderRadius: '4px', marginLeft: '0.5rem' }}>
                        Antigravity Model Hub 跨專案中樞
                      </span>
                    </h4>
                  </div>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: '0 0 0.5rem 0', lineHeight: 1.5 }}>
                    本專案不自行打包或管理 AI 模型，直接串接電腦中已安裝的「Antigravity Model Hub」進行高效率推論與 GPU 加速。
                  </p>
                  
                  <ModelHubManager 
                    selectedModel={selectedLocalModel}
                    onSelectModel={(id) => setSelectedLocalModel(id)}
                    onModelReady={({ ready, modelId, proceed }) => {
                      if (ready && proceed) {
                        setEngineMode('local');
                        setIsApiKeySet(true);
                        setLoadedModelName(modelId);
                      }
                    }} 
                  />
                </div>
              ) : (
                <div 
                  className="engine-option-card"
                  style={{ p: 2, border: '1px solid #E5E7EB', borderRadius: '12px', padding: '1.5rem', cursor: 'default', background: 'rgba(255,255,255,0.9)', transition: 'all 0.2s' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                    <Cpu size={24} color="#10B981" />
                    <h4 style={{ margin: 0, fontSize: '1.1rem' }}>本機離線模式 <span style={{ fontSize: '0.8rem', background: '#D1FAE5', color: '#065F46', padding: '0.2rem 0.5rem', borderRadius: '4px', marginLeft: '0.5rem' }}>實驗性 (瀏覽器 WebGPU)</span></h4>
                  </div>
                  
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.5rem' }}>選擇要下載的開源模型 (免安裝)：</label>
                    <select 
                      value={selectedLocalModel} 
                      onChange={(e) => setSelectedLocalModel(e.target.value)}
                      style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #D1D5DB', fontSize: '0.95rem', fontWeight: 500 }}
                    >
                      {localModels.map(m => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.size}) · {m.vendor} ({m.country})
                        </option>
                      ))}
                    </select>
                    {(() => {
                      const cur = localModels.find(m => m.id === selectedLocalModel);
                      if (!cur) return null;
                      return (
                        <div style={{ fontSize: '0.85rem', marginTop: '0.75rem', background: '#ECFDF5', border: '1px solid #A7F3D0', padding: '0.75rem 1rem', borderRadius: '8px', lineHeight: 1.6 }}>
                          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.35rem', fontWeight: 600, color: '#065F46' }}>
                            <span>🏢 廠商：{cur.vendor}</span>
                            <span>🌍 國家：{cur.country}</span>
                            <span>⚖️ 參數大小：{cur.size}</span>
                          </div>
                          <div style={{ color: '#059669', marginBottom: '0.2rem' }}><strong>✨ 核心特點：</strong>{cur.features}</div>
                          <div style={{ color: '#047857' }}><strong>💡 設備與使用建議：</strong>{cur.advice}</div>
                        </div>
                      );
                    })()}
                  </div>

                  <button 
                    className="btn btn-secondary" 
                    onClick={() => {
                      const confirmed = window.confirm("⚠️ 注意：離線模型處理效能有限，彙整資訊與原意可能有差異，請反覆確認才做使用。強烈建議以「雲端API模式」為優先使用。\n\n您確定要繼續啟動本機模型嗎？");
                      if (confirmed) {
                        initWebLLM();
                      }
                    }}
                    style={{ width: '100%', background: '#10B981', color: 'white', border: 'none' }}
                  >
                    開始下載並啟動 {localModels.find(m => m.id === selectedLocalModel)?.name}
                  </button>

                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: '1rem 0 0 0', lineHeight: 1.5 }}>
                    直接下載 AI 模型到瀏覽器中執行。資料絕對保密，完全離線免費。<strong>【硬體建議】建議使用最新版 Chrome 或 Edge 瀏覽器，且電腦具備至少 8GB 記憶體與獨立顯示卡。若硬體效能較低，處理速度可能會較為緩慢（暫不支援 Safari 與手機）。</strong>
                    <br/>
                    <span style={{color: '#059669', fontWeight: 600}}>📊 處理容量：</span>採用自動分批處理技術，總資料量<strong>無上限</strong>，無論幾千筆對話都能完全消化 (資料越多僅影響等待時間)。
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {engineMode === 'local' && isModelLoading && (
          <div className="glass-card" style={{ border: '2px solid var(--secondary)', textAlign: 'center' }}>
            <Cpu size={32} color="var(--secondary)" style={{ marginBottom: '1rem' }} />
            <h3 style={{ marginBottom: '1rem', color: 'var(--secondary)' }}>{desktopAPI ? '正在載入內建模型...' : '正在為您下載並載入本機模型...'}</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
              {desktopAPI ? <>模型越大載入越久，通常需要 10~60 秒。<br/>若電腦記憶體不足，載入可能會失敗。</> : <>這會需要幾分鐘的時間，且取決於您的網路速度。<br/>若您的電腦沒有足夠的記憶體或未支援 WebGPU，載入可能會失敗。</>}
            </p>
            <div style={{ background: '#F3F4F6', padding: '1rem', borderRadius: '8px', fontSize: '0.9rem', color: '#4B5563', fontFamily: 'monospace', wordBreak: 'break-all' }}>
              {downloadProgress}
            </div>
            <button 
              className="btn btn-secondary" 
              style={{ marginTop: '1.5rem' }}
              onClick={() => {
                if (desktopAPI) desktopAPI.stopModel();
                setEngineMode('setup');
                setIsModelLoading(false);
              }}
            >
              取消並返回
            </button>
          </div>
        )}

        {engineMode === 'api' && !isApiKeySet && (
          <div className="glass-card" style={{ border: '2px solid var(--primary)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary)', margin: 0 }}>
                <Settings size={20} />
                第一步：設定 API Key
              </h3>
              <button 
                onClick={() => setEngineMode('setup')}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.9rem', textDecoration: 'underline' }}
              >
                返回選擇引擎
              </button>
            </div>
            <p style={{ marginBottom: '1rem', color: 'var(--text-muted)' }}>
              為了讓 AI 替您產出紀錄，請先輸入您的 Gemini API Key。設定完成後此欄位將會自動隱藏，未來可至右上角「設定」中修改。
            </p>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <input 
                type="password" 
                className="input-field" 
                placeholder="輸入您的 Gemini API Key..." 
                value={apiKey}
                onChange={handleApiKeyChange}
              />
            </div>
            <button 
              className="btn" 
              onClick={() => {
                if(apiKey.trim().length > 10) {
                  setIsApiKeySet(true);
                } else {
                  alert("請輸入有效的 API Key");
                }
              }}
              disabled={!apiKey.trim()}
            >
              完成設定並繼續
            </button>
          </div>
        )}

        {isApiKeySet && !isModelLoading && (
        <div className="glass-card">
          {/* 當前使用引擎提示列與快速切換 */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: engineMode === 'local' ? '#ECFDF5' : '#EFF6FF', border: `1px solid ${engineMode === 'local' ? '#A7F3D0' : '#BFDBFE'}`, padding: '0.65rem 1rem', borderRadius: '8px', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', color: engineMode === 'local' ? '#065F46' : '#1E40AF', fontWeight: 500 }}>
              {engineMode === 'local' ? (
                <>
                  <Cpu size={18} color="#059669" />
                  <span>🟢 離線推論就緒：<b>{loadedModelName || selectedLocalModel}</b>（完全私密、免連網、硬體加速）</span>
                </>
              ) : (
                <>
                  <CloudLightning size={18} color="#2563EB" />
                  <span>⚡ 雲端 API 模式：<b>Gemini 階層備援</b></span>
                </>
              )}
            </div>
            <button
              onClick={() => {
                setEngineMode('setup');
                setIsApiKeySet(false);
              }}
              style={{ background: 'white', border: '1px solid #D1D5DB', borderRadius: '6px', padding: '0.3rem 0.75rem', fontSize: '0.85rem', cursor: 'pointer', color: '#374151', fontWeight: 600, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}
            >
              切換引擎 / 模型
            </button>
          </div>
          <div style={{ marginBottom: '2rem', paddingBottom: '1.5rem', borderBottom: '1px solid #E5E7EB', display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            <button className="btn" onClick={processFiles} disabled={isProcessing || files.length === 0} style={{ flex: 1, maxWidth: '200px', fontSize: '1.1rem', padding: '0.75rem' }}>
              {isProcessing ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div className="loader"></div>
                    處理中...
                  </div>
                  {chunkProgress && <div style={{ fontSize: '0.85rem', opacity: 0.8 }}>{chunkProgress}</div>}
                </div>
              ) : (
                '開始轉換紀錄'
              )}
            </button>
            
            {(files.length > 0 || result) && (
              <button className="btn btn-secondary" onClick={clearData} disabled={isProcessing} style={{ flex: 1, maxWidth: '200px', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-main)' }}>
                清除資料重新開始
              </button>
            )}
          </div>

          <div className="form-group" style={{ marginBottom: '1.5rem', paddingBottom: '1.5rem', borderBottom: '1px solid #E5E7EB' }}>
            <label>篩選對話日期 (選填)</label>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>若只設定開始或結束日期，將自動過濾；若皆留空則處理所有資料。</p>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '150px' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>開始日期</span>
                <input type="date" className="input-field" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </div>
              <div style={{ flex: 1, minWidth: '150px' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>結束日期</span>
                <input type="date" className="input-field" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </div>
            </div>
          </div>

        <div className="form-group">
          <label>上傳對話紀錄 (支援 CSV 或 TXT)</label>
          <div 
            className={`dropzone ${isDragging ? 'active' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current.click()}
          >
            <UploadCloud className="dropzone-icon" />
            <p style={{ fontWeight: 500, marginBottom: '0.5rem' }}>點擊或拖曳檔案至此處</p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>支援多個檔案同時上傳</p>
            <input 
              type="file" 
              multiple 
              accept=".csv,.txt"
              style={{ display: 'none' }} 
              ref={fileInputRef}
              onChange={handleFileSelect}
            />
          </div>
        </div>

        {files.length > 0 && (
          <div style={{ marginTop: '1.5rem' }}>
            <h4 style={{ marginBottom: '1rem', color: 'var(--text-main)' }}>已選擇的檔案 ({files.length})</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {files.map((f, idx) => (
                <div key={idx} className="file-card">
                  <div className="file-card-info">
                    <div className="file-card-icon">
                      <FileText size={20} />
                    </div>
                    <div className="file-card-meta">
                      <h5>{f.name}</h5>
                      <span>{(f.size / 1024).toFixed(1)} KB</span>
                    </div>
                  </div>
                  <button className="file-card-remove" onClick={() => removeFile(idx)} title="移除檔案">
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        </div>
        )}
        </div>

        {/* Right Column: Results / Skeleton / Empty State */}
        <div className="layout-col">
          <div className="glass-card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            {isProcessing && !result ? (
              <div style={{ flex: 1 }}>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
                  <AlertCircle size={20} color="var(--primary)" />
                  AI 正在努力撰寫中...
                </h3>
                <div className="skeleton-container">
                  <div className="skeleton-header">
                    <div className="skeleton-avatar"></div>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <div className="skeleton-line w-40"></div>
                      <div className="skeleton-line w-60"></div>
                    </div>
                  </div>
                  <div className="skeleton-line w-100"></div>
                  <div className="skeleton-line w-100"></div>
                  <div className="skeleton-line w-80"></div>
                  <br/>
                  <div className="skeleton-line w-100"></div>
                  <div className="skeleton-line w-60"></div>
                </div>
              </div>
            ) : result ? (
              <div style={{ display: 'flex', flexDirection: 'column', minHeight: '500px', height: 'calc(100vh - 120px)' }}>
                <div className="results-header-bar">
                  <div className="results-header-left">
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0, whiteSpace: 'nowrap' }}>
                      <AlertCircle size={20} color="var(--secondary)" />
                      轉換結果
                    </h3>
                    
                    <div className="view-mode-selector">
                      <button className={`view-mode-btn ${viewMode === 'highlight' ? 'active' : ''}`} onClick={() => setViewMode('highlight')}><Highlighter size={16}/> 重點高亮</button>
                      <button className={`view-mode-btn ${viewMode === 'document' ? 'active' : ''}`} onClick={() => setViewMode('document')}><FileText size={16}/> A4 預覽</button>
                    </div>
                  </div>

                  <button className="btn btn-secondary" onClick={copyToClipboard} style={{ flexShrink: 0 }}>
                    {copied ? <Check size={18} color="var(--secondary)" /> : <Copy size={18} />}
                    {copied ? '已複製！' : '複製純文字 (Word)'}
                  </button>
                </div>
                
                <div style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
                  {viewMode === 'highlight' && (
                    <div className="highlight-view">{renderHighlightedText(result)}</div>
                  )}
                  {viewMode === 'document' && (
                    <div className="a4-document-view">{result}</div>
                  )}
                </div>
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <Inbox size={32} />
                </div>
                <h3>等待檔案上傳中</h3>
                <p>上傳您的對話紀錄檔案後，精美的訪談紀錄表就會顯示在這裡。</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {showSettings && (
        <div className="modal-overlay" onClick={() => setShowSettings(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Settings size={24} color="var(--primary)" />
                系統設定
              </h2>
              <button onClick={() => setShowSettings(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={24} color="var(--text-muted)" />
              </button>
            </div>
            
            <div className="form-group">
              <label>Gemini API Key</label>
              <input 
                type="password" 
                className="input-field" 
                placeholder="輸入您的 Gemini API Key..." 
                value={apiKey}
                onChange={handleApiKeyChange}
              />
              <small style={{ color: 'var(--text-muted)', display: 'block', marginTop: '0.5rem', lineHeight: '1.5' }}>
                *基於極致的隱私安全，您的 API Key 絕對不會被儲存，每次重新載入網頁皆須重新輸入。<br/>
                *如果您發現無法轉換，請檢查您的 Key 是否正確或額度已滿。
              </small>
            </div>

            <div className="form-group" style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid #E5E7EB' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <label style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}>
                  <Sparkles size={16} color="var(--primary)" />
                  AI 模型調用順序（共 {activeModelOrder.length} 款）
                </label>
                <div style={{ display: 'inline-flex', background: '#E5E7EB', padding: '3px', borderRadius: '8px', gap: '2px' }}>
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => setModelOrderMode('default')}
                    style={{
                      border: 'none',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: isProcessing ? 'not-allowed' : 'pointer',
                      background: modelOrderMode === 'default' ? '#FFFFFF' : 'transparent',
                      color: modelOrderMode === 'default' ? 'var(--primary)' : '#4B5563',
                      boxShadow: modelOrderMode === 'default' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none'
                    }}
                  >
                    預設順序
                  </button>
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => setModelOrderMode('custom')}
                    style={{
                      border: 'none',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: isProcessing ? 'not-allowed' : 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      background: modelOrderMode === 'custom' ? '#FFFFFF' : 'transparent',
                      color: modelOrderMode === 'custom' ? 'var(--primary)' : '#4B5563',
                      boxShadow: modelOrderMode === 'custom' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none'
                    }}
                  >
                    <SlidersHorizontal size={12} /> 微調順序
                  </button>
                </div>
              </div>

              <div style={{ background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {activeModelOrder.map((m, idx) => (
                  <div key={m.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', padding: '0.35rem 0.5rem', background: '#FFFFFF', borderRadius: '8px', border: '1px solid #F3F4F6' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                      <span style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '999px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        flexShrink: 0,
                        background: idx === 0 ? 'var(--primary)' : '#E5E7EB',
                        color: idx === 0 ? '#FFFFFF' : '#4B5563'
                      }}>
                        {idx + 1}
                      </span>
                      <span style={{ fontSize: '0.88rem', fontWeight: idx === 0 ? 700 : 500, color: '#1F2937', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {m.name}
                      </span>
                    </div>

                    {modelOrderMode === 'custom' ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => toggleCustomModelConfirm(m.id)}
                          title="點擊切換是否在調用前詢問"
                          style={{
                            border: 'none',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: isProcessing ? 'not-allowed' : 'pointer',
                            background: m.requireConfirmation ? '#FEF3C7' : '#D1FAE5',
                            color: m.requireConfirmation ? '#B45309' : '#047857'
                          }}
                        >
                          {m.requireConfirmation ? '詢問' : '自動'}
                        </button>
                        <button
                          type="button"
                          disabled={isProcessing || idx === 0}
                          onClick={() => moveCustomModel(idx, -1)}
                          title="上移順位"
                          style={{
                            border: '1px solid #D1D5DB',
                            background: '#FFFFFF',
                            borderRadius: '6px',
                            padding: '2px 5px',
                            cursor: (isProcessing || idx === 0) ? 'not-allowed' : 'pointer',
                            opacity: (isProcessing || idx === 0) ? 0.35 : 1,
                            display: 'inline-flex',
                            alignItems: 'center'
                          }}
                        >
                          <ChevronUp size={14} />
                        </button>
                        <button
                          type="button"
                          disabled={isProcessing || idx === activeModelOrder.length - 1}
                          onClick={() => moveCustomModel(idx, 1)}
                          title="下移順位"
                          style={{
                            border: '1px solid #D1D5DB',
                            background: '#FFFFFF',
                            borderRadius: '6px',
                            padding: '2px 5px',
                            cursor: (isProcessing || idx === activeModelOrder.length - 1) ? 'not-allowed' : 'pointer',
                            opacity: (isProcessing || idx === activeModelOrder.length - 1) ? 0.35 : 1,
                            display: 'inline-flex',
                            alignItems: 'center'
                          }}
                        >
                          <ChevronDown size={14} />
                        </button>
                      </div>
                    ) : (
                      m.requireConfirmation ? (
                        <span style={{ fontSize: '0.75rem', background: '#FEF3C7', color: '#B45309', padding: '2px 8px', borderRadius: '6px', fontWeight: 700, flexShrink: 0 }}>調用前詢問</span>
                      ) : idx === 0 ? (
                        <span style={{ fontSize: '0.75rem', background: '#D1FAE5', color: '#047857', padding: '2px 8px', borderRadius: '6px', fontWeight: 700, flexShrink: 0 }}>優先首選</span>
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 500, flexShrink: 0 }}>自動備援</span>
                      )
                    )}
                  </div>
                ))}

                {modelOrderMode === 'custom' && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.35rem', paddingTop: '0.5rem', borderTop: '1px solid #E5E7EB', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    <span>順序與詢問設定會自動儲存於瀏覽器</span>
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={resetCustomModelOrder}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--primary)',
                        fontWeight: 700,
                        cursor: isProcessing ? 'not-allowed' : 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <RotateCcw size={13} /> 重設預設
                    </button>
                  </div>
                )}
              </div>
            </div>
            
            <div className="modal-actions" style={{ marginTop: '1.5rem' }}>
              <button className="btn" onClick={() => setShowSettings(false)}>儲存並關閉</button>
            </div>
          </div>
        </div>
      )}

      {modelPermissionModal && (
        <div className="modal-overlay" style={{ zIndex: 1200 }} onClick={() => modelPermissionModal.resolve('cancel')}>
          <div className="modal-content" style={{ maxWidth: '440px', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
            <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#EEF2FF', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
              <Sparkles size={28} />
            </div>
            <div style={{ display: 'inline-block', padding: '3px 10px', borderRadius: '999px', background: '#EEF2FF', color: 'var(--primary)', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.5rem' }}>
              備援模型調用確認
            </div>
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.2rem', color: 'var(--text-main)' }}>
              是否調用備援模型 {modelPermissionModal.model.name}？
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', textAlign: 'left', background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '0.85rem', marginBottom: '1rem', lineHeight: 1.6 }}>
              前順位模型暫時無法連線、額度已達上限或回傳內容無效。系統即將調用下一位備援模型：<strong style={{ color: 'var(--primary)' }}>{modelPermissionModal.model.name}</strong>（<code>{modelPermissionModal.model.id}</code>）。<br/>
              請問是否允許調用此模型繼續處理？
            </p>
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-main)', background: '#EEF2FF', border: '1px solid #C7D2FE', borderRadius: '10px', padding: '0.6rem 0.85rem', marginBottom: '1.25rem', cursor: 'pointer', userSelect: 'none' }}>
              <input
                type="checkbox"
                checked={rememberModelChoice}
                onChange={(e) => setRememberModelChoice(e.target.checked)}
                style={{ width: '16px', height: '16px', accentColor: 'var(--primary)', cursor: 'pointer' }}
              />
              <span>本次作業後續皆允許調用（不再重複詢問）</span>
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <button
                className="btn"
                style={{ width: '100%' }}
                onClick={() => modelPermissionModal.resolve(rememberModelChoice ? 'approve_all' : 'approve')}
              >
                <Check size={16} /> 允許調用此模型
              </button>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <button
                  className="btn btn-secondary"
                  style={{ width: '100%', padding: '0.6rem', fontSize: '0.88rem' }}
                  onClick={() => modelPermissionModal.resolve('skip')}
                >
                  略過此模型
                </button>
                <button
                  className="btn btn-secondary"
                  style={{ width: '100%', padding: '0.6rem', fontSize: '0.88rem', color: '#DC2626', borderColor: '#FECACA', background: '#FEF2F2' }}
                  onClick={() => modelPermissionModal.resolve('cancel')}
                >
                  取消作業
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showGuide && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>歡迎使用「教師輔導紀錄小幫手」</h2>
            <p>這個工具能幫您把雜亂的家長對話紀錄，自動整理成專業的「親師訪談紀錄表」。</p>
            
            <h3 style={{ marginTop: '1.5rem', marginBottom: '0.5rem', color: 'var(--primary)' }}>操作步驟四部曲：</h3>
            <ol style={{ paddingLeft: '1.5rem', marginBottom: '1.5rem', lineHeight: '1.8' }}>
              <li>
                <strong>設定 API Key：</strong>為了自動「擷取重點」與「客觀化」，本系統採用 Google Gemini AI。請前往 <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer">Google AI Studio</a> 申請 API Key 並填入。（基於隱私安全，API Key <strong>不會被儲存</strong>，每次開啟網頁皆須重新輸入）
              </li>
              <li>
                <strong>匯出對話紀錄：</strong>請將通訊軟體（如 LINE）中的家長對話紀錄匯出為 <strong>CSV</strong> 或 <strong>TXT 文字檔</strong>。
              </li>
              <li>
                <strong>上傳檔案：</strong>點擊或直接將一個/多個對話檔案拖曳至網頁的「上傳對話紀錄」區塊中。
              </li>
              <li>
                <strong>一鍵轉換：</strong>點擊「開始轉換紀錄」，系統便會自動為每位學生產生一份排版完美的訪談紀錄，您可以直接一鍵複製到 Google 文件 (Google Docs) 中！
              </li>
            </ol>
            <div className="modal-actions">
              <button className="btn" onClick={closeGuide}>我了解了，開始使用</button>
            </div>
          </div>
        </div>
      )}

      {showChangelog && (
        <div className="modal-overlay" onClick={() => setShowChangelog(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h2>系統更新紀錄</h2>
            <div className="changelog-list">
              {CHANGELOG.map((log, index) => (
                <div key={index} className="changelog-item">
                  <div className="changelog-version">
                    <span className="badge">{log.version}</span>
                    <span className="changelog-date">{log.date}</span>
                  </div>
                  <div className="changelog-title">{log.title}</div>
                  <div className="changelog-details">{log.details}</div>
                  {log.bugs && log.bugs !== "無" && (
                    <div className="changelog-bugs"><strong>🐛 Bug 修復：</strong>{log.bugs}</div>
                  )}
                </div>
              ))}
            </div>
            <div className="modal-actions">
              <button className="btn" onClick={() => setShowChangelog(false)}>關閉</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
