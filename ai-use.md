# AI Use Documentation

Complete either Option A or Option B, and delete the option you don't use.

---

## Option B: I used AI

### 1. Chat transcripts

#### Transcript 1
I found this hidden ESPN API endpoint for the NFL scoreboard, I want to make this Pick'ems app where I'm able to retrieve all the matchups for each week, the point spread, and the scores so I can calculate which teams covered the spread or not. For the matchups, I'll also want general information like the date of the game and kick-off time. What are the words or labels I need to include in my API calls to get these?

The ESPN NFL scoreboard API should provide most of the information you need for your Pick'ems app. You don't need to request each individual piece of information separately. The API returns a JSON response containing the games and their associated information.

1. API endpoint and parameters
To retrieve games for a specific week, you can use:
https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?dates=2026&seasontype=2&week=14


Parameter	Description
dates=2026	NFL season year
seasontype=2	Regular season
week=14	Week of the NFL season
You can dynamically change the week parameter based on which week the user selects on your website.

2. JSON fields you need
The events array contains all the matchups returned for the selected week. Each event represents an individual NFL game.
Information	JSON field
All matchups	data.events
Game ID	event.id
Matchup name	event.name
Week number	event.week.number
Date and kickoff time	event.date
Teams	event.competitions[0].competitors
Team name	competitor.team.name
Team logo	competitor.team.logo
Home or away	competitor.homeAway
Team score	competitor.score
Game completed	event.status.type.completed
Game status	event.status.type.state
Odds	event.competitions[0].odds

3. Retrieving the home and away teams
You can use .find() to identify which team is home and which team is away.
const competition = event.competitions[0];

const home = competition.competitors.find(
  (team) => team.homeAway === "home"
);

const away = competition.competitors.find(
  (team) => team.homeAway === "away"
);


You can then access each team's name, logo, and score:
home.team.name
home.team.logo
home.score

away.team.name
away.team.logo
away.score


4. Retrieving point spreads
Look for the odds array within each game's competitions object. Depending on the response, the point spreads may be accessible through:
const spread = competition.odds?.[0]?.pointSpread;

const homeSpread = spread?.home?.close?.line;
const awaySpread = spread?.away?.close?.line;


One thing to be aware of is that ESPN may not return point spreads for every game, especially after games have been completed. You may want to save the point spreads in your database before games start so you can use them later to calculate pick results.

5. Calculating whether a team covered the spread
You can add the selected team's point spread to their final score and compare it to the opposing team's final score.
const adjustedScore = Number(selectedTeam.score) + Number(selectedSpread);
const opponentScore = Number(opposingTeam.score);


If the adjusted score is greater than the opponent's score, the team covered. If it is lower, the team did not cover. If the scores are equal, it is a push.

You should also check event.status.type.completed before calculating the result to ensure the game has finished.

Since this is an unofficial ESPN API, I would recommend inspecting the JSON response directly to confirm that these fields are available. The structure and availability of the data could change.

#### Transcript 2
I want to use Firestore to be able to save user's picks. I want them to be able to select the home or away team for each matchup and have their picks save and reload when they leave and enter the website. I also want to let them be able to change their picks. How should I structure my code to allow that to happen?

I would approach this by breaking it down into three parts: saving picks, updating picks, and retrieving saved picks.

1. Structure your Firestore database
Create a collection called picks, where each document represents one user's pick for one matchup. Each document should store:
- userId: The ID of the user making the pick.
- userName: The user's display name.
- gameId: The ID of the matchup from the ESPN API.
- week: The week of the NFL season.
- side: Whether the user selected the home or away team.
- spread: The point spread at the time of selection.
Storing the user ID allows you to associate each pick with a specific account, while storing the game ID allows you to match the pick with the corresponding game from the API.

2. Saving and changing picks
Since you want users to be able to change their picks, I would recommend using setDoc() instead of addDoc().

You can create a unique document ID by combining the user's ID and the game's ID:
const pickId = user.uid + "_" + game.id;


Whenever a user selects a team, use setDoc() to save their selection. If the user changes their pick, the same document will be overwritten instead of creating a duplicate.

You should also maintain a state variable containing the user's picks so that their selection is immediately reflected on the website.

3. Retrieving saved picks
Use useEffect() to retrieve the user's saved picks once they are logged in. You can use a Firestore query to retrieve only the documents belonging to that user:
const q = query(
  collection(db, "picks"),
  where("userId", "==", user.uid)
);


Use getDocs() to retrieve the documents and store them in your state variable.

4. Displaying saved selections
When displaying each matchup, check whether the user has a saved pick with a matching game ID. If they do, use the side field to determine which team's button should be highlighted.

This way, Firestore handles the persistent storage of users' picks, while React state handles displaying and updating their selections on the website.

#### Transcript 3
The points spread are properly displayed before games start, but after they start, they start saying "N/A", how can i fix that?

This is likely happening because the ESPN API no longer returns the point spread information for certain games once they start or finish. Your code displays "N/A" because it can no longer find the spread in the API response.

Since you're already using Firestore, I would recommend saving the point spreads before games start so you can retrieve them later.

1. Create a games collection in Firestore
Each document should represent an individual matchup, using the game ID from the ESPN API as the document ID. You should store the following fields:
- week: The week of the NFL season.
- homeSpread: The home team's point spread.
- awaySpread: The away team's point spread.

2. Save point spreads before games start
When retrieving games from the API, check the status of each game. ESPN uses "pre" to indicate that a game has not started.
game.status === "pre"


If the game has not started and both point spreads are available, use setDoc() to save them in Firestore. Using the game ID as the document ID allows you to update the existing spreads if they change before kickoff.

3. Retrieve saved point spreads
When retrieving matchups for a selected week, also retrieve the saved spreads from your games collection using getDocs().

If a game has already started or the API no longer provides its point spreads, find the corresponding Firestore document using the game ID and use the previously saved spreads instead.

4. Update the displayed games
I would create a separate function called saveAndLoadSpreads() that handles saving and retrieving the spreads. Call this function after fetching the games from ESPN but before updating your games state.

This allows you to continue using ESPN for matchup information and scores while relying on Firestore to preserve point spreads.

One limitation is that your website must retrieve and save the spreads before a game starts. This approach cannot automatically recover historical spreads that were never saved.

#### Transcript 4
I want to create a weekly and all-time leaderboard on my pool page. I already save everyone’s picks in Firestone and have a function that calculates whether user’s picks are correct or not. How can I go about implementing these leaderboards. Also i want users to be able to select the week.

Since you're already saving everyone's picks in Firestore and have a function that determines the result of each pick, you can reuse a lot of your existing logic. I would approach this by creating a single leaderboard function that can be used for both the weekly and all-time leaderboards.

1. Allow users to select a week
Similar to your Picks page, create a state variable called selectedWeek and a dropdown containing weeks 1 through 18.
const [selectedWeek, setSelectedWeek] = useState(14);


You can use a useEffect() with selectedWeek as a dependency to retrieve the games and picks whenever the user selects a different week.

2. Retrieve everyone's picks from Firestore
For the weekly leaderboard, query your picks collection based on the selected week rather than the current user's ID.
const q = query(
  collection(db, "picks"),
  where("week", "==", selectedWeek)
);


For the all-time leaderboard, you can retrieve all documents from the picks collection without filtering by week.

You'll also need to retrieve the game data from the ESPN API for the corresponding weeks so you can calculate the results of those picks.

3. Calculate each user's record
Create a function called getLeaderboard(picks, games) that takes in an array of picks and an array of games.

Within this function:
- Create an empty leaderboard array.
- Loop through each pick and check whether the user already exists in the leaderboard using their userId.
- If they don't exist, add them to the leaderboard with zero wins, losses, and pushes.
- Find the corresponding game using the pick's gameId.
- Use your existing getPickResult() function to determine the result of the pick.
- Increment the user's wins, losses, or pushes accordingly.
Once you've gone through all the picks, you can sort the leaderboard by the number of wins in descending order.
return leaderboard.sort((a, b) => b.wins - a.wins);


Make sure games that haven't finished yet don't count toward a user's record.

4. Reuse the function for both leaderboards
Since the process of calculating each user's record is the same for both leaderboards, the only difference is the data you pass into the function.
const weeklyLeaderboard = getLeaderboard(picks, games);

const allTimeLeaderboard = getLeaderboard(allPicks, allGames);


The weekly leaderboard uses picks and games from the selected week, while the all-time leaderboard uses picks and games across all weeks in your season.

5. Display the leaderboards
You can use an HTML table for each leaderboard with columns for rank, name, wins, losses, and pushes.

For example:
Rank	Name	Wins	Losses	Pushes
1	Player 1	10	4	1
2	Player 2	8	6	1
3	Player 3	7	7	1
Use .map() to create a table row for each user in the leaderboard and use index + 1 to display their rank.

This approach allows you to reuse the same logic for both leaderboards without having to separately calculate each user's weekly and all-time record. I'm assuming you want to rank users by total wins rather than winning percentage and that your all-time leaderboard covers the current NFL season.

#### Transcript 5
I notice I have some repetitive code in my picks and pool page where i retrieve my game data from the api, is there a way to just write this function once and call them multiple times?

Yes, you can create a separate helper file that contains functions shared between your Picks and Pool pages. This allows you to write the function once and import it wherever you need it.

1. Create a helper file
Create a file called helper.js inside your src folder.

Move your existing code for retrieving and formatting game data into a function called fetchGames(). Have the function take in a week parameter so it can retrieve game data for any selected week.
export async function fetchGames(week) {
  const response = await fetch(
    `https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?dates=2026&seasontype=2&week=${week}`
  );

  const data = await response.json();

  // Your existing code for formatting game data

  return fetchedGames;
}
The export keyword allows you to access this function from other files. Keep your existing code that converts the API response into the fetchedGames array where the comment is.

2. Import the function into both pages
At the top of both Picks.jsx and Pool.jsx, add:
import { fetchGames } from "../helper";
You can then replace your repetitive API retrieval and formatting code with:
const fetchedGames = await fetchGames(selectedWeek);
You can also call this function multiple times when retrieving games across different weeks for your all-time leaderboard.

3. Move other shared functions
You could also move your getPickResult() function into helper.js since both pages need to determine whether a user's pick was correct or not.

You would then import both functions using:
import { fetchGames, getPickResult } from "../helper";
This makes your code easier to maintain because if you ever need to change how you retrieve game data or calculate pick results, you only need to make those changes in one file.

#### Transcript 6
My weekly leaderboard works but my all-time leader is showing 0s for everyone. Do you have an idea why that is? When I check my console it says TypeError: Cannot read properties of undefined (reading 'map').

Since your weekly leaderboard is working but your all-time leaderboard isn't, the issue is likely with how you're retrieving game data across multiple weeks rather than how you're calculating each user's record.

The error Cannot read properties of undefined (reading 'map') means you're trying to use .map() on something that is undefined.

1. Check which weeks you're retrieving
Your all-time leaderboard determines which weeks to retrieve game data for based on everyone's saved picks.
const pickedWeeks = [...new Set(allPicks.map((pick) => pick.week))];


Try adding a console.log(pickedWeeks) after this line. If any of your saved picks in Firestore are missing the week field, your array will contain an undefined value.

2. Check your API request
If pickedWeeks contains an undefined value, your fetchGames() function will make an API request with week=undefined.

This could cause the API to return an error response instead of the expected game data. When your code attempts to call data.events.map(), it fails because data.events doesn't exist.

This would also explain why everyone's record is showing zeros, since your function never finishes retrieving the games needed to calculate their records.

3. Filter out undefined weeks
You can modify your existing code to filter out undefined values before making your API requests.
const pickedWeeks = [...new Set(allPicks.map((pick) => pick.week))]
  .filter((week) => week !== undefined);


I would also recommend checking which documents in Firestore are missing the week field.
console.log(allPicks.filter((pick) => pick.week === undefined));


This will help you identify any incorrectly formatted picks and manually fix them in Firestore.

Filtering out undefined weeks should prevent invalid API requests, but you'll still want to correct the affected documents so those picks are properly accounted for. This is the likely cause based on your error, but you should confirm it using the console logs first.

#### Transcript 7
How do i make it to where a user's selected button turns green if they were correct, red if it was incorrect, and gray if it was a push? I also want to keep it blue if the game hasn't finished yet.

You can do this by conditionally applying CSS classes to your buttons based on the result of the user's pick.

1. Determine the result of the pick
Create a getPickResult() function that returns one of the following values:

"correct" if the selected team covered the spread.

"incorrect" if the selected team didn't cover the spread.

"push" if the adjusted score equals the opposing team's score.

undefined if the game hasn't finished or the user hasn't made a pick.

Make sure to check whether the game is completed before calculating the result.

2. Pass the result into your GameCard component
Pass the result of the user's pick into your GameCard component as a prop called pickResult.

You can then conditionally assign a CSS class to each button based on whether the user selected that team and the result of their pick.

For the away team's button:

className={`pick-button ${selectedSide === "away" ? pickResult || "selected" : ""}`}

For the home team's button:

className={`pick-button ${selectedSide === "home" ? pickResult || "selected" : ""}`}

If the user selected the team, the button will receive the corresponding result class. If there isn't a result yet, it will receive the "selected" class instead. If the user didn't select the team, the button will keep its default styling.

3. Add the corresponding CSS classes
.pick-button.selected {
  background-color: #1a4fa0;
  color: white;
}

.pick-button.correct {
  background-color: green;
  border-color: green;
  color: white;
}

.pick-button.incorrect {
  background-color: red;
  border-color: red;
  color: white;
}

.pick-button.push {
  background-color: gray;
  border-color: gray;
  color: white;
}

This allows you to keep your existing buttons and simply change their appearance based on the user's selection and the result of the game. React will apply the appropriate styling whenever the component renders with updated game data.

#### Agentic coding extension (prompts)

#### Prompt 1
I want to extend my existing NFL pick'em website by adding a horizontally scrollable table that allows users' to see everyone else's picks to my Pool page.

Place the table between the Weekly Leaderboard and All-Time Leaderboard.

It should:
- Have a row for each player and a column for each game in the selected week
- Display both teams' logos in each matchup's column header
- Display the selected team's logo and point spread for each player's pick
- Use green for correct picks, red for incorrect picks, gray for pushes
- Display a dash if a player hasn't made a pick
- Keep the player name column visible when scrolling horizontally

#### Prompt 2
I want to now lock users' picks after kickoff and hide their picks in the table until kickoff

On the Picks page:
- Allow users to make and change their picks before a game starts
- Prevent users from saving or changing picks after kickoff

On the Pool page:
- Hide other users' picks for games that have not started
- Display a small gray lock icon instead when games have not started
- Allow users to always see their own picks
- Reveal everyone's picks once the corresponding game starts


### 2. Modifications I made to the AI output

- AI output: `Picks.jsx`, `helper.js`, `GameCard.jsx` (Transcript 1)
  - What I changed: I incorporated the suggested API parameters and JSON fields into my code to retrieve the team names, logos, scores, and point spreads
  - How I tested it: I switched between different weeks on my website and compared the displayed game information with the information on ESPN to make sure the correct data was being retrieved.

- AI output: `Picks.jsx` (Transcript 2)
  - What I changed: I implemented the suggested output of creating a picks collection and using a combo of the user ID amd game ID to create a unique document for each pick. I also followed the advice for the save, update, and retrive picks function.
  - How I tested it: I made and changed picks and refreshed the website to make sure they were properly updated/saved.

- AI output: `Picks.jsx` (Transcript 3)
  - What I changed: I created a games collection like it suggested, I also implemented a saveAndLoadSpreads() function that saves the point spreads before each game starts
  - How I tested it: I manually added sample point spreads for completed games in Firestore and made sure the correct point spreads were displayed on my website instead of "N/A."

- AI output: `Pool.jsx` (Transcript 4)
  - What I changed: I implemented the getLeaderboard() function that calculates each user's wins, losses, and pushes and sorts them by their number of wins. I also added a dropdown that allows users to select a week and that updates the weekly leaderboard accordingly.
  - How I tested it: I created sample picks for multiple users across different weeks and checked whether their records and rankings were displayed correctly. I also switched between weeks to make sure the weekly leaderboard updated while the all-time leaderboard remained the same.

- AI output: `helper.js`, `Picks.jsx`, and `Pool.jsx` (Transcript 5)
  - What I changed: I created a helper.js file and moved my fetchGames() and getPickResult() functions into it. I then called these functions in both my Picks and Pool pages.
  - How I tested it: I checked both pages to make sure game data was still being retrieved correctly and the results of users' picks and their leaderboard records were still being calculated correctly.

- AI output: `Pool.jsx` (Transcript 6)
  - What I changed: I used the suggested code from step 3 to filter out undefined week values before making API calls. I incorporated this directly into my code without making any changes.
  - How I tested it: I checked to make sure the all-time leaderboard was displaying results correctly.

- AI output: `Picks.jsx`, `GameCard.jsx`, and `index.css` (Transcript 7)
  - What I changed: I incorporated the suggested conditional CSS classes into my existing buttons and passed the result from my getPickResult() function into my GameCard component. I used the suggested CSS styling code without making any changes.
  - How I tested it: I made sample picks for completed games and checked whether the buttons displayed the correct colors based on the final scores and point spreads. I also checked that the buttons stayed blue for games that weren't finished yet.

- AI output: (Agentic coding extension) (Prompt 1 and 2)
- What I changed: I did not need to change or re-prompt the AI output
 - How I tested it: I went back to past weeks to make sure I couldn't change my pick after a game was already finished, and made sure I couldn't see other users' picks in the table before games have started.