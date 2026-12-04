import { ImageResponse } from 'next/og';
const size = { width: 1200, height: 630 };
export const dynamic = 'force-static';
export function GET() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        background: '#f6f8fc',
        padding: 80,
        color: '#162331',
        borderBottom: '12px solid #245be2',
      }}
    >
      <div
        style={{
          display: 'flex',
          fontSize: 20,
          letterSpacing: 5,
          color: '#245be2',
          marginBottom: 35,
        }}
      >
        MECHANICS. INTELLIGENCE. POSSIBILITY.
      </div>
      <div
        style={{
          display: 'flex',
          fontSize: 88,
          fontWeight: 700,
          letterSpacing: -4,
        }}
      >
        Tohid Pourjalali.
      </div>
      <div
        style={{
          display: 'flex',
          fontSize: 29,
          marginTop: 30,
          color: '#526174',
        }}
      >
        Mechanical Engineer | Robotics | AI | Intelligent Control
      </div>
    </div>,
    size,
  );
}
