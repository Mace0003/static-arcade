# STATIC — Starry Browser Arcade

STATIC is a responsive browser arcade with a black starfield lobby, a display-style STATIC wordmark, quick game search, and an embedded music player.

## Games

The arcade has two built-in games, Tic-Tac-Toe and Reflex Rally, plus eight guest games shown in their authorized browser embeds. Each guest card includes a subtle creator-credit link required by the embed provider. Guest games require an internet connection and may be blocked by network filters.

## Music

The Soundstage embeds ten recommended music videos from YouTube in a player on the page. With a restricted YouTube Data API key configured in `app.js`, search queries YouTube for embeddable music videos and can page through additional results. Without that key, search ranks the closest match among the ten built-in picks. Closing the panel pauses the selected song; reopening it keeps the same song and playback position. Playback still depends on YouTube availability, the video's embed settings, API quota, and the visitor's network. YouTube player controls and branding are shown as required by the service.

### Enable broader YouTube search

Create a YouTube Data API v3 key in Google Cloud, restrict it to the website's HTTP referrer (for GitHub Pages, `https://mace0003.github.io/*`) and restrict its API access to YouTube Data API v3. Add that key to the `youtubeApiKey` constant in `app.js` before publishing. A website key is visible to visitors, so referrer and API restrictions are essential. Visitors do not need a Google or YouTube sign-in. Search covers YouTube's returned results, not literally every video/song, and some videos cannot be embedded or played in some regions/networks.

## Run it

Open index.html in a current browser. No accounts, downloads, server, or build step are needed.

To publish, upload the site files to a static host such as GitHub Pages.

## Controls

- **Tic-Tac-Toe:** Take turns on the board with a friend.
- **Reflex Rally:** Wait for the green screen and tap or click.
- **Guest games:** Use the controls shown in each embedded game; some show a Play button first.

The site uses Google Fonts for its display fonts and falls back to system fonts if the font service is unavailable.
