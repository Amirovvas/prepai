import { useEffect, useEffectEvent } from "react";

/** Next держит прошлые страницы скрытыми вместе с их состоянием. Здесь убираем то, что не должно дождаться возврата. */
export function useOnLeave(clean: () => void) {
  const run = useEffectEvent(clean);
  useEffect(() => () => run(), []);
}
