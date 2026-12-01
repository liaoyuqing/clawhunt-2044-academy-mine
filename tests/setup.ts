import { createRequire, registerHooks } from 'node:module';
import Module from 'node:module';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const nodeRequire = createRequire(import.meta.url);

// miniprogram-simulate 通过 require(componentPath) 执行组件脚本（无扩展名）。
// Node 默认按 .js/.json/.node 顺序解析，会把 index 解析成 index.json，
// 因此这里注册 .ts 扩展，并把 .ts 提到解析顺序最前，保证加载到 TypeScript 组件。
nodeRequire.extensions['.ts'] = function loadTs(module: any, filename: string) {
  const source = readFileSync(filename, 'utf8');
  const result = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2019,
      esModuleInterop: true,
    },
    fileName: filename,
  });
  module._compile(result.outputText, filename);
};

const extensions = nodeRequire.extensions as Record<string, unknown>;
const reordered: Record<string, unknown> = {};
reordered['.ts'] = extensions['.ts'];
for (const key of Object.keys(extensions)) {
  if (key !== '.ts') reordered[key] = extensions[key];
}
for (const key of Object.keys(extensions)) delete extensions[key];
Object.assign(extensions, reordered);

// tdesign-miniprogram 的 SuperComponent 在构造时调用小程序全局 getApp()，
// 测试运行时没有真实小程序宿主，这里补一个等价全局桩。
globalThis.getApp = function getAppStub() {
  return {};
};
// miniprogram-simulate 只注册了 Component / Behavior，未注册页面构造器 Page。
// 页面脚本里的 Page(options) 需要等价注册：复用 simulate 的 Component 注册逻辑，
// 它会从当前加载上下文里取到页面 wxml 与已解析为 id 的 usingComponents。
// j-component 只把 definition.methods 里的方法挂到实例上，因此这里把页面里所有
// 函数型选项（onLoad、loadSummary、syncTab 等）统一搬进 methods。
globalThis.Page = function PageShim(options: any) {
  const component = (globalThis as any).Component;
  if (typeof component !== 'function') {
    throw new Error('global.Component is not ready when Page() is called');
  }
  const definition: any = Object.assign({}, options);
  const methods: any = Object.assign({}, options.methods || {});
  Object.keys(options).forEach((key) => {
    if (typeof options[key] === 'function') {
      methods[key] = options[key];
      delete definition[key];
    }
  });
  definition.methods = methods;
  return component(definition);
};
globalThis.getCurrentPages = function getCurrentPagesStub() {
  return [];
};

// 组件脚本与 tdesign 编译产物大量使用无扩展名的相对导入。
// Node 原生解析不会补全 .ts/.js 后缀，这里同时补齐 ESM 解析钩子与 CJS 解析函数。
const KNOWN_EXT = ['.ts', '.js', '.json'];

function withExtensions(specifier: string, context: any, nextResolve: any) {
  for (const ext of KNOWN_EXT) {
    try {
      return nextResolve(specifier + ext, context);
    } catch {
      // 尝试下一个后缀
    }
  }
  try {
    return nextResolve(specifier + '/index.ts', context);
  } catch {
    try {
      return nextResolve(specifier + '/index.js', context);
    } catch {
      return null;
    }
  }
}

registerHooks({
  resolve(specifier: string, context: any, nextResolve: any) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      const isRelative = specifier.startsWith('./') || specifier.startsWith('../');
      const hasExtension = KNOWN_EXT.some((ext) => specifier.endsWith(ext));
      if (isRelative && !hasExtension) {
        const fallback = withExtensions(specifier, context, nextResolve);
        if (fallback) return fallback;
      }
      throw error;
    }
  },
});

const originalResolveFilename = (Module as any)._resolveFilename;
(Module as any)._resolveFilename = function resolveFilename(request: string, parent: any, isMain: boolean, options: any) {
  const isRelative = request.startsWith('./') || request.startsWith('../');
  const hasExtension = KNOWN_EXT.some((ext) => request.endsWith(ext));
  if (isRelative && !hasExtension) {
    for (const ext of KNOWN_EXT) {
      try {
        return originalResolveFilename.call(Module, request + ext, parent, isMain, options);
      } catch {
        // 尝试下一个后缀
      }
    }
  }
  return originalResolveFilename.call(Module, request, parent, isMain, options);
};

export {};
