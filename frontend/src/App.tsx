import { ChartLogChart } from './components/ChartLogChart';

export function App() {
  return (
    <main>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
        Chart Log
      </h1>
      <p style={{ color: '#6b7280', marginTop: 0, marginBottom: 24 }}>
        Cost (area), CPA (bars), ROI confirmed (line) and Conversions (line)
        over time. Hover a point for details.
      </p>
      <ChartLogChart />
    </main>
  );
}
