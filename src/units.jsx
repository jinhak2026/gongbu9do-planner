// 단위(H·M·h·m·개·%)를 숫자보다 한 단계 가늘고 두 단계 작게 표시
import { Fragment } from 'react';
export function U({ t, w = 800 }) {
  const parts = String(t ?? '').split(/(\d)([HMhm%개])(?![a-zA-Z])/);
  if (parts.length === 1) return t;
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    if (i % 3 === 2) out.push(<span key={i} style={{ fontSize: '0.72em', fontWeight: Math.max(100, w - 100), marginLeft: '1px' }}>{parts[i]}</span>);
    else if (parts[i]) out.push(<Fragment key={i}>{parts[i]}</Fragment>);
  }
  return <>{out}</>;
}
