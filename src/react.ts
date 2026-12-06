import { useEffect, useRef } from 'react';
import { start, type PinpointOptions } from './index';

export type PinpointProps = PinpointOptions;

/**
 * Mount Pinpoint while this component is on the page.
 * Callbacks are read from the latest render, so inline functions are safe.
 */
export function Pinpoint(props: PinpointProps): null {
  const latest = useRef(props);
  latest.current = props;
  const { enabled, endpoint, queryParam, storageFlag, screenshot, credentials } = props;
  const headersKey = JSON.stringify(props.headers ?? {});

  useEffect(() => {
    const handle = start({
      enabled,
      endpoint,
      queryParam,
      storageFlag,
      screenshot,
      credentials,
      headers: latest.current.headers,
      onSave: (note) => latest.current.onSave?.(note),
      onDelete: (note) => latest.current.onDelete?.(note),
    });
    return () => handle.stop();
  }, [enabled, endpoint, queryParam, storageFlag, screenshot, credentials, headersKey]);

  return null;
}
