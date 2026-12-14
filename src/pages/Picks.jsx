import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "../firebase";
import GameCard from "../components/GameCard";
import { doc, setDoc, getDocs, collection, query, where } from "firebase/firestore";


function Picks() {
  const [user, setUser] = useState(null);
  const [myPicks, setMyPicks] = useState([]);
  const [games, setGames] = useState([]);
  const [selectedWeek, setSelectedWeek] = useState(14);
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


  async function saveAndLoadSpreads(fetchedGames, week) {
    // Retrieve saved spreads for the selected week
    const q = query(collection(db, "games"), where("week", "==", week));
    const querySnapshot = await getDocs(q);
    const savedGames = querySnapshot.docs.map((game) => ({
      ...game.data(),
      id: game.id,
    }));

    for (const game of fetchedGames) {
      // Save spread before the game starts
      if (
        game.status === "pre" &&
        game.home.spread !== null &&
        game.away.spread !== null
      ) {
        await setDoc(doc(db, "games", game.id), {
          week: game.week,
          homeSpread: game.home.spread,
          awaySpread: game.away.spread,
        });
      } else {
        // Find previously saved spread for the game
        const savedGame = savedGames.find((g) => g.id === game.id);

        // Use the saved spreads if they exist
        if (savedGame) {
          game.home.spread = savedGame.homeSpread;
          game.away.spread = savedGame.awaySpread;
        }
      }
    }

    return fetchedGames;
  }

  // Fetch games for the selected week from the API
  useEffect(() => {
    fetch(
      `https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?dates=2026&seasontype=2&week=${selectedWeek}`
    )
      .then((response) => response.json())
      .then(async (data) => {
        // Convert ESPN data into our game format
        const fetchedGames = data.events.map((event) => {
          const competition = event.competitions[0];
  
          // Find the home and away teams
          const home = competition.competitors.find(
            (team) => team.homeAway === "home"
          );
  
          const away = competition.competitors.find(
            (team) => team.homeAway === "away"
          );
  
          // Get the point spreads
          const spread = competition.odds?.[0]?.pointSpread;
  
          return {
            id: event.id,
            week:event.week.number,
            kickoff: event.date,
            completed: event.status.type.completed,
            status: event.status.type.state,
            
            // Away team information
            away: {
              name: away.team.name,
              logo: away.team.logo,
              score: Number(away.score),
              spread: spread?.away?.close?.line ?? null,
            },

            // Home team information
            home: {
              name: home.team.name,
              logo: home.team.logo,
              score: Number(home.score),
              spread: spread?.home?.close?.line ?? null,
            },
          };
        });
  
        // Save and retrieve point spreads from Firestore
        const updatedGames = await saveAndLoadSpreads(fetchedGames, selectedWeek);

         // Store the retrieved games
        setGames(updatedGames);
      })
      .catch((error) => console.error(error));
  }, [selectedWeek]);

  // Load user's saved picks from Firestore
  useEffect(() => {
    async function getPicksFromDb() {
      try {
        // Retrieve picks belonging to logged-in user
        const q = query(collection(db, "picks"), where("userId", "==", user.uid));
        const querySnapshot = await getDocs(q);

        // Convert Firestore docs into array of picks
        const fetchedPicks = querySnapshot.docs.map((pick) => ({ ...pick.data(), id: pick.id }));

        setMyPicks(fetchedPicks);
      } catch (e) {
        console.error("Error fetching picks: ", e);
      }
    }

    // Retrieve picks if user is logged in
    if (user) {
      getPicksFromDb();
    }
  }, [user]);

  // Save a pick when the user clicks a team's spread button
  async function choosePick(game, side) {
    if (user) {
      // Create a unique ID so each user has only one pick per game
      const pickId = user.uid + "_" + game.id;

      // Get the spread of the selected team (home or away)
      const selectedSpread = game[side].spread;

      try {
        await setDoc(doc(db, "picks", pickId), {
          userId: user.uid,
          userName: user.displayName,
          gameId: game.id,
          week: game.week,
          side: side,
          spread: Number(selectedSpread),
        });

        // Remove any old pick for this game, then add the new one
        const otherPicks = myPicks.filter((pick) => pick.gameId !== game.id);
        // Add new pick to the user's existing picks
        const newPicks = otherPicks.concat([{ id: pickId, gameId: game.id, side: side, spread: Number(selectedSpread) }]);
        
        // Update the state to reflect the user's selection
        setMyPicks(newPicks);
      } catch (e) {
        console.error("Error saving picks: ", e);
      }
    }
  }

  function getSelectedSide(gameId) {
    const pick = myPicks.find((p) => p.gameId === gameId);
    if (pick) {
      return pick.side;
    }
    return undefined;
  }

  // // Determine if a user's pick was correct
  function getPickResult(game) {
    // Find the user's pick for the game
    const pick = myPicks.find((p) => p.gameId === game.id);

    // Only calculate results if a pick exists and the game is completed
    if (!pick || !game.completed) {
      return undefined;
    }

    // Calculate the score after applying the point spread
    const selectedScore = game[pick.side].score + Number(pick.spread);

    // Get the opposing team's score
    const opponentScore = pick.side === "home" ? game.away.score : game.home.score;

    // Determine the result of the pick
    if (selectedScore > opponentScore) {
      return "correct";
    } else if (selectedScore < opponentScore) {
      return "incorrect";
    } else {
      return "push";
    }
  }

  return (
    <div>
      <h1>Weekly Picks</h1>

      {/* Welcome and week selector */}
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
      
      {games.map((game) => (
      <GameCard
        key={game.id}
        game={game}
        selectedSide={getSelectedSide(game.id)}
        pickResult={getPickResult(game)}
        onPick={choosePick}
      />
    ))}
    </div>
  );
}
  
export default Picks;