import { useEffect, useRef, useState } from 'react';
import type { CountingState } from '@shared/types';
import type { useTranslation } from '../lib/i18n';
import type { BoardActionCaptionData } from '../components/BoardActionCaption';
import { getCountingDisplay } from '../lib/countingLabel';

type Translate = ReturnType<typeof useTranslation>['t'];

type CaptionSignal =
  | { id: number; kind: 'check' }
  | { id: number; kind: 'counting'; current: number; limit: number; type: CountingState['type']; color: CountingState['countingColor'] }
  | { id: number; kind: 'counting_final'; type: CountingState['type'] };

export function useBoardActionCaption({
  t,
  isCheck,
  counting,
}: {
  t: Translate;
  isCheck: boolean;
  counting: CountingState | null;
}): BoardActionCaptionData | null {
  const [signal, setSignal] = useState<CaptionSignal | null>(null);
  const counter = useRef(0);
  const previous = useRef({
    isCheck,
    countingActive: Boolean(counting && counting.active && !counting.finalAttackPending),
    countingFinal: Boolean(counting && counting.active && counting.finalAttackPending),
  });

  useEffect(() => {
    const countingActive = Boolean(counting && counting.active && !counting.finalAttackPending);
    const countingFinal = Boolean(counting && counting.active && counting.finalAttackPending);
    const prev = previous.current;
    previous.current = { isCheck, countingActive, countingFinal };

    if (isCheck && !prev.isCheck) {
      counter.current += 1;
      setSignal({ id: counter.current, kind: 'check' });
      return;
    }
    if (countingFinal && !prev.countingFinal && counting) {
      counter.current += 1;
      setSignal({ id: counter.current, kind: 'counting_final', type: counting.type });
      return;
    }
    if (countingActive && !prev.countingActive && counting) {
      counter.current += 1;
      const display = getCountingDisplay(counting);
      setSignal({
        id: counter.current,
        kind: 'counting',
        current: display.current,
        limit: display.limit,
        type: counting.type,
        color: counting.countingColor,
      });
    }
  }, [isCheck, counting]);

  if (!signal) return null;

  if (signal.kind === 'check') {
    return { id: signal.id, title: t('game.caption_check'), detail: null, tone: 'state' };
  }

  const typeLabel = t(
    signal.type === 'board_honor' ? 'game.counting_board_honor' : 'game.counting_pieces_honor',
  );

  if (signal.kind === 'counting_final') {
    return { id: signal.id, title: t('game.caption_counting_final'), detail: typeLabel, tone: 'neutral' };
  }

  return {
    id: signal.id,
    title: t('game.caption_counting'),
    detail: t('game.counting_status', {
      type: typeLabel,
      color: t(signal.color === 'white' ? 'common.white' : 'common.black'),
      current: signal.current,
      limit: signal.limit,
    }),
    tone: 'neutral',
  };
}
