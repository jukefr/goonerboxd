import { ImageResponse } from 'next/og';
import { site } from '@/site.config';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: '#161412',
          color: '#ebe7df',
          fontFamily: 'sans-serif',
          border: '1px solid #3d3832',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 28, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#e69b3a' }}>
            {site.name}
          </div>
          <div style={{ fontSize: 20, color: '#b5afa4' }}>18+ Metadata Catalog</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ fontSize: 82, fontWeight: 700, lineHeight: 1.0, letterSpacing: '-0.02em' }}>
            LOG, RATE &amp; REVIEW ADULT CINEMA
          </div>
          <div style={{ fontSize: 28, color: '#cfc9be', maxWidth: 880, lineHeight: 1.35 }}>
            {site.tagline}
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            borderTop: '1px solid #3d3832',
            paddingTop: 24,
            fontSize: 22,
            color: '#b5afa4',
          }}
        >
          <span>porn.juke.fr</span>
          <span>Half-star diary · Curated lists · Zero explicit media</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
