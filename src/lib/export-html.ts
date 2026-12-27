export function isTsxContent(content: string): boolean {
  const trimmed = content.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("<")) return false;
  return /\bexport\s+(default\s+)?(function|const|class)\b/.test(trimmed);
}

/**
 * Builds a complete, standalone `.html` document that opens directly in any browser.
 * - Legacy HTML screens are wrapped directly with Tailwind CDN + Inter font.
 * - React/TSX screens from `/api/ai/generate` are embedded with React 18 UMD,
 *   `@babel/standalone` CommonJS transpilation, and lightweight shadcn/lucide shims.
 */
export function buildStandaloneHtmlDoc(params: {
  title: string;
  content: string;
  isPreview?: boolean;
  shapeId?: string;
  designWidth?: number;
}): string {
  const { title, content, isPreview = false, shapeId, designWidth = 1280 } = params;
  const safeTitle = title.replace(/</g, "&lt;").replace(/>/g, "&gt;");

  if (!isTsxContent(content)) {
    const heightScript =
      isPreview && shapeId
        ? `<script>
        function reportHeight() {
            const h = document.documentElement.scrollHeight;
            window.parent.postMessage({ type: 'iframe-height', shapeId: '${shapeId}', height: h }, '*');
        }
        window.addEventListener('load', () => { setTimeout(reportHeight, 200); });
        new MutationObserver(() => { setTimeout(reportHeight, 100); })
            .observe(document.documentElement, { childList: true, subtree: true, attributes: true });
    </script>`
        : "";

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${safeTitle}</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Inter', sans-serif;
            ${isPreview ? `overflow: hidden;\n            width: ${designWidth}px;` : ""}
        }
    </style>
</head>
<body>
    ${content}
    ${heightScript}
</body>
</html>`;
  }

  const encodedSource = JSON.stringify(content).replace(/</g, "\\u003c");
  const previewReporter =
    isPreview && shapeId
      ? `
        let lastReportedHeight = 0;
        function reportHeight() {
            const root = document.getElementById('root');
            const rootRectH = root ? Math.ceil(root.getBoundingClientRect().height) : 0;
            const rootScrollH = root ? root.scrollHeight : 0;
            const bodyScrollH = document.body ? document.body.scrollHeight : 0;
            const docScrollH = document.documentElement ? document.documentElement.scrollHeight : 0;
            const h = Math.max(720, rootRectH, rootScrollH, bodyScrollH, docScrollH);
            if (Math.abs(h - lastReportedHeight) > 4) {
                lastReportedHeight = h;
                window.parent.postMessage({ type: 'iframe-height', shapeId: '${shapeId}', height: h }, '*');
            }
        }`
      : `function reportHeight() {}`;

  const observeSnippet = isPreview
    ? `
            setTimeout(reportHeight, 120);
            setTimeout(reportHeight, 350);
            setTimeout(reportHeight, 800);
            setTimeout(reportHeight, 1500);
            window.addEventListener('load', () => setTimeout(reportHeight, 100));
            if (document.fonts && document.fonts.ready) {
                document.fonts.ready.then(() => setTimeout(reportHeight, 80)).catch(() => {});
            }
            const rootEl = document.getElementById('root');
            if (rootEl && typeof ResizeObserver !== 'undefined') {
                const ro = new ResizeObserver(() => reportHeight());
                ro.observe(rootEl);
            }
            new MutationObserver(() => setTimeout(reportHeight, 100))
                .observe(document.documentElement, { childList: true, subtree: true, attributes: true });`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${safeTitle}</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script crossorigin src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
    <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        html, body {
            font-family: 'Inter', sans-serif;
            ${isPreview ? `overflow-x: hidden;\n            overflow-y: visible;\n            width: ${designWidth}px;\n            height: auto;\n            min-height: 0;` : "min-height: 100vh;"}
        }
        #root { width: 100%; height: auto; }
    </style>
</head>
<body>
    <div id="root"></div>
    <script>${previewReporter}

        function showErr(msg) {
            const root = document.getElementById('root');
            if (root) {
                root.innerHTML = '<div style="padding:32px;background:#0C0E18;color:#FCA5A5;font-size:13px;line-height:1.5;">'
                    + '<strong>Preview error:</strong> ' + String(msg).replace(/</g, '&lt;') + '</div>';
            }
            reportHeight();
        }

        try {
            const R = window.React;
            const el = R.createElement;
            const IconFallback = (props) => el('svg', {
                viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
                strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round',
                className: props?.className || 'w-4 h-4',
                width: props?.size || undefined, height: props?.size || undefined,
            }, el('circle', { cx: 12, cy: 12, r: 9 }));

            const uiShim = {
                Button: ({ className = '', children, ...p }) => el('button', { ...p, className: 'inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors ' + className }, children),
                Card: ({ className = '', children, ...p }) => el('div', { ...p, className: 'rounded-xl border border-slate-200/20 ' + className }, children),
                CardHeader: ({ className = '', children, ...p }) => el('div', { ...p, className: 'flex flex-col space-y-1.5 p-6 ' + className }, children),
                CardTitle: ({ className = '', children, ...p }) => el('h3', { ...p, className: 'text-lg font-semibold leading-none tracking-tight ' + className }, children),
                CardDescription: ({ className = '', children, ...p }) => el('p', { ...p, className: 'text-sm opacity-75 ' + className }, children),
                CardContent: ({ className = '', children, ...p }) => el('div', { ...p, className: 'p-6 pt-0 ' + className }, children),
                CardFooter: ({ className = '', children, ...p }) => el('div', { ...p, className: 'flex items-center p-6 pt-0 ' + className }, children),
                Input: ({ className = '', ...p }) => el('input', { ...p, className: 'flex h-9 w-full rounded-md border border-slate-300/40 bg-transparent px-3 py-1 text-sm ' + className }),
                Label: ({ className = '', children, ...p }) => el('label', { ...p, className: 'text-sm font-medium leading-none ' + className }, children),
                Badge: ({ className = '', children, ...p }) => el('span', { ...p, className: 'inline-flex items-center rounded-full border border-slate-300/40 px-2.5 py-0.5 text-xs font-medium ' + className }, children),
                Avatar: ({ className = '', children, ...p }) => el('span', { ...p, className: 'relative flex h-9 w-9 shrink-0 overflow-hidden rounded-full ' + className }, children),
                AvatarImage: ({ className = '', ...p }) => el('img', { ...p, className: 'aspect-square h-full w-full ' + className }),
                AvatarFallback: ({ className = '', children, ...p }) => el('span', { ...p, className: 'flex h-full w-full items-center justify-center rounded-full bg-slate-500/20 text-xs ' + className }, children),
                Separator: ({ className = '', ...p }) => el('hr', { ...p, className: 'border-slate-300/20 ' + className }),
                Tabs: ({ children, ...p }) => el('div', p, children),
                TabsList: ({ className = '', children, ...p }) => el('div', { ...p, className: 'inline-flex items-center gap-1 rounded-lg bg-slate-500/10 p-1 ' + className }, children),
                TabsTrigger: ({ className = '', children, ...p }) => el('button', { ...p, className: 'rounded-md px-3 py-1.5 text-sm ' + className }, children),
                TabsContent: ({ children, ...p }) => el('div', p, children),
                Switch: ({ className = '', ...p }) => el('input', { ...p, type: 'checkbox', className: 'h-4 w-4 ' + className }),
                Checkbox: ({ className = '', ...p }) => el('input', { ...p, type: 'checkbox', className: 'h-4 w-4 ' + className }),
                Select: ({ className = '', children, ...p }) => el('select', { ...p, className: 'rounded-md border border-slate-300/40 bg-transparent px-3 py-1.5 text-sm ' + className }, children),
            };

            const GenericBox = ({ className = '', children, ...p }) => el('div', { ...p, className }, children);
            const makeModuleProxy = (obj) => new Proxy(obj, {
                get: (target, prop) => {
                    if (prop === '__esModule') return true;
                    if (prop === 'default') return target.default || GenericBox;
                    if (prop in target) return target[prop];
                    return GenericBox;
                }
            });
            const iconProxy = new Proxy({}, {
                get: (_, prop) => {
                    if (prop === '__esModule') return true;
                    return IconFallback;
                }
            });
            const uiProxy = makeModuleProxy(uiShim);
            const reactModule = Object.assign({ __esModule: true, default: R }, R);
            const utilsModule = {
                __esModule: true,
                cn: (...args) => args.flat(Infinity).filter((x) => typeof x === 'string' && x.length > 0).join(' ')
            };

            const mockRequire = (id) => {
                if (id === 'react' || id === 'react/jsx-runtime') return reactModule;
                if (id === 'react-dom' || id === 'react-dom/client') return window.ReactDOM;
                if (id === 'lucide-react') return iconProxy;
                if (id.startsWith('@/components/ui') || id.startsWith('./ui') || id.includes('/ui/')) return uiProxy;
                if (id === '@/lib/utils' || id === 'clsx' || id === 'tailwind-merge') return utilsModule;
                return makeModuleProxy({});
            };

            const rawCode = ${encodedSource};
            const transformed = Babel.transform(rawCode, {
                filename: 'GeneratedScreen.tsx',
                sourceType: 'module',
                presets: [
                    ['env', { modules: 'commonjs', targets: { esmodules: true } }],
                    ['react', { runtime: 'classic' }],
                    'typescript'
                ]
            }).code;

            const mod = { exports: {} };
            const runner = new Function('require', 'module', 'exports', 'React', transformed);
            runner(mockRequire, mod, mod.exports, R);

            const Comp = mod.exports.default
                || mod.exports.GeneratedScreen
                || Object.values(mod.exports).find((v) => typeof v === 'function');

            if (!Comp) {
                throw new Error('Could not find default exported React component.');
            }

            class ErrorBoundary extends R.Component {
                constructor(props) { super(props); this.state = { error: null }; }
                static getDerivedStateFromError(error) { return { error }; }
                render() {
                    if (this.state.error) {
                        return el('div', { style: { padding: '24px', background: '#0C0E18', color: '#FCA5A5', fontSize: '13px' } },
                            'Render error: ' + (this.state.error.message || String(this.state.error)));
                    }
                    return this.props.children;
                }
            }

            window.ReactDOM.createRoot(document.getElementById('root')).render(
                el(ErrorBoundary, null, el(Comp))
            );${observeSnippet}
        } catch (err) {
            showErr(err && err.message ? err.message : err);
        }
    </script>
</body>
</html>`;
}
