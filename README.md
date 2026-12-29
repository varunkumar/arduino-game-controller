Arduino based game controller for HTML5 Helicopter game
========================================================
Arduino based game controller for HTML5 Helicopter game. The controller is connected to an Android device which routes the data to the game played on the browser. The communication with the browser happens over web sockets. Powered by Node.js and Socket.io

Current version: 2.0

Hosted at: https://copter.varunkumar.dev

For more information: http://blog.varunkumar.me/2011/11/arduino-based-game-controller.html

How it works
--------
- A Cloudflare Worker serves the game from `public/`.
- A Durable Object for each game code passes messages between the game screen, a second player and the phone controller. See `src/index.js`.
- The phone controller is a web page (`/controller`). Scan the QR code on the game screen.

How to play
--------
- Click the screen or press Enter to start. Use the arrow keys, the mouse, Leap Motion or your phone.
- Press `H` to host a two-player game. The second player presses `J` and types the host token.

Old hardware
--------
`firmware/` (Arduino joystick) and `android/` (USB to web socket app) are kept for reference. The Android app uses the old Socket.IO server, so it does not work with this version. That server is in the git history (`node-app/`).

Development
--------
- Local: `npx wrangler dev`
- A merge to `master` deploys the site with Workers Builds.

Credits
-------
- Varunkumar Nagarajan
- Dale Harvey (The original [single player version](http://arandomurl.com/2010/08/05/html5-helicopter.html))

Licence
-------
MIT. Source: https://github.com/varunkumar/arduino-game-controller
