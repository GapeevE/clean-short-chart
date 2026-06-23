import { ChartLogChart } from './components/ChartLogChart';

export function App() {
  return (
    <main>
      <h1 className="app-title">Chart Log</h1>
      <p className="app-subtitle">
        Cost (area), CPA (bars), ROI confirmed (line) and Conversions (line)
        over time. Hover a point for details.
      </p>
      <ChartLogChart />
    </main>
  );
}
