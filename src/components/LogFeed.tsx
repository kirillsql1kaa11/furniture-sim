import { useGame } from '../store';

export function LogFeed() {
  const log = useGame((store) => store.state.log);

  return (
    <div className="log-panel">
      <ol className="log-list full">
        {log.map((entry) => (
          <li key={entry.id} className={`log-entry log-${entry.kind}`}>
            <span className="log-badge">Д{entry.day}</span>
            <span className="log-text">{entry.text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
