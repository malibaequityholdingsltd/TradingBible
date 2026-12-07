import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SourceLine } from './MarketLabUI';

describe('SourceLine', () => {
  it('defaults to delayed so an unspecified feed is never promoted to live', () => {
    const html = renderToStaticMarkup(<SourceLine source="world-bank" count={38} />);
    expect(html).toContain('Delayed');
    expect(html).not.toContain('>Live<');
  });

  it('shows live only when the caller explicitly marks the feed live', () => {
    const html = renderToStaticMarkup(<SourceLine source="binance" delayed={false} count={1} />);
    expect(html).toContain('>Live<');
  });

  it('shows unavailable when no source is present', () => {
    const html = renderToStaticMarkup(<SourceLine source="" count={0} />);
    expect(html).toContain('feed unavailable');
    expect(html).toContain('>Unavailable<');
    expect(html).not.toContain('>Live<');
  });
});
