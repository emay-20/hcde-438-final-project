// Fetch games for a given week from the API
export async function fetchGames(week) {
  const response = await fetch(`https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?dates=2026&seasontype=2&week=${week}`);

  const data = await response.json();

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
      week: event.week.number,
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

  return fetchedGames;
}

// Use the kickoff time even if the loaded ESPN status still says pregame.
export function hasGameStarted(game, now) {
  return game.completed || game.status === "in" || game.status === "post" ||
    now >= Date.parse(game.kickoff);
}

// Determine whether a user's pick was correct
export function getPickResult(game, pick) {
  // Only calculate results if the pick and completed game exist
  if (!pick || !game || !game.completed) {
    return undefined;
  }

  // Calculate the score after applying the point spread
  const selectedScore = game[pick.side].score + Number(pick.spread);

  // Get the opposing team's score
  const opponentScore =
    pick.side === "home" ? game.away.score : game.home.score;

  // Determine the result of the pick
  if (selectedScore > opponentScore) {
    return "correct";
  } else if (selectedScore < opponentScore) {
    return "incorrect";
  } else {
    return "push";
  }
}
