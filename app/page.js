'use client';
import { useEffect, useRef } from 'react';
import { start, remoteStore, supabaseConfig, buildSeed } from '../lib/core';

export default function Page() {
  const root = useRef(null);
  useEffect(() => {
    const cfg = supabaseConfig();
    let app = null;
    const remote = cfg ? remoteStore(cfg, () => app?.reload()) : null;
    app = start(root.current, { remote, seed: buildSeed });
    return () => app.stop();
  }, []);
  return <div ref={root} />;
}
