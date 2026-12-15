import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "../firebase";
import { getDocs, collection, query, where } from "firebase/firestore";
import { fetchGames, getPickResult, hasGameStarted } from "../helper";
import { useKickoffClock } from "../useKickoffClock";

function Pool() {
  const [user, setUser] = useState(null);
  const [selectedWeek, setSelectedWeek] = useState(14);
  const [games, setGames] = useState([]);
  const [picks, setPicks] = useState([]);
  const [allPicks, setAllPicks] = useState([]);
  const [allGames, setAllGames] = useState([]);
  const now = useKickoffClock();
  const navigate = useNavigate();
  const weeks = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];

  // Check if user is logged in
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        // User is logged in
        setUser(user);
      } else {
        // No user is logged in, send them to the login page
        setUser(null);
        navigate("/login");
      }
    });
    return unsubscribe;
  }, []);

  // Load everyone's saved picks for the week
  useEffect(() => {
    let active = true;

    async function getPicksFromDb() {
      try {
        const q = query(collection(db, "picks"), where("week", "==", selectedWeek));
        const querySnapshot = await getDocs(q);

        const fetchedPicks = querySnapshot.docs.map((pick) => ({
          ...pick.data(),
          id: pick.id,
        }));

        if (active) setPicks(fetchedPicks);
      } catch (e) {
        console.error("Error fetching picks: ", e);
      }
    }

    if (user) {
      getPicksFromDb();
    }
    return () => { active = false; };
  }, [user, selectedWeek]);

  // Fetch games for the selected week
  useEffect(() => {
    let active = true;

    async function getWeeklyGames() {
      try {
        const fetchedGames = await fetchGames(selectedWeek);
        if (active) setGames(fetchedGames);
      } catch (e) {
        console.error("Error fetching weekly games: ", e);
      }
    }

    if (user) {
      getWeeklyGames();
    }
    return () => { active = false; };
  }, [selectedWeek, user]);

  // Fetch games from every week containing saved picks
  useEffect(() => {
    async function getAllGames() {
      try {
        // Get the unique weeks that contain saved picks
        const pickedWeeks = [...new Set(allPicks.map((pick) => pick.week))]
          .filter((week) => week !== undefined);

        const fetchedGames = [];

        // Fetch games for each of those weeks
        for (const week of pickedWeeks) {
          const weekGames = await fetchGames(week);
          fetchedGames.push(...weekGames);
        }

        setAllGames(fetchedGames);
      } catch (e) {
        console.error("Error fetching all games: ", e);
      }
    }

    if (user) {
      getAllGames();
    }
  }, [allPicks, user]);

  // Calculate the weekly and overall leaderboard
  function getLeaderboard(picks, games) {
    const leaderboard = [];

    for (const pick of picks) {
      // Find the user in the leaderboard
      let player = leaderboard.find((p) => p.userId === pick.userId);

      // Add the user if they are not already in the leaderboard
      if (!player) {
        player = {
          userId: pick.userId,
          userName: pick.userName,
          wins: 0,
          losses: 0,
          pushes: 0,
        };

        leaderboard.push(player);
      }

      // Find the game associated with the pick
      const game = games.find((g) => g.id === pick.gameId);

      // Determine the result of the pick
      const result = getPickResult(game, pick);

      // Update the user's record
      if (result === "correct") {
        player.wins++;
      } else if (result === "incorrect") {
        player.losses++;
      } else if (result === "push") {
        player.pushes++;
      }
    }

    // Sort the leaderboard by most wins
    return leaderboard.sort((a, b) => b.wins - a.wins);
  }

  const weeklyLeaderboard = getLeaderboard(picks, games);
  const allTimeLeaderboard = getLeaderboard(allPicks, allGames);

  // Include players who picked in other weeks so their missing picks show as dashes.
  const players = new Map(allTimeLeaderboard.map((player) => [player.userId, player.userName]));
  for (const player of weeklyLeaderboard) {
    players.set(player.userId, player.userName);
  }
  if (user && !players.has(user.uid)) {
    players.set(user.uid, user.displayName || "You");
  }
  const weeklyGames = games.filter((game) => game.week === selectedWeek);
  const weeklyPicks = picks.filter((pick) => pick.week === selectedWeek);

  // Load everyone's saved picks across all weeks
  useEffect(() => {
    async function getAllPicksFromDb() {
      try {
        const querySnapshot = await getDocs(collection(db, "picks"));

        const fetchedPicks = querySnapshot.docs.map((pick) => ({
          ...pick.data(),
          id: pick.id,
        }));

        setAllPicks(fetchedPicks);
      } catch (e) {
        console.error("Error fetching all picks: ", e);
      }
    }

    if (user) {
      getAllPicksFromDb();
    }
  }, [user]);

  return (
    <div>
      <h1>Family Pool</h1>
      <div className="picks-header">
        {user && <p>Welcome, {user.displayName}!</p>}

        <select className="week-select" value={selectedWeek} onChange={(e) => setSelectedWeek(Number(e.target.value))}>
          {weeks.map((week) => (
            <option key={week} value={week}>
              Week {week}
            </option>
          ))}
        </select>
      </div>

      <h2>Weekly Leaderboard</h2>
      <table className="leaderboard">
        <thead>
          <tr>
            <th>Rank</th>
            <th>Name</th>
            <th>Wins</th>
            <th>Losses</th>
            <th>Pushes</th>
          </tr>
        </thead>

        <tbody>
          {weeklyLeaderboard.map((player, index) => (
            <tr key={player.userId}>
              <td>{index + 1}</td>
              <td>{player.userName}</td>
              <td>{player.wins}</td>
              <td>{player.losses}</td>
              <td>{player.pushes}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 id="weekly-picks-heading">Weekly Picks</h2>
      <div className="weekly-picks-scroll" role="region" aria-labelledby="weekly-picks-heading" tabIndex={0}>
        <table className="weekly-picks-table" aria-label={`Week ${selectedWeek} picks`}>
          <thead>
            <tr>
              <th scope="col" className="weekly-picks-name">Name</th>
              {weeklyGames.map((game) => (
                <th scope="col" key={game.id}>
                  <div className="weekly-picks-matchup">
                    <img className="team-logo" src={game.away.logo} alt={game.away.name} />
                    <span>@</span>
                    <img className="team-logo" src={game.home.logo} alt={game.home.name} />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from(players, ([userId, name]) => (
              <tr key={userId}>
                <th scope="row" className="weekly-picks-name">{name}</th>
                {weeklyGames.map((game) => {
                  // Use the same lock for every other player, even without a saved pick.
                  if (userId !== user?.uid && !hasGameStarted(game, now)) {
                    return (
                      <td key={game.id}>
                        <span className="weekly-picks-lock" role="img" aria-label="Locked until kickoff">🔒</span>
                      </td>
                    );
                  }

                  const pick = weeklyPicks.find((pick) => pick.userId === userId && pick.gameId === game.id);
                  if (!pick) return <td key={game.id} aria-label="No pick">–</td>;

                  const team = game[pick.side];
                  const result = getPickResult(game, pick);
                  const spread = pick.spread > 0 ? `+${pick.spread}` : pick.spread;

                  return (
                    <td key={game.id} className={result}>
                      <div className="weekly-picks-matchup">
                        <img className="team-logo" src={team.logo} alt={team.name} />
                        <span>{spread}</span>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>All-Time Leaderboard</h2>
      <table className="leaderboard">
        <thead>
          <tr>
            <th>Rank</th>
            <th>Name</th>
            <th>Wins</th>
            <th>Losses</th>
            <th>Pushes</th>
          </tr>
        </thead>

        <tbody>
          {allTimeLeaderboard.map((player, index) => (
            <tr key={player.userId}>
              <td>{index + 1}</td>
              <td>{player.userName}</td>
              <td>{player.wins}</td>
              <td>{player.losses}</td>
              <td>{player.pushes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Pool;
