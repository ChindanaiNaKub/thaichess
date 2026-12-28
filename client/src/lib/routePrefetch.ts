type Loader<TModule> = () => Promise<TModule>;

function once<TModule>(loader: Loader<TModule>): Loader<TModule> {
  let promise: Promise<TModule> | null = null;
  return () => {
    promise ??= loader();
    return promise;
  };
}

export const loadQuickPlayRoute = once(() => import('../components/QuickPlay'));
export const loadLocalGameRoute = once(() => import('../components/LocalGame'));
export const loadBotGameRoute = once(() => import('../components/BotGame'));
export const loadDailyPuzzleRoute = once(() => import('../routes/DailyPuzzleRoute'));
