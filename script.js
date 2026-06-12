// =======================
// グローバル変数
// =======================
let diffEditor;
let currentTheme = 'vs-dark';
let isLightMode = false;
let isCollapsed = false;
let showWhitespace = false;
let ignoreTrimWhitespace = true;
let currentDiffIndex = 0;
let diffChanges = [];

// =======================
// 設定管理
// =======================
const STORAGE_KEYS = {
    THEME: 'diff-tool-theme',
    COLLAPSED: 'diff-tool-collapsed',
    WHITESPACE: 'diff-tool-whitespace',
    IGNORE_TRIM: 'diff-tool-ignore-trim'
};

function loadSettings() {
    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
    const savedCollapsed = localStorage.getItem(STORAGE_KEYS.COLLAPSED);
    const savedWhitespace = localStorage.getItem(STORAGE_KEYS.WHITESPACE);
    const savedIgnoreTrim = localStorage.getItem(STORAGE_KEYS.IGNORE_TRIM);

    // テーマが未設定の場合はシステム設定に合わせる
    if (savedTheme === null) {
        isLightMode = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    } else {
        isLightMode = savedTheme === 'light';
    }

    currentTheme = isLightMode ? 'vs' : 'vs-dark';
    isCollapsed = savedCollapsed === 'true';
    showWhitespace = savedWhitespace === 'true';
    ignoreTrimWhitespace = savedIgnoreTrim !== 'false'; // デフォルトはtrue

    // UIの初期化
    if (isLightMode) {
        document.body.classList.add('light-mode');
    }
}

function saveSettings() {
    localStorage.setItem(STORAGE_KEYS.THEME, isLightMode ? 'light' : 'dark');
    localStorage.setItem(STORAGE_KEYS.COLLAPSED, isCollapsed.toString());
    localStorage.setItem(STORAGE_KEYS.WHITESPACE, showWhitespace.toString());
    localStorage.setItem(STORAGE_KEYS.IGNORE_TRIM, ignoreTrimWhitespace.toString());
}

// =======================
// Monaco Editor初期化
// =======================
require.config({ paths: { vs: 'https://unpkg.com/monaco-editor@0.45.0/min/vs' } });

require(['vs/editor/editor.main'], function () {
    loadSettings();
    initializeDiffEditor();
});

function initializeDiffEditor() {
    const container = document.getElementById('diffEditor');

    const editorOptions = {
        theme: currentTheme,
        language: 'plaintext',
        automaticLayout: true,
        renderSideBySide: true,
        readOnly: false,
        diffCodeLens: true,
        renderIndicators: true,
        originalEditable: true,
        ignoreTrimWhitespace: ignoreTrimWhitespace,
        renderLineHighlight: 'line',
        wordWrap: 'on',
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        fontSize: 14,
        fontFamily: 'Consolas, Monaco, "Courier New", monospace',
        enableSplitViewResizing: false,
        hideUnchangedRegions: {
            enabled: isCollapsed,
            minimumLineCount: 3,
            contextLineCount: 3
        },
        renderWhitespace: showWhitespace ? 'all' : 'none'
    };

    diffEditor = monaco.editor.createDiffEditor(container, editorOptions);

    loadSampleDiff();

    // 初期ロード時の差分ナビゲーション更新とボタン状態の同期
    setTimeout(() => {
        updateDiffNavigation();
        updateButtonStates();
    }, 500);
}

// =======================
// サンプルデータ管理
// =======================
async function loadSampleDiff() {
    try {
        const [beforeResponse, afterResponse] = await Promise.all([
            fetch('before.txt'),
            fetch('after.txt')
        ]);

        const beforeText = await beforeResponse.text();
        const afterText = await afterResponse.text();

        setModels(beforeText, afterText);
    } catch (error) {
        console.error('サンプルファイルの読み込みに失敗しました:', error);
        // フォールバック: 空のテキストを設定
        setModels('', '');
    }
}

function clearDiff() {
    setModels('', '');
}

// =======================
// エディター操作
// =======================
function setModels(originalText, modifiedText) {
    if (!diffEditor) return;

    const originalModel = monaco.editor.createModel(originalText, 'plaintext');
    const modifiedModel = monaco.editor.createModel(modifiedText, 'plaintext');

    diffEditor.setModel({
        original: originalModel,
        modified: modifiedModel
    });

    setupModelListeners(originalModel, modifiedModel);

    // モデル設定後の差分ナビゲーション更新
    setTimeout(() => {
        updateDiffNavigation();
    }, 400);
}

function setupModelListeners(originalModel, modifiedModel) {
    const createContentListener = () => {
        let timeoutId;
        return () => {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => {
                updateDiffNavigation();
            }, 300);
        };
    };

    originalModel.onDidChangeContent(createContentListener());
    modifiedModel.onDidChangeContent(createContentListener());
}

function setupEditorSync() {
    // エディタで直接編集可能なので、特別な同期処理は不要
    updateDiffNavigation();
}

// =======================
// 差分ナビゲーション
// =======================
function nextDiff() {
    if (!diffEditor || diffChanges.length === 0) return;

    currentDiffIndex = (currentDiffIndex + 1) % diffChanges.length;
    goToDiff(currentDiffIndex);
    updateDiffCounter();
}

function previousDiff() {
    if (!diffEditor || diffChanges.length === 0) return;

    currentDiffIndex = currentDiffIndex === 0 ? diffChanges.length - 1 : currentDiffIndex - 1;
    goToDiff(currentDiffIndex);
    updateDiffCounter();
}

function goToDiff(index) {
    if (!diffEditor || !diffChanges[index]) return;

    const change = diffChanges[index];
    const modifiedEditor = diffEditor.getModifiedEditor();
    const lineNumber = change.modifiedStartLineNumber || change.originalStartLineNumber || 1;

    modifiedEditor.revealLineInCenter(lineNumber);
    modifiedEditor.setPosition({ lineNumber: lineNumber, column: 1 });
    modifiedEditor.focus();
}

function updateDiffNavigation() {
    if (!diffEditor) return;

    setTimeout(() => {
        try {
            const lineChanges = diffEditor.getLineChanges();
            diffChanges = lineChanges || [];

            // 現在のインデックスが範囲外の場合はリセット
            if (currentDiffIndex >= diffChanges.length) {
                currentDiffIndex = 0;
            }

            updateDiffCounter();
            updateNavigationButtons();
        } catch (e) {
            console.log('差分情報の取得に失敗:', e);
            resetDiffNavigation();
        }
    }, 100);
}

function updateDiffCounter() {
    const counterElement = document.getElementById('diffCounter');
    if (diffChanges.length > 0) {
        counterElement.textContent = `${currentDiffIndex + 1}/${diffChanges.length}`;
    } else {
        counterElement.textContent = '差分なし';
    }
}

function updateNavigationButtons() {
    const prevBtn = document.getElementById('prevDiffBtn');
    const nextBtn = document.getElementById('nextDiffBtn');
    const hasChanges = diffChanges.length > 0;

    prevBtn.disabled = !hasChanges;
    nextBtn.disabled = !hasChanges;
}

function resetDiffNavigation() {
    const counterElement = document.getElementById('diffCounter');
    counterElement.textContent = '-';
    diffChanges = [];
    currentDiffIndex = 0;
    updateNavigationButtons();
}

// =======================
// UI操作・トグル機能
// =======================
function toggleUnchangedRegions() {
    if (!diffEditor) return;

    isCollapsed = !isCollapsed;

    diffEditor.updateOptions({
        hideUnchangedRegions: {
            enabled: isCollapsed,
            minimumLineCount: 3,
            contextLineCount: 3
        }
    });

    updateCollapseButton();
    saveSettings();
}

function toggleWhitespace() {
    if (!diffEditor) return;

    showWhitespace = !showWhitespace;

    diffEditor.updateOptions({
        renderWhitespace: showWhitespace ? 'all' : 'none'
    });

    updateWhitespaceButton();
    saveSettings();
}

function toggleTrimWhitespace() {
    if (!diffEditor) return;
    
    ignoreTrimWhitespace = !ignoreTrimWhitespace;
    
    diffEditor.updateOptions({
        ignoreTrimWhitespace: ignoreTrimWhitespace
    });
    
    updateTrimButton();
    saveSettings();
    
    // 差分ナビゲーションを更新（trim設定変更で差分が変わる可能性があるため）
    updateDiffNavigation();
}

function toggleTheme() {
    isLightMode = !isLightMode;
    currentTheme = isLightMode ? 'vs' : 'vs-dark';

    updateThemeButton();
    saveSettings();

    if (diffEditor) {
        monaco.editor.setTheme(currentTheme);
    }
}

// =======================
// ボタン状態更新
// =======================
function updateCollapseButton() {
    const button = document.getElementById('collapseToggle');

    if (isCollapsed) {
        button.textContent = '📂 展開';
        button.classList.add('active');
        button.title = '変更されていない領域を展開';
    } else {
        button.textContent = '📁 折り畳み';
        button.classList.remove('active');
        button.title = '変更されていない領域を折り畳み';
    }
}

function updateWhitespaceButton() {
    const button = document.getElementById('whitespaceToggle');

    if (showWhitespace) {
        button.textContent = '👁️‍🗨️ 半角スペースON';
        button.classList.add('active');
        button.title = '半角スペース・タブを非表示';
    } else {
        button.textContent = '👁️ 半角スペース';
        button.classList.remove('active');
        button.title = '半角スペース・タブを表示';
    }
}

function updateThemeButton() {
    const button = document.getElementById('themeToggle');

    if (isLightMode) {
        document.body.classList.add('light-mode');
        button.textContent = '☀️ ライト';
    } else {
        document.body.classList.remove('light-mode');
        button.textContent = '🌙 ダーク';
    }
}

function updateTrimButton() {
    const button = document.getElementById('trimToggle');
    
    if (!ignoreTrimWhitespace) {
        button.textContent = '✂️ 先頭末尾ON';
        button.classList.add('active');
        button.title = '行頭・行末スペースを無視する';
    } else {
        button.textContent = '✂️ 先頭末尾';
        button.classList.remove('active');
        button.title = '行頭・行末スペースを差分として扱う';
    }
}

function updateButtonStates() {
    updateCollapseButton();
    updateWhitespaceButton();
    updateTrimButton();
    updateThemeButton();
}

// =======================
// イベントリスナー
// =======================
window.addEventListener('resize', () => {
    if (diffEditor) {
        diffEditor.layout();
    }
});
