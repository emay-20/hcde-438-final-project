// Shows one NFL matchup
function GameCard({ game, selectedSide, pickResult, locked, onPick }) {
  return (
    <div className="game-card">
      <p>
        {game.completed ? "Final" : new Date(game.kickoff).toLocaleString()}
      </p>

      {/* Away team row */}
      <div className="team-row">
        <img className="team-logo" src={game.away.logo} alt={game.away.name} />
        <span className="team-name">{game.away.name}</span>
        <span className="team-score">
          {game.status === "pre" ? "-" : game.away.score}
        </span>
        <button
          className={`pick-button ${selectedSide === "away" ? pickResult || "selected" : ""}`}
          onClick={() => onPick(game, "away")}
          disabled={locked || game.away.spread === null}
        >
          {game.away.name} {game.away.spread ?? "N/A"}
        </button>
      </div>

      {/* Home team row */}
      <div className="team-row">
        <img className="team-logo" src={game.home.logo} alt={game.home.name} />
        <span className="team-name">{game.home.name}</span>
        <span className="team-score">
          {game.status === "pre" ? "-" : game.home.score}
        </span>
        <button
          className={`pick-button ${selectedSide === "home" ? pickResult || "selected" : ""}`}
          onClick={() => onPick(game, "home")}
          disabled={locked || game.home.spread === null}
        >
          {game.home.name} {game.home.spread ?? "N/A"}
        </button>
      </div>
    </div>
  );
}

export default GameCard;
