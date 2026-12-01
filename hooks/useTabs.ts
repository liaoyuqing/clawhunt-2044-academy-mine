/**
 * 通用 Tab 数据控制器：下拉刷新与触底游标分页都收敛在这里，
 * 每个 Tab 各自维护独立的状态，互不影响。
 */

export interface TabPage<T> {
  items: T[];
  has_more: boolean;
  next_cursor: string | null;
}

export interface TabState<T> {
  items: T[];
  cursor: string | null;
  hasMore: boolean;
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

export function createTabState<T>(): TabState<T> {
  return {
    items: [],
    cursor: null,
    hasMore: false,
    loading: false,
    loaded: false,
    error: null,
  };
}

export interface TabsOptions<T> {
  fetchPage: (tab: string, cursor: string | null, limit: number) => Promise<TabPage<T>>;
  limit?: number;
}

export interface TabsController<T> {
  getState(tab: string): TabState<T>;
  setState(tab: string, patch: Partial<TabState<T>>): TabState<T>;
  ensureLoaded(tab: string): Promise<TabState<T>>;
  refresh(tab: string): Promise<TabState<T>>;
  loadMore(tab: string): Promise<TabState<T>>;
  clear(tab: string): void;
}

function messageOf(error: unknown): string {
  if (typeof error === 'string') return error;
  if (error instanceof Error) return error.message;
  return '加载失败，请稍后重试';
}

export function createTabsController<T>(options: TabsOptions<T>): TabsController<T> {
  const limit = options.limit && options.limit > 0 ? options.limit : 10;
  const states = new Map<string, TabState<T>>();
  const sequences = new Map<string, number>();

  function getState(tab: string): TabState<T> {
    if (!states.has(tab)) states.set(tab, createTabState<T>());
    return states.get(tab) as TabState<T>;
  }

  function setState(tab: string, patch: Partial<TabState<T>>): TabState<T> {
    const next = Object.assign({}, getState(tab), patch);
    states.set(tab, next);
    return next;
  }

  function nextSequence(tab: string): number {
    const next = (sequences.get(tab) ?? 0) + 1;
    sequences.set(tab, next);
    return next;
  }

  function isStale(tab: string, sequence: number): boolean {
    return (sequences.get(tab) ?? 0) !== sequence;
  }

  async function run(tab: string, mode: 'init' | 'refresh' | 'more'): Promise<TabState<T>> {
    const sequence = nextSequence(tab);
    const state = getState(tab);
    const cursor = mode === 'more' ? state.cursor : null;
    setState(tab, { loading: true, error: null });
    try {
      const page = await options.fetchPage(tab, cursor, limit);
      if (isStale(tab, sequence)) return getState(tab);
      const items = mode === 'more' ? state.items.concat(page.items) : page.items;
      return setState(tab, {
        items,
        cursor: page.next_cursor,
        hasMore: page.has_more,
        loading: false,
        loaded: true,
        error: null,
      });
    } catch (error) {
      if (isStale(tab, sequence)) return getState(tab);
      return setState(tab, { loading: false, error: messageOf(error) });
    }
  }

  return {
    getState,
    setState,
    ensureLoaded: (tab: string) => (getState(tab).loaded ? Promise.resolve(getState(tab)) : run(tab, 'init')),
    refresh: (tab: string) => run(tab, 'refresh'),
    loadMore: (tab: string) => run(tab, 'more'),
    clear: (tab: string) => {
      states.set(tab, createTabState<T>());
      sequences.set(tab, 0);
    },
  };
}
